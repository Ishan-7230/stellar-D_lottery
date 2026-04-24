/**
 * stellarService.js
 * Handles all Stellar blockchain interactions:
 * - Freighter wallet connection
 * - Reading contract state from Soroban RPC
 * - Sending transactions
 */

import * as StellarSdk from '@stellar/stellar-sdk';

// ─── CONFIG ─────────────────────────────────────────────────────────────────

export const NETWORK_PASSPHRASE = StellarSdk.Networks.TESTNET;
export const HORIZON_URL        = 'https://horizon-testnet.stellar.org';
export const RPC_URL            = 'https://soroban-testnet.stellar.org';

// Replace this with your deployed contract ID once you deploy
export const CONTRACT_ID = import.meta.env.VITE_CONTRACT_ID || null;

export const TICKET_PRICE_XLM = 10; // 10 XLM per ticket
export const XLM_TO_STROOPS   = 10_000_000n; // 1 XLM = 10,000,000 stroops

// ─── HELPERS ────────────────────────────────────────────────────────────────

export const shortAddress = (addr) => {
  if (!addr) return '';
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
};

export const stroopsToXlm = (stroops) => {
  return (Number(BigInt(stroops)) / 10_000_000).toFixed(2);
};

export const xlmToStroops = (xlm) => {
  return BigInt(Math.round(xlm * 10_000_000));
};

// ─── FREIGHTER WALLET ────────────────────────────────────────────────────────

export const isFreighterInstalled = () => {
  return typeof window !== 'undefined' && !!window.freighter;
};

export const connectWallet = async () => {
  if (!isFreighterInstalled()) {
    throw new Error('Freighter wallet is not installed. Please install it from freighter.app');
  }
  try {
    await window.freighter.setAllowed();
    const { address } = await window.freighter.getAddress();
    return address;
  } catch (err) {
    throw new Error(`Failed to connect wallet: ${err.message || err}`);
  }
};

export const getWalletAddress = async () => {
  if (!isFreighterInstalled()) return null;
  try {
    const { address } = await window.freighter.getAddress();
    return address || null;
  } catch {
    return null;
  }
};

export const signTransaction = async (xdr) => {
  if (!isFreighterInstalled()) throw new Error('Freighter not installed');
  const result = await window.freighter.signTransaction(xdr, {
    networkPassphrase: NETWORK_PASSPHRASE,
  });
  return result.signedTxXdr;
};

// ─── SOROBAN CONTRACT READS ──────────────────────────────────────────────────

const getRpcServer = () => {
  return new StellarSdk.SorobanRpc.Server(RPC_URL);
};

/**
 * Read the current lottery state from the contract.
 * Returns: { totalTickets, ticketPrice, jackpot }
 * Falls back to mock data if no contract is deployed yet.
 */
export const getLotteryState = async () => {
  if (!CONTRACT_ID) {
    // Return mock data for demo mode
    return getMockLotteryState();
  }
  try {
    const server = getRpcServer();
    const contract = new StellarSdk.Contract(CONTRACT_ID);

    // Read total tickets
    const totalTicketsResult = await server.simulateTransaction(
      new StellarSdk.TransactionBuilder(
        await server.getAccount('GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN'),
        { fee: '100', networkPassphrase: NETWORK_PASSPHRASE }
      )
        .addOperation(contract.call('get_total_tickets'))
        .setTimeout(30)
        .build()
    );

    const totalTickets = StellarSdk.scValToNative(totalTicketsResult.result.retval);

    // Read ticket price
    const priceResult = await server.simulateTransaction(
      new StellarSdk.TransactionBuilder(
        await server.getAccount('GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN'),
        { fee: '100', networkPassphrase: NETWORK_PASSPHRASE }
      )
        .addOperation(contract.call('get_ticket_price'))
        .setTimeout(30)
        .build()
    );

    const ticketPrice = StellarSdk.scValToNative(priceResult.result.retval);

    return {
      totalTickets: Number(totalTickets),
      ticketPrice:  Number(ticketPrice),
      jackpot:      Number(ticketPrice) * Number(totalTickets) * 0.95, // 95% goes to jackpot
      isLive:       true,
    };
  } catch (err) {
    console.warn('Failed to read contract state, using mock data:', err.message);
    return getMockLotteryState();
  }
};

/**
 * Buy lottery tickets — builds a Soroban transaction and sends via Freighter.
 */
export const buyTickets = async (buyerAddress, qty = 1) => {
  if (!CONTRACT_ID) {
    // Demo mode: simulate a purchase
    return simulatePurchase(buyerAddress, qty);
  }

  const server = getRpcServer();
  const account = await server.getAccount(buyerAddress);
  const contract = new StellarSdk.Contract(CONTRACT_ID);

  // For now, buy one ticket per transaction (can batch later)
  const txBuilder = new StellarSdk.TransactionBuilder(account, {
    fee: '1000000', // 0.1 XLM max fee
    networkPassphrase: NETWORK_PASSPHRASE,
  });

  txBuilder.addOperation(
    contract.call('buy_ticket', StellarSdk.nativeToScVal(buyerAddress, { type: 'address' }))
  );
  txBuilder.setTimeout(30);

  let tx = txBuilder.build();

  // Simulate first to get resource fees
  const sim = await server.simulateTransaction(tx);
  if (StellarSdk.SorobanRpc.Api.isSimulationError(sim)) {
    throw new Error(`Simulation failed: ${sim.error}`);
  }

  tx = StellarSdk.SorobanRpc.assembleTransaction(tx, sim).build();

  // Sign with Freighter
  const signedXdr = await signTransaction(tx.toXDR());
  const signedTx  = StellarSdk.TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);

  // Submit
  const sendResult = await server.sendTransaction(signedTx);
  if (sendResult.status === 'ERROR') {
    throw new Error(`Transaction failed: ${sendResult.errorResult}`);
  }

  // Poll for confirmation
  let getResult;
  for (let i = 0; i < 12; i++) {
    await new Promise(r => setTimeout(r, 2500));
    getResult = await server.getTransaction(sendResult.hash);
    if (getResult.status !== 'NOT_FOUND') break;
  }

  if (getResult?.status === 'SUCCESS') {
    return { success: true, hash: sendResult.hash };
  } else {
    throw new Error('Transaction not confirmed in time');
  }
};

// ─── DEMO / MOCK DATA ────────────────────────────────────────────────────────

let mockState = {
  totalTickets: 147,
  ticketPrice:  100_000_000n, // 10 XLM in stroops
  jackpot:      14_430_000_000, // ~1443 XLM
  isLive:       false,
};

let myMockTickets = [];
let txLog = [];

const getMockLotteryState = () => ({
  ...mockState,
  totalTickets: mockState.totalTickets,
  jackpot:      mockState.jackpot,
  isLive:       false, // contract not deployed
});

const simulatePurchase = (address, qty) => {
  const tickets = [];
  for (let i = 0; i < qty; i++) {
    mockState.totalTickets += 1;
    mockState.jackpot      += 9_500_000; // 9.5 XLM (95%)
    const id = mockState.totalTickets;
    tickets.push(id);
    myMockTickets.push(id);
  }

  const fakeHash = `${Date.now().toString(16).padStart(64, '0')}`.slice(0, 64);

  txLog.unshift({
    type:    'buy',
    hash:    fakeHash,
    address: address,
    tickets: tickets,
    amount:  qty * 10,
    time:    new Date(),
  });

  return { success: true, hash: fakeHash, tickets };
};

export const getMyTickets = (address) => {
  if (!address) return [];
  // In live mode, you'd fetch from contract. In demo, return mock.
  return myMockTickets;
};

export const getTxLog = () => txLog;

export const getMockState = () => mockState;

// ─── PAST WINNERS (mock) ─────────────────────────────────────────────────────

const AVATAR_COLORS = ['#63bcff','#a78bfa','#34d399','#fbbf24','#f87171','#06b6d4'];

export const getPastWinners = () => [
  { rank: 1, address: 'GCMN5...Q3VX', fullAddr: 'GCMN5JKCA3XBF4WGYUUBRZ4S7Q3VXQSMQZE6SYC2YB', prize: '1,240 XLM', date: 'Apr 22, 2026', color: AVATAR_COLORS[0] },
  { rank: 2, address: 'GBRT2...9AKP', fullAddr: 'GBRT2XK8GS5QTHB5JRTZ4AYYQ9UAK9ZJUA2X9ZS9AKP', prize: '890 XLM',  date: 'Apr 19, 2026', color: AVATAR_COLORS[1] },
  { rank: 3, address: 'GDPH7...LMW3', fullAddr: 'GDPH7NJK8CQLTA3XZYMQF4DLMW3YGHPQZ4KLJFZLMW3', prize: '2,150 XLM', date: 'Apr 16, 2026', color: AVATAR_COLORS[2] },
  { rank: 4, address: 'GAIQ3...9BNX', fullAddr: 'GAIQ3CBFX6S5H3QKVQY6BNX9BZAR3NJK5GCYLQA9BNX', prize: '670 XLM',  date: 'Apr 13, 2026', color: AVATAR_COLORS[3] },
  { rank: 5, address: 'GFZR9...YH2K', fullAddr: 'GFZR9MNBCPKS4QTHX7JXKQF2YH2K9ZAR3NJK5GCZ9YH', prize: '1,890 XLM', date: 'Apr 10, 2026', color: AVATAR_COLORS[4] },
];

// ─── EXPLORER LINKS ───────────────────────────────────────────────────────────

export const explorerTxUrl = (hash) =>
  `https://stellar.expert/explorer/testnet/tx/${hash}`;

export const explorerAccountUrl = (addr) =>
  `https://stellar.expert/explorer/testnet/account/${addr}`;

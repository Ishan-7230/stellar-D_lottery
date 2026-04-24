import { useState, useEffect, useCallback } from 'react';
import {
  Wallet, Ticket, Trophy, Activity, Zap, ArrowUpRight,
  Users, Globe, Star, ChevronRight, RefreshCw, LogOut,
} from 'lucide-react';

import './index.css';
import './App.css';

import { Countdown }      from './Countdown.jsx';
import { ConnectOverlay } from './ConnectOverlay.jsx';
import { ToastContainer, useToasts, toast } from './Toast.jsx';
import { StarField, AnimatedNumber, addrColor } from './UIUtils.jsx';

import {
  connectWallet,
  getWalletAddress,
  getLotteryState,
  buyTickets,
  getMyTickets,
  getTxLog,
  getPastWinners,
  shortAddress,
  explorerTxUrl,
  explorerAccountUrl,
  TICKET_PRICE_XLM,
  stroopsToXlm,
} from './stellarService.js';

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

// Next draw: 24 hours from page load
const NEXT_DRAW = Date.now() + 24 * 60 * 60 * 1000;

// ─── ROOT APP ─────────────────────────────────────────────────────────────────

export default function App() {
  const { toasts, dismiss } = useToasts();

  const [walletAddr,    setWalletAddr]    = useState(null);
  const [connecting,    setConnecting]    = useState(false);
  const [lotteryState,  setLotteryState]  = useState(null);
  const [myTickets,     setMyTickets]     = useState([]);
  const [txLog,         setTxLog]         = useState([]);
  const [winners,       setWinners]       = useState([]);
  const [qty,           setQty]           = useState(1);
  const [buying,        setBuying]        = useState(false);
  const [refreshing,    setRefreshing]    = useState(false);
  const [showOverlay,   setShowOverlay]   = useState(false);

  // ── Boot ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    // Check if wallet was previously connected
    getWalletAddress().then(addr => {
      if (addr) { setWalletAddr(addr); }
    });

    fetchState();
    setWinners(getPastWinners());

    // Poll contract state every 15s
    const interval = setInterval(fetchState, 15_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (walletAddr) {
      setMyTickets(getMyTickets(walletAddr));
      setTxLog(getTxLog());
    }
  }, [walletAddr, lotteryState]);

  // ── Data Fetching ─────────────────────────────────────────────────────────

  const fetchState = useCallback(async () => {
    try {
      const state = await getLotteryState();
      setLotteryState(state);
    } catch (err) {
      console.error('Failed to fetch lottery state:', err);
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchState();
    setTimeout(() => setRefreshing(false), 600);
  }, [fetchState]);

  // ── Wallet ────────────────────────────────────────────────────────────────

  const handleConnect = useCallback(async () => {
    setConnecting(true);
    try {
      const addr = await connectWallet();
      setWalletAddr(addr);
      setShowOverlay(false);
      toast.success('Wallet Connected', shortAddress(addr));
    } catch (err) {
      toast.error('Connection Failed', err.message);
    } finally {
      setConnecting(false);
    }
  }, []);

  const handleDisconnect = useCallback(() => {
    setWalletAddr(null);
    setMyTickets([]);
    setTxLog([]);
    toast.info('Wallet disconnected');
  }, []);

  // ── Buy Tickets ───────────────────────────────────────────────────────────

  const handleBuy = useCallback(async () => {
    if (!walletAddr) { setShowOverlay(true); return; }
    if (buying) return;

    setBuying(true);
    try {
      const result = await buyTickets(walletAddr, qty);
      setMyTickets(getMyTickets(walletAddr));
      setTxLog(getTxLog());
      await fetchState();

      toast.success(
        `🎟 ${qty} Ticket${qty > 1 ? 's' : ''} Purchased!`,
        `Good luck! Hash: ${result.hash.slice(0, 12)}…`,
        { link: explorerTxUrl(result.hash), duration: 8000 }
      );
    } catch (err) {
      toast.error('Purchase Failed', err.message);
    } finally {
      setBuying(false);
    }
  }, [walletAddr, qty, buying, fetchState]);

  // ── Render ────────────────────────────────────────────────────────────────

  const jackpotXlm     = lotteryState ? (lotteryState.jackpot / 10_000_000).toFixed(0) : 0;
  const jackpotUsd     = (Number(jackpotXlm) * 0.11).toFixed(0); // rough XLM price
  const totalTickets   = lotteryState?.totalTickets ?? 0;
  const totalPlayers   = Math.max(Math.floor(totalTickets * 0.7), 1);
  const totalPrizeXlm  = (lotteryState?.jackpot / 10_000_000 ?? 0).toFixed(0);
  const isLive         = lotteryState?.isLive ?? false;

  return (
    <div className="app-layout">
      {/* Background */}
      <StarField />
      <div className="bg-canvas" aria-hidden="true" />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} dismiss={dismiss} />

      {/* Connect Overlay */}
      {showOverlay && (
        <ConnectOverlay
          onConnect={handleConnect}
          connecting={connecting}
        />
      )}

      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <header className="header">
        <a href="/" className="logo" aria-label="StellarDraw Home">
          <div className="logo-icon">
            <Star size={18} color="#fff" fill="#fff" />
          </div>
          <span className="logo-name">Stellar<span>Draw</span></span>
        </a>

        <div className="header-right">
          <div className="network-badge" aria-label="Network status">
            <span className="dot" />
            Stellar Testnet
          </div>

          {walletAddr ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <a
                href={explorerAccountUrl(walletAddr)}
                target="_blank"
                rel="noopener noreferrer"
                className="wallet-info"
                aria-label="View wallet on Stellar Expert"
              >
                <Wallet size={14} />
                {shortAddress(walletAddr)}
                <ArrowUpRight size={12} />
              </a>
              <button
                id="btn-disconnect"
                className="btn btn-ghost btn-sm"
                onClick={handleDisconnect}
                title="Disconnect wallet"
                aria-label="Disconnect wallet"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              id="btn-connect-header"
              className="btn btn-primary btn-sm"
              onClick={() => setShowOverlay(true)}
            >
              <Wallet size={14} />
              Connect Wallet
            </button>
          )}
        </div>
      </header>

      {/* ── MAIN ────────────────────────────────────────────────────────── */}
      <main className="main-content">

        {/* Hero */}
        <section className="hero">
          <div className="hero-eyebrow">
            <Zap size={14} />
            Provably Fair · Fully Decentralized · Stellar Blockchain
          </div>
          <h1 className="hero-title">
            Win <span className="gradient-text">Life-Changing</span><br />
            Crypto — Transparently
          </h1>
          <p className="hero-subtitle">
            Every draw is governed by an immutable Soroban smart contract.
            No admin, no tricks — just pure on-chain fairness.
          </p>

          <div className="hero-stats">
            <div className="hero-stat">
              <span className="hero-stat-value glow-text-primary mono">
                <AnimatedNumber value={Number(totalPrizeXlm)} suffix=" XLM" />
              </span>
              <span className="hero-stat-label">Current Jackpot</span>
            </div>
            <div style={{ width: 1, height: 36, background: 'var(--col-border)' }} />
            <div className="hero-stat">
              <span className="hero-stat-value mono">
                <AnimatedNumber value={totalTickets} />
              </span>
              <span className="hero-stat-label">Tickets Sold</span>
            </div>
            <div style={{ width: 1, height: 36, background: 'var(--col-border)' }} />
            <div className="hero-stat">
              <span className="hero-stat-value mono">{TICKET_PRICE_XLM} XLM</span>
              <span className="hero-stat-label">Per Ticket</span>
            </div>
          </div>
        </section>

        {/* ── JACKPOT CARD ──────────────────────────────────────────────── */}
        <section
          className="jackpot-card glass"
          style={{ marginBottom: 'var(--space-8)' }}
          aria-label="Current Jackpot"
        >
          <div className="jackpot-rings" aria-hidden="true">
            <div className="ring" /><div className="ring" /><div className="ring" />
          </div>

          <p className="jackpot-label">Current Jackpot</p>

          <div className="jackpot-amount">
            <span className="currency">XLM</span>
            <AnimatedNumber value={Number(jackpotXlm)} />
          </div>

          <p className="jackpot-usd">≈ ${Number(jackpotUsd).toLocaleString()} USD</p>

          {/* Countdown */}
          <p style={{ fontSize: '0.8rem', color: 'var(--col-text-3)', marginBottom: 'var(--space-4)', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>
            Next Draw In
          </p>
          <Countdown targetDate={NEXT_DRAW} />

          {/* Buy Tickets */}
          <div className="buy-section">
            <div className="ticket-input-group">
              <span className="ticket-qty-label">Tickets:</span>
              <div className="ticket-qty-controls">
                <button
                  id="btn-qty-minus"
                  className="qty-btn"
                  onClick={() => setQty(q => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >−</button>
                <span className="qty-value mono">{qty}</span>
                <button
                  id="btn-qty-plus"
                  className="qty-btn"
                  onClick={() => setQty(q => Math.min(50, q + 1))}
                  aria-label="Increase quantity"
                >+</button>
              </div>
            </div>

            <p className="cost-display">
              Total: <strong>{qty * TICKET_PRICE_XLM} XLM</strong>
              {qty > 1 && <span style={{ color: 'var(--col-text-3)' }}> ({qty} tickets)</span>}
            </p>

            <button
              id="btn-buy-ticket"
              className={`btn btn-primary btn-lg buy-cta-btn`}
              style={{ minWidth: 220, fontSize: '1rem', padding: '14px 36px' }}
              onClick={handleBuy}
              disabled={buying}
            >
              {buying ? (
                <><span className="spinner" /> Purchasing…</>
              ) : !walletAddr ? (
                <><Wallet size={18} /> Connect & Buy</>
              ) : (
                <><Ticket size={18} /> Buy {qty > 1 ? `${qty} Tickets` : 'Ticket'}</>
              )}
            </button>

            {!isLive && (
              <p style={{ fontSize: '0.72rem', color: 'var(--col-text-3)', textAlign: 'center' }}>
                ⚠ Demo mode — contract not deployed. Transactions are simulated.
              </p>
            )}
          </div>
        </section>

        {/* ── DASHBOARD STATS ───────────────────────────────────────────── */}
        <div className="dashboard-grid">
          <div className="stat-card glass">
            <div className="stat-icon stat-icon-primary"><Trophy size={22} /></div>
            <span className="stat-label">Total Prize Pool</span>
            <span className="stat-value glow-text-primary mono">
              <AnimatedNumber value={Number(jackpotXlm)} suffix=" XLM" />
            </span>
            <span className="stat-sub">95% of all ticket sales</span>
          </div>

          <div className="stat-card glass">
            <div className="stat-icon stat-icon-accent"><Users size={22} /></div>
            <span className="stat-label">Active Players</span>
            <span className="stat-value mono">
              <AnimatedNumber value={totalPlayers} />
            </span>
            <span className="stat-sub">This round</span>
          </div>

          <div className="stat-card glass">
            <div className="stat-icon stat-icon-success"><Activity size={22} /></div>
            <span className="stat-label">Tickets Sold</span>
            <span className="stat-value mono">
              <AnimatedNumber value={totalTickets} />
            </span>
            <span className="stat-sub">Odds: 1 in {Math.max(totalTickets, 1).toLocaleString()}</span>
          </div>
        </div>

        {/* ── LOWER GRID ────────────────────────────────────────────────── */}
        <div className="lower-grid" style={{ marginBottom: 'var(--space-8)' }}>

          {/* Past Winners */}
          <div className="glass card" style={{ borderRadius: 'var(--radius-lg)' }}>
            <div className="section-header">
              <span className="section-title">
                <Trophy size={16} style={{ display:'inline', marginRight: 8, color: 'var(--col-warn)' }} />
                Past Winners
              </span>
              <span className="badge badge-success"><span className="dot" />Live</span>
            </div>

            <div className="winners-list">
              {winners.map(w => (
                <a
                  key={w.rank}
                  className="winner-row"
                  href={explorerAccountUrl(w.fullAddr)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'none' }}
                  aria-label={`Winner ${w.rank}: ${w.address}`}
                >
                  <span className="winner-rank">#{w.rank}</span>
                  <div className="winner-avatar" style={{ background: `${w.color}22`, color: w.color }}>
                    {w.address.slice(0, 2)}
                  </div>
                  <div className="winner-info">
                    <div className="winner-address">{w.address}</div>
                    <div className="winner-date">{w.date}</div>
                  </div>
                  <span className="winner-prize">{w.prize}</span>
                </a>
              ))}
            </div>
          </div>

          {/* My Tickets + Tx Log */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>

            {/* My Tickets */}
            <div className="glass card my-tickets-section" style={{ borderRadius: 'var(--radius-lg)' }}>
              <div className="section-header">
                <span className="section-title">
                  <Ticket size={16} style={{ display:'inline', marginRight: 8, color: 'var(--col-primary)' }} />
                  My Tickets
                </span>
                {myTickets.length > 0 && (
                  <span className="badge badge-primary">{myTickets.length}</span>
                )}
              </div>

              {myTickets.length === 0 ? (
                <div className="ticket-empty">
                  <div className="ticket-empty-icon"><Ticket size={20} /></div>
                  {walletAddr
                    ? 'No tickets yet — buy your first one!'
                    : 'Connect your wallet to see tickets'}
                </div>
              ) : (
                <div className="ticket-grid">
                  {myTickets.map(id => (
                    <div key={id} className="ticket-chip" title={`Ticket #${id}`}>
                      #{id}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Transaction Log */}
            <div className="glass card" style={{ borderRadius: 'var(--radius-lg)' }}>
              <div className="section-header">
                <span className="section-title">
                  <Activity size={16} style={{ display:'inline', marginRight: 8, color: 'var(--col-accent)' }} />
                  Activity Log
                </span>
                <button
                  id="btn-refresh"
                  className="btn btn-ghost btn-sm"
                  onClick={handleRefresh}
                  aria-label="Refresh data"
                >
                  <RefreshCw size={13} style={{ animation: refreshing ? 'spin-slow 0.6s linear infinite' : 'none' }} />
                </button>
              </div>

              {txLog.length === 0 ? (
                <div className="ticket-empty" style={{ padding: 'var(--space-6)' }}>
                  <Globe size={20} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
                  Activity will appear here
                </div>
              ) : (
                <div className="tx-log">
                  {txLog.map((tx, i) => (
                    <div key={i} className="tx-row">
                      <div className={`tx-type-icon tx-${tx.type}`}>
                        {tx.type === 'buy' ? <Ticket size={13} /> : <Trophy size={13} />}
                      </div>
                      <div className="tx-info">
                        <div className="tx-desc">
                          {tx.type === 'buy'
                            ? `Bought ${tx.tickets?.length ?? 1} ticket${tx.tickets?.length > 1 ? 's' : ''} · ${tx.amount} XLM`
                            : `Won ${tx.amount} XLM`}
                        </div>
                        <div className="tx-time">{tx.time?.toLocaleTimeString()}</div>
                      </div>
                      <a
                        className="tx-hash"
                        href={explorerTxUrl(tx.hash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View on Stellar Expert"
                      >
                        {tx.hash.slice(0, 8)}…
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── HOW IT WORKS ──────────────────────────────────────────────── */}
        <section className="how-section glass" aria-labelledby="how-heading">
          <div className="section-header">
            <h2 id="how-heading" className="section-title" style={{ fontSize: '1.1rem' }}>
              How StellarDraw Works
            </h2>
            <span className="badge badge-accent">Provably Fair</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
            <div className="steps">
              <div className="step">
                <div className="step-number">01</div>
                <div className="step-content">
                  <div className="step-title">Connect Freighter Wallet</div>
                  <div className="step-desc">Link your Stellar wallet. No signup, no email — just your keys.</div>
                </div>
              </div>
              <div className="step">
                <div className="step-number">02</div>
                <div className="step-content">
                  <div className="step-title">Buy Tickets (10 XLM each)</div>
                  <div className="step-desc">Each ticket purchase calls the Soroban contract and assigns you a unique ticket ID stored on-chain.</div>
                </div>
              </div>
            </div>
            <div className="steps">
              <div className="step">
                <div className="step-number">03</div>
                <div className="step-content">
                  <div className="step-title">Commit-Reveal Drawing</div>
                  <div className="step-desc">Winner selection uses a Commit-Reveal scheme — provably fair, no one can manipulate the outcome.</div>
                </div>
              </div>
              <div className="step">
                <div className="step-number">04</div>
                <div className="step-content">
                  <div className="step-title">Instant Payout</div>
                  <div className="step-desc">95% of the prize pool is automatically transferred to the winner by the smart contract. Instant, trustless.</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ── FOOTER ──────────────────────────────────────────────────────── */}
      <footer className="footer">
        <span>StellarDraw © 2026 — Built on <span style={{ color: 'var(--col-primary)' }}>Stellar Testnet</span></span>
        <div className="footer-links">
          <a href="https://stellar.org" target="_blank" rel="noopener noreferrer">Stellar</a>
          <a href="https://developers.stellar.org/docs/smart-contracts" target="_blank" rel="noopener noreferrer">Soroban Docs</a>
          <a href="https://stellar.expert/explorer/testnet" target="_blank" rel="noopener noreferrer">Explorer</a>
          <a href="https://www.freighter.app" target="_blank" rel="noopener noreferrer">Freighter</a>
        </div>
      </footer>
    </div>
  );
}

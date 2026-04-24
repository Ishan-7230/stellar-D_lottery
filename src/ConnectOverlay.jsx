import { Wallet, Shield, Zap } from 'lucide-react';
import { isFreighterInstalled } from './stellarService';

export function ConnectOverlay({ onConnect, connecting }) {
  const hasFreighter = isFreighterInstalled();

  return (
    <div className="connect-overlay" role="dialog" aria-modal="true" aria-label="Connect Wallet">
      <div className="connect-modal glass-bright card">
        <div className="connect-modal-icon animate-float">
          <Wallet size={32} color="#fff" />
        </div>

        <h1 className="connect-modal-title">Connect Your Wallet</h1>
        <p className="connect-modal-desc">
          Connect your Freighter wallet to buy lottery tickets on Stellar Testnet and win big — trustlessly.
        </p>

        <div className="connect-features">
          <div className="connect-feature">
            <div className="connect-feature-icon" style={{ background: 'var(--col-primary-glow)', color: 'var(--col-primary)' }}>
              <Shield size={16} />
            </div>
            <span>Provably fair — winner selection on-chain</span>
          </div>
          <div className="connect-feature">
            <div className="connect-feature-icon" style={{ background: 'var(--col-accent-glow)', color: 'var(--col-accent)' }}>
              <Zap size={16} />
            </div>
            <span>Instant payouts via Soroban smart contract</span>
          </div>
          <div className="connect-feature">
            <div className="connect-feature-icon" style={{ background: 'var(--col-success-glow)', color: 'var(--col-success)' }}>
              <Wallet size={16} />
            </div>
            <span>Non-custodial — your keys, your lottery</span>
          </div>
        </div>

        <button
          id="btn-connect-wallet"
          className="btn btn-primary btn-lg"
          style={{ width: '100%' }}
          onClick={onConnect}
          disabled={connecting}
        >
          {connecting ? (
            <><span className="spinner" /> Connecting…</>
          ) : (
            <><Wallet size={18} /> Connect Freighter</>
          )}
        </button>

        {!hasFreighter && (
          <p className="no-freighter">
            Don't have Freighter?{' '}
            <a href="https://www.freighter.app" target="_blank" rel="noopener noreferrer">
              Install it here ↗
            </a>
          </p>
        )}

        <p style={{ marginTop: 'var(--space-4)', fontSize: '0.75rem', color: 'var(--col-text-3)' }}>
          Running on Stellar Testnet. No real funds required.
        </p>
      </div>
    </div>
  );
}

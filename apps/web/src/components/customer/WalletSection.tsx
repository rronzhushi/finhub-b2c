import { formatMoney } from '../../api/types';
import { useOrders, useWallet } from '../../hooks/useWallet';
import { C, F, radius } from '../../styles/design';
import { SendMoneyFlow } from './SendMoneyFlow';
import { TransactionHistory } from './TransactionHistory';

export function WalletSection({ customerId }: { customerId: string }) {
  const { data: wallet, isLoading } = useWallet(customerId, true);
  const { data: orders = [] } = useOrders(wallet?.accountId ?? '', !!wallet?.accountId);

  if (isLoading) return <p style={{ color: C.textMuted, fontSize: F.sm }}>Loading wallet…</p>;
  if (!wallet) return <p style={{ color: C.error, fontSize: F.sm }}>Wallet not found.</p>;

  const balanceDisplay = formatMoney(wallet.balanceMinor, wallet.scale, wallet.currency);
  const ibanFormatted = wallet.iban.replace(/(.{4})/g, '$1 ').trim();

  return (
    <div style={{ marginTop: 4 }}>
      {/* Wallet card */}
      <div style={styles.card}>
        <div style={styles.cardTop}>
          <span style={styles.accountLabel}>EUR Account</span>
          <span style={styles.walletTag}>FinHub Wallet</span>
        </div>
        <div style={styles.balance}>€{balanceDisplay.split(' ')[0]}</div>
        <div style={styles.ibanRow}>
          <span style={styles.ibanLabel}>IBAN</span>
          <span style={styles.iban}>{ibanFormatted}</span>
          <button
            style={styles.copyBtn}
            onClick={() => navigator.clipboard.writeText(wallet.iban)}
            title="Copy IBAN"
          >
            Copy
          </button>
        </div>
      </div>

      {/* Send money */}
      <div style={styles.panel}>
        <h3 style={styles.panelTitle}>Send Money</h3>
        <SendMoneyFlow
          accountId={wallet.accountId}
          customerId={customerId}
          beneficiaries={wallet.beneficiaries}
        />
      </div>

      {/* Transaction history */}
      <div style={styles.panel}>
        <h3 style={styles.panelTitle}>Transaction History</h3>
        <TransactionHistory orders={orders} />
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)',
    borderRadius: radius.lg,
    padding: '24px 24px 20px',
    color: '#fff',
    marginBottom: 16,
  },
  cardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  accountLabel: {
    fontSize: F.xs,
    opacity: 0.85,
    textTransform: 'uppercase',
    letterSpacing: '0.07em',
    fontWeight: 600,
  },
  walletTag: {
    fontSize: F.xs,
    padding: '3px 10px',
    borderRadius: 99,
    background: 'rgba(255,255,255,0.2)',
    fontWeight: 600,
  },
  balance: {
    fontSize: F['3xl'],
    fontWeight: 800,
    marginBottom: 18,
    letterSpacing: '-0.02em',
  },
  ibanRow: { display: 'flex', alignItems: 'center', gap: 10 },
  ibanLabel: {
    fontSize: F.xs,
    opacity: 0.7,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    fontWeight: 600,
  },
  iban: { fontSize: F.sm, fontFamily: 'monospace', letterSpacing: '0.05em', flex: 1, opacity: 0.95 },
  copyBtn: {
    padding: '3px 12px',
    borderRadius: radius.sm,
    border: '1px solid rgba(255,255,255,0.4)',
    background: 'rgba(255,255,255,0.15)',
    color: '#fff',
    fontSize: F.xs,
    fontWeight: 600,
    cursor: 'pointer',
    flexShrink: 0,
  },
  panel: {
    background: C.surface,
    borderRadius: radius.md,
    border: `1px solid ${C.border}`,
    padding: '18px 20px',
    marginBottom: 14,
  },
  panelTitle: {
    margin: '0 0 16px',
    fontSize: F.lg,
    fontWeight: 700,
    color: C.textPrimary,
  },
};

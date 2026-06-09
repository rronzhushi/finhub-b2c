import { formatMoney } from '../../api/types';
import { useOrders, useWallet } from '../../hooks/useWallet';
import { SendMoneyFlow } from './SendMoneyFlow';
import { TransactionHistory } from './TransactionHistory';

export function WalletSection({ customerId }: { customerId: string }) {
  const { data: wallet, isLoading } = useWallet(customerId, true);
  const { data: orders = [] } = useOrders(wallet?.accountId ?? '', !!wallet?.accountId);

  if (isLoading) return <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Loading wallet…</p>;
  if (!wallet) return <p style={{ color: '#dc2626', fontSize: '0.9rem' }}>Wallet not found.</p>;

  const balanceDisplay = formatMoney(wallet.balanceMinor, wallet.scale, wallet.currency);
  const ibanFormatted = wallet.iban.replace(/(.{4})/g, '$1 ').trim();

  return (
    <div style={{ marginTop: 20 }}>
      {/* Wallet card */}
      <div style={styles.card}>
        <div style={styles.cardHeader}>
          <span style={styles.cardLabel}>Current Balance</span>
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
      <div style={styles.section}>
        <SendMoneyFlow
          accountId={wallet.accountId}
          customerId={customerId}
          beneficiaries={wallet.beneficiaries}
        />
      </div>

      {/* Transaction history */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Transaction History</h3>
        <TransactionHistory orders={orders} />
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)',
    borderRadius: 12,
    padding: '20px 24px',
    color: '#fff',
    marginBottom: 20,
  },
  cardHeader: { marginBottom: 4 },
  cardLabel: { fontSize: '0.78rem', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.06em' },
  balance: { fontSize: '2rem', fontWeight: 800, marginBottom: 16 },
  ibanRow: { display: 'flex', alignItems: 'center', gap: 10 },
  ibanLabel: { fontSize: '0.75rem', opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.06em' },
  iban: { fontSize: '0.88rem', fontFamily: 'monospace', letterSpacing: '0.05em', flex: 1 },
  copyBtn: {
    padding: '2px 10px',
    borderRadius: 6,
    border: '1px solid rgba(255,255,255,0.4)',
    background: 'rgba(255,255,255,0.15)',
    color: '#fff',
    fontSize: '0.72rem',
    fontWeight: 600,
    cursor: 'pointer',
    flexShrink: 0,
  },
  section: {
    background: '#fff',
    borderRadius: 10,
    border: '1px solid #e5e7eb',
    padding: '16px',
    marginBottom: 16,
  },
  sectionTitle: { fontSize: '0.95rem', fontWeight: 700, color: '#1a1a2e', margin: '0 0 12px' },
};

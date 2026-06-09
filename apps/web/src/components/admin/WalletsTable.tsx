import { formatMoney } from '../../api/types';
import { useAdminWallets } from '../../hooks/useAdmin';

export function WalletsTable() {
  const { data: wallets = [], isLoading } = useAdminWallets();

  if (isLoading) return <p style={styles.muted}>Loading wallets…</p>;
  if (wallets.length === 0) return <p style={styles.muted}>No wallets found.</p>;

  return (
    <div style={styles.wrapper}>
      <table style={styles.table}>
        <thead>
          <tr>
            {['Customer', 'IBAN', 'Balance', 'Status', 'Lifecycle', 'Created'].map((h) => (
              <th key={h} style={styles.th}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {wallets.map((w) => (
            <tr key={w.walletId} style={styles.tr}>
              <td style={styles.td}>
                <span style={styles.name}>
                  {w.customer.firstName} {w.customer.lastName}
                </span>
                <br />
                <span style={styles.sub}>{w.customer.email}</span>
              </td>
              <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '0.78rem' }}>
                {w.iban}
              </td>
              <td style={{ ...styles.td, fontWeight: 700 }}>
                €{formatMoney(w.balanceMinor, w.scale).split(' ')[0]}
              </td>
              <td style={styles.td}>
                <span style={{ ...styles.pill, ...statusPill(w.status) }}>{w.status}</span>
              </td>
              <td style={styles.td}>
                <span style={{ ...styles.pill, ...statusPill(w.customer.lifecycleStatus) }}>
                  {w.customer.lifecycleStatus.replace(/_/g, ' ')}
                </span>
              </td>
              <td style={{ ...styles.td, color: '#9ca3af', fontSize: '0.78rem' }}>
                {new Date(w.createdAt).toLocaleDateString('en-GB')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function statusPill(status: string): React.CSSProperties {
  if (status === 'ACTIVE') return { background: '#dcfce7', color: '#166534' };
  if (status === 'INACTIVE') return { background: '#f3f4f6', color: '#374151' };
  if (status === 'SUSPENDED') return { background: '#fee2e2', color: '#991b1b' };
  if (status === 'KYC_APPROVED') return { background: '#d1fae5', color: '#065f46' };
  if (status === 'KYC_REJECTED') return { background: '#fee2e2', color: '#991b1b' };
  if (status === 'PENDING_VERIFICATION') return { background: '#dbeafe', color: '#1e40af' };
  if (status === 'REGISTERED') return { background: '#fef3c7', color: '#92400e' };
  return { background: '#f3f4f6', color: '#374151' };
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' },
  th: {
    padding: '8px 10px',
    textAlign: 'left',
    fontWeight: 700,
    color: '#374151',
    borderBottom: '2px solid #e5e7eb',
    whiteSpace: 'nowrap',
    fontSize: '0.78rem',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  tr: { borderBottom: '1px solid #f3f4f6' },
  td: { padding: '10px 10px', verticalAlign: 'top', color: '#1a1a2e' },
  name: { fontWeight: 600, fontSize: '0.85rem' },
  sub: { fontSize: '0.75rem', color: '#6b7280' },
  pill: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 99,
    fontSize: '0.7rem',
    fontWeight: 700,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.04em',
    whiteSpace: 'nowrap' as const,
  },
  muted: { color: '#9ca3af', fontSize: '0.9rem' },
};

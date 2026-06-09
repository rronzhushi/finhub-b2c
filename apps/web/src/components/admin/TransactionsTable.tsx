import { formatMoney } from '../../api/types';
import { useAdminTransactions } from '../../hooks/useAdmin';

export function TransactionsTable() {
  const { data: txns = [], isLoading } = useAdminTransactions();

  if (isLoading) return <p style={styles.muted}>Loading transactions…</p>;
  if (txns.length === 0) return <p style={styles.muted}>No transactions found.</p>;

  return (
    <div style={styles.wrapper}>
      <p style={styles.count}>{txns.length} transaction{txns.length !== 1 ? 's' : ''}</p>
      <table style={styles.table}>
        <thead>
          <tr>
            {['Account', 'Type', 'Dir', 'Amount', 'Fees', 'Beneficiary', 'Status', 'Date'].map((h) => (
              <th key={h} style={styles.th}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {txns.map((t) => {
            const amountColor = t.direction === 'IN' ? '#166534' : '#dc2626';
            const sign = t.direction === 'IN' ? '+' : '-';
            return (
              <tr key={t.id} style={styles.tr}>
                <td style={{ ...styles.td, fontFamily: 'monospace', fontSize: '0.75rem', color: '#6b7280' }}>
                  {t.accountId.substring(0, 8)}…
                </td>
                <td style={styles.td}>{t.type}</td>
                <td style={{ ...styles.td, fontWeight: 700, color: amountColor }}>{t.direction}</td>
                <td style={{ ...styles.td, fontWeight: 700, color: amountColor }}>
                  {sign}€{formatMoney(t.amountMinor, t.scale).split(' ')[0]}
                </td>
                <td style={{ ...styles.td, color: '#6b7280' }}>
                  €{formatMoney(t.feesMinor, t.scale).split(' ')[0]}
                </td>
                <td style={{ ...styles.td, color: '#555', fontSize: '0.8rem' }}>
                  {t.beneficiaryName ?? '—'}
                </td>
                <td style={styles.td}>
                  <span style={{ ...styles.pill, ...statusPill(t.status) }}>{t.status}</span>
                </td>
                <td style={{ ...styles.td, color: '#9ca3af', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                  {new Date(t.executedAt ?? t.createdAt).toLocaleDateString('en-GB')}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function statusPill(status: string): React.CSSProperties {
  if (status === 'COMPLETED') return { background: '#dcfce7', color: '#166534' };
  if (status === 'PREPARED') return { background: '#fef9c3', color: '#854d0e' };
  if (status === 'FAILED') return { background: '#fee2e2', color: '#991b1b' };
  return { background: '#f3f4f6', color: '#374151' };
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: { overflowX: 'auto' },
  count: { margin: '0 0 8px', fontSize: '0.82rem', color: '#6b7280', fontWeight: 600 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' },
  th: {
    padding: '8px 10px',
    textAlign: 'left',
    fontWeight: 700,
    color: '#374151',
    borderBottom: '2px solid #e5e7eb',
    whiteSpace: 'nowrap',
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  tr: { borderBottom: '1px solid #f3f4f6' },
  td: { padding: '9px 10px', verticalAlign: 'middle', color: '#1a1a2e' },
  pill: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 99,
    fontSize: '0.68rem',
    fontWeight: 700,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.04em',
    whiteSpace: 'nowrap' as const,
  },
  muted: { color: '#9ca3af', fontSize: '0.9rem' },
};

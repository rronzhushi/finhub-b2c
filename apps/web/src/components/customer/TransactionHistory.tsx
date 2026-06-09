import { formatMoney, type Transaction } from '../../api/types';

function initials(name?: string, direction?: 'IN' | 'OUT'): string {
  if (!name) return direction === 'IN' ? 'IN' : 'TR';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const STATUS_PILL: Record<string, { bg: string; color: string }> = {
  COMPLETED: { bg: '#dcfce7', color: '#166534' },
  PREPARED: { bg: '#fef9c3', color: '#854d0e' },
  FAILED: { bg: '#fee2e2', color: '#991b1b' },
};

export function TransactionHistory({ orders }: { orders: Transaction[] }) {
  if (orders.length === 0) {
    return (
      <p style={{ color: '#9ca3af', fontSize: '0.9rem', textAlign: 'center', padding: '20px 0' }}>
        No transactions yet.
      </p>
    );
  }

  return (
    <div>
      {orders.map((txn) => {
        const pill = STATUS_PILL[txn.status] ?? STATUS_PILL.FAILED;
        const dateStr = new Date(txn.executedAt ?? txn.createdAt).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
        const name = txn.beneficiaryName ?? (txn.direction === 'IN' ? 'Incoming transfer' : 'Transfer');
        const amountStr = formatMoney(txn.amountMinor, txn.scale, txn.currency);
        const sign = txn.direction === 'IN' ? '+' : '-';
        const amountColor = txn.direction === 'IN' ? '#166534' : '#dc2626';

        return (
          <div key={txn.id} style={styles.row}>
            <div style={styles.avatar}>{initials(txn.beneficiaryName, txn.direction)}</div>
            <div style={styles.meta}>
              <span style={styles.name}>{name}</span>
              <span style={styles.date}>{dateStr}</span>
            </div>
            <div style={styles.right}>
              <span style={{ ...styles.amount, color: amountColor }}>
                {sign}€{amountStr.split(' ')[0]}
              </span>
              <span style={{ ...styles.pill, background: pill.bg, color: pill.color }}>
                {txn.status}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '12px 0',
    borderBottom: '1px solid #f3f4f6',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: '50%',
    background: '#e0e7ff',
    color: '#3730a3',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 700,
    fontSize: '0.8rem',
    flexShrink: 0,
  },
  meta: { flex: 1, display: 'flex', flexDirection: 'column', gap: 2 },
  name: { fontSize: '0.9rem', fontWeight: 600, color: '#1a1a2e' },
  date: { fontSize: '0.78rem', color: '#9ca3af' },
  right: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 },
  amount: { fontSize: '0.95rem', fontWeight: 700 },
  pill: {
    padding: '2px 8px',
    borderRadius: 99,
    fontSize: '0.7rem',
    fontWeight: 700,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.04em',
  },
};

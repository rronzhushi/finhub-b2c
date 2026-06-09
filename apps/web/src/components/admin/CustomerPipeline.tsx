import { LifecycleBadge } from '../customer/LifecycleBadge';
import type { AdminCustomer, LifecycleStatus } from '../../api/types';
import { useAdminCustomers } from '../../hooks/useAdmin';

const COLUMNS: LifecycleStatus[] = [
  'REGISTERED',
  'PENDING_VERIFICATION',
  'KYC_APPROVED',
  'KYC_REJECTED',
  'ACTIVE',
];

export function CustomerPipeline() {
  const { data: customers = [], isLoading } = useAdminCustomers();

  if (isLoading) return <p style={styles.muted}>Loading customers…</p>;

  const byStatus = COLUMNS.reduce<Record<string, AdminCustomer[]>>((acc, status) => {
    acc[status] = customers.filter((c) => c.lifecycleStatus === status);
    return acc;
  }, {});

  return (
    <div style={styles.board}>
      {COLUMNS.map((status) => (
        <div key={status} style={styles.column}>
          <div style={styles.columnHeader}>
            <LifecycleBadge status={status} />
            <span style={styles.count}>{byStatus[status].length}</span>
          </div>
          <div style={styles.cardList}>
            {byStatus[status].length === 0 && (
              <p style={styles.empty}>No customers</p>
            )}
            {byStatus[status].map((c) => (
              <CustomerCard key={c.customerId} customer={c} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CustomerCard({ customer: c }: { customer: AdminCustomer }) {
  return (
    <div style={styles.card}>
      <p style={styles.cardName}>
        {c.firstName} {c.lastName}
      </p>
      <p style={styles.cardEmail}>{c.email}</p>
      {c.wallet && (
        <p style={styles.cardBalance}>
          €{(c.wallet.balanceMinor / Math.pow(10, c.wallet.scale)).toFixed(c.wallet.scale)}
        </p>
      )}
      <p style={styles.cardDate}>
        Joined {new Date(c.createdAt).toLocaleDateString('en-GB')}
      </p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  board: {
    display: 'flex',
    gap: 12,
    overflowX: 'auto',
    paddingBottom: 8,
    alignItems: 'flex-start',
  },
  column: {
    minWidth: 160,
    flex: '0 0 160px',
    background: '#f8fafc',
    borderRadius: 8,
    padding: '10px 8px',
    border: '1px solid #e5e7eb',
  },
  columnHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 4,
    flexWrap: 'wrap' as const,
  },
  count: {
    fontSize: '0.75rem',
    fontWeight: 700,
    background: '#e5e7eb',
    color: '#374151',
    borderRadius: 99,
    padding: '1px 7px',
  },
  cardList: { display: 'flex', flexDirection: 'column', gap: 8 },
  empty: { fontSize: '0.78rem', color: '#9ca3af', textAlign: 'center', margin: '8px 0' },
  card: {
    background: '#fff',
    borderRadius: 6,
    padding: '8px 10px',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  cardName: { margin: 0, fontWeight: 700, fontSize: '0.82rem', color: '#1a1a2e' },
  cardEmail: { margin: '2px 0', fontSize: '0.72rem', color: '#6b7280', wordBreak: 'break-all' },
  cardBalance: { margin: '2px 0', fontSize: '0.82rem', fontWeight: 600, color: '#166534' },
  cardDate: { margin: '2px 0 0', fontSize: '0.7rem', color: '#9ca3af' },
  muted: { color: '#9ca3af', fontSize: '0.9rem' },
};

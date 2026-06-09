import { useState } from 'react';
import { LifecycleBadge } from '../customer/LifecycleBadge';
import type { AdminCustomer, LifecycleStatus } from '../../api/types';
import { useAdminCustomers } from '../../hooks/useAdmin';
import { C, F, radius } from '../../styles/design';

const COLUMNS: LifecycleStatus[] = [
  'REGISTERED',
  'PENDING_VERIFICATION',
  'KYC_APPROVED',
  'KYC_REJECTED',
  'ACTIVE',
];

export function CustomerPipeline() {
  const { data: customers = [], isLoading } = useAdminCustomers();

  if (isLoading) return <p style={{ color: C.textMuted, fontSize: F.sm }}>Loading customers…</p>;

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
  const [hovered, setHovered] = useState(false);
  return (
    <div
      style={{
        ...styles.card,
        background: hovered ? '#f0f4ff' : C.surface,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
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
    flexWrap: 'wrap',
    paddingBottom: 8,
    alignItems: 'flex-start',
  },
  column: {
    minWidth: 160,
    flex: '1 1 160px',
    background: C.bg,
    borderRadius: radius.md,
    padding: '12px 10px',
    border: `1px solid ${C.border}`,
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
    fontSize: F.xs,
    fontWeight: 700,
    background: C.border,
    color: C.textSecondary,
    borderRadius: 99,
    padding: '1px 8px',
  },
  cardList: { display: 'flex', flexDirection: 'column', gap: 8 },
  empty: { fontSize: F.xs, color: C.textMuted, textAlign: 'center', margin: '8px 0' },
  card: {
    borderRadius: radius.sm,
    padding: '10px 12px',
    border: `1px solid ${C.border}`,
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
    cursor: 'default',
    transition: 'background 0.15s',
  },
  cardName: { margin: 0, fontWeight: 700, fontSize: F.sm, color: C.textPrimary },
  cardEmail: { margin: '3px 0', fontSize: '0.78rem', color: C.textSecondary, wordBreak: 'break-all' },
  cardBalance: { margin: '3px 0', fontSize: F.sm, fontWeight: 600, color: C.success },
  cardDate: { margin: '3px 0 0', fontSize: F.xs, color: C.textMuted },
};

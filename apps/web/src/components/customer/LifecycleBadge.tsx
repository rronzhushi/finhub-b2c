import type { LifecycleStatus } from '../../api/types';

const STATUS_STYLES: Record<LifecycleStatus, { bg: string; color: string; label: string }> = {
  REGISTERED: { bg: '#fef3c7', color: '#92400e', label: 'Registered' },
  PENDING_VERIFICATION: { bg: '#dbeafe', color: '#1e40af', label: 'Pending Verification' },
  KYC_APPROVED: { bg: '#d1fae5', color: '#065f46', label: 'KYC Approved' },
  KYC_REJECTED: { bg: '#fee2e2', color: '#991b1b', label: 'KYC Rejected' },
  ACTIVE: { bg: '#dcfce7', color: '#166534', label: 'Active' },
};

export function LifecycleBadge({ status }: { status: LifecycleStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 12px',
        borderRadius: 99,
        background: s.bg,
        color: s.color,
        fontSize: '0.75rem',
        fontWeight: 700,
        letterSpacing: '0.03em',
        textTransform: 'uppercase',
      }}
    >
      {s.label}
    </span>
  );
}

import { useNavigate } from 'react-router-dom';
import { LifecycleBadge } from '../components/customer/LifecycleBadge';
import { OnboardingWizard } from '../components/customer/OnboardingWizard';
import { WalletSection } from '../components/customer/WalletSection';
import { useAuth } from '../context/auth';
import { useCustomerProfile } from '../hooks/useCustomerProfile';
import { C, F, radius, shadow } from '../styles/design';

export function CustomerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const customerId = user!.customerId!;
  const { data: profile, isLoading, error } = useCustomerProfile(customerId);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <span style={styles.logo}>FinHub</span>
          <div style={styles.headerRight}>
            {profile && <LifecycleBadge status={profile.lifecycleStatus} />}
            <button style={styles.logoutBtn} onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </header>

        {/* Account title */}
        {profile && (
          <div style={styles.accountBar}>
            <p style={styles.accountName}>
              {profile.firstName} {profile.lastName}
            </p>
            <p style={styles.accountEmail}>{profile.email}</p>
          </div>
        )}

        <hr style={styles.divider} />

        {isLoading && <p style={styles.muted}>Loading your account…</p>}
        {error && <p style={styles.errorText}>{(error as Error).message}</p>}

        {profile && profile.lifecycleStatus !== 'ACTIVE' && (
          <OnboardingWizard profile={profile} customerId={customerId} />
        )}

        {profile?.lifecycleStatus === 'ACTIVE' && (
          <WalletSection customerId={customerId} />
        )}
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: C.bg,
    display: 'flex',
    justifyContent: 'center',
    padding: '32px 16px 64px',
  },
  container: {
    background: C.surface,
    borderRadius: radius.xl,
    padding: '28px 32px',
    width: '100%',
    maxWidth: 640,
    boxShadow: shadow.md,
    height: 'fit-content',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  logo: {
    fontSize: F['2xl'],
    fontWeight: 800,
    color: C.primary,
    letterSpacing: '-0.02em',
  },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
  logoutBtn: {
    padding: '6px 14px',
    borderRadius: 99,
    border: `1px solid ${C.border}`,
    background: 'transparent',
    cursor: 'pointer',
    fontSize: F.sm,
    color: C.textSecondary,
    fontWeight: 500,
  },
  accountBar: { marginTop: 16 },
  accountName: { margin: 0, fontSize: F.lg, fontWeight: 700, color: C.textPrimary },
  accountEmail: { margin: '2px 0 0', fontSize: F.sm, color: C.textSecondary },
  divider: { border: 'none', borderTop: `1px solid ${C.border}`, margin: '20px 0' },
  muted: { color: C.textMuted, fontSize: F.sm },
  errorText: { color: C.error, fontSize: F.sm },
};

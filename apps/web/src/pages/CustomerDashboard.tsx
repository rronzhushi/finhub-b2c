import { useNavigate } from 'react-router-dom';
import { LifecycleBadge } from '../components/customer/LifecycleBadge';
import { OnboardingWizard } from '../components/customer/OnboardingWizard';
import { WalletSection } from '../components/customer/WalletSection';
import { useAuth } from '../context/auth';
import { useCustomerProfile } from '../hooks/useCustomerProfile';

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
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h1 style={styles.title}>FinHub</h1>
            {profile && <LifecycleBadge status={profile.lifecycleStatus} />}
          </div>
          <button style={styles.logout} onClick={handleLogout}>
            Logout
          </button>
        </div>

        {profile && (
          <p style={styles.greeting}>
            Welcome, {profile.firstName} {profile.lastName}
          </p>
        )}

        <hr style={styles.divider} />

        {isLoading && <p style={styles.muted}>Loading your account…</p>}

        {error && (
          <p style={{ color: '#dc2626', fontSize: '0.9rem' }}>
            {(error as Error).message}
          </p>
        )}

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
    background: '#f5f6fa',
    display: 'flex',
    justifyContent: 'center',
    padding: '32px 16px',
  },
  container: {
    background: '#fff',
    borderRadius: 12,
    padding: '2rem',
    width: '100%',
    maxWidth: 560,
    boxShadow: '0 2px 16px rgba(0,0,0,0.08)',
    height: 'fit-content',
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexWrap: 'wrap' as const,
    gap: 8,
  },
  title: { margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#1a1a2e' },
  logout: {
    padding: '0.4rem 0.9rem',
    borderRadius: 8,
    border: '1px solid #ddd',
    background: '#fff',
    cursor: 'pointer',
    fontSize: '0.85rem',
    color: '#555',
  },
  greeting: { margin: '8px 0 0', fontSize: '0.9rem', color: '#555' },
  divider: { border: 'none', borderTop: '1px solid #f0f0f0', margin: '1.25rem 0' },
  muted: { color: '#9ca3af', fontSize: '0.9rem' },
};

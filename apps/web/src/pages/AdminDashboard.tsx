import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CustomerPipeline } from '../components/admin/CustomerPipeline';
import { KycQueue } from '../components/admin/KycQueue';
import { TransactionsTable } from '../components/admin/TransactionsTable';
import { WalletsTable } from '../components/admin/WalletsTable';
import { useAuth } from '../context/auth';
import { C, F, radius, shadow } from '../styles/design';

type Tab = 'pipeline' | 'kyc' | 'wallets' | 'transactions';

const TABS: { id: Tab; label: string }[] = [
  { id: 'pipeline', label: 'Customer Pipeline' },
  { id: 'kyc', label: 'KYC Queue' },
  { id: 'wallets', label: 'Wallets' },
  { id: 'transactions', label: 'Transactions' },
];

export function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('pipeline');

  function handleLogout() {
    logout();
    navigate('/admin/login');
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={styles.logo}>FinHub</span>
            <span style={styles.adminChip}>Admin</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={styles.emailChip}>{user?.email}</span>
            <button style={styles.logoutBtn} onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={styles.tabBar}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              style={{
                ...styles.tab,
                ...(activeTab === tab.id ? styles.tabActive : {}),
              }}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div>
          {activeTab === 'pipeline' && <CustomerPipeline />}
          {activeTab === 'kyc' && <KycQueue />}
          {activeTab === 'wallets' && <WalletsTable />}
          {activeTab === 'transactions' && <TransactionsTable />}
        </div>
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
    padding: '28px 28px 32px',
    width: '100%',
    maxWidth: 1000,
    boxShadow: shadow.md,
    height: 'fit-content',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap' as const,
    gap: 8,
    marginBottom: 24,
  },
  logo: {
    fontSize: F['2xl'],
    fontWeight: 800,
    color: C.purple,
    letterSpacing: '-0.02em',
  },
  adminChip: {
    padding: '3px 10px',
    borderRadius: 99,
    background: C.purpleLight,
    color: C.purple,
    fontSize: F.xs,
    fontWeight: 700,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
  },
  emailChip: {
    padding: '5px 12px',
    borderRadius: 99,
    background: C.bg,
    border: `1px solid ${C.border}`,
    fontSize: F.sm,
    color: C.textSecondary,
    fontWeight: 500,
  },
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
  tabBar: {
    display: 'flex',
    gap: 2,
    borderBottom: `2px solid ${C.border}`,
    marginBottom: 24,
  },
  tab: {
    padding: '0.65rem 1.25rem',
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    fontSize: F.sm,
    fontWeight: 600,
    color: C.textSecondary,
    borderBottom: '2px solid transparent',
    marginBottom: -2,
    borderRadius: '6px 6px 0 0',
    transition: 'color 0.15s',
    whiteSpace: 'nowrap',
  },
  tabActive: {
    color: C.purple,
    borderBottom: `2px solid ${C.purple}`,
    background: C.purpleLight,
  },
};

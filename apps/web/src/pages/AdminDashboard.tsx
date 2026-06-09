import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CustomerPipeline } from '../components/admin/CustomerPipeline';
import { KycQueue } from '../components/admin/KycQueue';
import { TransactionsTable } from '../components/admin/TransactionsTable';
import { WalletsTable } from '../components/admin/WalletsTable';
import { useAuth } from '../context/auth';

type Tab = 'pipeline' | 'kyc' | 'wallets' | 'transactions';

const TABS: { id: Tab; label: string }[] = [
  { id: 'pipeline', label: 'Pipeline' },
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
            <h1 style={styles.title}>FinHub</h1>
            <span style={styles.badge}>ADMIN</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={styles.email}>{user?.email}</span>
            <button style={styles.logout} onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={styles.tabs}>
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
        <div style={styles.content}>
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
    background: '#f0f4ff',
    display: 'flex',
    justifyContent: 'center',
    padding: '32px 16px',
  },
  container: {
    background: '#fff',
    borderRadius: 12,
    padding: '1.5rem',
    width: '100%',
    maxWidth: 960,
    boxShadow: '0 2px 16px rgba(0,0,0,0.08)',
    height: 'fit-content',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap' as const,
    gap: 8,
    marginBottom: 20,
  },
  title: { margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#1a1a2e' },
  badge: {
    padding: '3px 10px',
    borderRadius: 99,
    background: '#ede9fe',
    color: '#6d28d9',
    fontSize: '0.72rem',
    fontWeight: 700,
    letterSpacing: '0.04em',
  },
  email: { fontSize: '0.82rem', color: '#6b7280' },
  logout: {
    padding: '0.4rem 0.9rem',
    borderRadius: 8,
    border: '1px solid #ddd',
    background: '#fff',
    cursor: 'pointer',
    fontSize: '0.85rem',
    color: '#555',
  },
  tabs: {
    display: 'flex',
    gap: 4,
    borderBottom: '2px solid #e5e7eb',
    marginBottom: 20,
  },
  tab: {
    padding: '0.55rem 1rem',
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    fontSize: '0.88rem',
    fontWeight: 600,
    color: '#6b7280',
    borderBottom: '2px solid transparent',
    marginBottom: -2,
    borderRadius: '6px 6px 0 0',
    transition: 'color 0.15s',
  },
  tabActive: {
    color: '#1d4ed8',
    borderBottom: '2px solid #1d4ed8',
    background: '#eff6ff',
  },
  content: { minHeight: 200 },
};

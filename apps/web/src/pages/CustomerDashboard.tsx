import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth';

export function CustomerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>FinHub</h1>
            <span style={styles.badge}>CUSTOMER</span>
          </div>
          <button style={styles.logout} onClick={handleLogout}>Logout</button>
        </div>
        <hr style={styles.divider} />
        <p style={styles.row}><strong>Email:</strong> {user?.email}</p>
        <p style={styles.row}><strong>Customer ID:</strong> {user?.customerId ?? '—'}</p>
        <p style={styles.row}><strong>User ID:</strong> {user?.userId ?? '—'}</p>
        <p style={styles.note}>Dashboard content coming in Phase 8.</p>
      </div>
    </main>
  );
}

const styles = {
  page: { minHeight: '100vh', background: '#f5f6fa', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  card: { background: '#fff', borderRadius: 12, padding: '2rem', width: '100%', maxWidth: 480, boxShadow: '0 2px 16px rgba(0,0,0,0.08)' },
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { margin: 0, fontSize: '1.4rem', fontWeight: 700, color: '#1a1a2e' },
  badge: { display: 'inline-block', marginTop: 6, padding: '2px 10px', borderRadius: 99, background: '#dbeafe', color: '#1d4ed8', fontSize: '0.75rem', fontWeight: 700 },
  logout: { padding: '0.4rem 0.9rem', borderRadius: 8, border: '1px solid #ddd', background: '#fff', cursor: 'pointer', fontSize: '0.85rem' },
  divider: { border: 'none', borderTop: '1px solid #f0f0f0', margin: '1.25rem 0' },
  row: { margin: '0.5rem 0', fontSize: '0.9rem', color: '#333' },
  note: { marginTop: '1.5rem', padding: '0.75rem 1rem', background: '#f9fafb', borderRadius: 8, fontSize: '0.85rem', color: '#888' },
};

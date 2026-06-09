import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/auth';

export function AdminLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tenantId, setTenantId] = useState('finhub');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch<{ accessToken: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, tenantId }),
      });
      login(data.accessToken);
      navigate('/admin/dashboard');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>FinHub</h1>
        <p style={styles.subtitle}>Admin login</p>
        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>Email
            <input
              style={styles.input}
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@finhub.dev"
              required
              autoFocus
            />
          </label>
          <label style={styles.label}>Password
            <input
              style={styles.input}
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Admin1234!"
              required
            />
          </label>
          <label style={styles.label}>Tenant ID
            <input
              style={styles.input}
              type="text"
              value={tenantId}
              onChange={e => setTenantId(e.target.value)}
              required
            />
          </label>
          {error && <p style={styles.error}>{error}</p>}
          <button style={styles.button} type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p style={styles.link}>
          Customer? <a href="/login">Customer login →</a>
        </p>
      </div>
    </main>
  );
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4ff' },
  card: { background: '#fff', borderRadius: 12, padding: '2.5rem 2rem', width: '100%', maxWidth: 380, boxShadow: '0 2px 16px rgba(0,0,0,0.08)' },
  title: { margin: 0, fontSize: '1.6rem', fontWeight: 700, color: '#1a1a2e' },
  subtitle: { margin: '0.25rem 0 1.5rem', color: '#666', fontSize: '0.9rem' },
  form: { display: 'flex', flexDirection: 'column' as const, gap: '1rem' },
  label: { display: 'flex', flexDirection: 'column' as const, gap: '0.35rem', fontSize: '0.85rem', fontWeight: 600, color: '#444' },
  input: { padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid #ddd', fontSize: '0.95rem', outline: 'none' },
  error: { margin: 0, color: '#c0392b', fontSize: '0.85rem', background: '#fdf0f0', padding: '0.5rem 0.75rem', borderRadius: 6 },
  button: { marginTop: '0.5rem', padding: '0.7rem', borderRadius: 8, border: 'none', background: '#7c3aed', color: '#fff', fontWeight: 600, fontSize: '0.95rem', cursor: 'pointer' },
  link: { marginTop: '1.25rem', textAlign: 'center' as const, fontSize: '0.85rem', color: '#888' },
};

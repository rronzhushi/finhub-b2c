import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/auth';
import { C, F, btn, input, radius, shadow } from '../styles/design';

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
        <div style={styles.logoRow}>
          <span style={styles.logo}>FinHub</span>
          <span style={styles.adminChip}>Admin</span>
        </div>
        <h2 style={styles.heading}>Admin sign in</h2>
        <p style={styles.sub}>Internal access only.</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email address</label>
            <input
              style={input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@finhub.dev"
              required
              autoFocus
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              style={input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>
              Tenant ID{' '}
              <span style={{ fontWeight: 400, color: C.textMuted }}>(pre-filled)</span>
            </label>
            <input
              style={{ ...input, background: '#f9fafb', color: C.textSecondary }}
              type="text"
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
              required
            />
          </div>

          {error && (
            <div style={styles.errorBox}>
              <span style={styles.errorText}>{error}</span>
            </div>
          )}

          <button
            style={{ ...btn, background: loading ? '#c4b5fd' : C.purple, color: '#fff', marginTop: 4 }}
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing in…' : 'Sign in as admin'}
          </button>
        </form>

        <p style={styles.footer}>
          Customer?{' '}
          <a href="/login" style={styles.link}>
            Go to customer login →
          </a>
        </p>
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: C.bg,
    padding: 16,
  },
  card: {
    background: C.surface,
    borderRadius: radius.xl,
    padding: '40px 40px 32px',
    width: '100%',
    maxWidth: 420,
    boxShadow: shadow.md,
  },
  logoRow: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 },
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
  heading: {
    margin: '0 0 6px',
    fontSize: F.xl,
    fontWeight: 700,
    color: C.textPrimary,
  },
  sub: {
    margin: '0 0 28px',
    fontSize: F.sm,
    color: C.textSecondary,
  },
  form: { display: 'flex', flexDirection: 'column', gap: 16 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: F.sm, fontWeight: 600, color: C.textPrimary },
  errorBox: {
    padding: '12px 14px',
    background: C.errorLight,
    border: `1px solid #fca5a5`,
    borderRadius: radius.md,
  },
  errorText: { fontSize: F.sm, color: C.error },
  footer: {
    marginTop: 24,
    textAlign: 'center',
    fontSize: F.sm,
    color: C.textMuted,
  },
  link: { color: C.purple, textDecoration: 'none', fontWeight: 600 },
};

import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/auth';
import { C, F, btn, input, radius, shadow } from '../styles/design';

export function CustomerLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch<{ token: string }>('/customer/individual/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      login(data.token);
      navigate('/dashboard');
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
        </div>
        <h2 style={styles.heading}>Sign in to your account</h2>
        <p style={styles.sub}>Welcome back — enter your credentials below.</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email address</label>
            <input
              style={input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane.doe@example.test"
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

          {error && (
            <div style={styles.errorBox}>
              <span style={styles.errorText}>{error}</span>
            </div>
          )}

          <button
            style={{ ...btn, background: loading ? '#93c5fd' : C.primary, color: '#fff', marginTop: 4 }}
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p style={styles.footer}>
          Don't have an account?{' '}
          <a href="/register" style={styles.link}>
            Create one →
          </a>
        </p>
        <p style={{ ...styles.footer, marginTop: 8 }}>
          Admin?{' '}
          <a href="/admin/login" style={{ ...styles.link, color: C.textMuted }}>
            Go to admin login →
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
  logoRow: { marginBottom: 28 },
  logo: {
    fontSize: F['2xl'],
    fontWeight: 800,
    color: C.primary,
    letterSpacing: '-0.02em',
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
  link: { color: C.primary, textDecoration: 'none', fontWeight: 600 },
};

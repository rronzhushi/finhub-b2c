import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/auth';
import { C, F, btn, input, radius, shadow } from '../styles/design';

export function CustomerRegister() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    dateOfBirth: '',
    nationality: '',
    phone: '',
    gender: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      await apiFetch('/customer/individual/registration', {
        method: 'POST',
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          firstName: form.firstName,
          lastName: form.lastName,
          dateOfBirth: form.dateOfBirth,
          nationality: form.nationality || 'N/A',
          categoryId: 'individual',
          phone: form.phone || undefined,
          gender: form.gender || undefined,
        }),
      });

      // Auto-login after registration
      const { token } = await apiFetch<{ token: string }>('/customer/individual/login', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, password: form.password }),
      });

      login(token);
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
        <h2 style={styles.heading}>Create your account</h2>
        <p style={styles.sub}>Open your FinHub account in minutes.</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          {/* Name row */}
          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>First name</label>
              <input
                style={input}
                placeholder="Jane"
                value={form.firstName}
                onChange={set('firstName')}
                required
                autoFocus
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Last name</label>
              <input
                style={input}
                placeholder="Doe"
                value={form.lastName}
                onChange={set('lastName')}
                required
              />
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Email address</label>
            <input
              style={input}
              type="email"
              placeholder="jane@example.com"
              value={form.email}
              onChange={set('email')}
              required
            />
          </div>

          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>Password</label>
              <input
                style={input}
                type="password"
                placeholder="Min. 8 characters"
                value={form.password}
                onChange={set('password')}
                required
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>Confirm password</label>
              <input
                style={input}
                type="password"
                placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={set('confirmPassword')}
                required
              />
            </div>
          </div>

          <div style={styles.divider} />

          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>Date of birth</label>
              <input
                style={input}
                type="date"
                value={form.dateOfBirth}
                onChange={set('dateOfBirth')}
                required
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>
                Nationality{' '}
                <span style={{ fontWeight: 400, color: C.textMuted }}>(optional)</span>
              </label>
              <input
                style={input}
                placeholder="e.g. GB, DE, FR"
                value={form.nationality}
                onChange={set('nationality')}
              />
            </div>
          </div>

          <div style={styles.row}>
            <div style={styles.field}>
              <label style={styles.label}>
                Phone{' '}
                <span style={{ fontWeight: 400, color: C.textMuted }}>(optional)</span>
              </label>
              <input
                style={input}
                type="tel"
                placeholder="+44 7700 000000"
                value={form.phone}
                onChange={set('phone')}
              />
            </div>
            <div style={styles.field}>
              <label style={styles.label}>
                Gender{' '}
                <span style={{ fontWeight: 400, color: C.textMuted }}>(optional)</span>
              </label>
              <select style={input} value={form.gender} onChange={set('gender')}>
                <option value="">— Select —</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="Other">Other / Prefer not to say</option>
              </select>
            </div>
          </div>

          {error && (
            <div style={styles.errorBox}>
              <span style={styles.errorText}>{error}</span>
            </div>
          )}

          <button
            style={{
              ...btn,
              background: loading ? '#93c5fd' : C.primary,
              color: '#fff',
              marginTop: 4,
            }}
            type="submit"
            disabled={loading}
          >
            {loading ? 'Creating account…' : 'Create account →'}
          </button>
        </form>

        <p style={styles.footer}>
          Already have an account?{' '}
          <a href="/login" style={styles.link}>
            Sign in →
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
    padding: '32px 16px',
  },
  card: {
    background: C.surface,
    borderRadius: radius.xl,
    padding: '40px 40px 32px',
    width: '100%',
    maxWidth: 560,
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
  row: { display: 'flex', gap: 12 },
  field: { display: 'flex', flexDirection: 'column', gap: 6, flex: 1 },
  label: { fontSize: F.sm, fontWeight: 600, color: C.textPrimary },
  divider: {
    borderTop: `1px solid ${C.border}`,
    margin: '4px 0',
  },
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

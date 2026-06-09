export const C = {
  bg: '#f7f8fa',
  surface: '#ffffff',
  border: '#e8eaed',
  borderStrong: '#d1d5db',
  primary: '#1d4ed8',
  primaryLight: '#eff6ff',
  success: '#16a34a',
  successLight: '#f0fdf4',
  error: '#dc2626',
  errorLight: '#fef2f2',
  warning: '#d97706',
  warningLight: '#fffbeb',
  textPrimary: '#111827',
  textSecondary: '#4b5563',
  textMuted: '#9ca3af',
  purple: '#7c3aed',
  purpleLight: '#ede9fe',
};

export const F = {
  xs: '0.75rem',
  sm: '0.875rem',
  base: '1rem',
  lg: '1.125rem',
  xl: '1.25rem',
  '2xl': '1.5rem',
  '3xl': '2.25rem',
};

export const radius = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const shadow = {
  sm: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
  md: '0 4px 12px rgba(0,0,0,0.08)',
  lg: '0 8px 24px rgba(0,0,0,0.10)',
};

export const input: React.CSSProperties = {
  display: 'block',
  width: '100%',
  height: 48,
  padding: '0 14px',
  borderRadius: radius.md,
  border: `1.5px solid ${C.border}`,
  fontSize: F.base,
  color: C.textPrimary,
  background: C.surface,
  boxSizing: 'border-box',
  outline: 'none',
  transition: 'border-color 0.15s',
};

export const btn: React.CSSProperties = {
  display: 'block',
  width: '100%',
  height: 48,
  padding: '0 20px',
  borderRadius: radius.md,
  border: 'none',
  fontSize: F.base,
  fontWeight: 600,
  cursor: 'pointer',
  transition: 'background 0.15s',
};

import { useQuery } from '@tanstack/react-query';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3333';

type Health = { status: string; timestamp: string };

async function fetchHealth(): Promise<Health> {
  const res = await fetch(`${API_URL}/health`);
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  return res.json();
}

export function App() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
  });

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: 520,
        margin: '4rem auto',
        padding: '0 1rem',
      }}
    >
      <h1>FinHub B2C</h1>
      <p>Phase 0 — frontend ↔ backend health check.</p>

      <section
        style={{
          border: '1px solid #ddd',
          borderRadius: 8,
          padding: '1rem 1.25rem',
          marginTop: '1rem',
        }}
      >
        <strong>API health</strong>
        <div style={{ marginTop: '0.5rem' }}>
          {isLoading && <span>Checking…</span>}
          {isError && (
            <span style={{ color: '#c0392b' }}>
              Error: {(error as Error).message}
            </span>
          )}
          {data && (
            <span style={{ color: '#27ae60' }}>
              {data.status} — {new Date(data.timestamp).toLocaleTimeString()}
            </span>
          )}
        </div>
      </section>
    </main>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthApi } from '@allah-com/api-client';
import { apiClient } from '../../../src/lib/api-client';

export default function OnboardingPage() {
  const router = useRouter();
  const { useBootstrap } = useAuthApi(apiClient);
  const bootstrap = useBootstrap();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch('/v1/bootstrap/status')
      .then((response) => response.json())
      .then((data: { bootstrapNeeded?: boolean }) => {
        if (data.bootstrapNeeded === false) router.replace('/id/auth/login');
      })
      .catch(() => {
        // Keep the form usable if the status check is temporarily unavailable.
      })
      .finally(() => setChecking(false));
  }, [router]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (password !== passwordConfirm) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    bootstrap.mutate(
      { email, password, passwordConfirm },
      {
        onSuccess: () => {
          setSuccess(true);
          setTimeout(() => router.push('/id/'), 1200);
        },
        onError: (err) => setError(err instanceof Error ? err.message : 'Bootstrap failed'),
      },
    );
  };

  if (checking) return <p style={{ margin: '4rem auto', textAlign: 'center' }}>Checking setup…</p>;

  return (
    <section style={{ maxWidth: 400, margin: '4rem auto', padding: '2rem', fontFamily: 'system-ui' }}>
      <h1 style={{ marginBottom: '0.5rem' }}>Welcome to mw-web</h1>
      <p style={{ color: '#666', marginBottom: '2rem' }}>
        Create the first administrator account to get started.
      </p>

      {success && (
        <div style={{ background: '#d4edda', color: '#155724', padding: '1rem', borderRadius: 4, marginBottom: '1rem' }}>
          Administrator created successfully! Redirecting…
        </div>
      )}

      {!success && (
        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{ background: '#f8d7da', color: '#721c24', padding: '1rem', borderRadius: 4, marginBottom: '1rem' }}>
              {error}
            </div>
          )}

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 500 }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: 4, boxSizing: 'border-box' }}
              disabled={bootstrap.isPending}
            />
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 500 }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
              minLength={8}
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: 4, boxSizing: 'border-box' }}
              disabled={bootstrap.isPending}
            />
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 500 }}>Confirm Password</label>
            <input
              type="password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              required
              autoComplete="new-password"
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #ccc', borderRadius: 4, boxSizing: 'border-box' }}
              disabled={bootstrap.isPending}
            />
          </div>

          <button
            type="submit"
            disabled={bootstrap.isPending}
            style={{
              width: '100%',
              padding: '0.75rem',
              background: '#0066cc',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              fontSize: '1rem',
              cursor: bootstrap.isPending ? 'not-allowed' : 'pointer',
              opacity: bootstrap.isPending ? 0.7 : 1,
            }}
          >
            {bootstrap.isPending ? 'Creating admin…' : 'Create Administrator'}
          </button>
        </form>
      )}
    </section>
  );
}

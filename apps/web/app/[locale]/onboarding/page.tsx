'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthApi } from '@allah-com/api-client';
import { Alert, Button, Field, Input } from '@moonwitness/ui';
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

  if (checking) return <p role="status" style={{ margin: '4rem auto', textAlign: 'center' }}>Checking setup…</p>;

  return (
    <section style={{ maxWidth: 400, margin: '4rem auto', padding: '2rem' }}>
      <h1 style={{ marginBottom: '0.5rem' }}>Welcome to mw-web</h1>
      <p style={{ color: 'var(--mw-muted-foreground, #666)', marginBottom: '2rem' }}>
        Create the first administrator account to get started.
      </p>

      {success && (
        <Alert variant="success" role="status">
          Administrator created successfully! Redirecting…
        </Alert>
      )}

      {!success && (
        <form onSubmit={handleSubmit}>
          {error && (
            <Alert variant="destructive" role="alert">
              {error}
            </Alert>
          )}

          <div style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
            <Field htmlFor="onboarding-email" label="Email" required>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                disabled={bootstrap.isPending}
              />
            </Field>

            <Field
              htmlFor="onboarding-password"
              label="Password"
              required
              description="Must be at least 8 characters."
            >
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
                minLength={8}
                disabled={bootstrap.isPending}
              />
            </Field>

            <Field htmlFor="onboarding-password-confirm" label="Confirm Password" required>
              <Input
                type="password"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                required
                autoComplete="new-password"
                disabled={bootstrap.isPending}
              />
            </Field>

            <Button
              type="submit"
              disabled={bootstrap.isPending}
              loading={bootstrap.isPending}
              style={{ width: '100%' }}
            >
              {bootstrap.isPending ? 'Creating admin…' : 'Create Administrator'}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

'use client';

import { useAuthApi } from '@allah-com/api-client';
import { Alert, Button, Field, Input } from '@moonwitness/ui';
import { apiClient } from '../../../../src/lib/api-client';
import { useState } from 'react';

export default function LoginPage() {
  const { useLogin } = useAuthApi(apiClient);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useLogin();

  return (
    <section>
      <h1>Sign in</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          login.mutate({ email, password });
        }}
      >
        <div style={{ display: 'grid', gap: '1rem' }}>
          <Field htmlFor="login-email" label="Email" required>
            <Input
              id="login-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
            />
          </Field>
          <Field htmlFor="login-password" label="Password" required>
            <Input
              id="login-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
            />
          </Field>
          <Button type="submit" disabled={login.isPending} loading={login.isPending}>
            {login.isPending ? 'Signing in…' : 'Sign in'}
          </Button>
          {login.isError && (
            <Alert variant="destructive" role="alert">
              Sign in failed.
            </Alert>
          )}
        </div>
      </form>
    </section>
  );
}

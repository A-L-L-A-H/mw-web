'use client';

import { useAuthApi } from '@allah-com/api-client';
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
        <label>
          Email
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <button type="submit" disabled={login.isPending}>
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </button>
        {login.isError && <p role="alert">Sign in failed.</p>}
      </form>
    </section>
  );
}

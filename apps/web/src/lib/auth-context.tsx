'use client';

import { useAuthApi } from '@allah-com/api-client';
import { apiClient } from './api-client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

export interface AuthState {
  readonly userId?: string;
  readonly roles: readonly string[];
  readonly isLoading: boolean;
  readonly isAuthenticated: boolean;
  readonly signOut: () => void;
  readonly refresh: () => void;
}

export const AuthContext = createContext<AuthState>({
  roles: [],
  isLoading: false,
  isAuthenticated: false,
  signOut: () => undefined,
  refresh: () => undefined,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const { useMe, useLogout, useRefreshSession } = useAuthApi(apiClient);
  const me = useMe();
  const logout = useLogout();
  const refreshSession = useRefreshSession();

  const value = useMemo<AuthState>(() => {
    const userId = me.data?.userId;
    return {
      ...(userId !== undefined ? { userId } : {}),
      roles: me.data?.roles ?? [],
      isLoading: me.isLoading,
      isAuthenticated: userId !== undefined,
      signOut: () => {
        logout.mutate();
      },
      refresh: () => {
        refreshSession.mutate();
      },
    };
  }, [me.data?.userId, me.data?.roles, me.isLoading, logout, refreshSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

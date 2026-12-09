import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createApiClient, queryKeys } from '../client';
import type { SignupRequest, LoginRequest, RefreshRequest, AuthResponse, MeResponse } from '../types';

export function useAuthApi(client: ReturnType<typeof createApiClient>) {
  const queryClient = useQueryClient();

  // Get current session
  const useMe = () => {
    return useQuery({
      queryKey: queryKeys.auth.me,
      queryFn: () => client.get<MeResponse>('/v1/auth/me'),
      staleTime: 60_000,
      retry: false,
    });
  };

  // Signup
  const useSignup = () => {
    return useMutation({
      mutationFn: (data: SignupRequest) => client.post<AuthResponse>('/v1/auth/signup', data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
      },
    });
  };

  // Login
  const useLogin = () => {
    return useMutation({
      mutationFn: (data: LoginRequest) => client.post<AuthResponse>('/v1/auth/login', data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
      },
    });
  };

  // Logout
  const useLogout = () => {
    return useMutation({
      mutationFn: () => client.post('/v1/auth/logout'),
      onSuccess: () => {
        queryClient.setQueryData(queryKeys.auth.me, null);
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
      },
    });
  };

  // First-run administrator onboarding
  const useBootstrap = () => {
    return useMutation({
      mutationFn: (data: { email: string; password: string; passwordConfirm: string }) =>
        client.post<AuthResponse>('/v1/bootstrap', data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
      },
    });
  };

  // Refresh session
  const useRefreshSession = () => {
    return useMutation({
      mutationFn: (data?: RefreshRequest) => client.post<AuthResponse>('/v1/auth/refresh', data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
      },
    });
  };

  return {
    useMe,
    useSignup,
    useLogin,
    useBootstrap,
    useLogout,
    useRefreshSession,
  };
}
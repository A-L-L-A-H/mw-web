import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createApiClient, queryKeys } from '../client';
import type { ResearchCreate, ResearchUpdate, ResearchListQuery, ResearchResponse, ResearchPage } from '../types';

export function useResearchApi(client: ReturnType<typeof createApiClient>) {
  const queryClient = useQueryClient();

  // List research items
  const useResearch = (params: Partial<ResearchListQuery> = {}) => {
    return useQuery({
      queryKey: queryKeys.research.list(params),
      queryFn: () => client.get<ResearchPage>('/v1/research', { params }),
      staleTime: 30_000,
    });
  };

  // Get single research item
  const useResearchItem = (publicId: string, enabled = true) => {
    return useQuery({
      queryKey: queryKeys.research.detail(publicId),
      queryFn: () => client.get<ResearchResponse>(`/v1/research/${publicId}`),
      enabled: enabled && !!publicId,
      staleTime: 30_000,
    });
  };

  // Create research item
  const useCreateResearch = () => {
    return useMutation({
      mutationFn: (data: ResearchCreate) => client.post<ResearchResponse>('/v1/research', data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.research.lists() });
      },
    });
  };

  // Update research item
  const useUpdateResearch = () => {
    return useMutation({
      mutationFn: ({ publicId, data }: { publicId: string; data: ResearchUpdate }) =>
        client.patch<ResearchResponse>(`/v1/research/${publicId}`, data),
      onSuccess: (_, { publicId }) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.research.lists() });
        queryClient.invalidateQueries({ queryKey: queryKeys.research.detail(publicId) });
      },
    });
  };

  // Delete research item
  const useDeleteResearch = () => {
    return useMutation({
      mutationFn: (publicId: string) => client.delete(`/v1/research/${publicId}`),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.research.lists() });
      },
    });
  };

  return {
    useResearch,
    useResearchItem,
    useCreateResearch,
    useUpdateResearch,
    useDeleteResearch,
  };
}
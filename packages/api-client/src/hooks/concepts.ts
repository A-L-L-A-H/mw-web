import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createApiClient, queryKeys } from '../client';
import type { ConceptCreate, ConceptUpdate, ConceptListQuery, ConceptResponse, ConceptPage } from '../types';

export function useConceptsApi(client: ReturnType<typeof createApiClient>) {
  const queryClient = useQueryClient();

  // List concepts
  const useConcepts = (params: Partial<ConceptListQuery> = {}) => {
    return useQuery({
      queryKey: queryKeys.concepts.list(params),
      queryFn: () => client.get<ConceptPage>('/v1/concepts', { params }),
      staleTime: 30_000,
    });
  };

  // Get single concept
  const useConcept = (publicId: string, enabled = true) => {
    return useQuery({
      queryKey: queryKeys.concepts.detail(publicId),
      queryFn: () => client.get<ConceptResponse>(`/v1/concepts/${publicId}`),
      enabled: enabled && !!publicId,
      staleTime: 30_000,
    });
  };

  // Create concept
  const useCreateConcept = () => {
    return useMutation({
      mutationFn: (data: ConceptCreate) => client.post<ConceptResponse>('/v1/concepts', data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.concepts.lists() });
      },
    });
  };

  // Update concept
  const useUpdateConcept = () => {
    return useMutation({
      mutationFn: ({ publicId, data }: { publicId: string; data: ConceptUpdate }) =>
        client.patch<ConceptResponse>(`/v1/concepts/${publicId}`, data),
      onSuccess: (_, { publicId }) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.concepts.lists() });
        queryClient.invalidateQueries({ queryKey: queryKeys.concepts.detail(publicId) });
      },
    });
  };

  // Delete concept
  const useDeleteConcept = () => {
    return useMutation({
      mutationFn: (publicId: string) => client.delete(`/v1/concepts/${publicId}`),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.concepts.lists() });
      },
    });
  };

  return {
    useConcepts,
    useConcept,
    useCreateConcept,
    useUpdateConcept,
    useDeleteConcept,
  };
}
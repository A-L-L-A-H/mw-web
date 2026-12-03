import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createApiClient, queryKeys } from '../client';
import type { OntologyCreate, OntologyUpdate, OntologyListQuery, OntologyResponse, OntologyPage, GraphResponse, GraphQuery } from '../types';

export function useOntologiesApi(client: ReturnType<typeof createApiClient>) {
  const queryClient = useQueryClient();

  // List ontologies
  const useOntologies = (params: Partial<OntologyListQuery> = {}) => {
    return useQuery({
      queryKey: queryKeys.ontologies.list(params),
      queryFn: () => client.get<OntologyPage>('/v1/ontologies', { params }),
      staleTime: 30_000,
    });
  };

  // Get single ontology
  const useOntology = (publicId: string, enabled = true) => {
    return useQuery({
      queryKey: queryKeys.ontologies.detail(publicId),
      queryFn: () => client.get<OntologyResponse>(`/v1/ontologies/${publicId}`),
      enabled: enabled && !!publicId,
      staleTime: 30_000,
    });
  };

  // Get ontology graph
  const useOntologyGraph = (publicId: string, depth = 2, enabled = true) => {
    return useQuery({
      queryKey: queryKeys.ontologies.graph(publicId, depth),
      queryFn: () => client.get<GraphResponse>(`/v1/ontologies/${publicId}/graph`, { params: { depth } }),
      enabled: enabled && !!publicId,
      staleTime: 60_000,
    });
  };

  // Create ontology
  const useCreateOntology = () => {
    return useMutation({
      mutationFn: (data: OntologyCreate) => client.post<OntologyResponse>('/v1/ontologies', data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.ontologies.lists() });
      },
    });
  };

  // Update ontology
  const useUpdateOntology = () => {
    return useMutation({
      mutationFn: ({ publicId, data }: { publicId: string; data: OntologyUpdate }) =>
        client.patch<OntologyResponse>(`/v1/ontologies/${publicId}`, data),
      onSuccess: (_, { publicId }) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.ontologies.lists() });
        queryClient.invalidateQueries({ queryKey: queryKeys.ontologies.detail(publicId) });
      },
    });
  };

  // Delete ontology
  const useDeleteOntology = () => {
    return useMutation({
      mutationFn: (publicId: string) => client.delete(`/v1/ontologies/${publicId}`),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.ontologies.lists() });
      },
    });
  };

  return {
    useOntologies,
    useOntology,
    useOntologyGraph,
    useCreateOntology,
    useUpdateOntology,
    useDeleteOntology,
  };
}
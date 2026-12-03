import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createApiClient, queryKeys } from '../client';
import type {
  DocumentCreate,
  DocumentUpdate,
  DocumentListQuery,
  DocumentResponse,
  DocumentPage,
  WorkflowActionRequest,
  ScheduleRequest,
  RollbackRequest,
  DocumentRevision,
  DocumentRevisionCreate,
} from '../types';

export function useDocumentsApi(client: ReturnType<typeof createApiClient>) {
  const queryClient = useQueryClient();

  // List documents
  const useDocuments = (params: Partial<DocumentListQuery> = {}) => {
    return useQuery({
      queryKey: queryKeys.documents.list(params),
      queryFn: () => client.get<DocumentPage>('/v1/documents', { params }),
      staleTime: 30_000,
    });
  };

  // Get single document
  const useDocument = (publicId: string, enabled = true) => {
    return useQuery({
      queryKey: queryKeys.documents.detail(publicId),
      queryFn: () => client.get<DocumentResponse>(`/v1/documents/${publicId}`),
      enabled: enabled && !!publicId,
      staleTime: 30_000,
    });
  };

  // Create document
  const useCreateDocument = () => {
    return useMutation({
      mutationFn: (data: DocumentCreate) => client.post<DocumentResponse>('/v1/documents', data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.lists() });
      },
    });
  };

  // Update document
  const useUpdateDocument = () => {
    return useMutation({
      mutationFn: ({ publicId, data }: { publicId: string; data: DocumentUpdate }) =>
        client.patch<DocumentResponse>(`/v1/documents/${publicId}`, data),
      onSuccess: (_, { publicId }) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.lists() });
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.detail(publicId) });
      },
    });
  };

  // Delete document
  const useDeleteDocument = () => {
    return useMutation({
      mutationFn: (publicId: string) => client.delete(`/v1/documents/${publicId}`),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.lists() });
      },
    });
  };

  // Workflow action
  const useDocumentWorkflow = () => {
    return useMutation({
      mutationFn: ({ publicId, data }: { publicId: string; data: WorkflowActionRequest }) =>
        client.post(`/v1/documents/${publicId}/workflow`, data),
      onSuccess: (_, { publicId }) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.lists() });
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.detail(publicId) });
      },
    });
  };

  // Dedicated workflow action hooks. These match the POST routes exactly and
  // keep server-side permissions authoritative; roles in the UI only hide
  // actions the server would deny.
  type WorkflowNote = { reviewNote?: string | undefined };
  const useWorkflowAction = (action: string) =>
    useMutation({
      mutationFn: ({ publicId, data }: { publicId: string; data?: WorkflowNote }) =>
        client.post(`/v1/documents/${publicId}/${action}`, data ?? {}),
      onSuccess: (_, { publicId }) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.lists() });
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.detail(publicId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.schedule(publicId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.notifications(publicId) });
      },
    });

  const useSubmitReview = () => useWorkflowAction('submit-review');
  const useApproveDocument = () => useWorkflowAction('approve');
  const useRejectDocument = () => useWorkflowAction('reject');
  const usePublishDocument = () => useWorkflowAction('publish');
  const useArchiveDocument = () => useWorkflowAction('archive');

  // Schedule publishing
  const useScheduleDocument = () => {
    return useMutation({
      mutationFn: ({ publicId, data }: { publicId: string; data: ScheduleRequest }) =>
        client.post(`/v1/documents/${publicId}/schedule`, data),
      onSuccess: (_, { publicId }) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.lists() });
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.detail(publicId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.schedule(publicId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.notifications(publicId) });
      },
    });
  };

  const useScheduledPublishing = (publicId: string, enabled = true) =>
    useQuery({
      queryKey: queryKeys.documents.schedule(publicId),
      queryFn: () => client.get<{ items: readonly unknown[]; nextCursor: string | null }>(`/v1/documents/${publicId}/schedule`),
      enabled: enabled && !!publicId,
      staleTime: 30_000,
    });

  const useDocumentNotifications = (publicId: string, enabled = true) =>
    useQuery({
      queryKey: queryKeys.documents.notifications(publicId),
      queryFn: () => client.get<{ items: readonly unknown[]; nextCursor: string | null }>(`/v1/documents/${publicId}/notifications`),
      enabled: enabled && !!publicId,
      staleTime: 30_000,
    });

  // Rollback document
  const useRollbackDocument = () => {
    return useMutation({
      mutationFn: ({ publicId, data }: { publicId: string; data: RollbackRequest }) =>
        client.post(`/v1/documents/${publicId}/rollback`, data),
      onSuccess: (_, { publicId }) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.lists() });
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.detail(publicId) });
      },
    });
  };

  // Export document
  const useExportDocument = () => {
    return useMutation({
      mutationFn: ({ publicId, format }: { publicId: string; format: 'pdf' | 'md' | 'html' | 'epub' }) =>
        client.get(`/v1/documents/${publicId}/export`, { params: { format } }),
    });
  };

  // Document revisions
  const useDocumentRevisions = (publicId: string, enabled = true) => {
    return useQuery({
      queryKey: queryKeys.documents.revisions(publicId),
      queryFn: () => client.get<{ items: DocumentRevision[]; nextCursor: string | null }>(`/v1/documents/${publicId}/revisions`),
      enabled: enabled && !!publicId,
      staleTime: 30_000,
    });
  };

  const useDocumentRevision = (publicId: string, revisionId: string, enabled = true) => {
    return useQuery({
      queryKey: queryKeys.documents.revision(publicId, revisionId),
      queryFn: () => client.get<DocumentRevision>(`/v1/documents/${publicId}/revisions/${revisionId}`),
      enabled: enabled && !!publicId && !!revisionId,
      staleTime: 30_000,
    });
  };

  const useCreateDocumentRevision = () => {
    return useMutation({
      mutationFn: ({ publicId, data }: { publicId: string; data: DocumentRevisionCreate }) =>
        client.post<DocumentRevision>(`/v1/documents/${publicId}/revisions`, data),
      onSuccess: (_, { publicId }) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.documents.revisions(publicId) });
      },
    });
  };

  return {
    useDocuments,
    useDocument,
    useCreateDocument,
    useUpdateDocument,
    useDeleteDocument,
    useDocumentWorkflow,
    useSubmitReview,
    useApproveDocument,
    useRejectDocument,
    usePublishDocument,
    useArchiveDocument,
    useScheduleDocument,
    useScheduledPublishing,
    useDocumentNotifications,
    useRollbackDocument,
    useExportDocument,
    useDocumentRevisions,
    useDocumentRevision,
    useCreateDocumentRevision,
  };
}
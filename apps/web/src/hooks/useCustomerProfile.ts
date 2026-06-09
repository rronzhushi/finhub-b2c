import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiUpload, apiFetch } from '../api/client';
import type { CustomerProfile, Verification } from '../api/types';

export function useCustomerProfile(customerId: string) {
  return useQuery({
    queryKey: ['customer', customerId, 'profile'],
    queryFn: () => apiFetch<CustomerProfile>(`/customer/individual/${customerId}`),
    enabled: !!customerId,
  });
}

export function useInitVerification(customerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<Verification>(`/customer/individual/${customerId}/verification`, {
        method: 'POST',
      }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['customer', customerId, 'profile'] }),
  });
}

export function useUploadDocument(verificationId: string, customerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ documentType, file }: { documentType: string; file: File }) => {
      const fd = new FormData();
      fd.append('documentType', documentType);
      fd.append('file', file);
      return apiUpload(`/verifications/${verificationId}/documents`, fd);
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['customer', customerId, 'profile'] }),
  });
}

export function useAcceptConsent(customerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ type, accepted }: { type: string; accepted: boolean }) =>
      apiFetch(`/customer/individual/${customerId}/consents/${type}`, {
        method: 'POST',
        body: JSON.stringify({ accepted, version: '1.0' }),
      }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['customer', customerId, 'profile'] }),
  });
}

export function useActivate(customerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch(`/customer/individual/${customerId}/activation`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customer', customerId, 'profile'] });
      qc.invalidateQueries({ queryKey: ['wallet', customerId] });
    },
  });
}

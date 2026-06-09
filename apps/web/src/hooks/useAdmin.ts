import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../api/client';
import type {
  AdminCustomer,
  AdminTransaction,
  AdminVerification,
  AdminWallet,
} from '../api/types';

export function useAdminCustomers() {
  return useQuery({
    queryKey: ['admin', 'customers'],
    queryFn: () => apiFetch<AdminCustomer[]>('/admin/customers'),
  });
}

export function useAdminVerifications(status?: string) {
  return useQuery({
    queryKey: ['admin', 'verifications', status],
    queryFn: () =>
      apiFetch<AdminVerification[]>(
        status ? `/admin/verifications?status=${status}` : '/admin/verifications',
      ),
  });
}

export function useAdminWallets() {
  return useQuery({
    queryKey: ['admin', 'wallets'],
    queryFn: () => apiFetch<AdminWallet[]>('/admin/wallets'),
  });
}

export function useAdminTransactions() {
  return useQuery({
    queryKey: ['admin', 'transactions'],
    queryFn: () => apiFetch<AdminTransaction[]>('/admin/transactions'),
  });
}

export function useApproveVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ verificationId, userId }: { verificationId: string; userId: string }) =>
      apiFetch(`/verifications/${verificationId}/approve`, {
        method: 'POST',
        body: JSON.stringify({ status: 'APPROVED', userId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'customers'] });
      qc.invalidateQueries({ queryKey: ['admin', 'verifications'] });
    },
  });
}

export function useRejectVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      verificationId,
      userId,
      reviewNote,
    }: {
      verificationId: string;
      userId: string;
      reviewNote: string;
    }) =>
      apiFetch(`/verifications/${verificationId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ userId, reviewNote }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'customers'] });
      qc.invalidateQueries({ queryKey: ['admin', 'verifications'] });
    },
  });
}

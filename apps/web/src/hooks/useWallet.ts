import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../api/client';
import type { Beneficiary, PrepareResult, Transaction, Wallet } from '../api/types';

export function useWallet(customerId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['wallet', customerId],
    queryFn: () => apiFetch<Wallet>(`/wallets/customer/${customerId}`),
    enabled: !!customerId && enabled,
  });
}

export function useOrders(accountId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['orders', accountId],
    queryFn: () => apiFetch<Transaction[]>(`/fintrans/${accountId}/orders`),
    enabled: !!accountId && enabled,
  });
}

export function useAddBeneficiary(accountId: string, customerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      name: string;
      iban: string;
      bic?: string;
      bankName?: string;
      country?: string;
      currency?: string;
    }) =>
      apiFetch<Beneficiary>(`/fintrans/${accountId}/beneficiaries`, {
        method: 'POST',
        body: JSON.stringify({ ...body, currency: body.currency ?? 'EUR' }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wallet', customerId] }),
  });
}

export function usePrepareTransfer(accountId: string) {
  return useMutation({
    mutationFn: (body: {
      sourceAccount: { accountId: string };
      target: { beneficiaryId: string };
      amount: { value: string; currency: string; scale: number };
      reference?: string;
    }) =>
      apiFetch<PrepareResult>(`/fintrans/${accountId}/types/TRANSFER/prepare`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  });
}

export function useExecuteTransfer(accountId: string, customerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      preparedOrderId: string;
      confirmationCode: string;
      consentConfirmation: { otp: string; approved: boolean };
    }) =>
      apiFetch(`/fintrans/${accountId}/types/TRANSFER/execute`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wallet', customerId] });
      qc.invalidateQueries({ queryKey: ['orders', accountId] });
    },
  });
}

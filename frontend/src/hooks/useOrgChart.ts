'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getCompany,
  getOrgChart,
  getEmployees,
  updateEmployee,
  updateEmployeeManager,
  createEmployee,
  deleteEmployee,
  triggerScraping,
  getJobStatus,
  type Employee,
} from '@/lib/api';

export function useCompany(companyId: string | null) {
  return useQuery({
    queryKey: ['company', companyId],
    queryFn: () => getCompany(companyId!).then((r) => r.data),
    enabled: !!companyId,
  });
}

export function useOrgChart(companyId: string | null) {
  return useQuery({
    queryKey: ['org-chart', companyId],
    queryFn: () => getOrgChart(companyId!).then((r) => r.data),
    enabled: !!companyId,
    staleTime: 30_000,
  });
}

export function useEmployees(companyId: string | null) {
  return useQuery({
    queryKey: ['employees', companyId],
    queryFn: () => getEmployees(companyId!).then((r) => r.data),
    enabled: !!companyId,
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Employee> }) =>
      updateEmployee(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-chart'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });
}

export function useUpdateManager() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ employeeId, managerId }: { employeeId: string; managerId: string | null }) =>
      updateEmployeeManager(employeeId, managerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-chart'] });
    },
  });
}

export function useTriggerScraping() {
  return useMutation({
    mutationFn: (companyId: string) => triggerScraping(companyId).then((r) => r.data),
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Employee>) =>
      createEmployee(data).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-chart'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteEmployee(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-chart'] });
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });
}

export function useJobStatus(jobId: string | null) {
  return useQuery({
    queryKey: ['job-status', jobId],
    queryFn: () => getJobStatus(jobId!).then((r) => r.data),
    enabled: !!jobId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'completed' || status === 'failed') return false;
      return 2000;
    },
  });
}

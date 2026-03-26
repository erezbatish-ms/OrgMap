import { create } from 'zustand';
import type { Employee, OrgChartNode } from '@/lib/api';

interface OrgChartState {
  selectedCompanyId: string | null;
  orgChart: OrgChartNode | null;
  selectedEmployee: Employee | null;
  isEditPanelOpen: boolean;
  isLoading: boolean;
  scrapingJobId: string | null;

  setSelectedCompanyId: (id: string | null) => void;
  setOrgChart: (chart: OrgChartNode | null) => void;
  setSelectedEmployee: (employee: Employee | null) => void;
  setEditPanelOpen: (open: boolean) => void;
  setLoading: (loading: boolean) => void;
  setScrapingJobId: (id: string | null) => void;
}

export const useOrgChartStore = create<OrgChartState>((set) => ({
  selectedCompanyId: null,
  orgChart: null,
  selectedEmployee: null,
  isEditPanelOpen: false,
  isLoading: false,
  scrapingJobId: null,

  setSelectedCompanyId: (id) => set({ selectedCompanyId: id }),
  setOrgChart: (chart) => set({ orgChart: chart }),
  setSelectedEmployee: (employee) => set({ selectedEmployee: employee }),
  setEditPanelOpen: (open) => set({ isEditPanelOpen: open }),
  setLoading: (loading) => set({ isLoading: loading }),
  setScrapingJobId: (id) => set({ scrapingJobId: id }),
}));

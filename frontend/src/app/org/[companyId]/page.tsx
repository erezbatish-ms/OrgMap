'use client';

import { useParams } from 'next/navigation';
import { useEffect, useCallback } from 'react';
import { useOrgChart, useCompany, useTriggerScraping, useJobStatus } from '@/hooks/useOrgChart';
import { useOrgChartStore } from '@/stores/orgChartStore';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import OrgChartCanvas, { countEmployees } from '@/components/org-chart/OrgChartCanvas';
import EditPanel from '@/components/org-chart/EditPanel';
import { RefreshCw, Users, Loader2 } from 'lucide-react';

export default function OrgChartPage() {
  const { companyId } = useParams<{ companyId: string }>();
  const { data: orgChart, isLoading, error, refetch } = useOrgChart(companyId);
  const { data: company } = useCompany(companyId);
  const setOrgChart = useOrgChartStore((s) => s.setOrgChart);
  const setSelectedCompanyId = useOrgChartStore((s) => s.setSelectedCompanyId);
  const scrapingJobId = useOrgChartStore((s) => s.scrapingJobId);
  const setScrapingJobId = useOrgChartStore((s) => s.setScrapingJobId);

  const triggerScraping = useTriggerScraping();
  const { data: jobStatus } = useJobStatus(scrapingJobId);

  useEffect(() => {
    setSelectedCompanyId(companyId);
  }, [companyId, setSelectedCompanyId]);

  useEffect(() => {
    if (orgChart) setOrgChart(orgChart);
  }, [orgChart, setOrgChart]);

  // When scraping job completes, refetch org chart data
  useEffect(() => {
    if (jobStatus?.status === 'completed') {
      setScrapingJobId(null);
      refetch();
    }
  }, [jobStatus?.status, setScrapingJobId, refetch]);

  const handleTriggerScraping = useCallback(async () => {
    try {
      const job = await triggerScraping.mutateAsync(companyId);
      setScrapingJobId(job.id);
    } catch {
      // Handled by TanStack Query
    }
  }, [companyId, triggerScraping, setScrapingJobId]);

  const isScraping =
    triggerScraping.isPending ||
    (jobStatus != null &&
      jobStatus.status !== 'completed' &&
      jobStatus.status !== 'failed');

  const companyName = company?.name || 'Organization';
  const employeeCount = orgChart ? countEmployees(orgChart) : 0;

  // ─── Loading state ──────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)] gap-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-[400px] w-[600px] rounded-lg" />
        <p className="text-muted-foreground">Building organizational chart…</p>
      </div>
    );
  }

  // ─── Error state ────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-3.5rem)]">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold text-destructive">
            Error Loading Org Chart
          </h2>
          <p className="text-muted-foreground">{error.message}</p>
          <Button variant="outline" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // ─── No data state ─────────────────────────────────────────────
  if (!orgChart) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-3.5rem)]">
        <div className="text-center space-y-6 max-w-md px-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
            <Users className="size-8 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold">{companyName}</h2>
            <p className="text-muted-foreground">
              No organizational data yet. Generate an org chart by scraping
              public data sources.
            </p>
          </div>

          {isScraping ? (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                <span>
                  {jobStatus?.status === 'running'
                    ? 'Scraping in progress…'
                    : 'Starting scrape job…'}
                </span>
              </div>
              {jobStatus?.status && (
                <Badge variant="secondary">
                  Status: {jobStatus.status}
                </Badge>
              )}
            </div>
          ) : (
            <Button onClick={handleTriggerScraping} size="lg">
              <RefreshCw className="size-4 mr-2" />
              Generate Org Chart
            </Button>
          )}

          {jobStatus?.status === 'failed' && (
            <p className="text-sm text-destructive">
              Scraping failed:{' '}
              {jobStatus.error_message || 'Unknown error'}
            </p>
          )}
        </div>
      </div>
    );
  }

  // ─── Scraping progress overlay ─────────────────────────────────
  const scrapingOverlay = isScraping && (
    <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50">
      <div className="flex items-center gap-2 bg-card/95 backdrop-blur-sm border rounded-lg px-4 py-2 shadow-lg">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span className="text-sm font-medium">
          Refreshing data…
        </span>
        {jobStatus?.status && (
          <Badge variant="secondary" className="text-xs">
            {jobStatus.status}
          </Badge>
        )}
      </div>
    </div>
  );

  // ─── Main org chart view ───────────────────────────────────────
  return (
    <div className="h-[calc(100vh-3.5rem)] w-full relative">
      {scrapingOverlay}
      <OrgChartCanvas
        orgChart={orgChart}
        companyName={companyName}
        employeeCount={employeeCount}
        onRefresh={handleTriggerScraping}
        isRefreshing={isScraping}
      />
      <EditPanel companyId={companyId} />
    </div>
  );
}

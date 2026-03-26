'use client';

import { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Globe,
  UserSearch,
  BrainCircuit,
  GitFork,
  CheckCircle2,
  XCircle,
  Loader2,
  X,
} from 'lucide-react';
import { useJobStatus } from '@/hooks/useOrgChart';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardHeader,
  CardTitle,
  CardAction,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const PIPELINE_STAGES = [
  { label: 'Searching web...', icon: Search },
  { label: 'Scraping company website...', icon: Globe },
  { label: 'Finding LinkedIn profiles...', icon: UserSearch },
  { label: 'AI analyzing hierarchy...', icon: BrainCircuit },
  { label: 'Building org chart...', icon: GitFork },
] as const;

function statusToActiveStep(status: string | undefined): number {
  switch (status) {
    case 'pending':
      return 0;
    case 'running':
      return 2;
    case 'completed':
      return PIPELINE_STAGES.length;
    case 'failed':
      return -1;
    default:
      return 0;
  }
}

function formatSummary(summary: Record<string, unknown> | undefined): string {
  if (!summary) return 'Job completed successfully.';

  const employees = summary.employees_found ?? summary.employees ?? summary.total_employees;
  const relationships =
    summary.relationships_inferred ?? summary.relationships ?? summary.total_relationships;

  const parts: string[] = [];
  if (employees != null) parts.push(`Found ${employees} employees`);
  if (relationships != null) parts.push(`inferred ${relationships} relationships`);

  return parts.length > 0 ? parts.join(', ') : 'Job completed successfully.';
}

interface JobProgressProps {
  jobId: string;
  onComplete?: () => void;
  onDismiss?: () => void;
}

export default function JobProgress({ jobId, onComplete, onDismiss }: JobProgressProps) {
  const { data: job, isLoading } = useJobStatus(jobId);

  const activeStep = useMemo(() => statusToActiveStep(job?.status), [job?.status]);

  // Simulate progressive steps while running — advance based on elapsed time
  const elapsedSteps = useMemo(() => {
    if (!job) return 0;
    if (job.status === 'completed') return PIPELINE_STAGES.length;
    if (job.status === 'failed') return activeStep;
    if (job.status === 'pending') return 0;

    // For running status, use started_at to estimate progress
    if (job.started_at) {
      const elapsed = (Date.now() - new Date(job.started_at).getTime()) / 1000;
      if (elapsed < 3) return 1;
      if (elapsed < 8) return 2;
      if (elapsed < 15) return 3;
      return 4;
    }
    return 1;
  }, [job, activeStep]);

  const currentStep = job?.status === 'completed' ? PIPELINE_STAGES.length : elapsedSteps;

  useEffect(() => {
    if (job?.status === 'completed') {
      onComplete?.();
    }
  }, [job?.status, onComplete]);

  if (isLoading || !job) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
          <span className="ml-2 text-sm text-muted-foreground">Loading job status…</span>
        </CardContent>
      </Card>
    );
  }

  const isFailed = job.status === 'failed';
  const isCompleted = job.status === 'completed';
  const isActive = job.status === 'pending' || job.status === 'running';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {isActive && <Loader2 className="size-4 animate-spin text-primary" />}
            {isCompleted && <CheckCircle2 className="size-4 text-green-500" />}
            {isFailed && <XCircle className="size-4 text-destructive" />}
            {isActive && 'Scraping in progress'}
            {isCompleted && 'Scraping complete'}
            {isFailed && 'Scraping failed'}
          </CardTitle>
          <CardAction>
            <Button variant="ghost" size="icon-xs" onClick={onDismiss} aria-label="Dismiss">
              <X className="size-3.5" />
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent>
          <div className="flex flex-col gap-1">
            <AnimatePresence mode="sync">
              {PIPELINE_STAGES.map((stage, index) => {
                const Icon = stage.icon;
                const isDone = index < currentStep;
                const isCurrent = index === currentStep && isActive;
                const isPending = index > currentStep;

                return (
                  <motion.div
                    key={stage.label}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.08, duration: 0.25 }}
                    className="flex items-center gap-3 py-1.5"
                  >
                    {/* Step indicator */}
                    <div className="relative flex size-6 shrink-0 items-center justify-center">
                      {isDone && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                        >
                          <CheckCircle2 className="size-5 text-green-500" />
                        </motion.div>
                      )}
                      {isCurrent && (
                        <div className="relative flex items-center justify-center">
                          <motion.div
                            className="absolute inset-0 rounded-full bg-primary/20"
                            animate={{ scale: [1, 1.6, 1], opacity: [0.5, 0, 0.5] }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                          />
                          <div className="relative z-10 flex size-5 items-center justify-center rounded-full bg-primary">
                            <Icon className="size-3 text-primary-foreground" />
                          </div>
                        </div>
                      )}
                      {isPending && !isFailed && (
                        <div className="flex size-5 items-center justify-center rounded-full border border-muted-foreground/30">
                          <Icon className="size-3 text-muted-foreground/40" />
                        </div>
                      )}
                      {isFailed && !isDone && (
                        <div className="flex size-5 items-center justify-center rounded-full border border-destructive/30">
                          <Icon className="size-3 text-destructive/40" />
                        </div>
                      )}
                    </div>

                    {/* Connector line */}
                    {index < PIPELINE_STAGES.length - 1 && (
                      <div className="absolute ml-[11px] mt-10 h-3 w-px bg-border" />
                    )}

                    {/* Label */}
                    <span
                      className={
                        isDone
                          ? 'text-sm text-foreground'
                          : isCurrent
                            ? 'text-sm font-medium text-foreground'
                            : 'text-sm text-muted-foreground/60'
                      }
                    >
                      {stage.label}
                    </span>

                    {/* Status badge */}
                    {isCurrent && (
                      <Badge variant="secondary" className="ml-auto text-[10px]">
                        Running
                      </Badge>
                    )}
                    {isDone && (
                      <Badge variant="outline" className="ml-auto text-[10px] text-green-600">
                        Done
                      </Badge>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Progress bar */}
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <motion.div
              className={`h-full rounded-full ${isFailed ? 'bg-destructive' : 'bg-primary'}`}
              initial={{ width: '0%' }}
              animate={{
                width: isFailed
                  ? `${(currentStep / PIPELINE_STAGES.length) * 100}%`
                  : `${(currentStep / PIPELINE_STAGES.length) * 100}%`,
              }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </CardContent>

        {/* Completion summary */}
        <AnimatePresence>
          {isCompleted && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              <CardFooter>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="size-4 shrink-0 text-green-500" />
                  {formatSummary(job.results_summary)}
                </div>
              </CardFooter>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error message */}
        <AnimatePresence>
          {isFailed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              <CardFooter>
                <div className="flex items-center gap-2 text-sm text-destructive">
                  <XCircle className="size-4 shrink-0" />
                  {job.error_message || 'An unknown error occurred during scraping.'}
                </div>
              </CardFooter>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

'use client';

import { useReactFlow } from 'reactflow';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useOrgChartStore } from '@/stores/orgChartStore';
import { Plus, RefreshCw, Maximize, Users } from 'lucide-react';

interface ToolbarProps {
  companyName: string;
  employeeCount: number;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export default function Toolbar({
  companyName,
  employeeCount,
  onRefresh,
  isRefreshing,
}: ToolbarProps) {
  const { fitView } = useReactFlow();
  const setEditPanelOpen = useOrgChartStore((s) => s.setEditPanelOpen);
  const setSelectedEmployee = useOrgChartStore((s) => s.setSelectedEmployee);

  const handleAddEmployee = () => {
    setSelectedEmployee(null);
    setEditPanelOpen(true);
  };

  return (
    <div className="flex items-center gap-2 flex-wrap bg-card/90 backdrop-blur-sm border rounded-lg px-3 py-2 shadow-md">
      <h2 className="font-semibold text-sm truncate max-w-[200px] sm:max-w-none">
        {companyName}
      </h2>

      <Badge variant="secondary" className="text-xs gap-1">
        <Users className="size-3" />
        {employeeCount}
      </Badge>

      <div className="flex-1 min-w-0" />

      <div className="flex items-center gap-1.5">
        <Button variant="outline" size="sm" onClick={handleAddEmployee}>
          <Plus className="size-4" />
          <span className="hidden sm:inline ml-1">Add Employee</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw
            className={cn('size-4', isRefreshing && 'animate-spin')}
          />
          <span className="hidden sm:inline ml-1">Refresh</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => fitView({ padding: 0.2, duration: 300 })}
        >
          <Maximize className="size-4" />
          <span className="hidden sm:inline ml-1">Fit</span>
        </Button>
      </div>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

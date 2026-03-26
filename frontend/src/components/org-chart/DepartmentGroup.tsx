'use client';

import { memo } from 'react';
import type { NodeProps } from 'reactflow';

export interface DepartmentGroupData {
  label: string;
  color: string;
  width: number;
  height: number;
}

const DEPARTMENT_COLORS: Record<string, string> = {
  Engineering: 'bg-blue-500/5 border-blue-500/20',
  Marketing: 'bg-pink-500/5 border-pink-500/20',
  Sales: 'bg-green-500/5 border-green-500/20',
  Finance: 'bg-yellow-500/5 border-yellow-500/20',
  HR: 'bg-purple-500/5 border-purple-500/20',
  Operations: 'bg-orange-500/5 border-orange-500/20',
  Product: 'bg-cyan-500/5 border-cyan-500/20',
  Design: 'bg-rose-500/5 border-rose-500/20',
  default: 'bg-gray-500/5 border-gray-500/20',
};

export function getDepartmentColor(department: string): string {
  return DEPARTMENT_COLORS[department] || DEPARTMENT_COLORS.default;
}

function DepartmentGroup({ data }: NodeProps<DepartmentGroupData>) {
  const colorClasses = data.color || DEPARTMENT_COLORS.default;

  return (
    <div
      className={`rounded-xl border-2 border-dashed ${colorClasses} pointer-events-none`}
      style={{ width: data.width, height: data.height }}
    >
      <div className="px-3 py-1.5">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          {data.label}
        </span>
      </div>
    </div>
  );
}

export default memo(DepartmentGroup);

'use client';

import { memo } from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useOrgChartStore } from '@/stores/orgChartStore';
import { getSeniorityColor, formatSeniority, cn } from '@/lib/utils';
import type { Employee } from '@/lib/api';

export interface PersonNodeData {
  employee: Employee;
  confidence: number;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getConfidenceDotColor(score: number): string {
  if (score > 0.8) return 'bg-green-500';
  if (score > 0.5) return 'bg-yellow-500';
  return 'bg-red-500';
}

function PersonNode({ data, selected }: NodeProps<PersonNodeData>) {
  const { employee, confidence } = data;
  const setSelectedEmployee = useOrgChartStore((s) => s.setSelectedEmployee);
  const setEditPanelOpen = useOrgChartStore((s) => s.setEditPanelOpen);

  const handleClick = () => {
    setSelectedEmployee(employee);
    setEditPanelOpen(true);
  };

  const seniorityClasses = getSeniorityColor(employee.seniority_level);

  return (
    <>
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-muted-foreground !w-2 !h-2"
      />
      <div
        onClick={handleClick}
        className={cn(
          'cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-lg',
          selected && 'ring-2 ring-primary ring-offset-2 ring-offset-background rounded-xl'
        )}
      >
        <Card size="sm" className="w-[260px] relative">
          <div className="absolute top-2 right-2">
            <span
              className={cn(
                'inline-block w-2.5 h-2.5 rounded-full',
                getConfidenceDotColor(confidence)
              )}
              title={`Confidence: ${Math.round(confidence * 100)}%`}
            />
          </div>

          <div className="px-3 pt-1 pb-2 flex items-start gap-3">
            <Avatar size="lg">
              {employee.profile_image_url && (
                <AvatarImage src={employee.profile_image_url} />
              )}
              <AvatarFallback>
                {getInitials(employee.full_name)}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm leading-tight truncate">
                {employee.full_name}
              </p>
              {employee.title && (
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {employee.title}
                </p>
              )}
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                {employee.department && (
                  <Badge variant="secondary" className="text-[10px] h-4 px-1.5">
                    {employee.department}
                  </Badge>
                )}
                {employee.seniority_level && (
                  <Badge
                    variant="outline"
                    className={cn('text-[10px] h-4 px-1.5', seniorityClasses)}
                  >
                    {formatSeniority(employee.seniority_level)}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-muted-foreground !w-2 !h-2"
      />
    </>
  );
}

export default memo(PersonNode);

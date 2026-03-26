'use client';

import { useState, useEffect } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useOrgChartStore } from '@/stores/orgChartStore';
import {
  useUpdateEmployee,
  useUpdateManager,
  useEmployees,
  useCreateEmployee,
  useDeleteEmployee,
} from '@/hooks/useOrgChart';
import { getConfidenceLabel } from '@/lib/utils';
import { Trash2, Save, AlertTriangle } from 'lucide-react';

interface EditPanelProps {
  companyId: string;
}

const SENIORITY_LEVELS = [
  { value: 'c_suite', label: 'C-Suite' },
  { value: 'vp', label: 'VP' },
  { value: 'director', label: 'Director' },
  { value: 'manager', label: 'Manager' },
  { value: 'senior', label: 'Senior' },
  { value: 'mid', label: 'Mid-Level' },
  { value: 'junior', label: 'Junior' },
];

const selectClassName =
  'flex h-8 w-full rounded-lg border border-input bg-card px-2.5 py-1 text-sm text-card-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50';

export default function EditPanel({ companyId }: EditPanelProps) {
  const selectedEmployee = useOrgChartStore((s) => s.selectedEmployee);
  const isEditPanelOpen = useOrgChartStore((s) => s.isEditPanelOpen);
  const setEditPanelOpen = useOrgChartStore((s) => s.setEditPanelOpen);
  const setSelectedEmployee = useOrgChartStore((s) => s.setSelectedEmployee);

  const updateEmployeeMutation = useUpdateEmployee();
  const updateManagerMutation = useUpdateManager();
  const createEmployeeMutation = useCreateEmployee();
  const deleteEmployeeMutation = useDeleteEmployee();
  const { data: allEmployees } = useEmployees(companyId);

  const isCreateMode = isEditPanelOpen && !selectedEmployee;

  const [formData, setFormData] = useState({
    full_name: '',
    title: '',
    department: '',
    email: '',
    linkedin_url: '',
    seniority_level: '',
  });
  const [managerId, setManagerId] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (selectedEmployee) {
      setFormData({
        full_name: selectedEmployee.full_name || '',
        title: selectedEmployee.title || '',
        department: selectedEmployee.department || '',
        email: selectedEmployee.email || '',
        linkedin_url: selectedEmployee.linkedin_url || '',
        seniority_level: selectedEmployee.seniority_level || '',
      });
      setManagerId('');
    } else {
      setFormData({
        full_name: '',
        title: '',
        department: '',
        email: '',
        linkedin_url: '',
        seniority_level: '',
      });
      setManagerId('');
    }
  }, [selectedEmployee]);

  const handleClose = () => {
    setEditPanelOpen(false);
    setSelectedEmployee(null);
  };

  const handleSave = async () => {
    try {
      if (isCreateMode) {
        await createEmployeeMutation.mutateAsync({
          company_id: companyId,
          ...formData,
          source: 'manual',
          confidence_score: 1.0,
          is_manually_edited: true,
        });
      } else if (selectedEmployee) {
        await updateEmployeeMutation.mutateAsync({
          id: selectedEmployee.id,
          data: formData,
        });
        if (managerId) {
          await updateManagerMutation.mutateAsync({
            employeeId: selectedEmployee.id,
            managerId: managerId || null,
          });
        }
      }
      handleClose();
    } catch {
      // Errors are handled by TanStack Query
    }
  };

  const handleDelete = async () => {
    if (selectedEmployee) {
      try {
        await deleteEmployeeMutation.mutateAsync(selectedEmployee.id);
        setShowDeleteConfirm(false);
        handleClose();
      } catch {
        // Errors are handled by TanStack Query
      }
    }
  };

  const otherEmployees = (allEmployees || []).filter(
    (e) => e.id !== selectedEmployee?.id
  );

  const confidence = selectedEmployee
    ? getConfidenceLabel(selectedEmployee.confidence_score)
    : null;

  const isSaving =
    updateEmployeeMutation.isPending ||
    createEmployeeMutation.isPending ||
    updateManagerMutation.isPending;

  return (
    <>
      <Sheet
        open={isEditPanelOpen}
        onOpenChange={(open: boolean) => {
          if (!open) handleClose();
        }}
      >
        <SheetContent side="right" className="sm:max-w-md w-full flex flex-col">
          <SheetHeader>
            <SheetTitle>
              {isCreateMode ? 'Add Employee' : 'Edit Employee'}
            </SheetTitle>
            <SheetDescription>
              {isCreateMode
                ? 'Add a new employee to the org chart.'
                : 'Update employee information and reporting structure.'}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 px-4">
            <div className="space-y-4 pb-4">
              {/* Read-only info for existing employees */}
              {selectedEmployee && (
                <>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs">
                      Source: {selectedEmployee.source}
                    </Badge>
                    {confidence && (
                      <Badge
                        variant="outline"
                        className={`text-xs ${confidence.color}`}
                      >
                        Confidence: {confidence.label} (
                        {Math.round(selectedEmployee.confidence_score * 100)}%)
                      </Badge>
                    )}
                    {selectedEmployee.is_manually_edited && (
                      <Badge variant="secondary" className="text-xs">
                        Manually edited
                      </Badge>
                    )}
                  </div>
                  <Separator />
                </>
              )}

              {/* Form fields */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Full Name *
                  </label>
                  <Input
                    value={formData.full_name}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        full_name: e.target.value,
                      }))
                    }
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Title
                  </label>
                  <Input
                    value={formData.title}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    placeholder="Software Engineer"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Department
                  </label>
                  <Input
                    value={formData.department}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        department: e.target.value,
                      }))
                    }
                    placeholder="Engineering"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Email
                  </label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    placeholder="john@company.com"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    LinkedIn URL
                  </label>
                  <Input
                    value={formData.linkedin_url}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        linkedin_url: e.target.value,
                      }))
                    }
                    placeholder="https://linkedin.com/in/johndoe"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Seniority Level
                  </label>
                  <select
                    value={formData.seniority_level}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        seniority_level: e.target.value,
                      }))
                    }
                    className={selectClassName}
                  >
                    <option value="">Select level...</option>
                    {SENIORITY_LEVELS.map((level) => (
                      <option key={level.value} value={level.value}>
                        {level.label}
                      </option>
                    ))}
                  </select>
                </div>

                {!isCreateMode && (
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">
                      Reports To
                    </label>
                    <select
                      value={managerId}
                      onChange={(e) => setManagerId(e.target.value)}
                      className={selectClassName}
                    >
                      <option value="">No manager</option>
                      {otherEmployees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.full_name}
                          {emp.title ? ` — ${emp.title}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          </ScrollArea>

          <SheetFooter>
            <div className="flex items-center gap-2 w-full">
              {!isCreateMode && selectedEmployee && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={deleteEmployeeMutation.isPending}
                >
                  <Trash2 className="size-4 mr-1" />
                  Delete
                </Button>
              )}
              <div className="flex-1" />
              <Button variant="outline" size="sm" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={!formData.full_name.trim() || isSaving}
              >
                <Save className="size-4 mr-1" />
                {isSaving ? 'Saving...' : isCreateMode ? 'Create' : 'Save'}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Delete confirmation dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-destructive" />
              Delete Employee
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{' '}
              <strong>{selectedEmployee?.full_name}</strong>? This action cannot
              be undone. Any direct reports will be unlinked.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteConfirm(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteEmployeeMutation.isPending}
            >
              {deleteEmployeeMutation.isPending ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

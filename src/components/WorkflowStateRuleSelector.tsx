import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

interface Department {
  id: string;
  name: string;
}

interface WorkflowStateRuleSelectorProps {
  targetDepartmentId: string;
  workflowCondition: string;
  departments: Department[];
  onDepartmentChange: (departmentId: string) => void;
  onConditionChange: (condition: string) => void;
}

export const WorkflowStateRuleSelector: React.FC<WorkflowStateRuleSelectorProps> = ({
  targetDepartmentId,
  workflowCondition,
  departments,
  onDepartmentChange,
  onConditionChange
}) => {
  const workflowConditions = [
    { value: 'approved', label: 'Department has approved', description: 'At least one person approved' },
    { value: 'declined', label: 'Department has declined', description: 'At least one person declined' },
    { value: 'at_least_one_processed', label: 'At least one processed', description: 'Someone in department completed task' },
    { value: 'all_processed', label: 'All users processed', description: 'Everyone in department completed task' },
    { value: 'none_processed', label: 'No one processed', description: 'No one in department completed task' },
    { value: 'task_expired', label: 'Task expired', description: 'SLA deadline passed' },
    { value: 'majority_approved', label: 'Majority approved', description: 'More than 50% approved' },
    { value: 'majority_declined', label: 'Majority declined', description: 'More than 50% declined' }
  ];

  const selectedCondition = workflowConditions.find(c => c.value === workflowCondition);
  const selectedDepartment = departments.find(d => d.id === targetDepartmentId);

  return (
    <div className="space-y-3">
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">
          Department
        </label>
        <Select value={targetDepartmentId} onValueChange={onDepartmentChange}>
          <SelectTrigger>
            <SelectValue placeholder="Select department to check" />
          </SelectTrigger>
          <SelectContent>
            {departments.map(dept => (
              <SelectItem key={dept.id} value={dept.id}>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    DEPT
                  </Badge>
                  {dept.name}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">
          Condition
        </label>
        <Select value={workflowCondition} onValueChange={onConditionChange}>
          <SelectTrigger>
            <SelectValue placeholder="Select workflow condition" />
          </SelectTrigger>
          <SelectContent className="max-h-80">
            {workflowConditions.map((condition) => (
              <SelectItem key={condition.value} value={condition.value}>
                <div className="flex flex-col items-start">
                  <span className="font-medium">{condition.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {condition.description}
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedDepartment && selectedCondition && (
        <div className="p-3 bg-accent/50 rounded-md">
          <p className="text-sm text-foreground">
            <span className="font-medium">Rule preview:</span> If{' '}
            <Badge variant="outline" className="mx-1">{selectedDepartment.name}</Badge>
            {selectedCondition.description.toLowerCase()}, then route to the selected target step.
          </p>
        </div>
      )}
    </div>
  );
};
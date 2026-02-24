import React from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2 } from 'lucide-react';

interface Department {
  id: string;
  name: string;
}

export interface WorkflowCondition {
  department_id: string;
  condition: string;
  logic_operator?: 'AND' | 'OR';
}

export interface CompoundWorkflowConditions {
  conditions: WorkflowCondition[];
}

interface CompoundWorkflowConditionsEditorProps {
  compoundConditions: CompoundWorkflowConditions;
  departments: Department[];
  onChange: (conditions: CompoundWorkflowConditions) => void;
}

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

export const CompoundWorkflowConditionsEditor: React.FC<CompoundWorkflowConditionsEditorProps> = ({
  compoundConditions,
  departments,
  onChange
}) => {
  const conditions = compoundConditions?.conditions || [];

  const addCondition = () => {
    const newCondition: WorkflowCondition = {
      department_id: departments[0]?.id || '',
      condition: 'approved'
    };
    
    // Set logic_operator on the PREVIOUS condition
    const updatedConditions = [...conditions];
    if (updatedConditions.length > 0) {
      updatedConditions[updatedConditions.length - 1] = {
        ...updatedConditions[updatedConditions.length - 1],
        logic_operator: updatedConditions[updatedConditions.length - 1].logic_operator || 'AND'
      };
    }
    
    onChange({
      conditions: [...updatedConditions, newCondition]
    });
  };

  const updateCondition = (index: number, field: keyof WorkflowCondition, value: any) => {
    const updatedConditions = [...conditions];
    updatedConditions[index] = { ...updatedConditions[index], [field]: value };
    onChange({
      conditions: updatedConditions
    });
  };

  const deleteCondition = (index: number) => {
    let updatedConditions = conditions.filter((_, i) => i !== index);
    // Remove logic_operator from the last condition
    if (updatedConditions.length > 0) {
      updatedConditions[updatedConditions.length - 1] = {
        ...updatedConditions[updatedConditions.length - 1],
        logic_operator: undefined
      };
    }
    onChange({
      conditions: updatedConditions
    });
  };

  const getConditionLabel = (conditionValue: string) => {
    return workflowConditions.find(c => c.value === conditionValue)?.label || conditionValue;
  };

  const getDepartmentName = (deptId: string) => {
    return departments.find(d => d.id === deptId)?.name || 'Unknown';
  };

  return (
    <div className="space-y-3">
      {conditions.map((condition, index) => (
        <div key={index} className="space-y-3">
          <div className="border border-border/50 rounded-md p-3 bg-muted/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground">
                Workflow Condition {index + 1}
              </span>
              {conditions.length > 1 && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 w-6 p-0 hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => deleteCondition(index)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </div>

            <div className="space-y-2">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">
                  Department
                </label>
                <Select 
                  value={condition.department_id} 
                  onValueChange={(value) => updateCondition(index, 'department_id', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent className="bg-background z-50">
                    {departments.map(dept => (
                      <SelectItem key={dept.id} value={dept.id}>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">DEPT</Badge>
                          {dept.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">
                  Condition
                </label>
                <Select 
                  value={condition.condition} 
                  onValueChange={(value) => updateCondition(index, 'condition', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select condition" />
                  </SelectTrigger>
                  <SelectContent className="bg-background z-50 max-h-80">
                    {workflowConditions.map((cond) => (
                      <SelectItem key={cond.value} value={cond.value}>
                        <div className="flex flex-col items-start">
                          <span className="font-medium">{cond.label}</span>
                          <span className="text-xs text-muted-foreground">{cond.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          
          {/* Show AND/OR selector between conditions */}
          {index < conditions.length - 1 && (
            <div className="flex justify-center -my-1">
              <Select 
                value={condition.logic_operator || 'AND'} 
                onValueChange={(value: 'AND' | 'OR') => updateCondition(index, 'logic_operator', value)}
              >
                <SelectTrigger className="w-20 h-8 bg-primary/10 border-primary/20 font-semibold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-background z-50">
                  <SelectItem value="AND">AND</SelectItem>
                  <SelectItem value="OR">OR</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      ))}

      <Button
        size="sm"
        variant="outline"
        onClick={addCondition}
        className="w-full gap-2"
      >
        <Plus className="h-3 w-3" />
        Add Workflow Condition
      </Button>

      {/* Preview */}
      {conditions.length > 0 && (
        <div className="p-3 bg-accent/50 rounded-md">
          <p className="text-sm text-foreground">
            <span className="font-medium">Preview:</span>{' '}
            {conditions.map((cond, idx) => (
              <span key={idx}>
                <Badge variant="outline" className="mx-1">{getDepartmentName(cond.department_id)}</Badge>
                {getConditionLabel(cond.condition).toLowerCase()}
                {idx < conditions.length - 1 && (
                  <span className="mx-1 font-semibold text-primary">{cond.logic_operator || 'AND'}</span>
                )}
              </span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
};

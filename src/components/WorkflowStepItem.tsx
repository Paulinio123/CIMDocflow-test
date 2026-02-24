import React from 'react';
import { CSS } from '@dnd-kit/utilities';
import { useSortable } from '@dnd-kit/sortable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings, Trash2, GripVertical, GitBranch, Square, Play } from 'lucide-react';

interface WorkflowStep {
  id: string;
  name: string;
  description?: string;
  step_type: 'decision' | 'department' | 'end';
  step_order: number;
  department_id?: string;
  sla_duration: number;
  sla_time_unit: 'hours' | 'days' | 'months';
  is_start_step: boolean;
}

interface Department {
  id: string;
  name: string;
}

interface WorkflowStepItemProps {
  step: WorkflowStep;
  departments: Department[];
  isSelected: boolean;
  onSelect: (step: WorkflowStep) => void;
  onDelete: (stepId: string) => void;
}

export const WorkflowStepItem: React.FC<WorkflowStepItemProps> = ({
  step,
  departments,
  isSelected,
  onSelect,
  onDelete
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getStepIcon = (stepType: string) => {
    switch (stepType) {
      case 'decision':
        return <GitBranch className="h-4 w-4" />;
      case 'department':
        return <Square className="h-4 w-4" />;
      case 'end':
        return <Square className="h-4 w-4" />;
      default:
        return <Square className="h-4 w-4" />;
    }
  };

  const getStepColor = (stepType: string) => {
    switch (stepType) {
      case 'decision':
        return 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-300';
      case 'department':
        return 'bg-green-50 border-green-200 text-green-700 dark:bg-green-950 dark:border-green-800 dark:text-green-300';
      case 'end':
        return 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950 dark:border-red-800 dark:text-red-300';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-700 dark:bg-gray-950 dark:border-gray-800 dark:text-gray-300';
    }
  };

  return (
    <div ref={setNodeRef} style={style} className="flex items-center gap-3 py-2">
      <div 
        className="flex items-center gap-2 cursor-grab active:cursor-grabbing p-1 rounded hover:bg-accent/50"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
        <Badge variant="outline" className={getStepColor(step.step_type)}>
          {getStepIcon(step.step_type)}
          <span className="ml-1 capitalize">{step.step_type}</span>
        </Badge>
        {step.is_start_step && (
          <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
            <Play className="h-3 w-3 mr-1" />
            Start
          </Badge>
        )}
      </div>
      
      <Card 
        className={`flex-1 cursor-pointer transition-all duration-200 hover:shadow-md ${
          isSelected ? 'ring-2 ring-primary bg-primary/5' : 'hover:bg-accent/50'
        }`}
        onClick={() => onSelect(step)}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h4 className="font-medium text-foreground">{step.name}</h4>
              {step.description && (
                <p className="text-sm text-muted-foreground mt-1">{step.description}</p>
              )}
              {step.step_type === 'department' && step.department_id && (
                <Badge variant="outline" className="mt-2">
                  {departments.find(d => d.id === step.department_id)?.name}
                </Badge>
              )}
              {step.step_type === 'department' && (
                <div className="text-xs text-muted-foreground mt-1">
                  SLA: {step.sla_duration} {step.sla_time_unit}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0 hover:bg-primary/10"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(step);
                }}
              >
                <Settings className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(step.id);
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
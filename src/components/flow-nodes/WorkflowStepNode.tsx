import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Settings, Trash2, Clock, Building2 } from "lucide-react";

import { Database } from "@/integrations/supabase/types";

type WorkflowStep = Database['public']['Tables']['workflow_steps']['Row'];
type Department = Database['public']['Tables']['departments']['Row'];

interface TypeInfo {
  value: string;
  label: string;
  color: string;
}

interface WorkflowStepNodeProps {
  data: {
    step: WorkflowStep;
    department?: Department;
    typeInfo: TypeInfo;
    onSelect: () => void;
    onDelete: () => void;
    isSelected: boolean;
  };
}

export const WorkflowStepNode = memo(({ data }: WorkflowStepNodeProps) => {
  const { step, department, typeInfo, onSelect, onDelete, isSelected } = data;

  const handleSelect = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect();
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  return (
    <div className="workflow-step-node">
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 !bg-primary border-2 border-background"
      />
      
      <Card 
        className={`w-64 cursor-pointer transition-all hover:shadow-md ${
          isSelected ? 'ring-2 ring-primary' : ''
        }`}
        onClick={handleSelect}
      >
        <CardContent className="p-4">
          <div className="space-y-3">
            {/* Header with type badge and actions */}
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <Badge 
                  variant="secondary" 
                  className={`${typeInfo.color} text-white`}
                >
                  {typeInfo.label}
                </Badge>
                {step.is_start_step && (
                  <Badge 
                    variant="default" 
                    className="bg-green-500 text-white"
                  >
                    START
                  </Badge>
                )}
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={handleSelect}
                >
                  <Settings className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                  onClick={handleDelete}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {/* Step name */}
            <div>
              <h3 className="font-semibold text-sm truncate">{step.name}</h3>
              {step.description && (
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                  {step.description}
                </p>
              )}
            </div>

            {/* Metadata */}
            <div className="space-y-1">
              {department && step.step_type !== 'end' && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Building2 className="h-3 w-3" />
                  <span className="truncate">{department.name}</span>
                </div>
              )}
              
              {step.sla_duration && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{step.sla_duration}h SLA</span>
                </div>
              )}
            </div>

            {/* Step order indicator */}
            <div className="text-xs text-muted-foreground">
              Step {step.step_order}
            </div>
          </div>
        </CardContent>
      </Card>

      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 !bg-primary border-2 border-background"
      />
    </div>
  );
});
import React, { useState, useEffect, useCallback } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  MarkerType,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { WorkflowStepNode } from './flow-nodes/WorkflowStepNode';
import { CreateDepartmentStepModal } from './CreateDepartmentStepModal';

// Import actual types from Supabase
import { Database } from "@/integrations/supabase/types";

type WorkflowStep = Database['public']['Tables']['workflow_steps']['Row'];
type Department = Database['public']['Tables']['departments']['Row'];

interface WorkflowFlowBuilderProps {
  workflowId: string;
  onBack?: () => void;
}

// Custom node types
const nodeTypes = {
  workflowStep: WorkflowStepNode,
};

// Allowed step types from database enum
const stepTypes = [
  { value: 'decision', label: 'Decision', color: 'bg-purple-500' },
  { value: 'department', label: 'Department', color: 'bg-blue-500' },
  { value: 'fallback', label: 'Fallback', color: 'bg-orange-500' },
  { value: 'end', label: 'End', color: 'bg-gray-500' }
];

export function WorkflowFlowBuilder({ workflowId, onBack }: WorkflowFlowBuilderProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedStep, setSelectedStep] = useState<WorkflowStep | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddStepForm, setShowAddStepForm] = useState(false);
  const [showCreateDepartmentStepForm, setShowCreateDepartmentStepForm] = useState(false);
  const [newStepData, setNewStepData] = useState({
    name: '',
    description: '',
    step_type: 'department' as Database['public']['Enums']['step_type_enum'],
    sla_duration: '',
    department_id: ''
  });
  const { toast } = useToast();

  const getStepTypeInfo = (stepType: string) => {
    return stepTypes.find(type => type.value === stepType) || stepTypes[1];
  };

  // Load data
  useEffect(() => {
    if (workflowId) {
      loadSteps();
      loadDepartments();
    }
  }, [workflowId]);

  // Realtime sync for departments and steps
  useEffect(() => {
    const channel = supabase
      .channel(`flow-wf-${workflowId}-changes`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'departments', filter: `workflow_id=eq.${workflowId}` }, () => {
        loadDepartments();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workflow_steps', filter: `workflow_id=eq.${workflowId}` }, () => {
        loadSteps();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [workflowId]);

  // Convert steps to nodes and edges when steps change
  useEffect(() => {
    const flowNodes = steps.map((step, index) => {
      const typeInfo = getStepTypeInfo(step.step_type);
      const department = departments.find(d => d.id === step.department_id);
      
      // Use database position if available, otherwise calculate default position
      const position = {
        x: step.position_x || (index % 3) * 300 + 100,
        y: step.position_y || Math.floor(index / 3) * 150 + 100
      };
      
      return {
        id: step.id,
        type: 'workflowStep',
        position,
        data: {
          step,
          department,
          typeInfo,
          onSelect: () => handleStepSelect(step),
          onDelete: () => deleteStep(step.id),
          isSelected: selectedStep?.id === step.id
        },
      };
    });

    // Generate edges based on actual workflow rules and logic
    generateWorkflowEdges().then(flowEdges => {
      setNodes(flowNodes);
      setEdges(flowEdges);
    });
  }, [steps, departments, selectedStep]);

  const generateWorkflowEdges = async (): Promise<Edge[]> => {
    const flowEdges: Edge[] = [];
    
    try {
      // 1. Load step rules for decision steps
      const { data: stepRules } = await supabase
        .from('step_rules')
        .select(`
          *,
          target_step:workflow_steps!target_step_id(id, name)
        `)
        .in('step_id', steps.map(s => s.id));

      // 2. Load workflow info for fallback connections
      const { data: workflow } = await supabase
        .from('workflows')
        .select('fallback_step_id')
        .eq('id', workflowId)
        .single();

      // 3. Create edges from decision steps to target steps based on rules
      stepRules?.forEach(rule => {
        if (rule.target_step_id) {
          const sourceStep = steps.find(s => s.id === rule.step_id);
          const targetStep = steps.find(s => s.id === rule.target_step_id);
          
          if (sourceStep && targetStep) {
            let edgeLabel = '';
            
            // Create descriptive labels for edges
            if (rule.rule_type === 'xml_field') {
              // Check if compound conditions exist
              const compoundConds = rule.compound_conditions as { conditions?: Array<{ xpath: string; operator: string; value: string; logic_operator?: 'AND' | 'OR' }> } | null;
              
              if (compoundConds && compoundConds.conditions && compoundConds.conditions.length > 0) {
                // Build label from compound conditions
                const conditionLabels = compoundConds.conditions.map((cond, idx) => {
                  const fieldName = cond.xpath?.match(/@Name="([^"]+)"/)?.[1] || 'field';
                  const label = `${fieldName} ${cond.operator} ${cond.value}`;
                  if (idx > 0 && cond.logic_operator) {
                    return `${cond.logic_operator} ${label}`;
                  }
                  return label;
                });
                edgeLabel = conditionLabels.join(' ');
              } else {
                // Legacy single condition
                const fieldName = rule.condition_xpath?.match(/@Name="([^"]+)"/)?.[1] || 'field';
                edgeLabel = `${fieldName} = ${rule.condition_value}`;
              }
            } else if (rule.rule_type === 'workflow_state') {
              edgeLabel = rule.workflow_condition || '';
            }
            
            flowEdges.push({
              id: `rule-${rule.id}`,
              source: sourceStep.id,
              target: targetStep.id,
              type: 'smoothstep',
              markerEnd: { type: MarkerType.ArrowClosed },
              label: edgeLabel,
              style: { stroke: '#3b82f6', strokeWidth: 2 },
              labelStyle: { fontSize: 12, fontWeight: 'bold' },
              labelBgStyle: { fill: '#ffffff', fillOpacity: 0.8 }
            });
          }
        }
      });

      // 4. Create edge from start step to fallback (for unmatched documents)
      const startStep = steps.find(s => s.is_start_step);
      const fallbackStep = workflow?.fallback_step_id 
        ? steps.find(s => s.id === workflow.fallback_step_id)
        : null;

      if (startStep && fallbackStep && startStep.step_type === 'decision') {
        // Only add fallback edge if start is a decision step
        flowEdges.push({
          id: `fallback-${startStep.id}-${fallbackStep.id}`,
          source: startStep.id,
          target: fallbackStep.id,
          type: 'smoothstep',
          markerEnd: { type: MarkerType.ArrowClosed },
          label: 'No rules match (fallback)',
          style: { stroke: '#f59e0b', strokeWidth: 2, strokeDasharray: '5,5' },
          labelStyle: { fontSize: 12, fontWeight: 'bold', fill: '#f59e0b' },
          labelBgStyle: { fill: '#ffffff', fillOpacity: 0.8 }
        });
      }

      // 5. Create edges from fallback step to all other department steps
      if (fallbackStep) {
        const otherDepartmentSteps = steps.filter(s => 
          s.step_type === 'department' && 
          s.id !== fallbackStep.id
        );

        otherDepartmentSteps.forEach(targetStep => {
          flowEdges.push({
            id: `fallback-route-${fallbackStep.id}-${targetStep.id}`,
            source: fallbackStep.id,
            target: targetStep.id,
            type: 'smoothstep',
            markerEnd: { type: MarkerType.ArrowClosed },
            label: 'Manual routing',
            style: { stroke: '#10b981', strokeWidth: 1, strokeDasharray: '3,3' },
            labelStyle: { fontSize: 10, fill: '#10b981' },
            labelBgStyle: { fill: '#ffffff', fillOpacity: 0.7 }
          });
        });
      }

      // 6. Create connections from departments to next decision/end steps
      const sortedSteps = [...steps].sort((a, b) => a.step_order - b.step_order);
      
      // Get all department steps that are targets of rules (these are destination departments)
      const departmentTargets = new Set(
        stepRules?.filter(r => r.target_step_id).map(r => r.target_step_id) || []
      );
      
      // Find the next non-department step after departments
      for (let i = 0; i < sortedSteps.length - 1; i++) {
        const currentStep = sortedSteps[i];
        
        // If this is a department that is a target of a rule
        if (currentStep.step_type === 'department' && departmentTargets.has(currentStep.id)) {
          // Find the next decision or end step
          for (let j = i + 1; j < sortedSteps.length; j++) {
            const nextStep = sortedSteps[j];
            if (nextStep.step_type === 'decision' || nextStep.step_type === 'end') {
              // Check if this edge doesn't already exist
              const edgeExists = flowEdges.some(
                e => e.source === currentStep.id && e.target === nextStep.id
              );
              
              if (!edgeExists) {
                flowEdges.push({
                  id: `dept-to-next-${currentStep.id}-${nextStep.id}`,
                  source: currentStep.id,
                  target: nextStep.id,
                  type: 'smoothstep',
                  markerEnd: { type: MarkerType.ArrowClosed },
                  label: 'Complete',
                  style: { stroke: '#6b7280', strokeWidth: 1.5 },
                  labelStyle: { fontSize: 10, fill: '#6b7280' },
                  labelBgStyle: { fill: '#ffffff', fillOpacity: 0.7 }
                });
              }
              break; // Only connect to the first decision/end step found
            }
          }
        }
      }
      
      // 7. Connect decision steps to end steps based on rules
      const endSteps = steps.filter(s => s.step_type === 'end');
      stepRules?.forEach(rule => {
        const targetStep = steps.find(s => s.id === rule.target_step_id);
        if (targetStep && targetStep.step_type === 'end') {
          const edgeExists = flowEdges.some(e => e.id === `rule-${rule.id}`);
          // Edge already created in step 3, so no need to duplicate
        }
      });

    } catch (error) {
      console.error('Error generating workflow edges:', error);
    }

    return flowEdges;
  };

  const loadSteps = async () => {
    try {
      const { data, error } = await supabase
        .from('workflow_steps')
        .select('*')
        .eq('workflow_id', workflowId)
        .order('step_order');

      if (error) throw error;
      setSteps(data || []);
    } catch (error) {
      console.error('Error loading steps:', error);
      toast({
        title: "Error",
        description: "Failed to load workflow steps",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from('departments')
        .select('*')
        .eq('workflow_id', workflowId);

      if (error) throw error;
      setDepartments(data || []);
    } catch (error) {
      console.error('Error loading departments:', error);
    }
  };

  const handleStepSelect = (step: WorkflowStep) => {
    setSelectedStep(step);
  };

  const addStep = async () => {
    try {
      console.log('Adding step with data:', newStepData);
      console.log('WorkflowId:', workflowId);
      
      const nextOrder = Math.max(...steps.map(s => s.step_order), 0) + 1;
      
      // Check if there's already a start step (excluding fallback steps)
      const hasStartStep = steps.some(s => s.is_start_step && s.step_type !== 'fallback' && s.name !== 'Fallback Department');
      
      // Auto-set as start step if:
      // 1. No start step exists yet (excluding fallback)
      // 2. This is a decision or department step (not end or fallback)
      const shouldBeStartStep = !hasStartStep && 
        (newStepData.step_type === 'decision' || newStepData.step_type === 'department');
      
      // Decision and end steps don't require a department
      const needsDepartment = newStepData.step_type === 'department' || newStepData.step_type === 'fallback';
      
      const insertData = {
        step_name: newStepData.name,
        description: newStepData.description || null,
        step_type: newStepData.step_type,
        step_order: nextOrder,
        workflow_id: workflowId,
        sla_duration: newStepData.sla_duration ? parseInt(newStepData.sla_duration) : null,
        department_id: needsDepartment ? (newStepData.department_id || null) : null,
        is_start_step: shouldBeStartStep,
        requires_approval: newStepData.step_type === 'department'
      };
      
      console.log('Insert data:', insertData);
      
      const { data, error } = await supabase
        .from('workflow_steps')
        .insert([insertData])
        .select()
        .single();

      if (error) throw error;
      
      if (shouldBeStartStep) {
        toast({
          title: "Start Step Set",
          description: `"${newStepData.name}" has been set as the workflow start step`,
        });
      }

      setSteps([...steps, data]);
      setNewStepData({
        name: '',
        description: '',
        step_type: 'department',
        sla_duration: '',
        department_id: ''
      });
      setShowAddStepForm(false);

      toast({
        title: "Success",
        description: "Workflow step added successfully",
      });
    } catch (error) {
      console.error('Error adding step:', error);
      toast({
        title: "Error",
        description: "Failed to add workflow step",
        variant: "destructive",
      });
    }
  };

  const handleDepartmentStepCreated = (department: any, step: any) => {
    // Add the new department to the departments list
    setDepartments(prev => [...prev, department]);
    // Add the new step to the steps list
    setSteps(prev => [...prev, step]);
    // Reload departments to make sure we have the latest data
    loadDepartments();
    // Trigger a page refresh to update the workflow & departments page
    window.location.reload();
  };

  const updateStep = async (stepId: string, updates: Partial<WorkflowStep>) => {
    try {
      const { error } = await supabase
        .from('workflow_steps')
        .update(updates)
        .eq('id', stepId);

      if (error) throw error;

      setSteps(steps.map(step => 
        step.id === stepId ? { ...step, ...updates } : step
      ));

      if (selectedStep?.id === stepId) {
        setSelectedStep({ ...selectedStep, ...updates });
      }

      toast({
        title: "Success",
        description: "Workflow step updated successfully",
      });
    } catch (error) {
      console.error('Error updating step:', error);
      toast({
        title: "Error",
        description: "Failed to update workflow step",
        variant: "destructive",
      });
    }
  };

  const deleteStep = async (stepId: string) => {
    try {
      // Clean up workflow_tasks referencing this step
      const { error: deleteTasksError } = await supabase
        .from('workflow_tasks')
        .delete()
        .eq('step_id', stepId);
      if (deleteTasksError) {
        console.error('Error deleting workflow tasks:', deleteTasksError);
      }

      // Clean up rules WHERE this step is the source (step_id)
      const { error: deleteRulesError } = await supabase
        .from('step_rules')
        .delete()
        .eq('step_id', stepId);
      if (deleteRulesError) {
        console.error('Error deleting step rules:', deleteRulesError);
      }

      // Clean up rules WHERE this step is the target (target_step_id)
      const { error: deleteTargetRulesError } = await supabase
        .from('step_rules')
        .delete()
        .eq('target_step_id', stepId);
      if (deleteTargetRulesError) {
        console.error('Error deleting target rules:', deleteTargetRulesError);
      }

      // Clean up transitions FROM this step
      const { error: deleteFromTransitionsError } = await supabase
        .from('workflow_transitions')
        .delete()
        .eq('from_step_id', stepId);
      if (deleteFromTransitionsError) {
        console.error('Error deleting from transitions:', deleteFromTransitionsError);
      }

      // Clean up transitions TO this step
      const { error: deleteToTransitionsError } = await supabase
        .from('workflow_transitions')
        .delete()
        .eq('to_step_id', stepId);
      if (deleteToTransitionsError) {
        console.error('Error deleting to transitions:', deleteToTransitionsError);
      }

      // Update workflow_instances that reference this step as current_step_id
      const { error: updateInstancesError } = await supabase
        .from('workflow_instances')
        .update({ current_step_id: null })
        .eq('current_step_id', stepId);
      if (updateInstancesError) {
        console.error('Error updating workflow instances:', updateInstancesError);
      }

      // Now delete the step itself
      const { error } = await supabase
        .from('workflow_steps')
        .delete()
        .eq('id', stepId);

      if (error) throw error;

      setSteps(steps.filter(step => step.id !== stepId));
      
      if (selectedStep?.id === stepId) {
        setSelectedStep(null);
      }

      toast({
        title: "Success",
        description: "Workflow step deleted successfully",
      });
    } catch (error) {
      console.error('Error deleting step:', error);
      toast({
        title: "Error",
        description: "Failed to delete workflow step",
        variant: "destructive",
      });
    }
  };

  // Custom handler to track node position changes and save to database
  const handleNodesChange = useCallback(async (changes: any[]) => {
    for (const change of changes) {
      if (change.type === 'position' && change.position && change.dragging === false) {
        // Only save when dragging is finished
        try {
          await supabase
            .from('workflow_steps')
            .update({
              position_x: Math.round(change.position.x),
              position_y: Math.round(change.position.y)
            })
            .eq('id', change.id);
        } catch (error) {
          console.error('Error saving position:', error);
        }
      }
    }
    onNodesChange(changes);
  }, [onNodesChange]);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading workflow...</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="h-16 border-b flex items-center justify-between px-4 bg-background">
        <div className="flex items-center gap-4">
          {onBack && (
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          )}
          <h1 className="text-xl font-semibold">Visual Workflow Builder</h1>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowAddStepForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Step
          </Button>
          <Button onClick={() => setShowCreateDepartmentStepForm(true)} variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            Create Department & Step
          </Button>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Main Flow Area */}
        <div className="flex-1 relative">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
            attributionPosition="bottom-left"
            className="bg-background"
          >
            <Controls className="bg-background border" />
            <MiniMap 
              className="bg-background border" 
              nodeColor={() => 'hsl(var(--primary))'}
            />
            <Background variant={"grid" as BackgroundVariant} gap={20} size={1} />
          </ReactFlow>
        </div>

        {/* Right Panel - Step Details */}
        {selectedStep && (
          <div className="w-80 border-l bg-background p-4 overflow-y-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Step Details</h3>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setSelectedStep(null)}
                >
                  ×
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="step-name">Step Name</Label>
                  <Input
                    id="step-name"
                    value={selectedStep.name}
                    onChange={(e) => updateStep(selectedStep.id, { name: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="step-description">Description</Label>
                  <Textarea
                    id="step-description"
                    value={selectedStep.description || ''}
                    onChange={(e) => updateStep(selectedStep.id, { description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="step-type">Step Type</Label>
                  <Select
                    value={selectedStep.step_type}
                    onValueChange={(value) => updateStep(selectedStep.id, { step_type: value as Database['public']['Enums']['step_type_enum'] })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {stepTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="step-department">Department</Label>
                  <Select
                    value={selectedStep.department_id || 'none'}
                    onValueChange={(value) => {
                      const selectedDept = departments.find(d => d.id === value);
                      const updates: any = { department_id: value === 'none' ? null : value };
                      if (selectedDept) {
                        updates.step_name = selectedDept.name;
                        updates.description = selectedDept.description || '';
                      }
                      updateStep(selectedStep.id, updates);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No department</SelectItem>
                      {departments
                        .filter(dept => {
                          // Allow current department or departments not used by other steps
                          const usedByOtherStep = steps.some(
                            s => s.id !== selectedStep.id && 
                                 s.department_id === dept.id && 
                                 (s.step_type === 'department' || s.step_type === 'fallback')
                          );
                          return !usedByOtherStep || dept.id === selectedStep.department_id;
                        })
                        .map((dept) => (
                          <SelectItem key={dept.id} value={dept.id}>
                            {dept.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="step-sla">SLA Duration (hours)</Label>
                  <Input
                    id="step-sla"
                    type="number"
                    value={selectedStep.sla_duration || ''}
                    onChange={(e) => updateStep(selectedStep.id, { sla_duration: e.target.value ? parseInt(e.target.value) : null })}
                  />
                </div>

                <div>
                  <Label>Step Order: {selectedStep.step_order}</Label>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Step Modal */}
      {showAddStepForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-96 max-h-[80vh] overflow-y-auto">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Add New Step</h3>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="new-step-type">Step Type</Label>
                  <Select
                    value={newStepData.step_type}
                    onValueChange={(value) => {
                      setNewStepData({ ...newStepData, step_type: value as Database['public']['Enums']['step_type_enum'], department_id: '', name: '' });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {stepTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {(newStepData.step_type === 'department' || newStepData.step_type === 'fallback') && (
                  <div>
                    <Label htmlFor="new-step-department">Department *</Label>
                    <Select
                      value={newStepData.department_id || 'none'}
                      onValueChange={(value) => {
                        if (value !== 'none') {
                          const dept = departments.find(d => d.id === value);
                          setNewStepData({ 
                            ...newStepData, 
                            department_id: value,
                            name: dept?.name || ''
                          });
                        } else {
                          setNewStepData({ ...newStepData, department_id: '', name: '' });
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select department" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select a department</SelectItem>
                        {departments.map((dept) => (
                          <SelectItem key={dept.id} value={dept.id}>
                            {dept.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div>
                  <Label htmlFor="new-step-name">Step Name *</Label>
                  <Input
                    id="new-step-name"
                    value={newStepData.name}
                    onChange={(e) => setNewStepData({ ...newStepData, name: e.target.value })}
                    placeholder="Enter step name"
                  />
                </div>

                <div>
                  <Label htmlFor="new-step-description">Description</Label>
                  <Textarea
                    id="new-step-description"
                    value={newStepData.description}
                    onChange={(e) => setNewStepData({ ...newStepData, description: e.target.value })}
                    placeholder="Enter step description"
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="new-step-sla">SLA Duration (hours)</Label>
                  <Input
                    id="new-step-sla"
                    type="number"
                    value={newStepData.sla_duration}
                    onChange={(e) => setNewStepData({ ...newStepData, sla_duration: e.target.value })}
                    placeholder="Enter SLA duration"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-6">
                <Button 
                  variant="outline" 
                  onClick={() => setShowAddStepForm(false)}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={addStep}
                  disabled={!newStepData.name.trim() || ((newStepData.step_type === 'department' || newStepData.step_type === 'fallback') && !newStepData.department_id)}
                >
                  Add Step
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Create Department & Step Modal */}
      {showCreateDepartmentStepForm && (
        <CreateDepartmentStepModal
          workflowId={workflowId}
          onClose={() => setShowCreateDepartmentStepForm(false)}
          onSuccess={handleDepartmentStepCreated}
        />
      )}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Plus, GitBranch, Square, ArrowDown, Play, Settings, Trash2, ArrowRight, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Database } from '@/integrations/supabase/types';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  restrictToVerticalAxis,
  restrictToParentElement,
} from '@dnd-kit/modifiers';
import { WorkflowStepItem } from './WorkflowStepItem';
import { DecisionRulesEditor } from './DecisionRulesEditor';
import { CreateDepartmentStepModal } from './CreateDepartmentStepModal';

// Use types from Supabase
type WorkflowStep = Database['public']['Tables']['workflow_steps']['Row'];
type Department = Database['public']['Tables']['departments']['Row'];


interface StepRule {
  id?: string;
  rule_order: number;
  rule_type: 'xml_field' | 'workflow_state';
  condition_xpath: string;
  condition_value: string;
  condition_operator: string;
  target_step_id?: string;
  target_department_id?: string;
  workflow_condition?: string;
  compound_conditions?: {
    conditions: Array<{
      xpath: string;
      operator: string;
      value: string;
      logic_operator?: 'AND' | 'OR';
    }>;
  } | null;
  compound_workflow_conditions?: {
    conditions: Array<{
      department_id: string;
      condition: string;
      logic_operator?: 'AND' | 'OR';
    }>;
  } | null;
}

interface WorkflowBuilderProps {
  workflowId: string;
}

export const WorkflowBuilder: React.FC<WorkflowBuilderProps> = ({ workflowId }) => {
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedStep, setSelectedStepState] = useState<WorkflowStep | null>(null);
  const [stepRules, setStepRules] = useState<StepRule[]>([]);
  const [workflowXmlFormat, setWorkflowXmlFormat] = useState<'peppol' | 'legacy' | 'ketenstandaard' | 'agp'>('peppol');
  const [loading, setLoading] = useState(false);
  const [showCreateDepartmentStepModal, setShowCreateDepartmentStepModal] = useState(false);
  const { toast } = useToast();

  // Wrapper to auto-fill step name/description from department when selecting a step
  const setSelectedStep = (step: WorkflowStep | null) => {
    if (step && (step.step_type === 'department' || step.step_type === 'fallback') && step.department_id) {
      const dept = departments.find(d => d.id === step.department_id);
      if (dept) {
        setSelectedStepState({
          ...step,
          name: dept.name,
          description: dept.description || step.description
        });
        return;
      }
    }
    setSelectedStepState(step);
  };

  // Sample XML data for the dropdown (you can replace this with dynamic data)
  const sampleXmlData = `<?xml version="1.0" encoding="utf-8"?>
<Documents>
  <Document>
    <Fields>
      <Field Name="Administratie" Multi="No">
        <Value>1</Value>
      </Field>
      <Field Name="Boekdatum" Multi="No">
        <Value>4-7-2025</Value>
      </Field>
      <Field Name="Dagboek" Multi="No">
        <Value>40</Value>
      </Field>
      <Field Name="Factuur soort" Multi="No">
        <Value>Factuur</Value>
      </Field>
      <Field Name="Boekstuknummer" Multi="No">
        <Value>164731</Value>
      </Field>
      <Field Name=" Crediteur code" Multi="No">
        <Value>6000904</Value>
      </Field>
      <Field Name="Crediteur naam" Multi="No">
        <Value>Tuinvisie B.V.</Value>
      </Field>
      <Field Name="Factuurnummer" Multi="No">
        <Value>2511377</Value>
      </Field>
      <Field Name="Vervaldatum" Multi="No">
        <Value>4-7-2025</Value>
      </Field>
      <Field Name="Factuurdatum WF" Multi="No">
        <Value>03-07-2025</Value>
      </Field>
      <Field Name="Periode" Multi="No">
        <Value>07</Value>
      </Field>
      <Field Name="Jaar" Multi="No">
        <Value>2025</Value>
      </Field>
      <Field Name="Valuta" Multi="No">
        <Value>EUR</Value>
      </Field>
      <Field Name="Factuurbedrag" Multi="No">
        <Value>79,91</Value>
      </Field>
      <Field Name="BTW bedrag" Multi="No">
        <Value>0,00</Value>
      </Field>
      <Field Name="Netto bedrag" Multi="No">
        <Value>66,04</Value>
      </Field>
      <Field Name="Bedrag factuurkorting" Multi="No">
        <Value>1,32</Value>
      </Field>
      <Field Name="Vestiging" Multi="No">
        <Value></Value>
      </Field>
      <Field Name="Afdeling" Multi="No">
        <Value></Value>
      </Field>
      <Field Name="Opmerkingen" Multi="No">
        <Value>50014554 is dit binnen?</Value>
      </Field>
      <Field Name="Post blokkeren Dibis" Multi="No">
        <Value>Nee</Value>
      </Field>
      <Field Name="MatchedFactuur" Multi="No">
        <Value>False</Value>
      </Field>
      <Field Name="SoortFactuur" Multi="No">
        <Value>P</Value>
      </Field>
      <Field Name="WF_gebruiker" Multi="No">
        <Value>rgroot</Value>
      </Field>
      <Field Name="ImageCapture User" Multi="No">
        <Value>Marije Flietstra</Value>
      </Field>
      <Field Name="WF_Functie" Multi="No">
        <Value>Verkoop102</Value>
      </Field>
      <Field Name="ExportPath" Multi="No">
        <Value>\\srv34\\KCN_Share\\Workflow_Export\\Handel</Value>
      </Field>
      <Field Name="Credit" Multi="No">
        <Value>false</Value>
      </Field>
    </Fields>
  </Document>
</Documents>`;

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    loadSteps();
    loadDepartments();
    loadWorkflowFormat();
  }, [workflowId]);

  useEffect(() => {
    const channel = supabase
      .channel(`wf-${workflowId}-departments-steps`)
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

  useEffect(() => {
    if (selectedStep?.step_type === 'decision') {
      loadStepRules(selectedStep.id);
    }
  }, [selectedStep]);

  const loadSteps = async () => {
    try {
      const { data, error } = await supabase
        .from('workflow_steps')
        .select('*')
        .eq('workflow_id', workflowId)
        .order('step_order');

      if (error) throw error;
      
      // Cast the data to match our interface since the database has the correct fields
      const typedSteps = (data || []).map(step => ({
        ...step,
        sla_time_unit: step.sla_time_unit as 'hours' | 'days' | 'months'
      }));
      
      setSteps(typedSteps);
    } catch (error) {
      console.error('Error loading steps:', error);
    }
  };

  const loadDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from('departments')
        .select('*')
        .eq('workflow_id', workflowId)
        .order('name');

      if (error) throw error;
      setDepartments(data || []);
    } catch (error) {
      console.error('Error loading departments:', error);
    }
  };

  const loadWorkflowFormat = async () => {
    try {
      const { data, error } = await supabase
        .from('workflows')
        .select('xml_format')
        .eq('id', workflowId)
        .single();

      if (error) throw error;
      setWorkflowXmlFormat((data?.xml_format as 'peppol' | 'legacy' | 'ketenstandaard' | 'agp') || 'peppol');
    } catch (error) {
      console.error('Error loading workflow format:', error);
    }
  };

  const loadStepRules = async (stepId: string) => {
    try {
      const { data, error } = await supabase
        .from('step_rules')
        .select('*')
        .eq('step_id', stepId)
        .order('rule_order');

      if (error) throw error;
      
      // Cast compound_conditions and compound_workflow_conditions from Json to proper type
      const typedRules = (data || []).map(rule => ({
        ...rule,
        compound_conditions: rule.compound_conditions as StepRule['compound_conditions'],
        compound_workflow_conditions: rule.compound_workflow_conditions as StepRule['compound_workflow_conditions']
      }));
      
      setStepRules(typedRules);
    } catch (error) {
      console.error('Error loading step rules:', error);
    }
  };

  const addStep = async (stepType: 'decision' | 'department' | 'end' | 'fallback') => {
    setLoading(true);
    try {
      const newStep = {
        workflow_id: workflowId,
        step_name: `New ${stepType} step`,
        step_type: stepType,
        step_order: steps.length + 1,
        sla_duration: 24,
        sla_time_unit: 'hours',
        is_start_step: steps.length === 0,
        department_id: departments[0]?.id || null, // Use first department as default
        requires_approval: stepType === 'department'
      };

      const { error } = await supabase
        .from('workflow_steps')
        .insert([newStep]);

      if (error) throw error;

      await loadSteps();
      toast({
        title: "Step Added",
        description: `${stepType} step has been added to the workflow.`,
      });
    } catch (error) {
      console.error('Error adding step:', error);
      toast({
        title: "Error",
        description: "Failed to add step",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDepartmentStepCreated = (department: any, step: any) => {
    // Add the new department to the departments list
    setDepartments(prev => [...prev, department]);
    // Reload steps to get the latest data
    loadSteps();
    // Reload departments to make sure we have the latest data
    loadDepartments();
  };

  const updateStep = async (step: WorkflowStep) => {
    try {
      const { error } = await supabase
        .from('workflow_steps')
        .update({
          name: step.name,
          description: step.description,
          department_id: step.department_id,
          sla_duration: step.sla_duration,
          sla_time_unit: step.sla_time_unit
        })
        .eq('id', step.id);

      if (error) throw error;

      await loadSteps();
      toast({
        title: "Step Updated",
        description: "Step has been updated successfully.",
      });
    } catch (error) {
      console.error('Error updating step:', error);
      toast({
        title: "Error",
        description: "Failed to update step",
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
      const { error: updateTargetError } = await supabase
        .from('step_rules')
        .delete()
        .eq('target_step_id', stepId);
      if (updateTargetError) {
        console.error('Error deleting target rules:', updateTargetError);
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

      await loadSteps();
      setSelectedStep(null);
      toast({
        title: "Step Deleted",
        description: "Step has been removed from the workflow.",
      });
    } catch (error) {
      console.error('Error deleting step:', error);
      toast({
        title: "Error",
        description: "Failed to delete step",
        variant: "destructive",
      });
    }
  };

  const addRule = () => {
    const newRule: StepRule = {
      rule_order: stepRules.length + 1,
      rule_type: 'xml_field',
      condition_xpath: '/Fields/Field[@Name=""]',
      condition_value: '',
      condition_operator: '='
    };
    setStepRules([...stepRules, newRule]);
  };

  const updateRule = (index: number, field: keyof StepRule, value: any) => {
    const updatedRules = [...stepRules];
    updatedRules[index] = { ...updatedRules[index], [field]: value };
    setStepRules(updatedRules);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      setSteps((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over?.id);

        const newItems = arrayMove(items, oldIndex, newIndex);
        
        // Update step orders in the database
        updateStepOrders(newItems);
        
        return newItems;
      });
    }
  };

  const updateStepOrders = async (orderedSteps: WorkflowStep[]) => {
    try {
      const updates = orderedSteps.map((step, index) => ({
        id: step.id,
        step_order: index + 1
      }));

      for (const update of updates) {
        await supabase
          .from('workflow_steps')
          .update({ step_order: update.step_order })
          .eq('id', update.id);
      }

      toast({
        title: "Steps Reordered",
        description: "Workflow steps have been reordered successfully.",
      });
    } catch (error) {
      console.error('Error updating step orders:', error);
      toast({
        title: "Error",
        description: "Failed to reorder steps",
        variant: "destructive",
      });
    }
  };

  const saveRules = async () => {
    if (!selectedStep) return;

    try {
      // Delete existing rules
      await supabase
        .from('step_rules')
        .delete()
        .eq('step_id', selectedStep.id);

      // Insert new rules
      const rulesToInsert = stepRules.map(rule => ({
        step_id: selectedStep.id,
        rule_order: rule.rule_order,
        rule_type: rule.rule_type,
        condition_xpath: rule.condition_xpath,
        condition_value: rule.condition_value,
        condition_operator: rule.condition_operator,
        target_step_id: rule.target_step_id,
        target_department_id: rule.target_department_id,
        workflow_condition: rule.workflow_condition,
        compound_conditions: rule.compound_conditions,
        compound_workflow_conditions: rule.compound_workflow_conditions
      }));

      if (rulesToInsert.length > 0) {
        const { error } = await supabase
          .from('step_rules')
          .insert(rulesToInsert);

        if (error) throw error;
      }

      toast({
        title: "Rules Saved",
        description: "Decision rules have been saved successfully.",
      });
    } catch (error) {
      console.error('Error saving rules:', error);
      toast({
        title: "Error",
        description: "Failed to save rules",
        variant: "destructive",
      });
    }
  };

  const getStepIcon = (stepType: string) => {
    switch (stepType) {
      case 'decision':
        return <GitBranch className="h-4 w-4" />;
      case 'department':
        return <Square className="h-4 w-4" />;
      case 'fallback':
        return <AlertTriangle className="h-4 w-4" />;
      case 'end':
        return <Square className="h-4 w-4" />;
      default:
        return <Square className="h-4 w-4" />;
    }
  };

  const getStepColor = (stepType: string) => {
    switch (stepType) {
      case 'decision':
        return 'bg-blue-100 border-blue-300 text-blue-800';
      case 'department':
        return 'bg-green-100 border-green-300 text-green-800';
      case 'fallback':
        return 'bg-orange-100 border-orange-300 text-orange-800';
      case 'end':
        return 'bg-red-100 border-red-300 text-red-800';
      default:
        return 'bg-gray-100 border-gray-300 text-gray-800';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
      {/* Workflow Steps Panel */}
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Workflow Steps
              <div className="flex gap-2 flex-wrap">
                <Button size="sm" onClick={() => addStep('decision')} disabled={loading}>
                  <GitBranch className="h-4 w-4 mr-1" />
                  Decision
                </Button>
                <Button size="sm" onClick={() => setShowCreateDepartmentStepModal(true)} disabled={loading}>
                  <Square className="h-4 w-4 mr-1" />
                  Department
                </Button>
                <Button size="sm" onClick={() => addStep('end')} disabled={loading}>
                  <Square className="h-4 w-4 mr-1" />
                  End
                </Button>
                <Button size="sm" onClick={() => setShowCreateDepartmentStepModal(true)} variant="outline" disabled={loading}>
                  <Plus className="h-4 w-4 mr-1" />
                  Create Dept & Step
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
              modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            >
              <SortableContext items={steps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-3">
                  {steps.map((step, index) => (
                    <React.Fragment key={step.id}>
                      <WorkflowStepItem
                        step={step as any}
                        departments={departments}
                        isSelected={selectedStep?.id === step.id}
                        onSelect={setSelectedStep as any}
                        onDelete={deleteStep}
                      />
                      {index < steps.length - 1 && (
                        <div className="flex justify-center py-1">
                          <ArrowDown className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </SortableContext>
            </DndContext>
            
            {steps.length === 0 && (
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <div className="text-center">
                  <p className="text-sm">No workflow steps</p>
                  <p className="text-xs">Add steps to start building your workflow</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Step Configuration Panel */}
      <div>
        {selectedStep ? (
          <Card>
            <CardHeader>
              <CardTitle>Configure Step</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="stepName">Step Name</Label>
                <Input
                  id="stepName"
                  value={selectedStep.name}
                  onChange={(e) => setSelectedStep({
                    ...selectedStep,
                    name: e.target.value
                  })}
                />
              </div>

              <div>
                <Label htmlFor="stepDescription">Description</Label>
                <Textarea
                  id="stepDescription"
                  value={selectedStep.description || ''}
                  onChange={(e) => setSelectedStep({
                    ...selectedStep,
                    description: e.target.value
                  })}
                />
              </div>

              {(selectedStep.step_type === 'department' || selectedStep.step_type === 'fallback') && (
                <>
                  <div>
                    <Label htmlFor="department">Department</Label>
                    <Select
                      value={selectedStep.department_id || ''}
                      onValueChange={(value) => {
                        const selectedDept = departments.find(d => d.id === value);
                        setSelectedStep({
                          ...selectedStep,
                          department_id: value,
                          name: selectedDept?.name || selectedStep.name,
                          description: selectedDept?.description || selectedStep.description
                        });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select department" />
                      </SelectTrigger>
                      <SelectContent>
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
                          .map(dept => (
                            <SelectItem key={dept.id} value={dept.id}>
                              {dept.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="slaDuration">SLA Duration</Label>
                    <div className="flex gap-2">
                      <Input
                        id="slaDuration"
                        type="number"
                        min="1"
                        value={selectedStep.sla_duration}
                        onChange={(e) => setSelectedStep({
                          ...selectedStep,
                          sla_duration: parseInt(e.target.value) || 1
                        })}
                        className="flex-1"
                      />
                      <Select
                        value={selectedStep.sla_time_unit}
                        onValueChange={(value: 'hours' | 'days' | 'months') => setSelectedStep({
                          ...selectedStep,
                          sla_time_unit: value
                        })}
                      >
                        <SelectTrigger className="w-24">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hours">Hours</SelectItem>
                          <SelectItem value="days">Days</SelectItem>
                          <SelectItem value="months">Months</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </>
              )}

              <Button onClick={() => updateStep(selectedStep)} className="w-full">
                Update Step
              </Button>

              {selectedStep.step_type === 'decision' && (
                <DecisionRulesEditor
                  rules={stepRules}
                  steps={steps as any}
                  departments={departments}
                  currentStepId={selectedStep.id}
                  xmlData={sampleXmlData}
                  xmlFormat={workflowXmlFormat}
                  onRulesChange={setStepRules}
                  onSaveRules={saveRules}
                />
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center h-32 text-muted-foreground">
              Select a step to configure
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create Department & Step Modal */}
      {showCreateDepartmentStepModal && (
        <CreateDepartmentStepModal
          workflowId={workflowId}
          onClose={() => setShowCreateDepartmentStepModal(false)}
          onSuccess={handleDepartmentStepCreated}
        />
      )}
    </div>
  );
};
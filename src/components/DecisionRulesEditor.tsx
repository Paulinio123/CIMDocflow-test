import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, MoveUp, MoveDown, ChevronDown, ChevronRight, ChevronsUpDown, Save } from 'lucide-react';
import { CompoundConditionsEditor, CompoundConditions } from './CompoundConditionsEditor';
import { CompoundWorkflowConditionsEditor, CompoundWorkflowConditions } from './CompoundWorkflowConditionsEditor';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

interface WorkflowStep {
  id: string;
  name: string;
  step_type: 'decision' | 'department' | 'end';
  department_id?: string | null;
}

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
  compound_conditions?: CompoundConditions | null;
  compound_workflow_conditions?: CompoundWorkflowConditions | null;
}

interface Department {
  id: string;
  name: string;
}

interface DecisionRulesEditorProps {
  rules: StepRule[];
  steps: WorkflowStep[];
  departments: Department[];
  currentStepId: string;
  xmlData?: string;
  xmlFormat?: 'peppol' | 'legacy' | 'ketenstandaard' | 'agp';
  onRulesChange: (rules: StepRule[]) => void;
  onSaveRules: () => void;
}

// Helper function to generate rule summary
const getRuleSummary = (rule: StepRule, steps: WorkflowStep[], departments: Department[]): string => {
  const targetStep = steps.find(s => s.id === rule.target_step_id);
  const targetDept = targetStep?.department_id 
    ? departments.find(d => d.id === targetStep.department_id)
    : null;
  
  let conditionSummary = '';
  
  if (rule.rule_type === 'xml_field' && rule.compound_conditions?.conditions?.length) {
    const conditions = rule.compound_conditions.conditions;
    if (conditions.length === 1) {
      const c = conditions[0];
      const xpathPart = c.xpath?.split('/').pop() || c.xpath || '...';
      conditionSummary = `${xpathPart} ${c.operator} "${c.value || '...'}"`;
    } else {
      conditionSummary = `${conditions.length} conditions`;
    }
  } else if (rule.rule_type === 'workflow_state') {
    const workflowConds = rule.compound_workflow_conditions?.conditions || [];
    if (workflowConds.length === 1) {
      const dept = departments.find(d => d.id === workflowConds[0].department_id);
      conditionSummary = `${workflowConds[0].condition || 'approved'} by ${dept?.name || '...'}`;
    } else if (workflowConds.length > 1) {
      conditionSummary = `${workflowConds.length} workflow conditions`;
    } else {
      // Fallback for old data
      const dept = departments.find(d => d.id === rule.target_department_id);
      conditionSummary = `${rule.workflow_condition || 'approved'} by ${dept?.name || '...'}`;
    }
  }
  
  const targetName = targetStep?.name || 'No target';
  const deptSuffix = targetDept ? ` (${targetDept.name})` : '';
  
  return `${conditionSummary} → ${targetName}${deptSuffix}`;
};

export const DecisionRulesEditor: React.FC<DecisionRulesEditorProps> = ({
  rules,
  steps,
  departments,
  currentStepId,
  xmlData,
  xmlFormat = 'peppol',
  onRulesChange,
  onSaveRules
}) => {
  const [expandedRules, setExpandedRules] = useState<Set<number>>(new Set());

  const addRule = (ruleType: 'xml_field' | 'workflow_state' = 'xml_field') => {
    const newRule: StepRule = {
      rule_order: rules.length + 1,
      rule_type: ruleType,
      condition_xpath: '',
      condition_value: '',
      condition_operator: '=',
      target_department_id: ruleType === 'workflow_state' ? departments[0]?.id : undefined,
      workflow_condition: ruleType === 'workflow_state' ? 'approved' : undefined,
      compound_conditions: {
        conditions: ruleType === 'xml_field' 
          ? [{ xpath: '', operator: '=', value: '' }]
          : []
      },
      compound_workflow_conditions: ruleType === 'workflow_state' ? {
        conditions: [{ department_id: departments[0]?.id || '', condition: 'approved' }]
      } : null
    };
    onRulesChange([...rules, newRule]);
    // Auto-expand the new rule
    setExpandedRules(prev => new Set([...prev, rules.length]));
  };

  const updateRule = (index: number, field: keyof StepRule, value: any) => {
    const updatedRules = [...rules];
    updatedRules[index] = { ...updatedRules[index], [field]: value };
    onRulesChange(updatedRules);
  };

  const deleteRule = (index: number) => {
    const updatedRules = rules.filter((_, i) => i !== index);
    const reorderedRules = updatedRules.map((rule, i) => ({
      ...rule,
      rule_order: i + 1
    }));
    onRulesChange(reorderedRules);
    // Update expanded rules indices
    setExpandedRules(prev => {
      const newSet = new Set<number>();
      prev.forEach(i => {
        if (i < index) newSet.add(i);
        else if (i > index) newSet.add(i - 1);
      });
      return newSet;
    });
  };

  const moveRule = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === rules.length - 1)
    ) {
      return;
    }

    const updatedRules = [...rules];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    [updatedRules[index], updatedRules[targetIndex]] = [updatedRules[targetIndex], updatedRules[index]];
    
    updatedRules[index].rule_order = index + 1;
    updatedRules[targetIndex].rule_order = targetIndex + 1;
    
    onRulesChange(updatedRules);

    // Update expanded state to follow the moved rule
    setExpandedRules(prev => {
      const newSet = new Set<number>();
      prev.forEach(i => {
        if (i === index) newSet.add(targetIndex);
        else if (i === targetIndex) newSet.add(index);
        else newSet.add(i);
      });
      return newSet;
    });
  };

  const toggleRule = (index: number) => {
    setExpandedRules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const expandAll = () => {
    setExpandedRules(new Set(rules.map((_, i) => i)));
  };

  const collapseAll = () => {
    setExpandedRules(new Set());
  };

  const availableSteps = steps.filter(s => s.id !== currentStepId && s.step_type !== 'decision');

  return (
    <div className="border-t pt-6 relative">
      {/* Sticky Header with Actions */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 pb-4 -mt-2 pt-2 border-b mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-medium text-foreground">Decision Rules</h4>
            <p className="text-sm text-muted-foreground">
              {rules.length} rule{rules.length !== 1 ? 's' : ''} defined
            </p>
          </div>
          <div className="flex gap-2 flex-wrap justify-end">
            {rules.length > 0 && (
              <>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={collapseAll}
                  className="text-xs"
                >
                  Collapse All
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={expandAll}
                  className="text-xs"
                >
                  Expand All
                </Button>
              </>
            )}
            <Button size="sm" onClick={() => addRule('xml_field')} className="gap-1">
              <Plus className="h-3 w-3" />
              XML Rule
            </Button>
            <Button size="sm" variant="outline" onClick={() => addRule('workflow_state')} className="gap-1">
              <Plus className="h-3 w-3" />
              Workflow Rule
            </Button>
          </div>
        </div>
      </div>

      {/* Collapsible Rules List */}
      <div className="space-y-2">
        {rules.map((rule, index) => {
          const isExpanded = expandedRules.has(index);
          const summary = getRuleSummary(rule, steps, departments);
          
          return (
            <Collapsible key={index} open={isExpanded} onOpenChange={() => toggleRule(index)}>
              <Card className={cn(
                "border-2 transition-all",
                isExpanded ? "border-primary/30" : "hover:border-primary/20"
              )}>
                <CollapsibleTrigger asChild>
                  <div className="flex items-center gap-2 p-3 cursor-pointer hover:bg-muted/50 transition-colors">
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                    <Badge 
                      variant={rule.rule_type === 'workflow_state' ? 'default' : 'secondary'} 
                      className="text-xs shrink-0"
                    >
                      {rule.rule_type === 'workflow_state' ? 'Workflow' : 'XML'} #{rule.rule_order}
                    </Badge>
                    <span className="text-sm text-muted-foreground truncate flex-1">
                      {summary}
                    </span>
                    <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={() => moveRule(index, 'up')}
                        disabled={index === 0}
                      >
                        <MoveUp className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={() => moveRule(index, 'down')}
                        disabled={index === rules.length - 1}
                      >
                        <MoveDown className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => deleteRule(index)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CollapsibleTrigger>
                
                <CollapsibleContent>
                  <CardContent className="pt-0 pb-4 px-4 border-t">
                    <div className="space-y-3 pt-3">
                      {rule.rule_type === 'xml_field' ? (
                        <div className="bg-muted/30 p-3 rounded-md border border-border/30">
                          <div className="flex items-center justify-between mb-2">
                            <label className="text-sm font-medium text-foreground">
                              Compound Conditions
                            </label>
                            <Badge variant="outline" className="text-xs">
                              {rule.compound_conditions?.conditions?.length || 0} condition(s)
                            </Badge>
                          </div>
                          <CompoundConditionsEditor
                            compoundConditions={rule.compound_conditions || {
                              conditions: [{ xpath: '', operator: '=', value: '' }]
                            }}
                            xmlData={xmlData}
                            xmlFormat={xmlFormat}
                            onChange={(conditions) => updateRule(index, 'compound_conditions', conditions)}
                          />
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {/* Compound Workflow State Conditions */}
                          <div className="bg-muted/30 p-3 rounded-md border border-border/30">
                            <div className="flex items-center justify-between mb-2">
                              <label className="text-sm font-medium text-foreground">
                                Workflow Conditions
                              </label>
                              <Badge variant="outline" className="text-xs">
                                {rule.compound_workflow_conditions?.conditions?.length || 0} condition(s)
                              </Badge>
                            </div>
                            <CompoundWorkflowConditionsEditor
                              compoundConditions={rule.compound_workflow_conditions || { 
                                conditions: [{ department_id: departments[0]?.id || '', condition: 'approved' }] 
                              }}
                              departments={departments}
                              onChange={(conditions) => updateRule(index, 'compound_workflow_conditions', conditions)}
                            />
                          </div>
                          
                          {/* AND indicator between workflow conditions and XML conditions */}
                          {(rule.compound_conditions?.conditions?.length || 0) > 0 && (
                            <div className="flex justify-center py-1">
                              <Badge className="bg-primary/10 text-primary border-primary/20 font-semibold px-4">
                                AND
                              </Badge>
                            </div>
                          )}
                          
                          {/* Optional XML conditions for workflow rules */}
                          <div className="bg-muted/30 p-3 rounded-md border border-border/30">
                            <div className="flex items-center justify-between mb-2">
                              <label className="text-sm font-medium text-foreground">
                                Additional XML Conditions (optional)
                              </label>
                              <Badge variant="outline" className="text-xs">
                                {rule.compound_conditions?.conditions?.length || 0} condition(s)
                              </Badge>
                            </div>
                            <CompoundConditionsEditor
                              compoundConditions={rule.compound_conditions || { conditions: [] }}
                              xmlData={xmlData}
                              xmlFormat={xmlFormat}
                              onChange={(conditions) => updateRule(index, 'compound_conditions', conditions)}
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="text-sm font-medium text-foreground mb-1 block">
                          Target Step
                        </label>
                        <Select
                          value={rule.target_step_id || ''}
                          onValueChange={(value) => updateRule(index, 'target_step_id', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select step to route to" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableSteps.map(step => {
                              const department = step.department_id 
                                ? departments.find(d => d.id === step.department_id)
                                : null;
                              
                              return (
                                <SelectItem key={step.id} value={step.id}>
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="text-xs">
                                      {step.step_type}
                                    </Badge>
                                    {step.name}
                                    {department && (
                                      <span className="text-xs text-muted-foreground">
                                        ({department.name})
                                      </span>
                                    )}
                                  </div>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          );
        })}
      </div>

      {rules.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex items-center justify-center h-24 text-muted-foreground">
            <div className="text-center">
              <p className="text-sm">No rules defined</p>
              <p className="text-xs">Add rules to control workflow routing</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Floating Save Button */}
      {rules.length > 0 && (
        <div className="sticky bottom-4 flex justify-end mt-4 pointer-events-none">
          <Button 
            onClick={onSaveRules} 
            className="shadow-lg pointer-events-auto gap-2"
            size="lg"
          >
            <Save className="h-4 w-4" />
            Save Rules
          </Button>
        </div>
      )}
    </div>
  );
};

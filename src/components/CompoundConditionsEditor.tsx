import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';
import { XmlFieldSelector } from './XmlFieldSelector';

export interface Condition {
  xpath: string;
  operator: string;
  value: string;
  logic_operator?: 'AND' | 'OR'; // Connects this condition to the next one
}

export interface CompoundConditions {
  conditions: Condition[];
}

interface CompoundConditionsEditorProps {
  compoundConditions: CompoundConditions | null;
  xmlData?: string;
  xmlFormat?: 'peppol' | 'legacy' | 'ketenstandaard' | 'agp';
  onChange: (conditions: CompoundConditions) => void;
}

export const CompoundConditionsEditor: React.FC<CompoundConditionsEditorProps> = ({
  compoundConditions,
  xmlData,
  xmlFormat = 'peppol',
  onChange
}) => {
  const conditions = compoundConditions?.conditions || [];

  const addCondition = () => {
    const newCondition: Condition = {
      xpath: '',
      operator: '=',
      value: ''
    };
    
    // Set logic_operator on the PREVIOUS condition (to connect it to the new one)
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

  const updateCondition = (index: number, field: keyof Condition, value: any) => {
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

  return (
    <div className="space-y-3">
      {conditions.map((condition, index) => (
        <div key={index} className="space-y-3">
          <div className="border border-border/50 rounded-md p-3 bg-muted/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground">
                Condition {index + 1}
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
                  XML Field
                </label>
                <XmlFieldSelector
                  value={condition.xpath}
                  onValueChange={(value) => updateCondition(index, 'xpath', value)}
                  placeholder="Select XML field"
                  xmlData={xmlData}
                  xmlFormat={xmlFormat}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className={condition.operator === 'is_empty' || condition.operator === 'is_not_empty' ? 'col-span-3' : ''}>
                  <label className="text-xs font-medium text-foreground mb-1 block">
                    Operator
                  </label>
                  <Select
                    value={condition.operator}
                    onValueChange={(value) => updateCondition(index, 'operator', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-background z-50">
                      <SelectItem value="=">=</SelectItem>
                      <SelectItem value="!=">!=</SelectItem>
                      <SelectItem value=">">{">"}</SelectItem>
                      <SelectItem value="<">{"<"}</SelectItem>
                      <SelectItem value=">=">{"≥"}</SelectItem>
                      <SelectItem value="<=">{"≤"}</SelectItem>
                      <SelectItem value="contains">contains</SelectItem>
                      <SelectItem value="starts_with">starts with</SelectItem>
                      <SelectItem value="ends_with">ends with</SelectItem>
                      <SelectItem value="is_empty">is empty</SelectItem>
                      <SelectItem value="is_not_empty">is not empty</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {condition.operator !== 'is_empty' && condition.operator !== 'is_not_empty' && (
                  <div className="col-span-2">
                    <label className="text-xs font-medium text-foreground mb-1 block">
                      Value
                    </label>
                    <Input
                      placeholder="Expected value"
                      value={condition.value}
                      onChange={(e) => updateCondition(index, 'value', e.target.value)}
                      className="h-9"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Show AND/OR selector between conditions (except after the last one) */}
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
        Add Condition
      </Button>
    </div>
  );
};

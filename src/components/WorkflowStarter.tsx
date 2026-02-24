import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Play } from 'lucide-react';
import { useWorkflowEngine } from '@/hooks/useWorkflowEngine';

interface WorkflowStarterProps {
  workflowId: string;
  workflowName: string;
}

export const WorkflowStarter: React.FC<WorkflowStarterProps> = ({ workflowId, workflowName }) => {
  const [documentData, setDocumentData] = useState({
    fields: [
      { name: 'WF_Functie', value: '' },
      { name: 'Amount', value: '' },
      { name: 'Department', value: '' }
    ],
    metadata: {
      submittedBy: '',
      description: ''
    }
  });

  const { startWorkflow, loading } = useWorkflowEngine();

  const handleFieldChange = (index: number, value: string) => {
    const updatedFields = [...documentData.fields];
    updatedFields[index].value = value;
    setDocumentData({
      ...documentData,
      fields: updatedFields
    });
  };

  const handleStart = async () => {
    await startWorkflow(workflowId, documentData);
    
    // Reset form
    setDocumentData({
      fields: [
        { name: 'WF_Functie', value: '' },
        { name: 'Amount', value: '' },
        { name: 'Department', value: '' }
      ],
      metadata: {
        submittedBy: '',
        description: ''
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Play className="h-5 w-5" />
          Start {workflowName}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {documentData.fields.map((field, index) => (
            <div key={field.name} className="space-y-2">
              <Label htmlFor={field.name}>{field.name}</Label>
              <Input
                id={field.name}
                value={field.value}
                onChange={(e) => handleFieldChange(index, e.target.value)}
                placeholder={`Enter ${field.name}`}
              />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <Label htmlFor="submittedBy">Submitted By</Label>
          <Input
            id="submittedBy"
            value={documentData.metadata.submittedBy}
            onChange={(e) => setDocumentData({
              ...documentData,
              metadata: { ...documentData.metadata, submittedBy: e.target.value }
            })}
            placeholder="Your name"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={documentData.metadata.description}
            onChange={(e) => setDocumentData({
              ...documentData,
              metadata: { ...documentData.metadata, description: e.target.value }
            })}
            placeholder="Describe this workflow request..."
          />
        </div>

        <Button 
          onClick={handleStart} 
          disabled={loading || !documentData.fields.some(f => f.value.trim())}
          className="w-full"
        >
          {loading ? 'Starting...' : 'Start Workflow'}
        </Button>

        <div className="text-xs text-muted-foreground bg-muted p-3 rounded">
          <strong>Document Data Preview:</strong>
          <pre className="mt-1 overflow-auto">
            {JSON.stringify(documentData, null, 2)}
          </pre>
        </div>
      </CardContent>
    </Card>
  );
};
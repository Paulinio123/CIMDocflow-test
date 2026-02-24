-- Clean up the incorrect task for newtest7 and route it properly
-- First, mark the incorrect task as completed
UPDATE workflow_tasks 
SET status = 'completed', 
    action_taken = 'request_advice',
    comments = 'System correction: routed to proper department step',
    completed_at = NOW()
WHERE id = 'f1e27445-a49a-4762-bc0d-e2ffc06ac145';

-- Create a proper task for the Verkoop202 step
INSERT INTO workflow_tasks (
  workflow_instance_id,
  step_id,
  assigned_department_id,
  assigned_user_id,
  status,
  expires_at
) VALUES (
  'e1effa07-5c09-47c2-ba3d-6857622a4032',
  '2aea334a-f7ac-4601-bc15-806aa4e847fe', -- Verkoop202 step ID
  '6b630c9d-e6cf-4dca-964a-3f72da5d104a', -- Verkoop202 department ID
  NULL,
  'pending',
  '2099-12-31 23:59:59+00'
);

-- Update the workflow instance current step
UPDATE workflow_instances 
SET current_step_id = '2aea334a-f7ac-4601-bc15-806aa4e847fe'
WHERE id = 'e1effa07-5c09-47c2-ba3d-6857622a4032';
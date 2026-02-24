-- Final cleanup: Remove duplicate tasks and make all pending tasks department-level
WITH duplicate_tasks AS (
  SELECT 
    wt.id,
    wt.workflow_instance_id,
    wt.assigned_department_id,
    wt.step_id,
    ROW_NUMBER() OVER (
      PARTITION BY wt.workflow_instance_id, wt.assigned_department_id, wt.step_id 
      ORDER BY wt.created_at
    ) as rn
  FROM workflow_tasks wt
  WHERE wt.status = 'pending'
    AND wt.created_at > NOW() - INTERVAL '2 hours'
)
DELETE FROM workflow_tasks 
WHERE id IN (
  SELECT id FROM duplicate_tasks WHERE rn > 1
);

-- Update all pending tasks to be department-level (remove assigned_user_id)
UPDATE workflow_tasks 
SET assigned_user_id = NULL 
WHERE status = 'pending' 
  AND created_at > NOW() - INTERVAL '2 hours'
  AND assigned_user_id IS NOT NULL;
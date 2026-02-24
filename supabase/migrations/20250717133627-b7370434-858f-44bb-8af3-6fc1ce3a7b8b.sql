-- Clean up any remaining duplicate tasks from the same workflow instance
-- This removes duplicate tasks that point to the same workflow instance
WITH duplicate_tasks AS (
  SELECT 
    wt.id,
    wt.workflow_instance_id,
    wi.document_data->>'fileName' as doc_name,
    ROW_NUMBER() OVER (
      PARTITION BY wt.workflow_instance_id, wt.assigned_user_id, wt.step_id 
      ORDER BY wt.created_at
    ) as rn
  FROM workflow_tasks wt
  JOIN workflow_instances wi ON wt.workflow_instance_id = wi.id
  WHERE wi.created_at > NOW() - INTERVAL '24 hours'
)
DELETE FROM workflow_tasks 
WHERE id IN (
  SELECT id FROM duplicate_tasks WHERE rn > 1
);
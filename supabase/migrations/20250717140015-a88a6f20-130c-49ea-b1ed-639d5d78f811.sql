-- Clean up duplicate workflow instances for the same document within 30 minutes
-- Keep the oldest instance and merge tasks to it
WITH duplicate_instances AS (
  SELECT 
    wi.id,
    wi.document_data->>'fileName' as doc_name,
    wi.created_at,
    wi.workflow_id,
    ROW_NUMBER() OVER (
      PARTITION BY wi.workflow_id, wi.document_data->>'fileName'
      ORDER BY wi.created_at ASC  -- Keep the oldest instance
    ) as rn
  FROM workflow_instances wi
  WHERE wi.created_at > NOW() - INTERVAL '30 minutes'
    AND wi.document_data->>'fileName' IS NOT NULL
),
instances_to_delete AS (
  SELECT id FROM duplicate_instances WHERE rn > 1
),
tasks_to_update AS (
  -- Update tasks from duplicate instances to point to the kept instance
  UPDATE workflow_tasks 
  SET workflow_instance_id = (
    SELECT di.id 
    FROM duplicate_instances di 
    WHERE di.doc_name = (
      SELECT wi.document_data->>'fileName' 
      FROM workflow_instances wi 
      WHERE wi.id = workflow_tasks.workflow_instance_id
    )
    AND di.rn = 1
    AND di.workflow_id = (
      SELECT wi.workflow_id 
      FROM workflow_instances wi 
      WHERE wi.id = workflow_tasks.workflow_instance_id
    )
  )
  WHERE workflow_instance_id IN (SELECT id FROM instances_to_delete)
  RETURNING workflow_instance_id
)
-- Delete the duplicate instances
DELETE FROM workflow_instances 
WHERE id IN (SELECT id FROM instances_to_delete);
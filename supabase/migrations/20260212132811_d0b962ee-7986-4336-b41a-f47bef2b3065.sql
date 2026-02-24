
-- Delete all related records for duplicate workflow instances
-- Use a CTE to identify duplicates once

WITH duplicates AS (
  SELECT id as instance_id FROM (
    SELECT id,
      ROW_NUMBER() OVER (
        PARTITION BY workflow_id, document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
),
duplicate_tasks AS (
  SELECT wt.id as task_id 
  FROM workflow_tasks wt 
  INNER JOIN duplicates d ON wt.workflow_instance_id = d.instance_id
)
-- First: delete sent_emails referencing duplicate tasks
DELETE FROM sent_emails 
WHERE task_id IN (SELECT task_id FROM duplicate_tasks)
   OR workflow_instance_id IN (SELECT instance_id FROM duplicates);

-- Delete advice_notifications via advice_requests
WITH duplicates AS (
  SELECT id as instance_id FROM (
    SELECT id,
      ROW_NUMBER() OVER (
        PARTITION BY workflow_id, document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
)
DELETE FROM advice_notifications 
WHERE advice_request_id IN (
  SELECT ar.id FROM advice_requests ar 
  INNER JOIN duplicates d ON ar.workflow_instance_id = d.instance_id
);

-- Delete advice_requests
WITH duplicates AS (
  SELECT id as instance_id FROM (
    SELECT id,
      ROW_NUMBER() OVER (
        PARTITION BY workflow_id, document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
)
DELETE FROM advice_requests WHERE workflow_instance_id IN (SELECT instance_id FROM duplicates);

-- Delete task_notifications
WITH duplicates AS (
  SELECT id as instance_id FROM (
    SELECT id,
      ROW_NUMBER() OVER (
        PARTITION BY workflow_id, document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
)
DELETE FROM task_notifications WHERE workflow_instance_id IN (SELECT instance_id FROM duplicates);

-- Delete document_activities
WITH duplicates AS (
  SELECT id as instance_id FROM (
    SELECT id,
      ROW_NUMBER() OVER (
        PARTITION BY workflow_id, document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
)
DELETE FROM document_activities WHERE workflow_instance_id IN (SELECT instance_id FROM duplicates);

-- Delete workflow_tasks
WITH duplicates AS (
  SELECT id as instance_id FROM (
    SELECT id,
      ROW_NUMBER() OVER (
        PARTITION BY workflow_id, document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
)
DELETE FROM workflow_tasks WHERE workflow_instance_id IN (SELECT instance_id FROM duplicates);

-- Finally delete the duplicate instances
WITH duplicates AS (
  SELECT id as instance_id FROM (
    SELECT id,
      ROW_NUMBER() OVER (
        PARTITION BY workflow_id, document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
)
DELETE FROM workflow_instances WHERE id IN (SELECT instance_id FROM duplicates);

-- Add unique index to prevent future duplicates
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_workflow_filename 
ON workflow_instances (workflow_id, (document_data->>'fileName'))
WHERE document_data->>'fileName' IS NOT NULL;


-- Clean up duplicate workflow instances for Groenhart
-- Keep only the oldest instance for each fileName

-- Step 1: Identify duplicates to delete (keep oldest)
WITH duplicates AS (
  SELECT 
    id,
    document_data->>'fileName' as filename,
    created_at,
    ROW_NUMBER() OVER (
      PARTITION BY document_data->>'fileName' 
      ORDER BY created_at ASC
    ) as rn
  FROM workflow_instances 
  WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
    AND document_data->>'fileName' IS NOT NULL
),
ids_to_delete AS (
  SELECT id FROM duplicates WHERE rn > 1
)

-- Delete advice notifications related to tasks being deleted
DELETE FROM advice_notifications 
WHERE advice_request_id IN (
  SELECT ar.id FROM advice_requests ar
  JOIN workflow_tasks wt ON ar.task_id = wt.id
  WHERE wt.workflow_instance_id IN (SELECT id FROM ids_to_delete)
);

-- Delete advice requests for tasks being deleted
WITH duplicates AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY document_data->>'fileName' 
      ORDER BY created_at ASC
    ) as rn
  FROM workflow_instances 
  WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
    AND document_data->>'fileName' IS NOT NULL
),
ids_to_delete AS (
  SELECT id FROM duplicates WHERE rn > 1
)
DELETE FROM advice_requests 
WHERE task_id IN (
  SELECT wt.id FROM workflow_tasks wt 
  WHERE wt.workflow_instance_id IN (SELECT id FROM ids_to_delete)
);

-- Delete task notifications for duplicate instances
WITH duplicates AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY document_data->>'fileName' 
      ORDER BY created_at ASC
    ) as rn
  FROM workflow_instances 
  WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
    AND document_data->>'fileName' IS NOT NULL
),
ids_to_delete AS (
  SELECT id FROM duplicates WHERE rn > 1
)
DELETE FROM task_notifications WHERE workflow_instance_id IN (SELECT id FROM ids_to_delete);

-- Delete document activities for duplicate instances
WITH duplicates AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY document_data->>'fileName' 
      ORDER BY created_at ASC
    ) as rn
  FROM workflow_instances 
  WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
    AND document_data->>'fileName' IS NOT NULL
),
ids_to_delete AS (
  SELECT id FROM duplicates WHERE rn > 1
)
DELETE FROM document_activities WHERE workflow_instance_id IN (SELECT id FROM ids_to_delete);

-- Delete sent emails for duplicate instances
WITH duplicates AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY document_data->>'fileName' 
      ORDER BY created_at ASC
    ) as rn
  FROM workflow_instances 
  WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
    AND document_data->>'fileName' IS NOT NULL
),
ids_to_delete AS (
  SELECT id FROM duplicates WHERE rn > 1
)
DELETE FROM sent_emails WHERE workflow_instance_id IN (SELECT id FROM ids_to_delete);

-- Delete workflow tasks for duplicate instances
WITH duplicates AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY document_data->>'fileName' 
      ORDER BY created_at ASC
    ) as rn
  FROM workflow_instances 
  WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
    AND document_data->>'fileName' IS NOT NULL
),
ids_to_delete AS (
  SELECT id FROM duplicates WHERE rn > 1
)
DELETE FROM workflow_tasks WHERE workflow_instance_id IN (SELECT id FROM ids_to_delete);

-- Finally delete the duplicate workflow instances
WITH duplicates AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (
      PARTITION BY document_data->>'fileName' 
      ORDER BY created_at ASC
    ) as rn
  FROM workflow_instances 
  WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
    AND document_data->>'fileName' IS NOT NULL
)
DELETE FROM workflow_instances WHERE id IN (SELECT id FROM duplicates WHERE rn > 1);

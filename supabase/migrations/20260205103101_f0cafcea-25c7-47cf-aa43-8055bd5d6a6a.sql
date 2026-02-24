
-- Clean up ALL duplicates for Groenhart company
-- Keep only the oldest record (first created_at) for each unique fileName

-- First, delete related data for duplicate workflow instances
DELETE FROM advice_notifications 
WHERE advice_request_id IN (
  SELECT ar.id FROM advice_requests ar
  JOIN workflow_tasks wt ON ar.task_id = wt.id
  WHERE wt.workflow_instance_id IN (
    SELECT id FROM (
      SELECT 
        id,
        ROW_NUMBER() OVER (
          PARTITION BY document_data->>'fileName' 
          ORDER BY created_at ASC
        ) as rn
      FROM workflow_instances
      WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
        AND document_data->>'fileName' IS NOT NULL
    ) ranked
    WHERE rn > 1
  )
);

-- Delete advice requests for duplicate instances
DELETE FROM advice_requests
WHERE task_id IN (
  SELECT wt.id FROM workflow_tasks wt
  WHERE wt.workflow_instance_id IN (
    SELECT id FROM (
      SELECT 
        id,
        ROW_NUMBER() OVER (
          PARTITION BY document_data->>'fileName' 
          ORDER BY created_at ASC
        ) as rn
      FROM workflow_instances
      WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
        AND document_data->>'fileName' IS NOT NULL
    ) ranked
    WHERE rn > 1
  )
);

-- Delete task notifications for duplicate instances
DELETE FROM task_notifications
WHERE workflow_instance_id IN (
  SELECT id FROM (
    SELECT 
      id,
      ROW_NUMBER() OVER (
        PARTITION BY document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
      AND document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
);

-- Delete document activities for duplicate instances
DELETE FROM document_activities
WHERE workflow_instance_id IN (
  SELECT id FROM (
    SELECT 
      id,
      ROW_NUMBER() OVER (
        PARTITION BY document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
      AND document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
);

-- Delete sent emails for duplicate instances
DELETE FROM sent_emails
WHERE workflow_instance_id IN (
  SELECT id FROM (
    SELECT 
      id,
      ROW_NUMBER() OVER (
        PARTITION BY document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
      AND document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
);

-- Delete workflow tasks for duplicate instances
DELETE FROM workflow_tasks
WHERE workflow_instance_id IN (
  SELECT id FROM (
    SELECT 
      id,
      ROW_NUMBER() OVER (
        PARTITION BY document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
      AND document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
);

-- Finally delete the duplicate workflow instances
DELETE FROM workflow_instances
WHERE id IN (
  SELECT id FROM (
    SELECT 
      id,
      ROW_NUMBER() OVER (
        PARTITION BY document_data->>'fileName' 
        ORDER BY created_at ASC
      ) as rn
    FROM workflow_instances
    WHERE company_id = 'f0b3c687-b36e-4214-900d-a10003d4047d'
      AND document_data->>'fileName' IS NOT NULL
  ) ranked
  WHERE rn > 1
);

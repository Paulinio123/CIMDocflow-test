-- Reset exported flag for 19 Groenhart documents from 2026-02-12
UPDATE workflow_instances 
SET exported_to_docflowuit = false, exported_at = null 
WHERE id IN (
  '1783cca6-e373-4321-ac5a-d7fdb2b20ae9',
  'd201fd3e-cbe2-4027-a2f5-d3d34b27fe3c',
  '089ff276-97b4-4e0b-bffa-b542d3b0ec3a',
  '7d94799b-a2eb-4123-9798-caafc40e5fd8',
  '3f6fb9c5-c657-40be-ba7a-43d14edb3ebc',
  '53929494-4ab4-4d0b-8f82-2cea68eb0228',
  'ebd188a0-f533-4a66-9193-4043f4fca67c',
  '465946a0-567a-4f4c-84a7-bb0d1bbcd43d',
  '2277390c-9ec0-4845-83b2-3ceaf706dcc4',
  'b42444af-fd2a-4935-872b-86cedc15bd0f',
  '33beabdd-6c67-42ca-94b8-446d6c3ffce2',
  'f5f1257e-7ae6-4153-8054-46042557d186',
  'd483f471-efaa-4bf2-b789-b5015658ff9d',
  'c0924e15-a2f8-48a6-a202-eabc86e3b2e1',
  '34ef5cba-64c4-4e0b-a32a-4fe0b8b97a01',
  '67934590-4e81-4b35-86b6-677dff8505ca',
  '3f5a506c-6af7-40e8-a960-1b081c1d9cdb',
  '896e74ec-8b6b-4f61-a3b5-31048d1ee19b',
  '2f33ea5d-8973-4dd6-bcce-8b2b447932f5'
);
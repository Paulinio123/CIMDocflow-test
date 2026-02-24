-- Set fallback department for Ketenstandaard test workflow
UPDATE public.workflows 
SET fallback_department_id = '175b467c-5a66-43e2-bc64-0d340f121bea'
WHERE id = '39566eed-0734-4431-ad0b-fd13af0eb001';

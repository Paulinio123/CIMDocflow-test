-- Fix the inkoop2 department by linking it to the correct workflow
UPDATE departments 
SET workflow_id = 'c9763fff-306d-47ed-b241-8497c75d536a' 
WHERE name = 'inkoop2';
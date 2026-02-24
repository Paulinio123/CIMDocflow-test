-- Fix HR department assignment issue
-- The workflow step points to HR department 'ea65b858-c930-4aee-ac56-88b19e2a3dbb' but no users are assigned to it
-- Add the admin user to this HR department so tasks can be created

INSERT INTO user_departments (user_id, department_id, role) 
VALUES ('f3f311c3-3616-4c38-982e-da7e99888cf6', 'ea65b858-c930-4aee-ac56-88b19e2a3dbb', 'admin')
ON CONFLICT (user_id, department_id) DO NOTHING;
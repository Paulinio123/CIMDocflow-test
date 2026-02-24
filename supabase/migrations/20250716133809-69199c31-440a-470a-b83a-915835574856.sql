-- Ensure admin@admin.com user has admin role in a department
-- First, let's make sure we have a system administration department
INSERT INTO departments (name, description) 
VALUES ('System Administration', 'System administration and user management')
ON CONFLICT DO NOTHING;

-- Get the admin user ID and system admin department ID
DO $$
DECLARE
    admin_user_id UUID;
    admin_dept_id UUID;
BEGIN
    -- Get admin user ID from profiles table
    SELECT user_id INTO admin_user_id 
    FROM profiles 
    WHERE email = 'admin@admin.com' 
    LIMIT 1;
    
    -- Get system admin department ID
    SELECT id INTO admin_dept_id 
    FROM departments 
    WHERE name = 'System Administration' 
    LIMIT 1;
    
    -- If both exist, ensure admin user has admin role
    IF admin_user_id IS NOT NULL AND admin_dept_id IS NOT NULL THEN
        INSERT INTO user_departments (user_id, department_id, role)
        VALUES (admin_user_id, admin_dept_id, 'admin')
        ON CONFLICT (user_id, department_id) DO UPDATE SET role = 'admin';
    END IF;
END $$;
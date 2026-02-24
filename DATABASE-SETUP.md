# CIM Docflow - Database Setup Guide

This guide explains how to set up a clean Supabase database for the CIM Docflow application on a new server.

## Supabase Connection Details

**Project Information:**
- **Project ID**: zlfrslthrfhvmuletyil
- **Project URL**: https://zlfrslthrfhvmuletyil.supabase.co
- **Anon Key**: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpsZnJzbHRocmZodm11bGV0eWlsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2NTU2ODIsImV4cCI6MjA2ODIzMTY4Mn0.kFi6JPyGN3zvj7IvEFjD0Z_qoVsySITb2HqFwESt7jE

## Database Schema Overview

The database is already configured with the following tables:

### Core Tables

1. **profiles** - User profile information
   - Links to auth.users
   - Stores: email, first_name, last_name, logo_url

2. **user_roles** - Role-based access control
   - Roles: admin, moderator, user
   - First user with email `admin@kcnl.eu` gets admin role automatically

3. **departments** - Organizational departments
   - Used for workflow routing and task assignment

4. **user_departments** - Maps users to departments
   - Links users with their department memberships

### Workflow Tables

5. **workflows** - Workflow definitions
   - Defines document processing workflows
   - Contains fallback department and step configuration

6. **workflow_steps** - Individual workflow steps
   - Contains: name, description, step_order, position, SLA settings
   - Links to departments for assignment

7. **workflow_departments** - Workflow-department relationships
   - Defines which departments are involved in each workflow

8. **workflow_transitions** - Step-to-step transitions
   - Defines how documents move between steps
   - Contains condition logic for routing decisions

9. **step_rules** - Step routing rules
   - XPath-based XML field evaluation
   - Conditional routing based on document content

10. **workflow_instances** - Active workflow executions
    - Tracks document processing status
    - Contains document_data (JSONB)
    - Export status tracking

11. **workflow_tasks** - User tasks
    - Assigned to users/departments
    - Tracks completion status and actions

### Other Tables

12. **advice_requests** - User advice/consultation requests
13. **advice_notifications** - Notifications for advice system
14. **email_credentials** - Email sending configuration (admin only)

## Clean Database State

For a new deployment, all tables should be **empty** except:

### Required Initial Data

1. **First Admin User**:
   - Create a user with email: `admin@kcnl.eu`
   - This user will automatically receive admin role
   - All other users will get 'user' role by default

## Database Setup Steps

### Option 1: Automatic Setup (Recommended)

The database schema is already deployed via Supabase migrations. Tables are created automatically, but empty.

### Option 2: Manual Verification

1. **Access Supabase Dashboard**:
   ```
   https://supabase.com/dashboard/project/zlfrslthrfhvmuletyil
   ```

2. **Verify Tables Exist**:
   - Go to Table Editor
   - Confirm all tables listed above are present
   - Confirm RLS (Row Level Security) is enabled on all tables

3. **Check Edge Functions**:
   - Go to Edge Functions section
   - Verify `export-completed-documents` function exists

## Row Level Security (RLS) Policies

All tables have RLS enabled with the following patterns:

### General Access
- Most tables: All authenticated users can view and manage
- Secure by default: No public access without authentication

### Admin-Only Tables
- `email_credentials`: Only admins can manage
- `user_roles`: Only admins can manage roles

### User-Specific Tables
- `profiles`: Users can view all, update their own
- `advice_requests`: Users can view their own requests
- `advice_notifications`: Users can view their own notifications

## First-Time Setup Checklist

- [ ] Confirm Supabase project is accessible at: https://zlfrslthrfhvmuletyil.supabase.co
- [ ] Verify all tables exist in Table Editor
- [ ] Confirm RLS is enabled on all tables
- [ ] Create first admin user with email: `admin@kcnl.eu`
- [ ] Verify admin role was auto-assigned
- [ ] Test authentication login
- [ ] Verify edge function `export-completed-documents` exists

## Accessing the Database

### Via Supabase Dashboard
```
https://supabase.com/dashboard/project/zlfrslthrfhvmuletyil
```

### Via SQL Editor
```
https://supabase.com/dashboard/project/zlfrslthrfhvmuletyil/sql/new
```

### Via Local Development
```bash
# Check status
npx supabase status

# Access database
npx supabase db dump --local > backup.sql
```

## Common Database Operations

### Clear All Data (Keep Schema)
```sql
-- Run in SQL Editor to clear all data
TRUNCATE TABLE workflow_tasks CASCADE;
TRUNCATE TABLE workflow_instances CASCADE;
TRUNCATE TABLE step_rules CASCADE;
TRUNCATE TABLE workflow_transitions CASCADE;
TRUNCATE TABLE workflow_departments CASCADE;
TRUNCATE TABLE workflow_steps CASCADE;
TRUNCATE TABLE workflows CASCADE;
TRUNCATE TABLE user_departments CASCADE;
TRUNCATE TABLE departments CASCADE;
TRUNCATE TABLE advice_notifications CASCADE;
TRUNCATE TABLE advice_requests CASCADE;
TRUNCATE TABLE email_credentials CASCADE;
TRUNCATE TABLE user_roles CASCADE;
TRUNCATE TABLE profiles CASCADE;
```

### Verify Empty Tables
```sql
SELECT 
  schemaname,
  tablename,
  (
    SELECT COUNT(*) 
    FROM pg_catalog.pg_class c
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = schemaname 
    AND c.relname = tablename
  ) as row_count
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;
```

### Create First Admin User
```sql
-- First create the auth user (via Supabase Auth UI or API)
-- Then verify the role was assigned:
SELECT 
  p.email,
  ur.role
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.user_id
WHERE p.email = 'admin@kcnl.eu';
```

## Storage Buckets

The application uses one storage bucket:

- **documents**: Public bucket for document storage
  - PDF files
  - XML files
  - Exported documents

Verify bucket exists at:
```
https://supabase.com/dashboard/project/zlfrslthrfhvmuletyil/storage/buckets
```

## Edge Functions

### export-completed-documents
- **URL**: https://zlfrslthrfhvmuletyil.supabase.co/functions/v1/export-completed-documents
- **Purpose**: Exports completed workflow instances to DocflowUit
- **Authentication**: Requires valid Supabase auth

View function logs:
```
https://supabase.com/dashboard/project/zlfrslthrfhvmuletyil/functions/export-completed-documents/logs
```

## Troubleshooting

### Cannot See Data
- Check RLS policies are configured correctly
- Verify user is authenticated
- Check user has proper role assignments

### Tables Not Found
- Run migrations: `npx supabase db reset --local`
- Verify project ID in configuration
- Check Supabase project status

### Permission Denied
- Verify RLS policies allow the operation
- Check user authentication status
- Confirm user role assignments

### Edge Function Errors
- Check function logs in Supabase dashboard
- Verify environment secrets are set
- Test with Postman/curl directly

## Security Notes

1. **Never commit credentials** - The anon key is safe for client-side use
2. **Service role key** - Keep service role key secret (admin access)
3. **RLS is critical** - All tables have RLS enabled
4. **Admin email** - Only `admin@kcnl.eu` gets auto admin role
5. **Clean database** - Production should start with empty tables

## Support & Resources

- **Supabase Dashboard**: https://supabase.com/dashboard/project/zlfrslthrfhvmuletyil
- **Supabase Docs**: https://supabase.com/docs
- **SQL Editor**: Use for manual data operations
- **Table Editor**: Visual interface for data management

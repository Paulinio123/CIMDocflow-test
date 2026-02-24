-- ================================================
-- SQL Server Migration Script for Document Workflow System
-- Migrated from PostgreSQL/Supabase to SQL Server
-- ================================================

-- Create the database (run this separately first)
-- CREATE DATABASE DocumentWorkflowDB;
-- GO
-- USE DocumentWorkflowDB;
-- GO

-- ================================================
-- 1. DROP EXISTING OBJECTS (IF THEY EXIST)
-- ================================================

-- Drop triggers first (they depend on tables)
IF OBJECT_ID('dbo.TR_workflow_instances_UpdateTimestamp', 'TR') IS NOT NULL
    DROP TRIGGER [dbo].[TR_workflow_instances_UpdateTimestamp];

IF OBJECT_ID('dbo.TR_workflow_steps_UpdateTimestamp', 'TR') IS NOT NULL
    DROP TRIGGER [dbo].[TR_workflow_steps_UpdateTimestamp];

IF OBJECT_ID('dbo.TR_workflows_UpdateTimestamp', 'TR') IS NOT NULL
    DROP TRIGGER [dbo].[TR_workflows_UpdateTimestamp];

IF OBJECT_ID('dbo.TR_departments_UpdateTimestamp', 'TR') IS NOT NULL
    DROP TRIGGER [dbo].[TR_departments_UpdateTimestamp];

IF OBJECT_ID('dbo.TR_profiles_UpdateTimestamp', 'TR') IS NOT NULL
    DROP TRIGGER [dbo].[TR_profiles_UpdateTimestamp];

-- Drop functions
IF OBJECT_ID('dbo.CheckWorkflowCondition', 'FN') IS NOT NULL
    DROP FUNCTION [dbo].[CheckWorkflowCondition];

IF OBJECT_ID('dbo.CalculateSLAExpiration', 'FN') IS NOT NULL
    DROP FUNCTION [dbo].[CalculateSLAExpiration];

-- Drop tables in reverse dependency order
IF OBJECT_ID('dbo.workflow_transitions', 'U') IS NOT NULL
    DROP TABLE [dbo].[workflow_transitions];

IF OBJECT_ID('dbo.workflow_tasks', 'U') IS NOT NULL
    DROP TABLE [dbo].[workflow_tasks];

IF OBJECT_ID('dbo.workflow_instances', 'U') IS NOT NULL
    DROP TABLE [dbo].[workflow_instances];

IF OBJECT_ID('dbo.user_departments', 'U') IS NOT NULL
    DROP TABLE [dbo].[user_departments];

IF OBJECT_ID('dbo.workflow_departments', 'U') IS NOT NULL
    DROP TABLE [dbo].[workflow_departments];

IF OBJECT_ID('dbo.step_rules', 'U') IS NOT NULL
    DROP TABLE [dbo].[step_rules];

IF OBJECT_ID('dbo.workflow_steps', 'U') IS NOT NULL
    DROP TABLE [dbo].[workflow_steps];

IF OBJECT_ID('dbo.workflows', 'U') IS NOT NULL
    DROP TABLE [dbo].[workflows];

IF OBJECT_ID('dbo.departments', 'U') IS NOT NULL
    DROP TABLE [dbo].[departments];

IF OBJECT_ID('dbo.profiles', 'U') IS NOT NULL
    DROP TABLE [dbo].[profiles];

PRINT 'Existing objects dropped successfully.';

-- ================================================
-- 2. CREATE TABLES
-- ================================================

-- Profiles table (equivalent to auth.users extension)
CREATE TABLE [dbo].[profiles] (
    [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    [user_id] UNIQUEIDENTIFIER NOT NULL UNIQUE, -- This will reference your auth system
    [email] NVARCHAR(255) NOT NULL,
    [first_name] NVARCHAR(100) NULL,
    [last_name] NVARCHAR(100) NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [updated_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);

-- Departments table
CREATE TABLE [dbo].[departments] (
    [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    [name] NVARCHAR(255) NOT NULL,
    [description] NVARCHAR(MAX) NULL,
    [workflow_id] UNIQUEIDENTIFIER NULL, -- Will be linked after workflows table is created
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [updated_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);

-- Workflows table
CREATE TABLE [dbo].[workflows] (
    [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    [name] NVARCHAR(255) NOT NULL,
    [description] NVARCHAR(MAX) NULL,
    [is_active] BIT NOT NULL DEFAULT 1,
    [created_by] UNIQUEIDENTIFIER NOT NULL, -- References profiles.user_id
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [updated_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);

-- Workflow steps table
CREATE TABLE [dbo].[workflow_steps] (
    [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    [workflow_id] UNIQUEIDENTIFIER NOT NULL,
    [name] NVARCHAR(255) NOT NULL,
    [description] NVARCHAR(MAX) NULL,
    [step_type] NVARCHAR(20) NOT NULL CHECK ([step_type] IN ('decision', 'department', 'end')),
    [step_order] INT NOT NULL,
    [department_id] UNIQUEIDENTIFIER NULL,
    [sla_duration] INT NULL DEFAULT 24,
    [sla_time_unit] NVARCHAR(10) NULL DEFAULT 'hours' CHECK ([sla_time_unit] IN ('hours', 'days', 'months')),
    [is_start_step] BIT NULL DEFAULT 0,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [updated_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_workflow_steps_workflow_id] FOREIGN KEY ([workflow_id]) REFERENCES [dbo].[workflows]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_workflow_steps_department_id] FOREIGN KEY ([department_id]) REFERENCES [dbo].[departments]([id])
);

-- Step rules table
CREATE TABLE [dbo].[step_rules] (
    [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    [step_id] UNIQUEIDENTIFIER NOT NULL,
    [rule_type] NVARCHAR(20) NULL DEFAULT 'xml_field' CHECK ([rule_type] IN ('xml_field', 'workflow_state')),
    [rule_order] INT NOT NULL,
    [condition_xpath] NVARCHAR(500) NOT NULL,
    [condition_operator] NVARCHAR(10) NULL DEFAULT '=',
    [condition_value] NVARCHAR(500) NOT NULL,
    [workflow_condition] NVARCHAR(MAX) NULL,
    [target_step_id] UNIQUEIDENTIFIER NULL,
    [target_department_id] UNIQUEIDENTIFIER NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_step_rules_step_id] FOREIGN KEY ([step_id]) REFERENCES [dbo].[workflow_steps]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_step_rules_target_step_id] FOREIGN KEY ([target_step_id]) REFERENCES [dbo].[workflow_steps]([id]),
    CONSTRAINT [FK_step_rules_target_department_id] FOREIGN KEY ([target_department_id]) REFERENCES [dbo].[departments]([id])
);

-- Workflow departments (many-to-many)
CREATE TABLE [dbo].[workflow_departments] (
    [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    [workflow_id] UNIQUEIDENTIFIER NOT NULL,
    [department_id] UNIQUEIDENTIFIER NOT NULL,
    [order_index] INT NOT NULL DEFAULT 0,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_workflow_departments_workflow_id] FOREIGN KEY ([workflow_id]) REFERENCES [dbo].[workflows]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_workflow_departments_department_id] FOREIGN KEY ([department_id]) REFERENCES [dbo].[departments]([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_workflow_departments] UNIQUE ([workflow_id], [department_id])
);

-- User departments (many-to-many)
CREATE TABLE [dbo].[user_departments] (
    [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    [user_id] UNIQUEIDENTIFIER NOT NULL, -- References profiles.user_id
    [department_id] UNIQUEIDENTIFIER NOT NULL,
    [role] NVARCHAR(50) NULL DEFAULT 'member',
    [assigned_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_user_departments_department_id] FOREIGN KEY ([department_id]) REFERENCES [dbo].[departments]([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_user_departments] UNIQUE ([user_id], [department_id])
);

-- Workflow instances
CREATE TABLE [dbo].[workflow_instances] (
    [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    [workflow_id] UNIQUEIDENTIFIER NOT NULL,
    [document_data] NVARCHAR(MAX) NOT NULL, -- JSON data stored as string
    [status] NVARCHAR(20) NULL DEFAULT 'active' CHECK ([status] IN ('active', 'completed', 'failed', 'cancelled')),
    [current_step_id] UNIQUEIDENTIFIER NULL,
    [started_by] UNIQUEIDENTIFIER NOT NULL, -- References profiles.user_id
    [started_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [completed_at] DATETIME2 NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [updated_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_workflow_instances_workflow_id] FOREIGN KEY ([workflow_id]) REFERENCES [dbo].[workflows]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_workflow_instances_current_step_id] FOREIGN KEY ([current_step_id]) REFERENCES [dbo].[workflow_steps]([id])
);

-- Workflow tasks
CREATE TABLE [dbo].[workflow_tasks] (
    [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    [workflow_instance_id] UNIQUEIDENTIFIER NOT NULL,
    [step_id] UNIQUEIDENTIFIER NOT NULL,
    [assigned_user_id] UNIQUEIDENTIFIER NOT NULL, -- References profiles.user_id
    [assigned_department_id] UNIQUEIDENTIFIER NOT NULL,
    [status] NVARCHAR(20) NULL DEFAULT 'pending',
    [action_taken] NVARCHAR(20) NULL CHECK ([action_taken] IN ('approve', 'decline', 'request_advice')),
    [comments] NVARCHAR(MAX) NULL,
    [assigned_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    [expires_at] DATETIME2 NOT NULL,
    [completed_at] DATETIME2 NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_workflow_tasks_workflow_instance_id] FOREIGN KEY ([workflow_instance_id]) REFERENCES [dbo].[workflow_instances]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_workflow_tasks_step_id] FOREIGN KEY ([step_id]) REFERENCES [dbo].[workflow_steps]([id]) ON DELETE NO ACTION,
    CONSTRAINT [FK_workflow_tasks_assigned_department_id] FOREIGN KEY ([assigned_department_id]) REFERENCES [dbo].[departments]([id]) ON DELETE NO ACTION
);

-- Workflow transitions
CREATE TABLE [dbo].[workflow_transitions] (
    [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
    [from_step_id] UNIQUEIDENTIFIER NOT NULL,
    [to_step_id] UNIQUEIDENTIFIER NULL,
    [condition_type] NVARCHAR(50) NOT NULL,
    [label] NVARCHAR(255) NULL,
    [created_at] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT [FK_workflow_transitions_from_step_id] FOREIGN KEY ([from_step_id]) REFERENCES [dbo].[workflow_steps]([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_workflow_transitions_to_step_id] FOREIGN KEY ([to_step_id]) REFERENCES [dbo].[workflow_steps]([id])
);

-- ================================================
-- 3. ADD ADDITIONAL FOREIGN KEY CONSTRAINTS
-- ================================================

-- Add foreign key for departments.workflow_id after workflows table exists
ALTER TABLE [dbo].[departments] 
ADD CONSTRAINT [FK_departments_workflow_id] FOREIGN KEY ([workflow_id]) REFERENCES [dbo].[workflows]([id]);

-- ================================================
-- 4. CREATE INDEXES FOR PERFORMANCE
-- ================================================

-- Profiles indexes
CREATE INDEX [IX_profiles_user_id] ON [dbo].[profiles]([user_id]);
CREATE INDEX [IX_profiles_email] ON [dbo].[profiles]([email]);

-- Workflow steps indexes
CREATE INDEX [IX_workflow_steps_workflow_id] ON [dbo].[workflow_steps]([workflow_id]);
CREATE INDEX [IX_workflow_steps_department_id] ON [dbo].[workflow_steps]([department_id]);
CREATE INDEX [IX_workflow_steps_step_order] ON [dbo].[workflow_steps]([step_order]);

-- Step rules indexes
CREATE INDEX [IX_step_rules_step_id] ON [dbo].[step_rules]([step_id]);
CREATE INDEX [IX_step_rules_rule_order] ON [dbo].[step_rules]([rule_order]);

-- Workflow instances indexes
CREATE INDEX [IX_workflow_instances_workflow_id] ON [dbo].[workflow_instances]([workflow_id]);
CREATE INDEX [IX_workflow_instances_status] ON [dbo].[workflow_instances]([status]);
CREATE INDEX [IX_workflow_instances_started_by] ON [dbo].[workflow_instances]([started_by]);

-- Workflow tasks indexes
CREATE INDEX [IX_workflow_tasks_workflow_instance_id] ON [dbo].[workflow_tasks]([workflow_instance_id]);
CREATE INDEX [IX_workflow_tasks_assigned_user_id] ON [dbo].[workflow_tasks]([assigned_user_id]);
CREATE INDEX [IX_workflow_tasks_assigned_department_id] ON [dbo].[workflow_tasks]([assigned_department_id]);
CREATE INDEX [IX_workflow_tasks_status] ON [dbo].[workflow_tasks]([status]);
CREATE INDEX [IX_workflow_tasks_expires_at] ON [dbo].[workflow_tasks]([expires_at]);

-- User departments indexes
CREATE INDEX [IX_user_departments_user_id] ON [dbo].[user_departments]([user_id]);
CREATE INDEX [IX_user_departments_department_id] ON [dbo].[user_departments]([department_id]);

-- ================================================
-- 5. CREATE STORED PROCEDURES (EQUIVALENT TO POSTGRES FUNCTIONS)
-- ================================================

-- Function to calculate SLA expiration
GO
CREATE FUNCTION [dbo].[CalculateSLAExpiration]
(
    @start_time DATETIME2,
    @duration INT,
    @time_unit NVARCHAR(10)
)
RETURNS DATETIME2
AS
BEGIN
    DECLARE @result DATETIME2;
    
    SET @result = CASE @time_unit
        WHEN 'hours' THEN DATEADD(HOUR, @duration, @start_time)
        WHEN 'days' THEN DATEADD(DAY, @duration, @start_time)
        WHEN 'months' THEN DATEADD(MONTH, @duration, @start_time)
        ELSE DATEADD(HOUR, @duration, @start_time)
    END;
    
    RETURN @result;
END;
GO

-- Function to check workflow conditions
GO
CREATE FUNCTION [dbo].[CheckWorkflowCondition]
(
    @instance_id UNIQUEIDENTIFIER,
    @department_id UNIQUEIDENTIFIER,
    @condition_type NVARCHAR(50)
)
RETURNS BIT
AS
BEGIN
    DECLARE @total_tasks INT = 0;
    DECLARE @approved_tasks INT = 0;
    DECLARE @declined_tasks INT = 0;
    DECLARE @processed_tasks INT = 0;
    DECLARE @expired_tasks INT = 0;
    DECLARE @result BIT = 0;
    
    -- Get task counts for this department in this workflow instance
    SELECT 
        @total_tasks = COUNT(*),
        @approved_tasks = SUM(CASE WHEN action_taken = 'approve' THEN 1 ELSE 0 END),
        @declined_tasks = SUM(CASE WHEN action_taken = 'decline' THEN 1 ELSE 0 END),
        @processed_tasks = SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END),
        @expired_tasks = SUM(CASE WHEN expires_at < GETUTCDATE() AND status = 'pending' THEN 1 ELSE 0 END)
    FROM workflow_tasks
    WHERE workflow_instance_id = @instance_id 
        AND assigned_department_id = @department_id;

    -- Return result based on condition type
    SET @result = CASE @condition_type
        WHEN 'approved' THEN CASE WHEN @approved_tasks > 0 THEN 1 ELSE 0 END
        WHEN 'declined' THEN CASE WHEN @declined_tasks > 0 THEN 1 ELSE 0 END
        WHEN 'at_least_one_processed' THEN CASE WHEN @processed_tasks > 0 THEN 1 ELSE 0 END
        WHEN 'all_processed' THEN CASE WHEN @total_tasks > 0 AND @processed_tasks = @total_tasks THEN 1 ELSE 0 END
        WHEN 'none_processed' THEN CASE WHEN @processed_tasks = 0 THEN 1 ELSE 0 END
        WHEN 'task_expired' THEN CASE WHEN @expired_tasks > 0 THEN 1 ELSE 0 END
        WHEN 'majority_approved' THEN CASE WHEN @total_tasks > 0 AND (CAST(@approved_tasks AS DECIMAL) / CAST(@total_tasks AS DECIMAL)) > 0.5 THEN 1 ELSE 0 END
        WHEN 'majority_declined' THEN CASE WHEN @total_tasks > 0 AND (CAST(@declined_tasks AS DECIMAL) / CAST(@total_tasks AS DECIMAL)) > 0.5 THEN 1 ELSE 0 END
        ELSE 0
    END;
    
    RETURN @result;
END;
GO

-- ================================================
-- 6. CREATE TRIGGERS FOR AUTOMATIC TIMESTAMP UPDATES
-- ================================================

-- Trigger for profiles table
GO
CREATE TRIGGER [dbo].[TR_profiles_UpdateTimestamp]
ON [dbo].[profiles]
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE [dbo].[profiles]
    SET [updated_at] = GETUTCDATE()
    WHERE [id] IN (SELECT [id] FROM inserted);
END;
GO

-- Trigger for departments table
GO
CREATE TRIGGER [dbo].[TR_departments_UpdateTimestamp]
ON [dbo].[departments]
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE [dbo].[departments]
    SET [updated_at] = GETUTCDATE()
    WHERE [id] IN (SELECT [id] FROM inserted);
END;
GO

-- Trigger for workflows table
GO
CREATE TRIGGER [dbo].[TR_workflows_UpdateTimestamp]
ON [dbo].[workflows]
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE [dbo].[workflows]
    SET [updated_at] = GETUTCDATE()
    WHERE [id] IN (SELECT [id] FROM inserted);
END;
GO

-- Trigger for workflow_steps table
GO
CREATE TRIGGER [dbo].[TR_workflow_steps_UpdateTimestamp]
ON [dbo].[workflow_steps]
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE [dbo].[workflow_steps]
    SET [updated_at] = GETUTCDATE()
    WHERE [id] IN (SELECT [id] FROM inserted);
END;
GO

-- Trigger for workflow_instances table
GO
CREATE TRIGGER [dbo].[TR_workflow_instances_UpdateTimestamp]
ON [dbo].[workflow_instances]
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE [dbo].[workflow_instances]
    SET [updated_at] = GETUTCDATE()
    WHERE [id] IN (SELECT [id] FROM inserted);
END;
GO

-- ================================================
-- 7. INITIAL DATA SETUP (Optional)
-- ================================================

-- Insert default departments if needed
-- INSERT INTO [dbo].[departments] ([name], [description]) VALUES 
-- ('HR', 'Human Resources Department'),
-- ('Finance', 'Finance Department'),
-- ('IT', 'Information Technology Department');

-- ================================================
-- MIGRATION COMPLETE
-- ================================================

PRINT 'SQL Server migration script completed successfully!';
PRINT 'Next steps:';
PRINT '1. Review and execute this script in SQL Server Management Studio';
PRINT '2. Update connection strings in your application';
PRINT '3. Modify authentication system to work with SQL Server';
PRINT '4. Update API endpoints to use SQL Server instead of Supabase';
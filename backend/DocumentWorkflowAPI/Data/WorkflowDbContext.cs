using Microsoft.EntityFrameworkCore;
using DocumentWorkflowAPI.Models;

namespace DocumentWorkflowAPI.Data
{
    public class WorkflowDbContext : DbContext
    {
        public WorkflowDbContext(DbContextOptions<WorkflowDbContext> options) : base(options)
        {
        }

        // DbSets for all models
        public DbSet<User> Users { get; set; }
        public DbSet<Profile> Profiles { get; set; }
        public DbSet<Department> Departments { get; set; }
        public DbSet<Workflow> Workflows { get; set; }
        public DbSet<WorkflowStep> WorkflowSteps { get; set; }
        public DbSet<StepRule> StepRules { get; set; }
        public DbSet<WorkflowDepartment> WorkflowDepartments { get; set; }
        public DbSet<UserDepartment> UserDepartments { get; set; }
        public DbSet<WorkflowInstance> WorkflowInstances { get; set; }
        public DbSet<WorkflowTask> WorkflowTasks { get; set; }
        public DbSet<WorkflowTransition> WorkflowTransitions { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure entity mappings to match SQL Server schema
            
            // Profile configuration
            modelBuilder.Entity<Profile>(entity =>
            {
                entity.ToTable("profiles");
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.UserId).HasColumnName("user_id");
                entity.Property(e => e.Email).HasColumnName("email");
                entity.Property(e => e.FirstName).HasColumnName("first_name");
                entity.Property(e => e.LastName).HasColumnName("last_name");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");
                
                entity.HasIndex(e => e.UserId).IsUnique();
                entity.HasIndex(e => e.Email);
            });

            // Department configuration
            modelBuilder.Entity<Department>(entity =>
            {
                entity.ToTable("departments");
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.Name).HasColumnName("name");
                entity.Property(e => e.Description).HasColumnName("description");
                entity.Property(e => e.WorkflowId).HasColumnName("workflow_id");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");
                
                entity.HasOne(d => d.Workflow)
                    .WithMany(w => w.Departments)
                    .HasForeignKey(d => d.WorkflowId)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // Workflow configuration
            modelBuilder.Entity<Workflow>(entity =>
            {
                entity.ToTable("workflows");
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.Name).HasColumnName("name");
                entity.Property(e => e.Description).HasColumnName("description");
                entity.Property(e => e.IsActive).HasColumnName("is_active");
                entity.Property(e => e.CreatedBy).HasColumnName("created_by");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");
            });

            // WorkflowStep configuration
            modelBuilder.Entity<WorkflowStep>(entity =>
            {
                entity.ToTable("workflow_steps");
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.WorkflowId).HasColumnName("workflow_id");
                entity.Property(e => e.Name).HasColumnName("name");
                entity.Property(e => e.Description).HasColumnName("description");
                entity.Property(e => e.StepType).HasColumnName("step_type")
                    .HasConversion<string>();
                entity.Property(e => e.StepOrder).HasColumnName("step_order");
                entity.Property(e => e.DepartmentId).HasColumnName("department_id");
                entity.Property(e => e.SlaDuration).HasColumnName("sla_duration");
                entity.Property(e => e.SlaTimeUnit).HasColumnName("sla_time_unit");
                entity.Property(e => e.IsStartStep).HasColumnName("is_start_step");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");
                
                entity.HasOne(s => s.Workflow)
                    .WithMany(w => w.WorkflowSteps)
                    .HasForeignKey(s => s.WorkflowId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.HasOne(s => s.Department)
                    .WithMany(d => d.WorkflowSteps)
                    .HasForeignKey(s => s.DepartmentId)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // Continue with other entity configurations...
            ConfigureRemainingEntities(modelBuilder);
        }

        private void ConfigureRemainingEntities(ModelBuilder modelBuilder)
        {
            // StepRule configuration
            modelBuilder.Entity<StepRule>(entity =>
            {
                entity.ToTable("step_rules");
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.StepId).HasColumnName("step_id");
                entity.Property(e => e.RuleType).HasColumnName("rule_type")
                    .HasConversion<string>();
                entity.Property(e => e.RuleOrder).HasColumnName("rule_order");
                entity.Property(e => e.ConditionXpath).HasColumnName("condition_xpath");
                entity.Property(e => e.ConditionOperator).HasColumnName("condition_operator");
                entity.Property(e => e.ConditionValue).HasColumnName("condition_value");
                entity.Property(e => e.WorkflowCondition).HasColumnName("workflow_condition");
                entity.Property(e => e.TargetStepId).HasColumnName("target_step_id");
                entity.Property(e => e.TargetDepartmentId).HasColumnName("target_department_id");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                
                entity.HasOne(r => r.Step)
                    .WithMany(s => s.StepRules)
                    .HasForeignKey(r => r.StepId)
                    .OnDelete(DeleteBehavior.Restrict);
                    
                entity.HasOne(r => r.TargetStep)
                    .WithMany()
                    .HasForeignKey(r => r.TargetStepId)
                    .OnDelete(DeleteBehavior.SetNull);
                    
                entity.HasOne(r => r.TargetDepartment)
                    .WithMany(d => d.StepRules)
                    .HasForeignKey(r => r.TargetDepartmentId)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // WorkflowDepartment configuration
            modelBuilder.Entity<WorkflowDepartment>(entity =>
            {
                entity.ToTable("workflow_departments");
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.WorkflowId).HasColumnName("workflow_id");
                entity.Property(e => e.DepartmentId).HasColumnName("department_id");
                entity.Property(e => e.OrderIndex).HasColumnName("order_index");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                
                entity.HasOne(wd => wd.Workflow)
                    .WithMany(w => w.WorkflowDepartments)
                    .HasForeignKey(wd => wd.WorkflowId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.HasOne(wd => wd.Department)
                    .WithMany(d => d.WorkflowDepartments)
                    .HasForeignKey(wd => wd.DepartmentId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.HasIndex(e => new { e.WorkflowId, e.DepartmentId }).IsUnique();
            });

            // UserDepartment configuration
            modelBuilder.Entity<UserDepartment>(entity =>
            {
                entity.ToTable("user_departments");
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.UserId).HasColumnName("user_id");
                entity.Property(e => e.DepartmentId).HasColumnName("department_id");
                entity.Property(e => e.Role).HasColumnName("role");
                entity.Property(e => e.AssignedAt).HasColumnName("assigned_at");
                
                entity.HasOne(ud => ud.User)
                    .WithMany(p => p.UserDepartments)
                    .HasForeignKey(ud => ud.UserId)
                    .HasPrincipalKey(p => p.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.HasOne(ud => ud.Department)
                    .WithMany(d => d.UserDepartments)
                    .HasForeignKey(ud => ud.DepartmentId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.HasIndex(e => new { e.UserId, e.DepartmentId }).IsUnique();
            });

            // WorkflowInstance configuration
            modelBuilder.Entity<WorkflowInstance>(entity =>
            {
                entity.ToTable("workflow_instances");
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.WorkflowId).HasColumnName("workflow_id");
                entity.Property(e => e.DocumentData).HasColumnName("document_data");
                entity.Property(e => e.Status).HasColumnName("status")
                    .HasConversion<string>();
                entity.Property(e => e.CurrentStepId).HasColumnName("current_step_id");
                entity.Property(e => e.StartedBy).HasColumnName("started_by");
                entity.Property(e => e.StartedAt).HasColumnName("started_at");
                entity.Property(e => e.CompletedAt).HasColumnName("completed_at");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                entity.Property(e => e.UpdatedAt).HasColumnName("updated_at");
                
                entity.HasOne(wi => wi.Workflow)
                    .WithMany(w => w.WorkflowInstances)
                    .HasForeignKey(wi => wi.WorkflowId)
                    .OnDelete(DeleteBehavior.Restrict);
                    
                entity.HasOne(wi => wi.CurrentStep)
                    .WithMany(s => s.CurrentStepInstances)
                    .HasForeignKey(wi => wi.CurrentStepId)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            // WorkflowTask configuration
            modelBuilder.Entity<WorkflowTask>(entity =>
            {
                entity.ToTable("workflow_tasks");
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.WorkflowInstanceId).HasColumnName("workflow_instance_id");
                entity.Property(e => e.StepId).HasColumnName("step_id");
                entity.Property(e => e.AssignedUserId).HasColumnName("assigned_user_id");
                entity.Property(e => e.AssignedDepartmentId).HasColumnName("assigned_department_id");
                entity.Property(e => e.Status).HasColumnName("status");
                entity.Property(e => e.ActionTaken).HasColumnName("action_taken")
                    .HasConversion<string>();
                entity.Property(e => e.Comments).HasColumnName("comments");
                entity.Property(e => e.AssignedAt).HasColumnName("assigned_at");
                entity.Property(e => e.ExpiresAt).HasColumnName("expires_at");
                entity.Property(e => e.CompletedAt).HasColumnName("completed_at");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                
                entity.HasOne(wt => wt.WorkflowInstance)
                    .WithMany(wi => wi.WorkflowTasks)
                    .HasForeignKey(wt => wt.WorkflowInstanceId)
                    .OnDelete(DeleteBehavior.Cascade);
                    
                entity.HasOne(wt => wt.Step)
                    .WithMany(s => s.WorkflowTasks)
                    .HasForeignKey(wt => wt.StepId)
                    .OnDelete(DeleteBehavior.NoAction);
                    
                entity.HasOne(wt => wt.AssignedDepartment)
                    .WithMany(d => d.WorkflowTasks)
                    .HasForeignKey(wt => wt.AssignedDepartmentId)
                    .OnDelete(DeleteBehavior.NoAction);
            });

            // WorkflowTransition configuration
            modelBuilder.Entity<WorkflowTransition>(entity =>
            {
                entity.ToTable("workflow_transitions");
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.FromStepId).HasColumnName("from_step_id");
                entity.Property(e => e.ToStepId).HasColumnName("to_step_id");
                entity.Property(e => e.ConditionType).HasColumnName("condition_type");
                entity.Property(e => e.Label).HasColumnName("label");
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                
                entity.HasOne(wt => wt.FromStep)
                    .WithMany(s => s.FromTransitions)
                    .HasForeignKey(wt => wt.FromStepId)
                    .OnDelete(DeleteBehavior.Restrict);
                    
                entity.HasOne(wt => wt.ToStep)
                    .WithMany(s => s.ToTransitions)
                    .HasForeignKey(wt => wt.ToStepId)
                    .OnDelete(DeleteBehavior.SetNull);
            });
        }
    }
}
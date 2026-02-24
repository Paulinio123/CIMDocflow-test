using System.ComponentModel.DataAnnotations;

namespace DocumentWorkflowAPI.Models
{
    public class Department
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();
        
        [Required]
        public string Name { get; set; } = string.Empty;
        
        public string? Description { get; set; }
        
        public Guid? WorkflowId { get; set; }
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public Workflow? Workflow { get; set; }
        public ICollection<WorkflowStep> WorkflowSteps { get; set; } = new List<WorkflowStep>();
        public ICollection<WorkflowDepartment> WorkflowDepartments { get; set; } = new List<WorkflowDepartment>();
        public ICollection<UserDepartment> UserDepartments { get; set; } = new List<UserDepartment>();
        public ICollection<WorkflowTask> WorkflowTasks { get; set; } = new List<WorkflowTask>();
        public ICollection<StepRule> StepRules { get; set; } = new List<StepRule>();
    }
}
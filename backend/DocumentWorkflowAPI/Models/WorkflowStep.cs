using System.ComponentModel.DataAnnotations;

namespace DocumentWorkflowAPI.Models
{
    public enum StepType
    {
        Decision,
        Department,
        End
    }

    public class WorkflowStep
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();
        
        [Required]
        public Guid WorkflowId { get; set; }
        
        [Required]
        public string Name { get; set; } = string.Empty;
        
        public string? Description { get; set; }
        
        [Required]
        public StepType StepType { get; set; }
        
        [Required]
        public int StepOrder { get; set; }
        
        public Guid? DepartmentId { get; set; }
        
        public int? SlaDuration { get; set; } = 24;
        
        public string? SlaTimeUnit { get; set; } = "hours";
        
        public bool? IsStartStep { get; set; } = false;
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public Workflow Workflow { get; set; } = null!;
        public Department? Department { get; set; }
        public ICollection<StepRule> StepRules { get; set; } = new List<StepRule>();
        public ICollection<WorkflowTask> WorkflowTasks { get; set; } = new List<WorkflowTask>();
        public ICollection<WorkflowTransition> FromTransitions { get; set; } = new List<WorkflowTransition>();
        public ICollection<WorkflowTransition> ToTransitions { get; set; } = new List<WorkflowTransition>();
        public ICollection<WorkflowInstance> CurrentStepInstances { get; set; } = new List<WorkflowInstance>();
    }
}
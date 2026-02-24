using System.ComponentModel.DataAnnotations;

namespace DocumentWorkflowAPI.Models
{
    public enum WorkflowInstanceStatus
    {
        Active,
        Completed,
        Failed,
        Cancelled
    }

    public class WorkflowInstance
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();
        
        [Required]
        public Guid WorkflowId { get; set; }
        
        [Required]
        public string DocumentData { get; set; } = string.Empty; // JSON stored as string
        
        public WorkflowInstanceStatus Status { get; set; } = WorkflowInstanceStatus.Active;
        
        public Guid? CurrentStepId { get; set; }
        
        [Required]
        public Guid StartedBy { get; set; }
        
        public DateTime StartedAt { get; set; } = DateTime.UtcNow;
        
        public DateTime? CompletedAt { get; set; }
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public Workflow Workflow { get; set; } = null!;
        public WorkflowStep? CurrentStep { get; set; }
        public ICollection<WorkflowTask> WorkflowTasks { get; set; } = new List<WorkflowTask>();
    }
}
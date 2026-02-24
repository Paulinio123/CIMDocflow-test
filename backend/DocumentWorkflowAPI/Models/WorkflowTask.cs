using System.ComponentModel.DataAnnotations;

namespace DocumentWorkflowAPI.Models
{
    public enum TaskAction
    {
        Approve,
        Decline,
        RequestAdvice
    }

    public class WorkflowTask
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();
        
        [Required]
        public Guid WorkflowInstanceId { get; set; }
        
        [Required]
        public Guid StepId { get; set; }
        
        [Required]
        public Guid AssignedUserId { get; set; }
        
        [Required]
        public Guid AssignedDepartmentId { get; set; }
        
        public string Status { get; set; } = "pending";
        
        public TaskAction? ActionTaken { get; set; }
        
        public string? Comments { get; set; }
        
        public DateTime AssignedAt { get; set; } = DateTime.UtcNow;
        
        [Required]
        public DateTime ExpiresAt { get; set; }
        
        public DateTime? CompletedAt { get; set; }
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public WorkflowInstance WorkflowInstance { get; set; } = null!;
        public WorkflowStep Step { get; set; } = null!;
        public Department AssignedDepartment { get; set; } = null!;
    }
}
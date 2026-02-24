using System.ComponentModel.DataAnnotations;

namespace DocumentWorkflowAPI.Models
{
    public class WorkflowTransition
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();
        
        [Required]
        public Guid FromStepId { get; set; }
        
        public Guid? ToStepId { get; set; }
        
        [Required]
        public string ConditionType { get; set; } = string.Empty;
        
        public string? Label { get; set; }
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public WorkflowStep FromStep { get; set; } = null!;
        public WorkflowStep? ToStep { get; set; }
    }
}
using System.ComponentModel.DataAnnotations;

namespace DocumentWorkflowAPI.Models
{
    public enum RuleType
    {
        XmlField,
        WorkflowState
    }

    public class StepRule
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();
        
        [Required]
        public Guid StepId { get; set; }
        
        public RuleType? RuleType { get; set; } = Models.RuleType.XmlField;
        
        [Required]
        public int RuleOrder { get; set; }
        
        [Required]
        public string ConditionXpath { get; set; } = string.Empty;
        
        public string? ConditionOperator { get; set; } = "=";
        
        [Required]
        public string ConditionValue { get; set; } = string.Empty;
        
        public string? WorkflowCondition { get; set; }
        
        public Guid? TargetStepId { get; set; }
        
        public Guid? TargetDepartmentId { get; set; }
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public WorkflowStep Step { get; set; } = null!;
        public WorkflowStep? TargetStep { get; set; }
        public Department? TargetDepartment { get; set; }
    }
}
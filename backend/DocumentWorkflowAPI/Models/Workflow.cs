using System.ComponentModel.DataAnnotations;

namespace DocumentWorkflowAPI.Models
{
    public class Workflow
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();
        
        [Required]
        public string Name { get; set; } = string.Empty;
        
        public string? Description { get; set; }
        
        public bool IsActive { get; set; } = true;
        
        [Required]
        public Guid CreatedBy { get; set; }
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public ICollection<WorkflowStep> WorkflowSteps { get; set; } = new List<WorkflowStep>();
        public ICollection<WorkflowDepartment> WorkflowDepartments { get; set; } = new List<WorkflowDepartment>();
        public ICollection<WorkflowInstance> WorkflowInstances { get; set; } = new List<WorkflowInstance>();
        public ICollection<Department> Departments { get; set; } = new List<Department>();
    }
}
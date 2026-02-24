using System.ComponentModel.DataAnnotations;

namespace DocumentWorkflowAPI.Models
{
    public class WorkflowDepartment
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();
        
        [Required]
        public Guid WorkflowId { get; set; }
        
        [Required]
        public Guid DepartmentId { get; set; }
        
        public int OrderIndex { get; set; } = 0;
        
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public Workflow Workflow { get; set; } = null!;
        public Department Department { get; set; } = null!;
    }
}
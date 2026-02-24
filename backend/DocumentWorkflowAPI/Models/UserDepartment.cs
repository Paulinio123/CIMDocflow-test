using System.ComponentModel.DataAnnotations;

namespace DocumentWorkflowAPI.Models
{
    public class UserDepartment
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();
        
        [Required]
        public Guid UserId { get; set; }
        
        [Required]
        public Guid DepartmentId { get; set; }
        
        public string? Role { get; set; } = "member";
        
        public DateTime AssignedAt { get; set; } = DateTime.UtcNow;
        
        // Navigation properties
        public Profile User { get; set; } = null!;
        public Department Department { get; set; } = null!;
    }
}
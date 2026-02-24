using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DocumentWorkflowAPI.Data;
using DocumentWorkflowAPI.Models;

namespace DocumentWorkflowAPI.Controllers
{
    [ApiController]
    [Route("rest/v1/[controller]")]
    public class DepartmentsController : ControllerBase
    {
        private readonly WorkflowDbContext _context;

        public DepartmentsController(WorkflowDbContext context)
        {
            _context = context;
        }

        // GET: api/departments
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Department>>> GetDepartments()
        {
            return await _context.Departments
                .Include(d => d.Workflow)
                .Include(d => d.UserDepartments)
                .ThenInclude(ud => ud.User)
                .ToListAsync();
        }

        // GET: api/departments/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<Department>> GetDepartment(Guid id)
        {
            var department = await _context.Departments
                .Include(d => d.Workflow)
                .Include(d => d.UserDepartments)
                .ThenInclude(ud => ud.User)
                .FirstOrDefaultAsync(d => d.Id == id);

            if (department == null)
            {
                return NotFound();
            }

            return department;
        }

        // POST: api/departments
        [HttpPost]
        public async Task<ActionResult<Department>> CreateDepartment(Department department)
        {
            _context.Departments.Add(department);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetDepartment), new { id = department.Id }, department);
        }

        // PUT: api/departments/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateDepartment(Guid id, Department department)
        {
            if (id != department.Id)
            {
                return BadRequest();
            }

            department.UpdatedAt = DateTime.UtcNow;
            _context.Entry(department).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!DepartmentExists(id))
                {
                    return NotFound();
                }
                throw;
            }

            return NoContent();
        }

        // DELETE: api/departments/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDepartment(Guid id)
        {
            var department = await _context.Departments.FindAsync(id);
            if (department == null)
            {
                return NotFound();
            }

            _context.Departments.Remove(department);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // GET: api/departments/{id}/users
        [HttpGet("{id}/users")]
        public async Task<ActionResult<IEnumerable<Profile>>> GetDepartmentUsers(Guid id)
        {
            var users = await _context.UserDepartments
                .Where(ud => ud.DepartmentId == id)
                .Include(ud => ud.User)
                .Select(ud => ud.User)
                .ToListAsync();

            return users;
        }

        // POST: api/departments/{id}/users/{userId}
        [HttpPost("{id}/users/{userId}")]
        public async Task<IActionResult> AssignUserToDepartment(Guid id, Guid userId, [FromBody] string? role = "member")
        {
            // Check if assignment already exists
            var existingAssignment = await _context.UserDepartments
                .FirstOrDefaultAsync(ud => ud.DepartmentId == id && ud.UserId == userId);

            if (existingAssignment != null)
            {
                return Conflict("User is already assigned to this department");
            }

            var userDepartment = new UserDepartment
            {
                UserId = userId,
                DepartmentId = id,
                Role = role ?? "member"
            };

            _context.UserDepartments.Add(userDepartment);
            await _context.SaveChangesAsync();

            return Ok();
        }

        // DELETE: api/departments/{id}/users/{userId}
        [HttpDelete("{id}/users/{userId}")]
        public async Task<IActionResult> RemoveUserFromDepartment(Guid id, Guid userId)
        {
            var userDepartment = await _context.UserDepartments
                .FirstOrDefaultAsync(ud => ud.DepartmentId == id && ud.UserId == userId);

            if (userDepartment == null)
            {
                return NotFound();
            }

            _context.UserDepartments.Remove(userDepartment);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool DepartmentExists(Guid id)
        {
            return _context.Departments.Any(d => d.Id == id);
        }
    }
}
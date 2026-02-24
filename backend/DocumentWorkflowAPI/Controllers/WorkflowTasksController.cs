using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DocumentWorkflowAPI.Data;
using DocumentWorkflowAPI.Models;

namespace DocumentWorkflowAPI.Controllers
{
    [ApiController]
    [Route("rest/v1/[controller]")]
    public class WorkflowTasksController : ControllerBase
    {
        private readonly WorkflowDbContext _context;

        public WorkflowTasksController(WorkflowDbContext context)
        {
            _context = context;
        }

        // GET: api/workflowtasks
        [HttpGet]
        public async Task<ActionResult<IEnumerable<WorkflowTask>>> GetWorkflowTasks()
        {
            return await _context.WorkflowTasks
                .Include(wt => wt.WorkflowInstance)
                .ThenInclude(wi => wi.Workflow)
                .Include(wt => wt.Step)
                .Include(wt => wt.AssignedDepartment)
                .OrderByDescending(wt => wt.CreatedAt)
                .ToListAsync();
        }

        // GET: api/workflowtasks/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<WorkflowTask>> GetWorkflowTask(Guid id)
        {
            var workflowTask = await _context.WorkflowTasks
                .Include(wt => wt.WorkflowInstance)
                .ThenInclude(wi => wi.Workflow)
                .Include(wt => wt.Step)
                .Include(wt => wt.AssignedDepartment)
                .FirstOrDefaultAsync(wt => wt.Id == id);

            if (workflowTask == null)
            {
                return NotFound();
            }

            return workflowTask;
        }

        // GET: api/workflowtasks/user/{userId}
        [HttpGet("user/{userId}")]
        public async Task<ActionResult<IEnumerable<WorkflowTask>>> GetTasksForUser(Guid userId)
        {
            return await _context.WorkflowTasks
                .Where(wt => wt.AssignedUserId == userId)
                .Include(wt => wt.WorkflowInstance)
                .ThenInclude(wi => wi.Workflow)
                .Include(wt => wt.Step)
                .Include(wt => wt.AssignedDepartment)
                .OrderByDescending(wt => wt.CreatedAt)
                .ToListAsync();
        }

        // GET: api/workflowtasks/department/{departmentId}
        [HttpGet("department/{departmentId}")]
        public async Task<ActionResult<IEnumerable<WorkflowTask>>> GetTasksForDepartment(Guid departmentId)
        {
            return await _context.WorkflowTasks
                .Where(wt => wt.AssignedDepartmentId == departmentId)
                .Include(wt => wt.WorkflowInstance)
                .ThenInclude(wi => wi.Workflow)
                .Include(wt => wt.Step)
                .Include(wt => wt.AssignedDepartment)
                .OrderByDescending(wt => wt.CreatedAt)
                .ToListAsync();
        }

        // GET: api/workflowtasks/pending/user/{userId}
        [HttpGet("pending/user/{userId}")]
        public async Task<ActionResult<IEnumerable<WorkflowTask>>> GetPendingTasksForUser(Guid userId)
        {
            return await _context.WorkflowTasks
                .Where(wt => wt.AssignedUserId == userId && wt.Status == "pending")
                .Include(wt => wt.WorkflowInstance)
                .ThenInclude(wi => wi.Workflow)
                .Include(wt => wt.Step)
                .Include(wt => wt.AssignedDepartment)
                .OrderBy(wt => wt.ExpiresAt)
                .ToListAsync();
        }

        // POST: api/workflowtasks
        [HttpPost]
        public async Task<ActionResult<WorkflowTask>> CreateWorkflowTask(WorkflowTask workflowTask)
        {
            _context.WorkflowTasks.Add(workflowTask);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetWorkflowTask), new { id = workflowTask.Id }, workflowTask);
        }

        // PUT: api/workflowtasks/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateWorkflowTask(Guid id, WorkflowTask workflowTask)
        {
            if (id != workflowTask.Id)
            {
                return BadRequest();
            }

            _context.Entry(workflowTask).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!WorkflowTaskExists(id))
                {
                    return NotFound();
                }
                throw;
            }

            return NoContent();
        }

        // POST: api/workflowtasks/{id}/complete
        [HttpPost("{id}/complete")]
        public async Task<IActionResult> CompleteTask(Guid id, [FromBody] CompleteTaskRequest request)
        {
            var workflowTask = await _context.WorkflowTasks.FindAsync(id);
            if (workflowTask == null)
            {
                return NotFound();
            }

            workflowTask.ActionTaken = request.Action;
            workflowTask.Comments = request.Comments;
            workflowTask.Status = "completed";
            workflowTask.CompletedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return Ok();
        }

        // DELETE: api/workflowtasks/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteWorkflowTask(Guid id)
        {
            var workflowTask = await _context.WorkflowTasks.FindAsync(id);
            if (workflowTask == null)
            {
                return NotFound();
            }

            _context.WorkflowTasks.Remove(workflowTask);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool WorkflowTaskExists(Guid id)
        {
            return _context.WorkflowTasks.Any(wt => wt.Id == id);
        }
    }

    public class CompleteTaskRequest
    {
        public TaskAction Action { get; set; }
        public string? Comments { get; set; }
    }
}
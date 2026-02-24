using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DocumentWorkflowAPI.Data;
using DocumentWorkflowAPI.Models;

namespace DocumentWorkflowAPI.Controllers
{
    [ApiController]
    [Route("rest/v1/[controller]")]
    public class WorkflowInstancesController : ControllerBase
    {
        private readonly WorkflowDbContext _context;

        public WorkflowInstancesController(WorkflowDbContext context)
        {
            _context = context;
        }

        // GET: api/workflowinstances
        [HttpGet]
        public async Task<ActionResult<IEnumerable<WorkflowInstance>>> GetWorkflowInstances()
        {
            return await _context.WorkflowInstances
                .Include(wi => wi.Workflow)
                .Include(wi => wi.CurrentStep!)
                .ThenInclude(s => s!.Department)
                .OrderByDescending(wi => wi.CreatedAt)
                .ToListAsync();
        }

        // GET: api/workflowinstances/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<WorkflowInstance>> GetWorkflowInstance(Guid id)
        {
            var workflowInstance = await _context.WorkflowInstances
                .Include(wi => wi.Workflow)
                .ThenInclude(w => w.WorkflowSteps)
                .ThenInclude(s => s.Department)
                .Include(wi => wi.CurrentStep)
                .Include(wi => wi.WorkflowTasks)
                .ThenInclude(wt => wt.AssignedDepartment)
                .FirstOrDefaultAsync(wi => wi.Id == id);

            if (workflowInstance == null)
            {
                return NotFound();
            }

            return workflowInstance;
        }

        // POST: api/workflowinstances
        [HttpPost]
        public async Task<ActionResult<WorkflowInstance>> CreateWorkflowInstance(WorkflowInstance workflowInstance)
        {
            // Find the first step of the workflow
            var firstStep = await _context.WorkflowSteps
                .Where(s => s.WorkflowId == workflowInstance.WorkflowId && s.IsStartStep == true)
                .OrderBy(s => s.StepOrder)
                .FirstOrDefaultAsync();

            if (firstStep != null)
            {
                workflowInstance.CurrentStepId = firstStep.Id;
            }

            _context.WorkflowInstances.Add(workflowInstance);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetWorkflowInstance), new { id = workflowInstance.Id }, workflowInstance);
        }

        // PUT: api/workflowinstances/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateWorkflowInstance(Guid id, WorkflowInstance workflowInstance)
        {
            if (id != workflowInstance.Id)
            {
                return BadRequest();
            }

            workflowInstance.UpdatedAt = DateTime.UtcNow;
            _context.Entry(workflowInstance).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!WorkflowInstanceExists(id))
                {
                    return NotFound();
                }
                throw;
            }

            return NoContent();
        }

        // DELETE: api/workflowinstances/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteWorkflowInstance(Guid id)
        {
            var workflowInstance = await _context.WorkflowInstances.FindAsync(id);
            if (workflowInstance == null)
            {
                return NotFound();
            }

            _context.WorkflowInstances.Remove(workflowInstance);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // POST: api/workflowinstances/{id}/advance
        [HttpPost("{id}/advance")]
        public async Task<IActionResult> AdvanceWorkflow(Guid id, [FromBody] Guid nextStepId)
        {
            var workflowInstance = await _context.WorkflowInstances.FindAsync(id);
            if (workflowInstance == null)
            {
                return NotFound();
            }

            workflowInstance.CurrentStepId = nextStepId;
            workflowInstance.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return Ok();
        }

        // POST: api/workflowinstances/{id}/complete
        [HttpPost("{id}/complete")]
        public async Task<IActionResult> CompleteWorkflow(Guid id)
        {
            var workflowInstance = await _context.WorkflowInstances.FindAsync(id);
            if (workflowInstance == null)
            {
                return NotFound();
            }

            workflowInstance.Status = WorkflowInstanceStatus.Completed;
            workflowInstance.CompletedAt = DateTime.UtcNow;
            workflowInstance.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return Ok();
        }

        // GET: api/workflowinstances/user/{userId}
        [HttpGet("user/{userId}")]
        public async Task<ActionResult<IEnumerable<WorkflowInstance>>> GetWorkflowInstancesByUser(Guid userId)
        {
            return await _context.WorkflowInstances
                .Where(wi => wi.StartedBy == userId)
                .Include(wi => wi.Workflow)
                .Include(wi => wi.CurrentStep)
                .OrderByDescending(wi => wi.CreatedAt)
                .ToListAsync();
        }

        private bool WorkflowInstanceExists(Guid id)
        {
            return _context.WorkflowInstances.Any(wi => wi.Id == id);
        }
    }
}
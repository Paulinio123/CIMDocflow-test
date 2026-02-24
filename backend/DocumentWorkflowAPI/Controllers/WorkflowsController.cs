using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DocumentWorkflowAPI.Data;
using DocumentWorkflowAPI.Models;

namespace DocumentWorkflowAPI.Controllers
{
    [ApiController]
    [Route("rest/v1/[controller]")]
    public class WorkflowsController : ControllerBase
    {
        private readonly WorkflowDbContext _context;

        public WorkflowsController(WorkflowDbContext context)
        {
            _context = context;
        }

        // GET: api/workflows
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Workflow>>> GetWorkflows()
        {
            return await _context.Workflows
                .Include(w => w.WorkflowSteps.OrderBy(s => s.StepOrder))
                .ThenInclude(s => s.Department)
                .Include(w => w.WorkflowDepartments)
                .ThenInclude(wd => wd.Department)
                .ToListAsync();
        }

        // GET: api/workflows/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<Workflow>> GetWorkflow(Guid id)
        {
            var workflow = await _context.Workflows
                .Include(w => w.WorkflowSteps.OrderBy(s => s.StepOrder))
                .ThenInclude(s => s.Department)
                .Include(w => w.WorkflowSteps)
                .ThenInclude(s => s.StepRules.OrderBy(r => r.RuleOrder))
                .Include(w => w.WorkflowDepartments)
                .ThenInclude(wd => wd.Department)
                .FirstOrDefaultAsync(w => w.Id == id);

            if (workflow == null)
            {
                return NotFound();
            }

            return workflow;
        }

        // POST: api/workflows
        [HttpPost]
        public async Task<ActionResult<Workflow>> CreateWorkflow(Workflow workflow)
        {
            _context.Workflows.Add(workflow);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetWorkflow), new { id = workflow.Id }, workflow);
        }

        // PUT: api/workflows/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateWorkflow(Guid id, Workflow workflow)
        {
            if (id != workflow.Id)
            {
                return BadRequest();
            }

            workflow.UpdatedAt = DateTime.UtcNow;
            _context.Entry(workflow).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!WorkflowExists(id))
                {
                    return NotFound();
                }
                throw;
            }

            return NoContent();
        }

        // DELETE: api/workflows/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteWorkflow(Guid id)
        {
            var workflow = await _context.Workflows.FindAsync(id);
            if (workflow == null)
            {
                return NotFound();
            }

            _context.Workflows.Remove(workflow);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // GET: api/workflows/active
        [HttpGet("active")]
        public async Task<ActionResult<IEnumerable<Workflow>>> GetActiveWorkflows()
        {
            return await _context.Workflows
                .Where(w => w.IsActive)
                .Include(w => w.WorkflowSteps.OrderBy(s => s.StepOrder))
                .ThenInclude(s => s.Department)
                .ToListAsync();
        }

        private bool WorkflowExists(Guid id)
        {
            return _context.Workflows.Any(w => w.Id == id);
        }
    }
}
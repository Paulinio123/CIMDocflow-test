using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DocumentWorkflowAPI.Data;
using DocumentWorkflowAPI.Models;

namespace DocumentWorkflowAPI.Controllers
{
    [ApiController]
    [Route("rest/v1/[controller]")]
    public class WorkflowStepsController : ControllerBase
    {
        private readonly WorkflowDbContext _context;

        public WorkflowStepsController(WorkflowDbContext context)
        {
            _context = context;
        }

        // GET: api/workflowsteps
        [HttpGet]
        public async Task<ActionResult<IEnumerable<WorkflowStep>>> GetWorkflowSteps()
        {
            return await _context.WorkflowSteps
                .Include(s => s.Workflow)
                .Include(s => s.Department)
                .Include(s => s.StepRules.OrderBy(r => r.RuleOrder))
                .OrderBy(s => s.StepOrder)
                .ToListAsync();
        }

        // GET: api/workflowsteps/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<WorkflowStep>> GetWorkflowStep(Guid id)
        {
            var workflowStep = await _context.WorkflowSteps
                .Include(s => s.Workflow)
                .Include(s => s.Department)
                .Include(s => s.StepRules.OrderBy(r => r.RuleOrder))
                .ThenInclude(r => r.TargetStep)
                .Include(s => s.StepRules)
                .ThenInclude(r => r.TargetDepartment)
                .FirstOrDefaultAsync(s => s.Id == id);

            if (workflowStep == null)
            {
                return NotFound();
            }

            return workflowStep;
        }

        // GET: api/workflowsteps/workflow/{workflowId}
        [HttpGet("workflow/{workflowId}")]
        public async Task<ActionResult<IEnumerable<WorkflowStep>>> GetWorkflowStepsByWorkflow(Guid workflowId)
        {
            return await _context.WorkflowSteps
                .Where(s => s.WorkflowId == workflowId)
                .Include(s => s.Department)
                .Include(s => s.StepRules.OrderBy(r => r.RuleOrder))
                .OrderBy(s => s.StepOrder)
                .ToListAsync();
        }

        // POST: api/workflowsteps
        [HttpPost]
        public async Task<ActionResult<WorkflowStep>> CreateWorkflowStep(WorkflowStep workflowStep)
        {
            _context.WorkflowSteps.Add(workflowStep);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetWorkflowStep), new { id = workflowStep.Id }, workflowStep);
        }

        // PUT: api/workflowsteps/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateWorkflowStep(Guid id, WorkflowStep workflowStep)
        {
            if (id != workflowStep.Id)
            {
                return BadRequest();
            }

            workflowStep.UpdatedAt = DateTime.UtcNow;
            _context.Entry(workflowStep).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!WorkflowStepExists(id))
                {
                    return NotFound();
                }
                throw;
            }

            return NoContent();
        }

        // DELETE: api/workflowsteps/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteWorkflowStep(Guid id)
        {
            var workflowStep = await _context.WorkflowSteps.FindAsync(id);
            if (workflowStep == null)
            {
                return NotFound();
            }

            _context.WorkflowSteps.Remove(workflowStep);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool WorkflowStepExists(Guid id)
        {
            return _context.WorkflowSteps.Any(s => s.Id == id);
        }
    }
}
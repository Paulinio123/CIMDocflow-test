using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DocumentWorkflowAPI.Data;
using DocumentWorkflowAPI.Models;

namespace DocumentWorkflowAPI.Controllers
{
    [ApiController]
    [Route("rest/v1/[controller]")]
    public class ProfilesController : ControllerBase
    {
        private readonly WorkflowDbContext _context;

        public ProfilesController(WorkflowDbContext context)
        {
            _context = context;
        }

        // GET: api/profiles
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Profile>>> GetProfiles()
        {
            return await _context.Profiles
                .Include(p => p.UserDepartments)
                .ThenInclude(ud => ud.Department)
                .ToListAsync();
        }

        // GET: api/profiles/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<Profile>> GetProfile(Guid id)
        {
            var profile = await _context.Profiles
                .Include(p => p.UserDepartments)
                .ThenInclude(ud => ud.Department)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (profile == null)
            {
                return NotFound();
            }

            return profile;
        }

        // GET: api/profiles/user/{userId}
        [HttpGet("user/{userId}")]
        public async Task<ActionResult<Profile>> GetProfileByUserId(Guid userId)
        {
            var profile = await _context.Profiles
                .Include(p => p.UserDepartments)
                .ThenInclude(ud => ud.Department)
                .FirstOrDefaultAsync(p => p.UserId == userId);

            if (profile == null)
            {
                return NotFound();
            }

            return profile;
        }

        // POST: api/profiles
        [HttpPost]
        public async Task<ActionResult<Profile>> CreateProfile(Profile profile)
        {
            _context.Profiles.Add(profile);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetProfile), new { id = profile.Id }, profile);
        }

        // PUT: api/profiles/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateProfile(Guid id, Profile profile)
        {
            if (id != profile.Id)
            {
                return BadRequest();
            }

            profile.UpdatedAt = DateTime.UtcNow;
            _context.Entry(profile).State = EntityState.Modified;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!ProfileExists(id))
                {
                    return NotFound();
                }
                throw;
            }

            return NoContent();
        }

        // DELETE: api/profiles/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteProfile(Guid id)
        {
            var profile = await _context.Profiles.FindAsync(id);
            if (profile == null)
            {
                return NotFound();
            }

            _context.Profiles.Remove(profile);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private bool ProfileExists(Guid id)
        {
            return _context.Profiles.Any(p => p.Id == id);
        }
    }
}
using Microsoft.AspNetCore.Mvc;
using DocumentWorkflowAPI.Services;
using DocumentWorkflowAPI.DTOs;
using DocumentWorkflowAPI.Data;
using Microsoft.EntityFrameworkCore;

namespace DocumentWorkflowAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly WorkflowDbContext _context;

        public AuthController(IAuthService authService, WorkflowDbContext context)
        {
            _authService = authService;
            _context = context;
        }

        [HttpPost("login")]
        public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginRequest request)
        {
            var (success, token, expires) = await _authService.AuthenticateAsync(request.Email, request.Password);
            
            if (!success)
            {
                return Unauthorized(new { message = "Invalid email or password" });
            }

            // Get user profile
            var profile = await _context.Profiles.FirstOrDefaultAsync(p => p.Email.ToLower() == request.Email.ToLower());
            
            var response = new AuthResponse
            {
                Token = token,
                Expires = expires,
                User = new UserInfo
                {
                    Id = profile?.Id ?? Guid.Empty,
                    UserId = profile?.UserId ?? Guid.Empty,
                    Email = request.Email,
                    FirstName = profile?.FirstName,
                    LastName = profile?.LastName
                }
            };

            return Ok(response);
        }

        [HttpPost("register")]
        public async Task<ActionResult<AuthResponse>> Register([FromBody] RegisterRequest request)
        {
            var success = await _authService.RegisterAsync(
                request.Email, 
                request.Password, 
                request.FirstName, 
                request.LastName
            );

            if (!success)
            {
                return BadRequest(new { message = "User with this email already exists" });
            }

            // Automatically log in the user after registration
            var (loginSuccess, token, expires) = await _authService.AuthenticateAsync(request.Email, request.Password);
            
            if (!loginSuccess)
            {
                return StatusCode(500, new { message = "Registration successful but login failed" });
            }

            // Get user profile
            var profile = await _context.Profiles.FirstOrDefaultAsync(p => p.Email.ToLower() == request.Email.ToLower());

            var response = new AuthResponse
            {
                Token = token,
                Expires = expires,
                User = new UserInfo
                {
                    Id = profile?.Id ?? Guid.Empty,
                    UserId = profile?.UserId ?? Guid.Empty,
                    Email = request.Email,
                    FirstName = request.FirstName,
                    LastName = request.LastName
                }
            };

            return Ok(response);
        }

        [HttpPost("refresh")]
        public async Task<ActionResult<AuthResponse>> RefreshToken()
        {
            // Get current user from JWT
            var userIdClaim = User.FindFirst("user_id")?.Value;
            
            if (string.IsNullOrEmpty(userIdClaim) || !Guid.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Invalid token" });
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId && u.IsActive);
            if (user == null)
            {
                return Unauthorized(new { message = "User not found" });
            }

            var token = _authService.GenerateJwtToken(user.Id, user.Email);
            var expires = DateTime.UtcNow.AddHours(24);

            var profile = await _context.Profiles.FirstOrDefaultAsync(p => p.UserId == userId);

            var response = new AuthResponse
            {
                Token = token,
                Expires = expires,
                User = new UserInfo
                {
                    Id = profile?.Id ?? Guid.Empty,
                    UserId = userId,
                    Email = user.Email,
                    FirstName = profile?.FirstName,
                    LastName = profile?.LastName
                }
            };

            return Ok(response);
        }

        [HttpGet("me")]
        public async Task<ActionResult<UserInfo>> GetCurrentUser()
        {
            var userIdClaim = User.FindFirst("user_id")?.Value;
            
            if (string.IsNullOrEmpty(userIdClaim) || !Guid.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Invalid token" });
            }

            var profile = await _context.Profiles.FirstOrDefaultAsync(p => p.UserId == userId);
            if (profile == null)
            {
                return NotFound(new { message = "Profile not found" });
            }

            var userInfo = new UserInfo
            {
                Id = profile.Id,
                UserId = profile.UserId,
                Email = profile.Email,
                FirstName = profile.FirstName,
                LastName = profile.LastName
            };

            return Ok(userInfo);
        }
    }
}
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;

namespace DocumentWorkflowAPI.Services
{
    public interface IAuthService
    {
        Task<(bool Success, string Token, DateTime Expires)> AuthenticateAsync(string email, string password);
        Task<bool> RegisterAsync(string email, string password, string? firstName = null, string? lastName = null);
        string HashPassword(string password);
        bool VerifyPassword(string password, string hash);
        string GenerateJwtToken(Guid userId, string email);
    }

    public class AuthService : IAuthService
    {
        private readonly IConfiguration _configuration;
        private readonly Data.WorkflowDbContext _context;

        public AuthService(IConfiguration configuration, Data.WorkflowDbContext context)
        {
            _configuration = configuration;
            _context = context;
        }

        public async Task<(bool Success, string Token, DateTime Expires)> AuthenticateAsync(string email, string password)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower() && u.IsActive);
            
            if (user == null || !VerifyPassword(password, user.PasswordHash))
            {
                return (false, string.Empty, DateTime.MinValue);
            }

            var token = GenerateJwtToken(user.Id, user.Email);
            var expires = DateTime.UtcNow.AddHours(24); // 24 hour token expiry

            return (true, token, expires);
        }

        public async Task<bool> RegisterAsync(string email, string password, string? firstName = null, string? lastName = null)
        {
            // Check if user already exists
            var existingUser = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower());
            if (existingUser != null)
            {
                return false;
            }

            var userId = Guid.NewGuid();
            
            // Create user
            var user = new Models.User
            {
                Id = userId,
                Email = email.ToLower(),
                PasswordHash = HashPassword(password),
                FirstName = firstName,
                LastName = lastName
            };

            _context.Users.Add(user);

            // Create corresponding profile
            var profile = new Models.Profile
            {
                UserId = userId,
                Email = email.ToLower(),
                FirstName = firstName,
                LastName = lastName
            };

            _context.Profiles.Add(profile);

            await _context.SaveChangesAsync();
            return true;
        }

        public string HashPassword(string password)
        {
            using var rng = RandomNumberGenerator.Create();
            var salt = new byte[16];
            rng.GetBytes(salt);

            using var pbkdf2 = new Rfc2898DeriveBytes(password, salt, 10000, HashAlgorithmName.SHA256);
            var hash = pbkdf2.GetBytes(32);

            var hashBytes = new byte[48];
            Array.Copy(salt, 0, hashBytes, 0, 16);
            Array.Copy(hash, 0, hashBytes, 16, 32);

            return Convert.ToBase64String(hashBytes);
        }

        public bool VerifyPassword(string password, string hash)
        {
            try
            {
                var hashBytes = Convert.FromBase64String(hash);
                var salt = new byte[16];
                Array.Copy(hashBytes, 0, salt, 0, 16);

                using var pbkdf2 = new Rfc2898DeriveBytes(password, salt, 10000, HashAlgorithmName.SHA256);
                var newHash = pbkdf2.GetBytes(32);

                for (int i = 0; i < 32; i++)
                {
                    if (hashBytes[i + 16] != newHash[i])
                        return false;
                }

                return true;
            }
            catch
            {
                return false;
            }
        }

        public string GenerateJwtToken(Guid userId, string email)
        {
            var tokenHandler = new JwtSecurityTokenHandler();
            var key = Encoding.ASCII.GetBytes(_configuration["Jwt:Key"] ?? "your-super-secret-key-that-should-be-at-least-32-characters-long");
            
            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(new[]
                {
                    new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
                    new Claim(ClaimTypes.Email, email),
                    new Claim("user_id", userId.ToString())
                }),
                Expires = DateTime.UtcNow.AddHours(24),
                SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature),
                Issuer = _configuration["Jwt:Issuer"] ?? "DocumentWorkflowAPI",
                Audience = _configuration["Jwt:Audience"] ?? "DocumentWorkflowAPI"
            };

            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }
    }
}
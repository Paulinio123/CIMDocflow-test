using Microsoft.EntityFrameworkCore;
using DocumentWorkflowAPI.Data;
using DocumentWorkflowAPI.Models;

namespace DocumentWorkflowAPI.Data
{
    public static class DbContextExtensions
    {
        public static void UpdateUsersTable(this WorkflowDbContext context)
        {
            // Add Users DbSet to the existing context
            context.Set<User>();
        }
    }
}
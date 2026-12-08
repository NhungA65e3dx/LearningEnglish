using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace LearningEnglish.Infrastructure.Data;

/// <summary>
/// Design-time factory for EF Core CLI commands (dotnet ef migrations add / database update).
/// </summary>
public class AppDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var connectionString =
            Environment.GetEnvironmentVariable("LEARNING_ENGLISH_MYSQL_CONN")
            ?? "Server=localhost;Port=3306;Database=learning_english;User=root;Password=your_password;";

        var optionsBuilder = new DbContextOptionsBuilder<AppDbContext>();
        var serverVersion = new MySqlServerVersion(new Version(8, 0, 36));
        optionsBuilder.UseMySql(connectionString, serverVersion);

        return new AppDbContext(optionsBuilder.Options);
    }
}

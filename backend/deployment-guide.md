# Windows Server & IIS Deployment Guide

## Prerequisites

1. **Windows Server** with IIS installed
2. **SQL Server** running and accessible
3. **.NET 8.0 Runtime** installed on the server
4. **ASP.NET Core Hosting Bundle** for IIS

## Step 1: Database Setup

1. Connect to your SQL Server instance: `SRV34\WITZAND`
2. Create the database:
   ```sql
   CREATE DATABASE DocumentWorkflowDB;
   GO
   ```
3. Run the migration script located in `database/sql-server-migration.sql`

## Step 2: Backend API Deployment

### Build the Application
```bash
cd backend/DocumentWorkflowAPI
dotnet publish -c Release -o publish
```

### Deploy to IIS
1. Copy the `publish` folder contents to your IIS website directory (e.g., `C:\inetpub\wwwroot\DocumentWorkflowAPI`)
2. Ensure the application pool is set to **.NET CLR Version: No Managed Code**
3. Set the application pool **Identity** to an account with SQL Server access
4. Create an IIS application pointing to your API folder

### Configuration
1. Update `appsettings.Production.json` with your actual connection string
2. Ensure the connection string matches your SQL Server setup
3. Update CORS settings to include your frontend URL

## Step 3: Frontend Deployment

### Build the React App
```bash
npm run build
```

### Deploy to IIS
1. Copy the `dist` folder contents to a separate IIS site (e.g., `C:\inetpub\wwwroot\DocumentWorkflow`)
2. Configure IIS with URL Rewrite rules for React Router:

Create `web.config` in the frontend directory:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="React Routes" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
            <add input="{REQUEST_URI}" pattern="^/(api)" negate="true" />
          </conditions>
          <action type="Rewrite" url="/" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

## Step 4: Update Frontend API Configuration

Update the API base URL in your React app to point to your IIS-hosted API:

```typescript
// In your API configuration
const API_BASE_URL = 'https://yourserver.com/DocumentWorkflowAPI/api';
```

## Step 5: Security Configuration

1. **SSL Certificate**: Install SSL certificate on IIS
2. **Firewall**: Open necessary ports (443 for HTTPS, 80 for HTTP)
3. **SQL Server**: Ensure SQL Server allows the IIS application pool identity
4. **JWT Keys**: Update JWT configuration with secure production keys

## Step 6: Testing

1. Test API endpoints: `https://yourserver.com/DocumentWorkflowAPI/swagger`
2. Test frontend: `https://yourserver.com`
3. Verify database connectivity and authentication

## Troubleshooting

### Common Issues:
1. **500.19 Error**: Check web.config syntax and .NET version
2. **Connection String Issues**: Verify SQL Server access and credentials
3. **CORS Errors**: Update allowed origins in appsettings.json
4. **404 on React Routes**: Ensure URL Rewrite module is installed and configured

### Required IIS Features:
- ASP.NET Core Module
- URL Rewrite Module
- Static Content
- Default Document

## Files Included:
- ✅ SQL Server migration script
- ✅ .NET Web API with controllers
- ✅ Authentication system
- ✅ Configuration files
- ✅ Web.config for IIS
- ✅ CORS configuration
- ✅ Production settings
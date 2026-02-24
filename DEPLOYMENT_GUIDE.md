# Local Windows Server Deployment Guide

## Prerequisites
- Windows Server with IIS installed
- Docker Desktop for Windows
- Node.js 18+ and npm
- Git (optional, for pulling code)

## Part 1: Setting Up Local Supabase

### Step 1: Install Docker Desktop
1. Download Docker Desktop from https://www.docker.com/products/docker-desktop
2. Install and start Docker Desktop
3. Ensure Docker is running (check system tray)

### Step 2: Install Supabase CLI
```bash
npm install -g supabase
```

### Step 3: Initialize Supabase
```bash
# Navigate to your project directory
cd C:\path\to\your\project

# Initialize Supabase (if not already done)
supabase init

# Start local Supabase instance
supabase start
```

After running `supabase start`, you'll see output like:
```
Started supabase local development setup.

         API URL: http://localhost:54321
          DB URL: postgresql://postgres:postgres@localhost:54322/postgres
      Studio URL: http://localhost:54323
    Inbucket URL: http://localhost:54324
        anon key: eyJh... (your local anon key)
service_role key: eyJh... (your local service role key)
```

### Step 4: Apply Migrations
```bash
# This will create all your tables and configurations locally
supabase db reset
```

### Step 5: Update Local Environment
1. Copy the `anon key` from the output above
2. Open `.env.local` file
3. Replace `your_local_anon_key_here` with the actual anon key
4. Save the file

## Part 2: Building the React Frontend

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Build for Local Environment
```bash
# For local Supabase
npm run build -- --mode local

# OR for production Supabase
npm run build -- --mode production
```

This creates a `dist` folder with all static files.

## Part 3: Deploying to IIS

### Step 1: Prepare IIS
1. Open IIS Manager
2. Right-click on "Sites" → "Add Website"
3. Configure:
   - Site name: `CimDocFlow` (or your preferred name)
   - Physical path: `C:\path\to\your\project\dist`
   - Binding: Port `82`
   - Host name: (leave blank for localhost or add your server name)

### Step 2: Copy Files
1. Copy the entire `dist` folder contents to your IIS physical path
2. Copy `web.config` to the same directory

### Step 3: Configure URL Rewrite
1. In IIS Manager, ensure "URL Rewrite" module is installed
   - If not, download from: https://www.iis.net/downloads/microsoft/url-rewrite
2. The `web.config` file includes the necessary rewrite rules

### Step 4: Set Permissions
1. Right-click on your site folder in IIS
2. Edit Permissions → Security tab
3. Add `IIS_IUSRS` group with Read & Execute permissions

### Step 5: Start the Site
1. In IIS Manager, right-click your site
2. Click "Manage Website" → "Start"
3. Access your app at: `http://localhost:82` or `http://your-server-ip:82`

## Part 4: Deploying the .NET Backend API

### Configure the DocumentWorkflowAPI
1. Update `appsettings.json` with your local SQL Server connection string
2. Update CORS settings in `Program.cs` to include `http://localhost:82`
3. Build and deploy to IIS on a different port (e.g., port 5000)

## Troubleshooting

### Supabase Connection Issues
- Verify Docker is running
- Check `supabase status` to see if services are up
- Verify the URL and anon key in `.env.local`

### IIS 404 Errors
- Ensure URL Rewrite module is installed
- Check that `web.config` is in the site root
- Verify file permissions

### Frontend Can't Connect to Backend
- Update CORS settings in both APIs
- Check firewall rules for ports 82, 5000, 54321
- Verify all services are running

## Useful Commands

```bash
# Check Supabase status
supabase status

# Stop Supabase
supabase stop

# View Supabase logs
supabase logs

# Access local Supabase Studio
# Open browser to: http://localhost:54323

# Rebuild frontend
npm run build -- --mode local
```

## Environment Variables Reference

### Local Development (.env.local)
- `VITE_SUPABASE_URL`: `http://localhost:54321`
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Your local anon key

### Production (.env.production)
- `VITE_SUPABASE_URL`: `https://zlfrslthrfhvmuletyil.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Your production anon key

## Security Considerations

1. **Firewall Rules**: Ensure ports are only accessible from your local network
2. **SSL/TLS**: Consider setting up HTTPS for production use
3. **Database Backups**: Set up regular backups for your local Supabase data
4. **Service Role Keys**: Never expose service role keys in frontend code

## Next Steps

1. Configure your .NET backend API
2. Set up automated backups
3. Configure monitoring and logging
4. Plan for high availability if needed
5. Document your specific customizations

## Support

For issues specific to:
- **Supabase**: https://supabase.com/docs
- **IIS**: https://docs.microsoft.com/en-us/iis
- **React/Vite**: https://vitejs.dev/guide

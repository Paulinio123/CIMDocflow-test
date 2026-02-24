# Office365 Email Integration Setup

## Overview
This integration allows you to send documents via email using Office365 OAuth authentication directly from task views.

## Required Secrets
You need to add the following secrets to your Supabase project:

1. **OFFICE365_CLIENT_ID** - Your Azure App Registration Client ID
2. **OFFICE365_TENANT_ID** - Your Azure Tenant ID
3. **OFFICE365_CLIENT_SECRET** - Your Azure App Registration Client Secret
4. **OFFICE365_SENDER_EMAIL** - The email address that will send the emails

## How to Get These Values

### 1. Create Azure App Registration
1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to "Azure Active Directory" > "App registrations"
3. Click "New registration"
4. Give it a name (e.g., "Workflow Email Service")
5. Leave the redirect URI blank (we're using client credentials flow)
6. Click "Register"

### 2. Get Client ID and Tenant ID
- After registration, you'll see the **Application (client) ID** - this is your `OFFICE365_CLIENT_ID`
- You'll also see the **Directory (tenant) ID** - this is your `OFFICE365_TENANT_ID`

### 3. Create Client Secret
1. In your app registration, go to "Certificates & secrets"
2. Click "New client secret"
3. Add a description and choose an expiration period
4. Click "Add"
5. **Copy the Value immediately** - this is your `OFFICE365_CLIENT_SECRET` (you won't be able to see it again!)

### 4. Grant API Permissions
1. In your app registration, go to "API permissions"
2. Click "Add a permission"
3. Select "Microsoft Graph"
4. Select "Application permissions" (not Delegated)
5. Search for and add: **Mail.Send**
6. Click "Add permissions"
7. **Important**: Click "Grant admin consent" button

### 5. Sender Email
- Use the email address of the mailbox that will send the emails
- This must be a valid Office365 mailbox in your tenant
- Example: `workflow@yourdomain.com`

## Adding Secrets to Supabase

Go to your Supabase project:
1. Navigate to Project Settings > Edge Functions
2. Add each secret with the exact names listed above
3. Or use the Supabase CLI:

```bash
supabase secrets set OFFICE365_CLIENT_ID=your_client_id
supabase secrets set OFFICE365_TENANT_ID=your_tenant_id
supabase secrets set OFFICE365_CLIENT_SECRET=your_client_secret
supabase secrets set OFFICE365_SENDER_EMAIL=workflow@yourdomain.com
```

## How to Use

1. Open any task in the workflow
2. Click the "Email Document" button
3. Fill in:
   - **To**: Recipient email address
   - **Subject**: Email subject line
   - **Message**: Email body text
4. Click "Send Email"

The document URL (if available) will be automatically included in the email.

## Testing

Before using in production, test with a sample email to verify:
- Credentials are correct
- API permissions are granted
- Sender email is valid
- Email delivery is working

## Troubleshooting

**Error: "Office365 credentials not configured"**
- Make sure all four secrets are added to Supabase

**Error: "Failed to get access token"**
- Verify Client ID, Tenant ID, and Client Secret are correct
- Check if the client secret has expired

**Error: "Failed to send email"**
- Verify the sender email address is valid
- Check if admin consent was granted for Mail.Send permission
- Ensure the sender mailbox exists in your Office365 tenant

## Security Notes

- This uses **client credentials flow** (app-only authentication)
- The app can send emails on behalf of any mailbox (use with caution)
- Store all credentials as Supabase secrets (never in code)
- The edge function is configured without JWT verification, but requires valid Office365 credentials

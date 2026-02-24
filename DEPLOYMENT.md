# CIM Docflow Deployment Guide

## Frontend

Installeer Nodejs, NPM en Git op de ondertaande websites:
- https://nodejs.org/
- https://git-scm.com/

Install Docker.

Plak vervolgens het project in the folder `C:\CIM Docflow`

Run de `Setup-new-server.bat`. Deze staat in de CIM Docflow folder.

Met command prompt: run `npm dev` op de folder:
```
C:\CIM Docflow> npm dev
```

Dan wordt er een folder `dist` aangemaakt in de CIM Docflow folder.

### IIS Setup

Open IIS.

Maak een nieuwe website aan met rechtermuisknop op 'sites' te klikken:
- **Site Name**: CIM Docflow
- **Application Pool**: default
- **Physical Path**: C:\CimDocFlow\dist
- **Port**: 82
- **Account login**: Login met een Administrator account en test de map toegang

Als die nog niet werkt bij het openen van `localhost:82` download dan: https://www.iis.net/downloads/microsoft/url-rewrite

## Backend - Install Supabase

Ga naar de map `C:\CIM Docflow` in command prompt en run de command:
```bash
npm install supabase --save-dev
```

Daarna:
```bash
npx supabase init --force
```

Vervolgens:
```bash
npx supabase start
```
(Dit duurt even)

Het resultaat ziet er ongeveer zo uit:
```
         API URL: http://127.0.0.1:54321
     GraphQL URL: http://127.0.0.1:54321/graphql/v1
  S3 Storage URL: http://127.0.0.1:54321/storage/v1/s3
         MCP URL: http://127.0.0.1:54321/mcp
    Database URL: postgresql://postgres:postgres@127.0.0.1:54322/postgres
      Studio URL: http://127.0.0.1:54323
     Mailpit URL: http://127.0.0.1:54324
 Publishable key: sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH
      Secret key: sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz
   S3 Access Key: 625729a08b95bf1b7ff351a663f3a23c
   S3 Secret Key: 850181e4652dd023b7a98c58ae0d2d34bd487ee0cc3254aed6eda37307425907
       S3 Region: local
```

### Environment Configuration

Pas nu je `.env` aan in de CIM Docflow folder naar dit:
```
VITE_SUPABASE_PROJECT_ID="zlfrslthrfhvmuletyil"
VITE_SUPABASE_URL="http://127.0.0.1:54321"
VITE_SUPABASE_PUBLISHABLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"
```

Als dat gedaan is kan je de database openen op `localhost:54323`.

### Supabase Login

Nu in command prompt op de folder:
```bash
npx supabase login
```

Login op de supabase account via github met de login: `paul-hofman@live.nl` met wachtwoord: `mubtam-mutber-5buRxo`

Lukt het niet probeer nogmaals. Dat werkt meestal.

Vervolgens krijg je een code en plak die in de command prompt.

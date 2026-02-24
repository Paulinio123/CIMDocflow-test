# SQL Server Middleware API v2.0

Middleware voor communicatie tussen Supabase en lokale SQL Server, met automatische export verwerking.

## Features

- **SQL Server Connection Testing** - Test database connecties
- **GlyderInvoices Insert** - Voeg records toe aan GlyderInvoices tabel
- **Export Processor** - Poll automatisch Supabase voor pending exports
- **Directory Watcher** - Monitor een directory voor incoming export bestanden
- **Glyder Queue Monitoring** - Bekijk pending en completed invoices

## Installatie

### 1. Dependencies installeren
```cmd
cd sql-middleware
npm install
```

### 2. Configuratie aanpassen
Bewerk `config.json` met de juiste waarden:
```json
{
  "supabase": {
    "url": "https://your-project.supabase.co",
    "anonKey": "your-anon-key"
  },
  "export": {
    "directory": "E:\\KCN_Share\\Docflowuit",
    "pollIntervalMs": 60000,
    "enabled": true
  },
  "sqlServer": {
    "server": "localhost\\SQLEXPRESS",
    "database": "Glyder",
    "username": "your-username",
    "password": "your-password"
  },
  "processId": 1
}
```

### 3. Handmatig starten (voor testen)
```cmd
npm start
```

### 4. Als Windows Service installeren
```cmd
npm run install-service
```

### 5. Service verwijderen
```cmd
npm run uninstall-service
```

## API Endpoints

### Originele Endpoints

| Method | Endpoint | Beschrijving |
|--------|----------|--------------|
| POST | `/api/test-connection` | Test SQL Server connectie |
| POST | `/api/glyder-invoice` | Insert invoice record |

### Export Processing Endpoints

| Method | Endpoint | Beschrijving |
|--------|----------|--------------|
| POST | `/api/process-export` | Verwerk een export direct |
| GET | `/api/export-status` | Status van export processor |
| POST | `/api/trigger-export-poll` | Handmatig poll triggeren |
| POST | `/api/export-processor/start` | Start export processor |
| POST | `/api/export-processor/stop` | Stop export processor |
| POST | `/api/directory-watcher/start` | Start directory watcher |
| POST | `/api/directory-watcher/stop` | Stop directory watcher |

### Glyder Queue Endpoints

| Method | Endpoint | Beschrijving |
|--------|----------|--------------|
| GET | `/api/glyder-queue` | Bekijk pending invoices |
| GET | `/api/glyder-completed` | Bekijk completed invoices |
| GET | `/api/health` | Health check |

## Process Export Body

```json
{
  "documentName": "INV-2024-001",
  "instanceId": "uuid-of-workflow-instance",
  "taskNumber": "1234567890",
  "xmlContent": "<Invoice>...</Invoice>",
  "pdfContent": "base64-encoded-pdf-content",
  "workflowName": "Invoice Approval"
}
```

## Export Flow

1. **Supabase Edge Function** roept `/api/process-export` aan
2. **Middleware** schrijft PDF + XML naar lokale directory
3. **Middleware** insert record in GlyderInvoices (State=6, Done=0)
4. **Glyder** verwerkt het record en zet Done=1, Success=1

## Directory Structure

```
E:\KCN_Share\Docflowuit\
├── 2024-01-15\
│   ├── INV-2024-001.pdf
│   ├── INV-2024-001.xml
│   ├── INV-2024-002.pdf
│   └── INV-2024-002.xml
├── 2024-01-16\
│   └── ...
```

## Logging

De service logt naar de Windows Event Log. Bekijk logs via:
- Event Viewer > Applications and Services Logs
- Of via de console output tijdens handmatig draaien

## Troubleshooting

### Service start niet
1. Controleer config.json voor correcte credentials
2. Test SQL Server connectie via `/api/test-connection`
3. Controleer of poort 5000 vrij is

### Exports worden niet verwerkt
1. Check `/api/export-status` voor processor status
2. Controleer of Supabase URL en key correct zijn
3. Trigger handmatig via `/api/trigger-export-poll`

### File permissions
Zorg dat de service account schrijfrechten heeft op de export directory.

# GeneX Java Backend (Spring Boot + Supabase)

This backend is for the supplied GeneX HTML/CSS/JavaScript frontend. It performs DNA validation, nucleotide composition, GC/AT percentage, complementary strand, start/stop codon detection, protein translation, and substitution/insertion/deletion detection. It stores each analysis and its mutation rows in Supabase PostgreSQL.

## Requirements
- Java 17 or newer
- Maven 3.9+
- A Supabase project with its PostgreSQL database available

## 1. Configure Supabase
In Supabase open **Project Settings → Database → Connection string**. Select the **Session pooler** or direct connection, choose URI, and copy the values. This project expects a JDBC URL and separate username/password environment variables.

Example format (replace with your own values):

`SUPABASE_DB_URL=jdbc:postgresql://HOST:5432/postgres?sslmode=require`

`SUPABASE_DB_USERNAME=postgres`

`SUPABASE_DB_PASSWORD=YOUR_DATABASE_PASSWORD`

Use the actual username shown by Supabase for your selected connection method. Never put database credentials in frontend JavaScript, GitHub, or a public repository. Do not send your password to anyone.

## 2. Set environment variables on Windows PowerShell
Open PowerShell in this backend folder and run (replace placeholders):

```powershell
$env:SUPABASE_DB_URL="jdbc:postgresql://YOUR_HOST:5432/postgres?sslmode=require"
$env:SUPABASE_DB_USERNAME="YOUR_DATABASE_USERNAME"
$env:SUPABASE_DB_PASSWORD="YOUR_DATABASE_PASSWORD"
```

These values remain only in the current PowerShell window. Set them again in a new terminal.

## 3. Start backend

```powershell
mvn spring-boot:run
```

If Maven is not installed, install Apache Maven and reopen VS Code/PowerShell. Java 17+ must also be installed. The server starts at `http://localhost:8080`.

## 4. API endpoints

| Method | URL | Purpose |
|---|---|---|
| POST | `/api/analyses` | Validate, analyze and save a DNA pair |
| GET | `/api/analyses` | Get analysis history (newest first) |
| GET | `/api/analyses/{id}` | Get one saved analysis |
| DELETE | `/api/analyses/{id}` | Delete an analysis and its mutations |

### Example POST body

```json
{
  "analysisName": "Sample DNA Test",
  "referenceSequence": "ATGGATTTATCTGCTCTTCGCGTTGA",
  "sampleSequence": "ATGGATTTATCTGCTCTTCGCGTTAA"
}
```

The response includes the saved record ID, sequences, GC/AT percentage, nucleotide counts, complement, codons, mutation list, mRNA and translated amino acids.

## 5. Connect the frontend
The current uploaded `script.js` still saves records in browser `localStorage` and runs its own analysis in the browser. It will not automatically use this backend just because the server is running. The next integration step is to replace the `saveRecord/loadRecords/getRecordById` calls in that file with `fetch()` calls to the endpoints above, then render the returned API analysis data. Keep the backend running while using the frontend. If you use Live Server, its usual address is `http://127.0.0.1:5500`.

## Database tables
- `dna_analyses`: one row per DNA comparison.
- `dna_mutations`: one row per detected mutation, linked to its analysis.

Hibernate creates/updates these tables in Supabase on first startup (`ddl-auto=update`). `schema.sql` is included for reference.

## Important note
This is an educational sequence-analysis project, not a clinical diagnostic tool. Do not use its output for medical diagnosis or treatment decisions.

# Resume Extracter

A minimal Express.js backend that accepts PDF resume uploads, extracts text, parses structured fields (optionally using OpenAI), and stores the results in a MySQL database.

This project shows a lightweight pipeline for resume ingestion:
- Upload resume (PDF) via multipart form.
- Extract text from PDF using `pdf-parse`.
- Attempt structured parsing using OpenAI chat completions (`openai` package).
- Fallback to simple regex/heuristic parsing if AI is unavailable or fails.
- Insert parsed data into a MySQL `resumes` table.

## Repository structure

- `server.js` - Express server entrypoint and basic route mounting.
- `routes/resumeRoutes.js` - Upload route using `multer` middleware.
- `controllers/resumeController.js` - Handles upload, parsing, validation and DB insertion.
- `utils/aiExtractor.js` - Wrapper around OpenAI Chat Completions to parse resume text into JSON.
- `models/db.js` - MySQL connection pool (used by controllers).
- `config/db.js` - (duplicate) MySQL connection pool (identical to `models/db.js`).
- `.env` - Environment variables (ignored by git).
- `package.json` - Project manifest and dependencies.

## Requirements

- Node.js 18+ (recommended)
- MySQL server (or compatible) accessible from the app
- An OpenAI API key if you want AI parsing (optional — the app has a heuristic fallback)

## Environment variables

Create a `.env` file in the project root (already included in example):

- `DB_HOST` - MySQL host (e.g., `localhost`)
- `DB_USER` - MySQL username
- `DB_PASSWORD` - MySQL password (optional if user has no password)
- `DB_NAME` - Database name (e.g., `resume_db`)
- `DB_PORT` - MySQL port (defaults to `3306`)
- `PORT` - Port for Express server (defaults to `5000`)
- `OPENAI_API_KEY` - Your OpenAI API key (optional; if absent AI parsing is skipped)
- `OPENAI_MODEL` - Model to use (defaults to `gpt-3.5-turbo` in code)

Example `.env`:

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=resume_db
PORT=5000

OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-3.5-turbo

> Note: Do not commit `.env` to source control. This repository already contains `.gitignore` with `.env` and `node_modules`.

## Database setup

Run the following SQL to create the database and `resumes` table (adjust types if needed):

```sql
CREATE DATABASE IF NOT EXISTS resume_db;
USE resume_db;

CREATE TABLE IF NOT EXISTS resumes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(100),
  skills TEXT,
  education TEXT,
  experience TEXT,
  certifications TEXT,
  projects TEXT,
  summary TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Install

Install dependencies:

```powershell
cd "c:\Users\umeshch\Downloads\Resume-Extracter";
npm install
```

## Run (development)

Start the server with nodemon (hot reload):

```powershell
npm run dev
```

The server will log a message like `⚡ Server running on port 5000` and a DB connection message if DB is reachable.

## API

Base: `http://localhost:5000/api/resume`

### POST /upload

- Description: Upload a single PDF resume file. The field name must be `resume`.
- Content-Type: `multipart/form-data`
- Max file size: 2 MB (configured in `routes/resumeRoutes.js`).

Form-data example (curl):

```powershell
curl -X POST "http://localhost:5000/api/resume/upload" -F "resume=@C:\path\to\resume.pdf"
```

Response:
- 200: { message: "✅ Resume inserted successfully", data: { ...parsed fields... } }
- 400: { error: "No file uploaded" } or { error: "Resume missing required fields (name/email)" } or duplicate email error
- 500: { error: "Resume processing failed" } or { error: "DB insert failed" }

## Notes on parsing

- The app first extracts raw text using `pdf-parse`.
- It then calls `extractResumeWithAI` in `utils/aiExtractor.js` which uses the OpenAI Chat API to return a single JSON object with fields `name`, `email`, `phone`, `summary`, `education`, `experience`, `skills`, `certifications`, `projects`.
- If AI parsing fails or the function returns nothing, the controller uses basic regex and heuristics as a fallback.

## Security & limits

- The upload size is limited to 2 MB in `routes/resumeRoutes.js`.
- The `OPENAI_API_KEY` in `.env` is sensitive. Keep `.env` out of git and rotate keys as needed.
- The project does not implement authentication or input sanitization beyond what the DB driver provides — do not expose this to the public internet without adding auth and validation.

## Troubleshooting

- DB connection errors: ensure MySQL is running and the credentials in `.env` are correct. You should see `✅ Connected to MySQL database` on startup if successful.
- OpenAI errors: ensure `OPENAI_API_KEY` is set and has enough quota/permissions. The AI call uses the OpenAI SDK and expects `chat.completions.create` to be available (see `utils/aiExtractor.js`).
- Large PDFs: The AI is fed up to ~100k characters. Very large PDFs are trimmed; consider chunking in production.

## Development notes / improvements

- Add authentication and upload rate limiting.
- Move duplicate `config/db.js` or `models/db.js` to a single module to avoid confusion.
- Add unit tests for the parser and controller.
- Add frontend or API client to simplify uploads.

## License

This project has no license specified. Add one if you intend to publish.

---

If you want, I can also:
- Add a small Postman collection or an API client script to upload a resume.
- Implement chunked AI parsing for very large PDFs.

Let me know which you'd like next.
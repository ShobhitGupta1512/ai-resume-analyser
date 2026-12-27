# AI Resume Analyser

A full-stack application that reads a PDF resume, scores its quality, compares it with a job description and shows actionable feedback in a dashboard.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-frontend-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-ESM-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Testing and quality](#testing-and-quality)
- [Deployment](#deployment)
- [Security and data handling](#security-and-data-handling)
- [Known limitations](#known-limitations)
- [Contributing](#contributing)

## Features

- **Secure sign-in:** email OTP verification, two-step login, JWT access tokens and an HTTP-only refresh cookie
- **Resume parsing:** PDF text, section and skill extraction, including alternative section headings
- **Quality score:** eight weighted dimensions totalling 100, each with checks and reasons
- **Job matching:** a separate compatibility score with matched and missing skills
- **Feedback:** AI suggestions through Groq, with a rule-based fallback
- **Dashboard:** score gauge, skills, section status, job compatibility and improvements

## Architecture

```mermaid
flowchart LR
    U[Browser] --> F[React + Vite]
    F -->|/api| B[Express API]
    B --> M[(MongoDB)]
    B --> D[uploads/ folder]
    B --> G[Groq API]
    B --> S[SMTP email]
```

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router, Zustand, Axios |
| Backend | Node.js (ES modules), Express 5 |
| Database | MongoDB, Mongoose |
| PDF processing | pdf2json |
| AI feedback | Groq API (optional) |

```text
backend/
  server.js          App and route mounting
  routes/            Authentication and upload endpoints
  controllers/       Request handling
  models/            User and Resume schemas
  utils/             Parsing, scoring, matching, feedback
  tests/fixtures/    Sample resume layouts
frontend/
  src/pages/         Landing, analysis, dashboard
  src/components/    Dashboard visualisations
  src/services/      API client
  src/hooks/         Upload workflow
  src/store/         Zustand state
```

## Getting started

### Prerequisites

- A current Node.js LTS release and npm
- A MongoDB connection string
- An SMTP account for OTP emails
- A Groq API key (optional)

### Installation

```powershell
git clone https://github.com/ShobhitGupta1512/ai-resume-analyser.git
cd ai-resume-analyser
```

**Terminal 1, backend** (create `backend/.env` first):

```powershell
cd backend
npm install
npm run dev
```

**Terminal 2, frontend:**

```powershell
cd frontend
npm install
npm run dev
```

| Service | Local URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| API | http://localhost:5000 |
| Health check | http://localhost:5000/api/health |

## Configuration

Never commit `.env` files or real credentials.

### `backend/.env`

```dotenv
# Required
MONGO_URI=<MongoDB connection string>
JWT_ACCESS_SECRET=<long random secret>
REFRESH_TOKEN_SECRET=<different long random secret>
EMAIL_USER=<SMTP sender account>
EMAIL_PASS=<SMTP app password>

# Optional
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
GROQ_API_KEY=<Groq API key>
```

`GMAIL_USER` and `GMAIL_APP_PASSWORD` are accepted in place of the email variables. `JWT_SECRET` is a legacy fallback for both token secrets.

### Frontend (optional)

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

Leave this unset locally to use the Vite `/api` proxy.

## API reference

All paths start with `/api`. Protected routes need `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Send verification OTP |
| POST | `/auth/verify-email` | Public | Create account |
| POST | `/auth/login` | Public | Send login OTP |
| POST | `/auth/verify-login` | Public | Complete login |
| POST | `/auth/resend-otp` | Public | Resend OTP |
| POST | `/auth/refresh` | Cookie | New access token |
| POST | `/auth/logout` | Cookie | Revoke session |
| GET | `/auth/me` | Protected | Current user |
| POST | `/upload` | Protected | Analyse a PDF (`resumeFile`, optional `jobDescription`) |
| POST | `/match` | Protected | Match sections to a job description |
| POST | `/feedback` | Protected | Generate feedback |
| GET | `/history` | Protected | List history |
| DELETE | `/history/:id` | Protected | Delete a history entry |
| GET | `/health` | Public | API health |

Uploads are limited to 5 MB. The web form also requires a target role and a job description longer than 30 characters.

## Testing and quality

```powershell
# In backend/
npm test

# In frontend/
npm run build
npm run lint
```

Backend tests cover parsing, PDF reconstruction, scoring and job matching. The production build succeeds; the frontend still has existing ESLint errors.

## Deployment

A suggested setup: **Vercel** (frontend), **Render** (backend) and **MongoDB Atlas** (database).

### 1. Database

Create an Atlas cluster and database user, allow the backend to connect, and copy the connection string.

### 2. Backend on Render

| Setting | Value |
| --- | --- |
| Root directory | `backend` |
| Build command | `npm install` |
| Start command | `node server.js` |
| Health check path | `/api/health` |

Add the backend variables, set `NODE_ENV=production` and set `CLIENT_URL` to the frontend URL.

> **Plan requirements:** Render's free web services block SMTP ports 25, 465 and 587, so SMTP OTP email on those ports will fail. Use a paid instance or switch to an email provider with an HTTP API. Uploaded files also need a persistent disk mounted at the `uploads` directory, or object storage.

### 3. Frontend on Vercel

Use root directory `frontend`, build command `npm run build` and output directory `dist`. Add `frontend/vercel.json`:

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://YOUR-BACKEND.onrender.com/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

The first rule keeps API calls and the refresh cookie on one origin. The second makes deep links such as `/dashboard` work. Leave `VITE_API_BASE_URL` unset.

### 4. Release checklist

- [ ] Health check responds
- [ ] Registration and login OTP emails arrive
- [ ] Session survives an access-token refresh
- [ ] PDF upload and analysis succeed
- [ ] Refreshing `/dashboard` does not return the host's 404
- [ ] Uploaded files survive a redeploy

## Security and data handling

- Uploaded PDFs are **retained** in `backend/uploads`.
- Extracted text and analysis results are **stored** in MongoDB, linked to the user.
- When Groq is configured, resume-derived content may be sent to it for feedback.
- The access token is kept in browser local storage, so protecting against XSS matters.

## Known limitations

- Scanned or image-only PDFs are not OCR-processed.
- OTPs are held in memory: they are lost on restart and do not work across multiple instances.
- The dashboard does not yet load saved history.
- A page refresh clears the active result.

## Contributing

1. Create a feature branch.
2. Keep the existing `/dashboard` route and components; add new panels alongside them.
3. Keep credentials and external services on the backend.
4. Run the tests and build before opening a pull request.

## Author

**Shobhit Kumar** · [GitHub](https://github.com/ShobhitGupta1512) 
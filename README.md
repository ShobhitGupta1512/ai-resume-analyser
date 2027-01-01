# AI Resume Analyser

A full-stack, AI-assisted resume analysis platform that parses PDF resumes, evaluates general resume quality, compares a resume against a target job description, and presents actionable feedback in an interactive dashboard.

<p align="left">
  <a href="https://ai-resume-analyser-shobhit-kumars-projects-e2c859cb.vercel.app/analysis"><strong>🚀 Live Application</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/ShobhitGupta1512/ai-resume-analyser"><strong>GitHub Repository</strong></a>
</p>

![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-Frontend-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-ESM-339933?logo=nodedotjs&logoColor=white)
![Express 5](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Groq](https://img.shields.io/badge/AI-Groq%20%7C%20LLaMA%203.1-orange)

---

## Overview

AI Resume Analyser helps candidates understand how clearly their resume communicates their qualifications and how closely it aligns with a specific job description.

Users can verify their email, upload a PDF resume, choose a target role, provide a job description, and review a structured analysis. The dashboard separates the **general resume-quality score** from the **job-specific compatibility score**, so users can understand both the overall quality of a resume and its relevance to a particular role.

> **Live demo:** [Open AI Resume Analyser](https://ai-resume-analyser-shobhit-kumars-projects-e2c859cb.vercel.app/analysis)

## Key features

- **Email verification and secure authentication** — email OTP verification, two-step login, JWT access tokens, and an HTTP-only refresh-token cookie.
- **PDF resume parsing** — extracts resume text, sections, and skills, including support for alternative section headings.
- **Eight-dimension resume scoring** — evaluates resume quality using weighted dimensions that total 100 points, with checks and explanations.
- **Custom target-role selection** — choose a role from the available role categories before analysing a resume.
- **Job-description matching** — calculates a separate compatibility score and identifies matched and missing skills or keywords.
- **AI-generated feedback** — uses Groq with LLaMA 3.1 when configured; a rule-based fallback is available.
- **Actionable improvement plan** — highlights strengths, gaps, and recommendations to improve the resume.
- **Analysis dashboard** — presents score breakdowns, skill inventory, section status, job compatibility, and improvement suggestions.
- **Resume history endpoints** — backend API support for listing and deleting saved analysis records.

## Product walkthrough

The following screenshots are from the running application. They show the authentication flow, role selection, resume analysis process, and dashboard output. The sample analysis screens use demonstration resume files.

### 1. Email two-factor verification

Users verify access with a six-digit code sent to their registered email address.

![Email two-factor verification](screenshots/01-two-factor-verification.png)

### 2. Resume analysis form

Upload a PDF resume and provide the information required for a role-specific analysis.

![Resume analysis form](screenshots/02-resume-analysis-form.png)

### 3. Choose a target job role

Select a target role from the available categories, such as Frontend Developer, Backend Developer, or Full Stack Developer.

![Target role selection](screenshots/03-target-role-selection.png)

### 4. Resume analysis in progress

The application parses the uploaded resume, evaluates ATS-related dimensions, and generates feedback.

![Resume analysis processing](screenshots/04-analysis-processing.png)

### 5. General resume-quality score

Review the overall score and the breakdown across the resume's evaluation dimensions.

![ATS score breakdown](screenshots/05-ats-score-breakdown.png)

### 6. Job compatibility and keyword gap analysis

The job-specific view separates matched skills from missing skills and provides role-specific recommendations.

![Job compatibility analysis](screenshots/06-job-compatibility.png)

### 7. AI-powered improvement plan

Review the detected strengths, recommended improvements, and quick wins. Recommendations should be applied only when they accurately reflect the candidate's experience.

![AI improvement plan](screenshots/07-ai-improvement-plan.png)

## How the analysis works

1. **Authenticate:** register or sign in using the email OTP flow.
2. **Upload:** provide a PDF resume (maximum upload size: 5 MB).
3. **Select a role:** choose the target job role.
4. **Add a job description:** provide the job description for role-specific matching. The web form requires more than 30 characters.
5. **Parse and evaluate:** the backend extracts resume content, identifies sections and skills, and calculates the general resume-quality score.
6. **Compare:** the job-matching logic compares resume evidence with the job description and identifies matched and missing skills.
7. **Review feedback:** the application displays AI-generated or fallback recommendations in the dashboard.

The general resume-quality score and job-compatibility score measure different things; they should not be interpreted as the same metric or as a guarantee of ATS performance or interview selection.

## Architecture

```mermaid
flowchart LR
    U[User / Browser] --> F[React 19 + Vite]
    F -->|API requests| B[Express 5 API]
    B --> M[(MongoDB)]
    B --> D[Resume uploads]
    B --> G[Groq API / LLaMA 3.1]
    B --> E[SMTP email service]
```

### Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, React Router, Zustand, Axios |
| Backend | Node.js, ES modules, Express 5 |
| Database | MongoDB, Mongoose |
| PDF processing | pdf2json |
| AI feedback | Groq API, LLaMA 3.1 (optional) |
| Authentication | JWT access tokens, HTTP-only refresh cookie, email OTP |
| Email | SMTP |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

### Project structure

```text
ai-resume-analyser/
├── backend/
│   ├── server.js              # Server setup and route mounting
│   ├── routes/                # Authentication and analysis endpoints
│   ├── controllers/           # Request handlers
│   ├── models/                # User and Resume schemas
│   ├── utils/                 # Parsing, scoring, matching and feedback
│   └── tests/
│       └── fixtures/          # Sample resume layouts
├── frontend/
│   └── src/
│       ├── pages/             # Landing, analysis and dashboard pages
│       ├── components/        # UI and dashboard visualisations
│       ├── services/          # API client
│       ├── hooks/             # Upload workflow
│       └── store/             # Zustand state
├── screenshots/               # README product screenshots
└── README.md
```

## Getting started

### Prerequisites

- Node.js LTS and npm
- MongoDB instance or MongoDB Atlas connection string
- SMTP account and app password for email OTP delivery
- Groq API key (optional; required for Groq-powered feedback)

### 1. Clone the repository

```bash
git clone https://github.com/ShobhitGupta1512/ai-resume-analyser.git
cd ai-resume-analyser
```

### 2. Configure and start the backend

Create `backend/.env` and add the required environment variables (see [Configuration](#configuration)).

```bash
cd backend
npm install
npm run dev
```

### 3. Configure and start the frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm install
npm run dev
```

### Local services

| Service | Local address |
|---|---|
| Frontend | `http://localhost:5173` |
| Backend API | `http://localhost:5000` |
| Health check | `http://localhost:5000/api/health` |

## Configuration

Do not commit `.env` files, API keys, database credentials, SMTP passwords, JWT secrets, or real user data.

### Backend: `backend/.env`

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

The application also accepts `GMAIL_USER` and `GMAIL_APP_PASSWORD` as email-variable alternatives. `JWT_SECRET` is supported as a legacy fallback; configure separate access and refresh secrets for deployments.

### Frontend: `frontend/.env` (optional)

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

For local development, leave this unset if you are using the Vite `/api` proxy configured by the project.

Only expose values intended for the browser through `VITE_` variables. Never place server secrets in frontend environment variables.

## API reference

All endpoints are mounted under `/api`. Protected routes require:

```http
Authorization: Bearer <access-token>
```

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Start registration and send verification OTP |
| `POST` | `/auth/verify-email` | Public | Verify OTP and create account |
| `POST` | `/auth/login` | Public | Start login and send login OTP |
| `POST` | `/auth/verify-login` | Public | Verify login OTP and complete sign-in |
| `POST` | `/auth/resend-otp` | Public | Resend OTP |
| `POST` | `/auth/refresh` | Refresh cookie | Issue a new access token |
| `POST` | `/auth/logout` | Refresh cookie | Revoke the current session |
| `GET` | `/auth/me` | Protected | Return the current user |
| `POST` | `/upload` | Protected | Analyse a PDF (`resumeFile`, optional `jobDescription`) |
| `POST` | `/match` | Protected | Match resume content against a job description |
| `POST` | `/feedback` | Protected | Generate resume feedback |
| `GET` | `/history` | Protected | List analysis history |
| `DELETE` | `/history/:id` | Protected | Delete a history entry |
| `GET` | `/health` | Public | API health check |

**Upload requirements:** PDF only, maximum 5 MB. The web form also requires a target role and a job description longer than 30 characters.

## Testing and code quality

Run backend tests from the `backend/` directory:

```bash
npm test
```

Run frontend checks from the `frontend/` directory:

```bash
npm run build
npm run lint
```

Backend tests cover resume parsing, PDF text reconstruction, scoring, and job matching. The production frontend build has been reported to succeed; existing ESLint issues remain to be resolved.

## Deployment

The deployed architecture uses Vercel for the frontend, Render for the backend, and MongoDB Atlas for the database.

### 1. MongoDB Atlas

1. Create an Atlas cluster and database user.
2. Configure network access to allow the backend deployment to connect.
3. Copy the MongoDB connection string.
4. Set it as `MONGO_URI` in the backend deployment environment.

Use a least-privilege database user and avoid exposing the connection string in frontend code or source control.

### 2. Deploy the backend to Render

| Render setting | Value |
|---|---|
| Root directory | `backend` |
| Build command | `npm install` |
| Start command | `node server.js` |
| Health check path | `/api/health` |

Configure the backend environment variables in Render. Set `NODE_ENV=production` and set `CLIENT_URL` to the deployed frontend origin.

**Important deployment considerations:**

- Render free web services may not support outbound SMTP on ports 25, 465, and 587. If OTP email delivery fails, use an email provider with an HTTP API or a hosting plan that supports the required SMTP connection.
- The application stores uploaded PDFs in `backend/uploads`. A deployment with an ephemeral filesystem can lose uploaded files during restarts or redeployments. Use a persistent disk or object storage if files must be retained.
- Configure production CORS origins explicitly. Do not use a wildcard origin with credentialed refresh-cookie requests.

### 3. Deploy the frontend to Vercel

Set the Vercel project root directory to `frontend`, with:

| Vercel setting | Value |
|---|---|
| Root directory | `frontend` |
| Build command | `npm run build` |
| Output directory | `dist` |

If the frontend uses same-origin `/api` requests, configure `frontend/vercel.json` to proxy API requests to the deployed backend and then provide the SPA fallback:

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://YOUR-BACKEND.onrender.com/api/:path*"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

Replace `YOUR-BACKEND` with the actual Render service hostname. Keep the API rewrite before the SPA fallback. Confirm that the refresh-cookie settings (`Secure`, `SameSite`, and cookie domain/path) are compatible with the production request flow.

### 4. Production release checklist

- [ ] `/api/health` responds successfully.
- [ ] Registration and login OTP emails are delivered.
- [ ] Login and logout work as expected.
- [ ] Access-token refresh works and the refresh cookie is sent correctly.
- [ ] PDF upload and analysis complete successfully.
- [ ] Job-role selection and job-description matching work.
- [ ] Refreshing `/analysis` and `/dashboard` does not return a hosting 404.
- [ ] CORS allows only the intended frontend origin.
- [ ] Uploaded-file persistence is configured if files must survive redeployments.
- [ ] Secrets and production environment variables are configured only on the server.

## Security and data handling

The application processes personal information contained in uploaded resumes. Users should upload only documents they are authorised to process.

Current application behaviour and security considerations:

- Uploaded PDFs are retained in `backend/uploads` according to the current implementation.
- Extracted resume text and analysis results are stored in MongoDB and associated with the user.
- When Groq is configured, resume-derived content may be sent to Groq to generate feedback. Do not submit confidential resumes unless the user has permission and accepts the relevant provider's data handling terms.
- The access token is stored in browser local storage, so XSS prevention is important. Avoid unsafe HTML rendering and keep dependencies updated.
- The refresh token is handled using an HTTP-only cookie. Configure cookie security attributes correctly for production.
- Keep secrets on the backend, validate file type and size on the server, and restrict database/network access.

Before publishing demo screenshots, remove or mask email addresses, phone numbers, home addresses, and other personal details from any resume or account information.

## Known limitations

- Scanned or image-only PDFs are not processed with OCR.
- OTPs are stored in memory; they are lost when the server restarts and are not shared across multiple backend instances.
- The dashboard does not yet load saved analysis history.
- Refreshing the page clears the active analysis result.
- Frontend linting still reports existing ESLint issues, although the production build succeeds.

## Roadmap

Potential improvements for future iterations:

- [ ] OCR support for scanned and image-only PDFs.
- [ ] Persistent, multi-instance-safe OTP storage with expiry and rate limiting.
- [ ] Load saved analysis history in the dashboard.
- [ ] Persist or restore the active analysis after page refresh.
- [ ] Resolve remaining frontend lint issues.
- [ ] Add automated end-to-end tests for authentication and resume analysis.

## Contributing

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature`.
3. Keep changes focused and follow the existing project structure.
4. Do not commit credentials, private resumes, or other personal data.
5. Run backend tests and frontend build/lint checks.
6. Open a pull request with a clear summary and testing notes.

## Author

**Shobhit Kumar**

- GitHub: [@ShobhitGupta1512](https://github.com/ShobhitGupta1512)
- LinkedIn: [Shobhit Kumar](https://www.linkedin.com/in/shobhitkumar-webdev/)
- Live Project: [AI Resume Analyser](https://ai-resume-analyser-shobhit-kumars-projects-e2c859cb.vercel.app/analysis)

Check out my portfolio: [Visit My Portfolio](https://your-portfolio-url.com)

---

<p align="center">
  Built to help candidates understand, evaluate, and improve their resumes with AI-assisted feedback.
</p>

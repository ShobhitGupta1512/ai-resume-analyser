# AI Resume Analyser

A React and Express application for registering users, analysing PDF resumes, scoring ATS readiness, comparing a resume with a job description, and presenting the results in a dashboard.

This guide describes the current implementation and its integration boundaries. The dashboard is intentionally retained as the place to integrate additional project features; do not replace it when adding new analysis services.

## Current functionality

- Email OTP registration and two-step login.
- Protected application pages using JWT access tokens and an HTTP-only refresh-token cookie.
- PDF resume upload (maximum 5 MB) and text extraction.
- Resume section and skill extraction.
- General resume-quality score and suggestions, separate from job-description compatibility.
- Job-description keyword comparison and resume-improvement feedback, with rule-based feedback as a fallback.
- Alternative section-heading and contextual section detection with confidence/status metadata.
- Uploaded PDFs are retained under `backend/uploads`; extracted text and analysis results are saved in the MongoDB `Resume` collection and linked to owners through `userId`. `User.resumes` can be populated to load the relationship.
- A dashboard UI for score, skill, and section results.

## Technology and layout

| Area | Implementation |
| --- | --- |
| Frontend | React 19, Vite, React Router, Zustand, Axios |
| Backend | Node.js ES modules, Express 5 |
| Database | MongoDB with Mongoose |
| PDF processing | `pdf2json` |
| AI feedback | Groq API when `GROQ_API_KEY` is configured; rule-based fallback otherwise |

```text
backend/
  server.js                    Express app and route mounting
  routes/authRoutes.js         Authentication endpoints
  routes/uploadRoutes.js       Upload, match, feedback, and history endpoints
  controllers/authController.js
  models/User.js               Users, legacy embedded history, and Resume relation
  models/Resume.js              Resume file metadata and complete analysis documents
  utils/                       Parsing, scoring, matching, and feedback
frontend/
  src/App.jsx                  Route definitions
  src/pages/                   Landing, analysis, and dashboard pages
  src/services/api.js          Axios client and API functions
  src/hooks/useResumeUpload.js Upload workflow
  src/store/resumeStore.js     Current analysis result state
  src/components/dashboard/    Dashboard visualizations
```

## Run locally

Use two terminals from the repository root. Start the backend from its own directory so dotenv and the relative `uploads/` directory resolve as expected.

### Backend

Create `backend/.env` (see [configuration](#configuration)), then:

```powershell
cd backend
npm install
npm run dev
```

The API defaults to `http://localhost:5000`.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Vite defaults to `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`. Set `VITE_API_BASE_URL` in the frontend environment if the backend is hosted elsewhere.

Check backend readiness at `http://localhost:5000/api/health`.

## Configuration

Do not commit environment files or real credentials. The repository ignores `.env` files; provide values locally or through the deployment platform.

### Backend (`backend/.env`)

Required for the main application:

```dotenv
MONGO_URI=<MongoDB connection string>
JWT_ACCESS_SECRET=<long random secret>
REFRESH_TOKEN_SECRET=<different long random secret>
EMAIL_USER=<SMTP sender account>
EMAIL_PASS=<SMTP app password>
```

Email configuration also accepts `GMAIL_USER` and `GMAIL_APP_PASSWORD` instead of `EMAIL_USER` and `EMAIL_PASS`. `JWT_SECRET` is a legacy fallback for both token secrets; use separate access and refresh secrets for new setups.

Optional:

```dotenv
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
GROQ_API_KEY=<Groq API key>
```

Without `GROQ_API_KEY`, feedback uses the local rule-based fallback. Email OTP flows require working SMTP credentials. MongoDB and JWT secrets are needed for authentication and protected endpoints.

### Frontend (optional)

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

When omitted, the Vite proxy uses `http://localhost:5000`.

### Client-side routing in production

The frontend uses React Router's `BrowserRouter` for paths such as `/dashboard` and
`/history/:resumeId`. Configure the frontend host to serve `index.html` for
application routes that do not match a static file. Otherwise, refreshing or
opening a deep link directly may return the host's 404 page before React Router
can render the application's 404 page. Keep `/api` requests routed to the
backend; the exact rewrite rules depend on the deployment provider.

## Main user flow

1. A user registers with a name, email, and password. The backend emails a verification OTP.
2. The user verifies the OTP; the backend creates the account and returns an access token while setting a refresh-token cookie.
3. Login checks the password and emails a login OTP. Verifying it returns a fresh access token and refresh-token cookie.
4. The frontend stores the access token in local storage and sends it as `Authorization: Bearer <token>`. Axios sends cookies with requests and attempts a refresh after a 401 response.
5. A signed-in user uploads a PDF and provides a target role and job description.
6. The backend extracts text and sections, detects skills, calculates an ATS report, optionally matches job keywords, generates feedback, retains the uploaded PDF under `backend/uploads`, and saves its metadata, extracted text, and analysis in a `Resume` document linked to the user.
7. The frontend stores the response in `resumeStore` and navigates to `/dashboard`, where the general score, section detection status, job compatibility, and improvement feedback are shown.

OTP challenges are held in backend process memory. They expire after 10 minutes and are lost if the server restarts; this is not a multi-instance OTP store.

The current analysis form requires a PDF, a target role, and a job description longer than 30 characters. The backend accepts PDFs up to 5 MB, rejects extracted text shorter than 50 characters, and rejects text when too little can be classified as resume content. Scanned/image-only PDFs are not OCR-processed; the response explains when OCR is required.

## API overview

All endpoints are prefixed with `/api`. Protected endpoints require a valid access token in the `Authorization` header.

### Authentication

| Method and path | Access | Input | Result |
| --- | --- | --- | --- |
| `POST /api/auth/register` | Public | `{ name, email, password }` | Sends email-verification OTP |
| `POST /api/auth/verify-email` | Public | `{ email, otp }` | Creates account; returns `{ accessToken, user }` |
| `POST /api/auth/login` | Public | `{ email, password }` | Sends login OTP |
| `POST /api/auth/verify-login` | Public | `{ email, otp }` | Returns `{ accessToken, user }` |
| `POST /api/auth/resend-otp` | Public | `{ email, purpose }` | Resends OTP; purpose is `verify-email` or `login` |
| `POST /api/auth/refresh` | Refresh cookie | Empty JSON body | Returns `{ accessToken }` |
| `POST /api/auth/logout` | Refresh cookie | Empty JSON body | Revokes refresh token and clears cookie |
| `GET /api/auth/me` | Protected | None | Returns the current safe user object |

### Resume analysis

| Method and path | Access | Input | Result |
| --- | --- | --- | --- |
| `POST /api/upload` | Protected | Multipart form: `resumeFile` PDF; optional `jobDescription` text (`resume` is accepted for older clients) | Analysis result described below |
| `POST /api/match` | Protected | `{ sections, skillsAll?, jobDescription }` | `{ success, matchResult }` |
| `POST /api/feedback` | Protected | `{ sections, atsScore?, matchResult?, jobDescription?, sectionDetection? }` | `{ success, feedback }` |
| `GET /api/history` | Protected | None | `{ success, history }` |
| `DELETE /api/history/:id` | Protected | History subdocument ID | Deletes that user's history entry |
| `GET /api/health` | Public | None | API health and environment metadata |

Successful upload responses contain:

```text
{
  success,
  message,
  filename,
  sections,
  sectionDetection,
  skills: { grouped, all, totalCount },
  atsScore: { totalScore, generalScore, scoreType, maxScore, grade, label, color, categories, suggestions },
  matchResult,  // includes jobCompatibilityScore; null without a job description
  feedback
}
```

`sections` contains `contact`, `summary`, `skills`, `experience`, `education`, `projects`, `certifications`, `awards`, `additional`, and `languages`. Contact is an object; most other extracted sections are text or `null`. `sectionDetection` reports each section's `detected` boolean, `status` (`detected`, `not_detected`, or `needs_review`), original heading when available, confidence, detection method, word count, and extracted content. Explicit headings delimit content; contextual guesses with lower confidence are marked `needs_review`.

`skills.grouped` uses `languages`, `frameworks`, `databases`, `cloud`, `tools`, `concepts`, and `softSkills`; aliases such as `JS`/`JavaScript` and `NodeJS`/`Node.js` are canonicalized and duplicates are removed. `atsScore` measures general resume quality across eight weighted dimensions totaling 100; every category includes transparent `breakdown` checks and `reasons`. `matchResult.jobCompatibilityScore` is a separate job-specific score based on recognized technical and professional requirements, with matched skills and up to 10 ranked missing skills. Feedback includes overall feedback, strengths, evidence-based improvements, missing skills, quick wins, and an optional AI summary rewrite.

## Dashboard integration contract

Keep the existing dashboard route and components as the integration destination:

- The route is declared in `frontend/src/App.jsx` and protected by `ProtectedRoute`.
- `DashboardPage` reads the current result from `frontend/src/store/resumeStore.js`.
- The upload hook writes the result using `setResult`; dashboard components consume `atsScore`, `skills`, `sections`, `matchResult`, and `feedback`.
- The dashboard displays the general ATS gauge and score breakdown, skills, extracted section statuses, job compatibility, and improvement feedback.
- After sign-in, the dashboard remains open before the first analysis and offers a first-analysis action. Once an analysis is available, it displays the results.
- Resume-improvement feedback is rendered in `FeedbackPanel`, including strengths, prioritized recommendations, quick wins, missing keywords, and a copyable rewritten summary when one is returned.
- Resume history is stored on the backend, but the dashboard does not currently fetch `/api/history` or rehydrate a selected historical result.
- Analysis state is held in Zustand memory. A page refresh clears the active dashboard result unless persistence/history hydration is added.

When integrating another project:

1. Keep the existing `/dashboard` route and dashboard visual components.
2. Add the integration's API calls in `frontend/src/services/api.js` and keep authentication consistent with the shared Axios client.
3. Map new backend data into the existing result contract or extend `resumeStore` and dashboard props deliberately.
4. Keep external-service and database logic on the backend; do not put credentials in the frontend.
5. Add dashboard panels alongside the existing score, skills, and section views instead of replacing them.
6. Verify refresh behavior, protected access, empty states, and history behavior as part of the integration.

## Remaining integration gaps

- Resume history endpoints exist, but the dashboard does not yet fetch `/api/history` or rehydrate a selected historical result.
- Analysis state is held in Zustand memory, so a page refresh clears the active dashboard result unless persistence/history hydration is added.

## Validation

From `backend/`, run the focused parser, PDF reconstruction, scoring, and job-matching regression tests:

```powershell
npm test
```

The backend tests include fixtures for LaTeX-style single-column, Word-style, two-column, all-caps, and alternative-heading resumes under `backend/tests/fixtures/`.

From `frontend/`, run:

```powershell
npm run build
npm run lint
```

The production build currently succeeds. The repository has existing ESLint errors; resolve or baseline those separately rather than treating a passing build as a clean lint result.

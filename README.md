# 📊 Sales Insight Automator
### Rabbitt AI — AI Cloud DevOps Engineer Assessment

> Upload a CSV or Excel sales file → Gemini generates an executive briefing → Delivered to your inbox.

---

## Live URLs

| Service | URL |
|---|---|
| Frontend | `https://sales-insight.vercel.app` *(replace with your deployed URL)* |
| Backend API | `https://sales-insight-api.onrender.com` *(replace with your deployed URL)* |
| Swagger Docs | `https://sales-insight-api.onrender.com/api-docs` |

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                             │
│              React SPA (Vite + CSS Modules)                 │
│           Drag-drop upload · Email input · API key          │
└─────────────────────┬──────────────────────────────────────┘
                      │ HTTPS  multipart/form-data
                      │ X-API-Key header
┌─────────────────────▼──────────────────────────────────────┐
│              Express.js Backend (Node 20)                   │
│                                                             │
│  Middleware stack:                                          │
│  Helmet → HPP → CORS → Rate Limiter → API Key Auth         │
│  → Multer (memory) → express-validator → Route Handler      │
│                                                             │
│  Services:                                                  │
│  parser.js  →  gemini.js  →  email.js                      │
│  (xlsx/csv)    (Gemini 1.5)   (Nodemailer SMTP)            │
└──────┬──────────────────────────────┬───────────────────────┘
       │                              │
       ▼                              ▼
  Google Gemini API              SMTP Provider
  (AI Summary Generation)        (Email Delivery)
```

---

## Quick Start — docker-compose

### Prerequisites
- Docker 24+ and Docker Compose v2
- A Gemini API key — [get one free](https://aistudio.google.com/app/apikey)
- SMTP credentials (Gmail App Password, Mailtrap, Resend, etc.)

### 1. Clone & configure

```bash
git clone https://github.com/your-username/sales-insight-automator.git
cd sales-insight-automator

cp .env.example .env
# Edit .env with your actual values
```

### 2. Fill in `.env`

```dotenv
GEMINI_API_KEY=AIza...your_key
API_KEY=your_strong_random_secret
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=you@gmail.com
SMTP_PASS=your_app_password   # Gmail: Settings → Security → App passwords
EMAIL_FROM_NAME=Sales Insight Automator
ALLOWED_ORIGINS=http://localhost:80
```

> **Gmail tip:** Enable 2FA → generate an App Password → use it as `SMTP_PASS`.

### 3. Run the stack

```bash
docker compose up --build
```

| Service | Local URL |
|---|---|
| Frontend | http://localhost:80 |
| Backend | http://localhost:3001 |
| Swagger | http://localhost:3001/api-docs |

### 4. Test end-to-end

```bash
curl -X POST http://localhost:3001/api/upload \
  -H "X-API-Key: your_strong_random_secret" \
  -F "file=@./sales_q1_2026.csv" \
  -F "email=you@example.com"
```

### Tear down

```bash
docker compose down
```

---

## Running Locally (without Docker)

```bash
# Backend
cd backend
npm install
cp ../.env.example .env   # fill in values
npm run dev               # http://localhost:3001

# Frontend (new terminal)
cd frontend
npm install
echo "VITE_API_URL=http://localhost:3001" > .env.local
npm run dev               # http://localhost:5173
```

---

## Deployment on Render

### Backend (Web Service)

1. Connect your GitHub repo to Render
2. **Root directory:** `backend`
3. **Build command:** `npm install`
4. **Start command:** `node src/index.js`
5. **Environment variables:** add all keys from `.env.example`
6. Copy the **Deploy Hook URL** → add as `RENDER_DEPLOY_HOOK_URL` in GitHub repository variables for auto-deploy on merge

### Frontend (Static Site on Vercel/Render)

**Vercel (recommended):**
1. Import repo → set root to `frontend`
2. Build: `npm run build`, Output: `dist`
3. Set env var: `VITE_API_URL=https://your-backend.onrender.com`

**Render Static Site:**
1. Root: `frontend`
2. Build: `npm run build`
3. Publish: `dist`
4. Set `VITE_API_URL` build environment variable

---

## Security Architecture

### Layers of protection

| Layer | Implementation |
|---|---|
| **Transport** | HTTPS enforced in production via Render/Vercel TLS |
| **Security headers** | `helmet` — CSP, HSTS, X-Frame-Options, X-Content-Type-Options, etc. |
| **HTTP Parameter Pollution** | `hpp` middleware strips duplicate query params |
| **CORS** | Strict allowlist — only configured origins accepted |
| **Authentication** | `X-API-Key` header required on `POST /api/upload` — validated against `process.env.API_KEY` |
| **Rate limiting** | Global: 100 req/15 min · Upload endpoint: 10 req/15 min per IP (express-rate-limit) |
| **Input validation** | `express-validator` validates & normalizes email; file MIME type + extension checked |
| **Input sanitisation** | `xss` library sanitises all user-supplied strings before use |
| **File safety** | Files stored in RAM only (no disk writes) · Allowed types: CSV, XLS, XLSX · Max size: 5 MB · Max 1 file per request |
| **Error leakage** | In production, generic error messages returned (no stack traces) |
| **Non-root container** | Docker images run as `appuser` / `nginx` — not root |
| **Dependency pinning** | `npm ci` used everywhere — installs exact locked versions |

---

## CI/CD Pipeline (GitHub Actions)

The workflow (`.github/workflows/ci.yml`) triggers on **every PR to `main`** and on **push to `main`**.

### Jobs

```
PR / Push to main
      │
      ├── lint-backend          ESLint on backend/src
      ├── lint-build-frontend   ESLint + Vite production build
      │
      └── docker-build          (needs both lint jobs)
            ├── Build backend image (layer-cached)
            ├── Build frontend image (layer-cached)
            └── Validate docker-compose.yml syntax
                  │
                  └── deploy    (push to main only)
                        └── Trigger Render deploy hook
```

### Enabling auto-deploy

1. In Render: Dashboard → your backend service → Settings → **Deploy Hook** → copy URL
2. In GitHub: repo Settings → Variables (not Secrets) → `RENDER_DEPLOY_HOOK_URL` → paste URL

---

## API Reference

Full interactive docs at `/api-docs` (Swagger UI).

### `POST /api/upload`

Upload sales file and trigger AI report delivery.

**Headers:**
```
Content-Type: multipart/form-data
X-API-Key: <your api key>
```

**Body (form-data):**
| Field | Type | Required | Description |
|---|---|---|---|
| `file` | File | ✅ | CSV or XLSX, max 5 MB |
| `email` | string | ✅ | Recipient email address |

**200 Response:**
```json
{
  "success": true,
  "requestId": "a1b2c3d4-...",
  "message": "Summary generated and sent to user@example.com",
  "rowsProcessed": 6
}
```

### `GET /api/health`

Liveness probe — used by Docker HEALTHCHECK and Render health checks.

```json
{ "status": "ok", "uptime": 42.3, "timestamp": "2026-01-01T00:00:00.000Z" }
```

---

## Project Structure

```
sales-insight-automator/
├── .github/
│   └── workflows/
│       └── ci.yml              # GitHub Actions CI/CD
├── backend/
│   ├── src/
│   │   ├── index.js            # Express app entry point
│   │   ├── swagger.js          # OpenAPI spec definition
│   │   ├── middleware/
│   │   │   ├── auth.js         # API key authentication
│   │   │   └── upload.js       # Multer config + file validation
│   │   ├── routes/
│   │   │   ├── upload.js       # POST /api/upload
│   │   │   └── health.js       # GET /api/health
│   │   ├── services/
│   │   │   ├── gemini.js       # Google Gemini AI integration
│   │   │   ├── email.js        # Nodemailer SMTP delivery
│   │   │   └── parser.js       # CSV/XLSX file parsing
│   │   └── utils/
│   │       └── logger.js       # Winston structured logging
│   ├── Dockerfile              # Multi-stage, non-root production image
│   ├── .dockerignore
│   ├── .eslintrc.json
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── main.jsx            # React entry point
│   │   ├── App.jsx             # Main SPA component
│   │   ├── App.module.css      # Component styles
│   │   ├── index.css           # Global CSS variables
│   │   └── utils/
│   │       └── api.js          # Axios API client
│   ├── index.html
│   ├── vite.config.js
│   ├── nginx.conf              # SPA routing + gzip + security headers
│   ├── Dockerfile              # Multi-stage: Vite build → Nginx serve
│   └── package.json
├── docker-compose.yml          # Full-stack local orchestration
├── .env.example                # All required environment variables
├── .gitignore
├── sales_q1_2026.csv           # Sample test data
└── README.md
```

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | ✅ | Google Gemini API key |
| `API_KEY` | ✅ | Secret for X-API-Key authentication |
| `SMTP_HOST` | ✅ | SMTP server hostname |
| `SMTP_PORT` | ✅ | SMTP port (587 or 465) |
| `SMTP_SECURE` | — | `true` for SSL/port 465 |
| `SMTP_USER` | ✅ | SMTP username / email address |
| `SMTP_PASS` | ✅ | SMTP password / app password |
| `EMAIL_FROM_NAME` | — | Display name for outgoing email |
| `ALLOWED_ORIGINS` | — | Comma-separated CORS allowed origins |
| `VITE_API_URL` | ✅ (build) | Backend base URL for the frontend build |
| `PORT` | — | Backend port (default: 3001) |
| `LOG_LEVEL` | — | Winston log level (default: info) |
| `NODE_ENV` | — | `development` / `production` |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, CSS Modules, react-dropzone |
| Backend | Node.js 20, Express 4, Multer, express-validator |
| AI | Google Gemini 1.5 Flash |
| Email | Nodemailer (SMTP) |
| Security | Helmet, HPP, express-rate-limit, xss |
| Docs | Swagger UI / OpenAPI 3.0 |
| Containerisation | Docker (multi-stage), docker-compose v2 |
| CI/CD | GitHub Actions |
| Deployment | Render (backend), Vercel (frontend) |

---

*Built for Rabbitt AI — Sales Insight Automator sprint.*

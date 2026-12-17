# Prepare AI — JD-to-Interview War Room

A full-stack MERN application that benchmarks your resume against a Job Description (JD) using Google Gemini, surfaces skill gaps, and runs an interactive mock interview with AI-powered answer evaluation.

**Live Demo:** https://client-nine-phi-32.vercel.app/login  
**Backend API:** https://prepareai.onrender.com/api/health

---

## Project Structure

```text
Prepare.ai/
├── server/                 # Node.js + Express + MongoDB + Gemini API
│   ├── src/
│   │   ├── config/         # Environment validation & Mongoose connection
│   │   ├── controllers/    # Auth, PrepSession, and Admin business logic
│   │   ├── middleware/     # JWT verification & RBAC (authorizeRoles)
│   │   ├── models/         # User & PrepSession schemas
│   │   ├── routes/         # /api/auth, /api/sessions, /api/admin
│   │   └── services/       # Gemini AI wrapper with strict JSON parsing
│   ├── .env.example
│   └── server.js
│
└── client/                 # React + Vite + Tailwind CSS + Axios
    ├── src/
    │   ├── components/     # Navbar, ProtectedRoute
    │   ├── context/        # AuthContext, ThemeContext
    │   ├── pages/          # Login, Register, Dashboard, Session, Admin
    │   └── services/       # Centralized Axios client
    └── .env.example
```

---

## Setup Instructions

### 1. Backend (`/server`)

```bash
cd server
npm install
```

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_strong_random_jwt_secret
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_API_KEY_2=
GEMINI_API_KEY_3=
CLIENT_URL=http://localhost:5173
```

> **Note:** The server validates the 5 required variables (`PORT`, `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `CLIENT_URL`) on startup and exits with code `1` if any are missing. `GEMINI_API_KEY_2` and `GEMINI_API_KEY_3` are optional backup keys used automatically if the primary key fails or hits quota limits.

Start the backend:

```bash
npm run dev
```

Health check: `GET http://localhost:5000/api/health`

---

### 2. Frontend (`/client`)

```bash
cd client
npm install
```

Create `client/.env` from `client/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Testing Authentication, Ownership & Admin RBAC

1. **Register & Login:**
   - Sign up at `/register` — new accounts are created with `role: "user"`.
   - Logging out clears the JWT from `localStorage` and redirects to `/login` with `replace: true`.
2. **Resource Ownership:**
   - Every `PrepSession` stores `userId`. Attempting to `GET`, `DELETE`, or submit answers to another user's session returns `403 Forbidden` (unless `role === "admin"`).
3. **Testing an Admin Account (`/admin`):**
   - Register a user normally via `/register`.
   - In MongoDB Atlas (or `mongosh`), update that user's document in the `users` collection:
     ```js
     db.users.updateOne(
       { email: "your-email@example.com" },
       { $set: { role: "admin" } }
     )
     ```
   - Refresh the app (or log back in). The **Admin** link will appear in the navbar, granting access to `/admin` and `GET /api/admin/overview`. Regular users receive `403 Forbidden` on `/api/admin/overview`.

---

## Production Deployment

### 1. Deploy Backend (`/server` on Render, Railway, or Fly.io)
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment Variables:**
  - `PORT=5000` (or the port provided by your host)
  - `MONGO_URI=<your-mongodb-atlas-uri>`
  - `JWT_SECRET=<strong-random-secret>`
  - `GEMINI_API_KEY=<primary-gemini-key>`
  - `GEMINI_API_KEY_2=<optional-backup-key>`
  - `GEMINI_API_KEY_3=<optional-backup-key>`
  - `CLIENT_URL=https://your-frontend-domain.vercel.app` (supports comma-separated origins)
- **MongoDB Atlas:** Ensure **Network Access** allows your backend host (or `0.0.0.0/0` for dynamic cloud IPs).

### 2. Deploy Frontend (`/client` on Vercel or Netlify)
- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_URL=https://your-backend-domain.onrender.com/api`
- SPA routing rewrites are preconfigured in `client/vercel.json` (Vercel) and `client/public/_redirects` (Netlify/Cloudflare Pages).

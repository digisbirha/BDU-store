# Deployment Layout

The repository remains a single monorepo with one source of truth for each area:

```text
frontend/   React and Vite application; independent package and lockfile
server/     Express and Socket.IO API; independent package and lockfile
shared/     Modules imported by both applications
```

The root `package.json` contains convenience scripts only. Install frontend and
backend dependencies from their own directories; do not copy either app into a
second deploy folder.

## Vercel frontend

Create a Vercel project for this repository and keep its Root Directory set to
the repository root. `vercel.json` installs and builds `frontend/` while keeping
`shared/` available to Vite. Set these Vercel environment variables for each
environment that should work:

- `VITE_API_BASE_URL`: `https://<render-service-host>/api`
- `VITE_SOCKET_URL`: `https://<render-service-host>`

These values are embedded at build time, so redeploy the frontend after changing
them. The rewrite in `vercel.json` supports direct navigation to client routes.

## Render API

Create a Render Blueprint from `render.yaml`. The service builds the backend's
own lockfile and starts `server/index.js` from the repository root so imports
from `shared/` continue to resolve. Enter the MongoDB Atlas connection string
for `MONGO_URI` and the deployed Vercel origin for `CLIENT_URL` when prompted.
Render generates `JWT_SECRET` for the service.

Configure optional OAuth, SMTP, AI, or notification-provider variables in the
Render service settings only when those features are enabled. Never put secrets
in Vercel `VITE_` variables or commit `.env` files.

## Runtime data

Local `server/data/`, `server/uploads/`, `server/backups/`, and `.env` files are
not deployment artifacts. MongoDB Atlas is the production database; do not copy
local MongoDB/WiredTiger files to Render. Render's default filesystem is
ephemeral, so configure durable storage for uploaded documents and generated
backups before using those features in production. Keep a separate verified
backup of any existing local data before changing or cleaning the workspace.

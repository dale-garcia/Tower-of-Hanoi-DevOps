# Tower of Hanoi — DevOps Portfolio Project

```
 _____                          __    _    _                    _
|_   _|____      _____ _ __    / _|  | |  | | __ _ _ __   ___ (_)
  | |/ _ \ \ /\ / / _ \ '__|  | |_   | |__| |/ _` | '_ \ / _ \| |
  | | (_) \ V  V /  __/ |     |  _|  |  __  | (_| | | | | (_) | |
  |_|\___/ \_/\_/ \___|_|     |_|    |_|  |_|\__,_|_| |_|\___/|_|

           a retro, full-stack DevOps showcase project
```

A black-and-white, monospace Tower of Hanoi game with a Python/FastAPI
backend, PostgreSQL leaderboard, and a complete deployment pipeline:
local Docker Compose → Kubernetes (Minikube) → Google Cloud Platform
(Cloud Run + Cloud SQL) via Cloud Build and GitHub Actions.

---

## 1. Architecture

```mermaid
flowchart LR
    subgraph Client
        Browser["Browser<br/>React 18 SPA"]
    end

    subgraph "Cloud Run: hanoi-frontend"
        Nginx["nginx:alpine<br/>serves React build<br/>proxies /api/*"]
    end

    subgraph "Cloud Run: hanoi-backend"
        FastAPI["FastAPI + uvicorn<br/>Python 3.11"]
    end

    subgraph "Cloud SQL"
        Proxy["Cloud SQL Auth Proxy<br/>(keyless, via --add-cloudsql-instances)"]
        PG[("PostgreSQL 15<br/>db-f1-micro")]
    end

    SM["Secret Manager<br/>DATABASE_URL"]
    AR["Artifact Registry<br/>hanoi-frontend / hanoi-backend images"]
    CB["Cloud Build<br/>cloudbuild.yaml"]
    GH["GitHub Actions<br/>ci.yml -> deploy-gcp.yml"]

    Browser -->|HTTPS| Nginx
    Nginx -->|"/api/*"| FastAPI
    FastAPI --> Proxy --> PG
    SM -.->|injected at runtime| FastAPI
    GH --> CB
    CB -->|build & push| AR
    CB -->|deploy| Nginx
    CB -->|deploy| FastAPI
    AR -.-> Nginx
    AR -.-> FastAPI
```

---

## 2. Skills Demonstrated

- **Frontend:** React, plain CSS, retro UI/UX design
- **Backend:** FastAPI, Python 3.11, async I/O
- **Database:** PostgreSQL, SQLAlchemy 2.0 (async), Alembic migrations
- **Containerization:** Docker, Docker Compose, multi-stage builds
- **Orchestration:** Kubernetes, Minikube
- **Cloud:** GCP Cloud Run, Cloud SQL, Artifact Registry, Secret Manager,
  Cloud Build
- **CI/CD:** GitHub Actions, Workload Identity Federation, GHCR
- **Practices:** Health checks, dependency-ordered deploys, keyless auth,
  infrastructure-as-code manifests

---

## 3. Scoring Formula

```
optimal_moves = 2^disk_count - 1
efficiency    = optimal_moves / actual_moves        # 1.0 = perfect
time_penalty  = 1 / (1 + ln(seconds + 1))            # diminishing penalty
score         = round((efficiency * 0.7 + time_penalty * 0.3) * 10000)
```

Rank labels: `9000+` LEGENDARY · `7000+` EXPERT · `5000+` SKILLED · below APPRENTICE

### Worked example — 5 disks, solved in 31 moves (optimal) in 40 seconds

```
optimal_moves = 2^5 - 1 = 31
efficiency    = 31 / 31 = 1.0
time_penalty  = 1 / (1 + ln(41)) = 1 / (1 + 3.7136) = 0.2123
score         = round((1.0 * 0.7 + 0.2123 * 0.3) * 10000)
              = round((0.7 + 0.06369) * 10000)
              = round(0.76369 * 10000)
              = 7637  ->  EXPERT
```

A perfect-moves run completed quickly enough (low `seconds`) can approach
or hit the 10000 ceiling, since `efficiency` maxes at 1.0 and `time_penalty`
approaches 1.0 as `seconds` approaches 0.

---

## 4. Local Dev (no Docker)

**Backend** (PowerShell):

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
$env:DATABASE_URL = "sqlite+aiosqlite:///./local.db"
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

**Frontend** (separate PowerShell window):

```powershell
cd frontend
npm install
npm start
```

The dev server proxies API calls — set `"proxy": "http://localhost:8000"`
in `frontend/package.json` if you want `npm start` (port 3000) to reach
the backend directly without nginx in front of it.

---

## 5. Docker Compose

```powershell
Copy-Item .env.example .env
docker-compose up --build
```

Game is playable at **http://localhost:3000** with no additional steps.
Backend API: http://localhost:8000/health · Postgres: localhost:5432

Stop everything:

```powershell
docker-compose down
```

Stop and wipe the database volume:

```powershell
docker-compose down -v
```

---

## 6. Kubernetes on Minikube

```powershell
minikube start
minikube docker-env | Invoke-Expression
docker build -t hanoi-backend:latest ./backend
docker build -t hanoi-frontend:latest ./frontend
kubectl apply -f k8s/
kubectl get pods --watch
minikube service frontend
```

> **Before applying:** fill in `k8s/secret.yaml` with base64-encoded
> values for `POSTGRES_PASSWORD` and `DATABASE_URL`. See the comments
> in that file for the exact PowerShell encoding command. Never commit
> the filled-in version.

---

## 7. GCP Cloud Run Deployment

Target region: **asia-southeast1** (Singapore — lowest latency from the
Philippines). Estimated cost: Cloud SQL `db-f1-micro` ≈ $10/month, Cloud
Run scales to zero when idle — both comfortably within the $300 free
credit.

### 7.1 One-time project setup

```powershell
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com sqladmin.googleapis.com `
  artifactregistry.googleapis.com secretmanager.googleapis.com `
  cloudbuild.googleapis.com
```

### 7.2 Create the Artifact Registry repository

```powershell
gcloud artifacts repositories create hanoi-repo `
  --repository-format=docker `
  --location=asia-southeast1 `
  --description="Tower of Hanoi container images"
```

### 7.3 Create the Cloud SQL instance

```powershell
gcloud sql instances create hanoi-db `
  --database-version=POSTGRES_15 `
  --tier=db-f1-micro `
  --region=asia-southeast1
# Creating Cloud SQL instance...done.

gcloud sql databases create hanoi `
  --instance=hanoi-db
# Creating Cloud SQL database...done.

gcloud sql users set-password postgres `
  --instance=hanoi-db `
  --password=YOUR_PASSWORD
# Updating Cloud SQL user...done.
```

### 7.4 Store the connection string in Secret Manager

```powershell
$INSTANCE_CONN_NAME = gcloud sql instances describe hanoi-db --format="value(connectionName)"
# YOUR_PROJECT_ID:asia-southeast1:hanoi-db

$DB_URL = "postgresql+asyncpg://postgres:YOUR_PASSWORD@/hanoi?host=/cloudsql/$INSTANCE_CONN_NAME"
$DB_URL | gcloud secrets create hanoi-db-url --data-file=-
# Created secret [hanoi-db-url].

gcloud secrets add-iam-policy-binding hanoi-db-url `
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" `
  --role="roles/secretmanager.secretAccessor"
```

### 7.5 Build, push, and deploy

```powershell
gcloud builds submit --config cloudbuild.yaml `
  --substitutions=_REGION=asia-southeast1,_AR_REPO=hanoi-repo,_CLOUDSQL_INSTANCE=$INSTANCE_CONN_NAME,_DB_SECRET_NAME=hanoi-db-url
# DONE
# --------------------------------------------------------------
# ID: ...   STATUS: SUCCESS
```

This pipeline (`cloudbuild.yaml`) builds both Docker images, pushes them
to Artifact Registry, then deploys:

1. `hanoi-backend` to Cloud Run, attached to Cloud SQL through the
   **Cloud SQL Auth Proxy** via `--add-cloudsql-instances` — the
   keyless, GCP-native connection method (no password ever sits in a
   plain env var; `DATABASE_URL` is injected from Secret Manager at
   runtime via `--set-secrets`).
2. `hanoi-frontend` to Cloud Run, configured with `BACKEND_HOST`
   pointing at the deployed backend's URL.

### 7.6 Run the initial migration against Cloud SQL

The backend container runs `alembic upgrade head` automatically on
startup (see `backend/Dockerfile` CMD), so no manual migration step is
required after the first deploy.

---

## 8. CI/CD Pipeline

**`.github/workflows/ci.yml`** runs on every push/PR to `main`:

1. `lint-python` — flake8 on `/backend`
2. `lint-js` — ESLint on `/frontend/src`
3. `test-backend` — pytest against an in-memory SQLite DB
   (`test_health`, `test_submit_score`, `test_get_scores`, plus extras)
4. `build` — confirms both Docker images build successfully
5. `push` — (push to `main` only) pushes both images to
   `ghcr.io/<owner>/<repo>/hanoi-{frontend,backend}:<sha>`

**`.github/workflows/deploy-gcp.yml`** triggers via `workflow_run` after
`ci.yml` completes successfully on `main`. It authenticates to GCP using
**Workload Identity Federation** — no JSON service-account key is ever
stored in repository secrets — then runs
`gcloud builds submit --config cloudbuild.yaml` to build and deploy.

Required repository configuration (Settings → Secrets/Variables → Actions):

| Type     | Name                              | Value                                              |
|----------|-----------------------------------|-----------------------------------------------------|
| Secret   | `GCP_WORKLOAD_IDENTITY_PROVIDER`  | full WIF provider resource name                     |
| Secret   | `GCP_SERVICE_ACCOUNT`             | deployer service account email                      |
| Variable | `GCP_PROJECT_ID`                  | your GCP project ID                                  |
| Variable | `GCP_REGION`                      | `asia-southeast1`                                    |
| Variable | `GCP_AR_REPO`                     | `hanoi-repo`                                         |
| Variable | `GCP_CLOUDSQL_INSTANCE`           | `PROJECT_ID:asia-southeast1:hanoi-db`                |
| Variable | `GCP_DB_SECRET_NAME`              | `hanoi-db-url`                                       |

To set up Workload Identity Federation:

```powershell
gcloud iam workload-identity-pools create "github-pool" `
  --location="global" --display-name="GitHub Actions Pool"

gcloud iam workload-identity-pools providers create-oidc "github-provider" `
  --location="global" `
  --workload-identity-pool="github-pool" `
  --display-name="GitHub provider" `
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" `
  --issuer-uri="https://token.actions.githubusercontent.com"

gcloud iam service-accounts create hanoi-deployer `
  --display-name="Hanoi CI/CD Deployer"

gcloud iam service-accounts add-iam-policy-binding `
  hanoi-deployer@YOUR_PROJECT_ID.iam.gserviceaccount.com `
  --role="roles/iam.workloadIdentityUser" `
  --member="principalSet://iam.googleapis.com/projects/YOUR_PROJECT_NUMBER/locations/global/workloadIdentityPools/github-pool/attribute.repository/YOUR_GITHUB_OWNER/YOUR_REPO_NAME"
```

---

## Project Structure

```
hanoi/
├── frontend/                # React 18 SPA, plain CSS, nginx:alpine
├── backend/                 # FastAPI, SQLAlchemy 2.0 async, Alembic
├── k8s/                     # Kubernetes manifests for Minikube
├── .github/workflows/       # CI and GCP deployment pipelines
├── docker-compose.yml
├── cloudbuild.yaml
├── .env.example
└── README.md
```

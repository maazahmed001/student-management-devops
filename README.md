# Student Management System — DevOps Pipeline (SEN-429 Assignment #2)

A lightweight web-based **Student Management System** (Add, View, Update, Delete students) with an end-to-end automated DevOps toolchain:

- **Application:** Node.js 22 web server + responsive HTML/CSS/JS frontend + PostgreSQL (with in-memory mode for fast automated tests)
- **Task 1 (SCM):** Git & GitHub (`main`, `development`, and `feature/*` branches)
- **Task 2 (CI):** GitHub Actions workflow (`.github/workflows/ci.yml`)
- **Task 3 (Testing & Quality):** Automated API CRUD tests (`tests/students.test.js`) & syntax/quality linter (`scripts/lint.js`)
- **Task 4 (Containerization):** Alpine-based `Dockerfile` & multi-service `docker-compose.yml` (App + PostgreSQL)
- **Task 5 (IaC):** Terraform (`terraform/`) using the local Docker provider (`kreuzwerker/docker`)
- **Task 6 (Configuration Management):** Idempotent Ansible playbook (`ansible/playbook.yml`) + inventory (`ansible/inventory.ini`)
- **Task 7 (Deployment):** Full Docker Compose deployment & version update workflow

## Quick Start

```powershell
# Run lint, build check, and automated tests
npm run lint
npm run build
npm test

# Deploy full stack (Web + PostgreSQL) with Docker Compose
docker compose up -d --build
# Open http://localhost:5000
```

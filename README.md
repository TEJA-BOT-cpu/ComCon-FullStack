# ComCon — College Placement and Company Exploration Platform

ComCon is a full-stack college placement and career exploration platform built with **Next.js 16 (App Router, TypeScript, Tailwind CSS v4)**, **Java 21 + Spring Boot 4.1.1 (Spring Security, Spring Data JPA, Hibernate, Flyway)**, and **PostgreSQL**.

---

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 (`http://localhost:3000`)
- **Backend**: Java 21, Spring Boot 4.1.1, Spring Security 7, Spring Data JPA, Hibernate, Flyway (`http://localhost:8082`)
- **Database**: PostgreSQL (`ComCon`)
- **Authentication**: Google OAuth 2.0 & OpenID Connect with HTTP-only session cookies (`COMCON_SESSION`) and SPA CSRF protection (`XSRF-TOKEN` / `X-XSRF-TOKEN`)

---

## Project Structure

```text
comcon/
  backend/
    pom.xml
    mvnw / mvnw.cmd
    src/main/java/com/comcon/
      config/          # SecurityConfig, DatabaseRoleRefreshFilter, ComConUserPrincipal, AppProperties
      controller/      # AuthController, CompanyController, AlumniExperienceController, AdminController, HealthController
      dto/             # Request & response records
      entity/          # User, Company, AlumniExperience, Role, InterviewDifficulty
      exception/       # GlobalExceptionHandler & domain exceptions
      repo/            # Spring Data JPA repositories
      service/         # CustomOidcUserService, UserService, CompanyService, AlumniExperienceService, AdminStatsService
    src/main/resources/
      application.yml
      db/migration/V1__init_schema.sql
    src/test/java/com/comcon/ComConAcceptanceTests.java
  frontend/
    src/app/           # App Router pages & admin layout guard
    src/components/    # NavBar, CompanyCard, CompanySearch, CompanyForm, AlumniExperienceForm, ConfirmDialog, etc.
    src/services/      # Typed API clients with credentials & CSRF support
    src/types/         # TypeScript domain types
    src/hooks/         # Auth hook
    src/lib/           # Environment helpers
  docs/API.md
  docker-compose.yml
  .env.example
```

---

## Setup Instructions

### 1. Prerequisites

- **Java 21** (JDK 21+)
- **Node.js 20+** and **npm**
- **PostgreSQL 16+** (via local installation or `docker compose up -d`)
- **Google Cloud OAuth 2.0 Credentials** (Web Application client)

### 2. Google OAuth 2.0 Configuration

1. Open Google Cloud Console → **APIs & Services → Credentials**.
2. Create an **OAuth 2.0 Client ID** (Application type: **Web application**).
3. Add Authorized JavaScript origin:
   - `http://localhost:3000`
4. Add Authorized redirect URI:
   - `http://localhost:8082/login/oauth2/code/google`
5. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the backend environment only (never in frontend env vars).

### 3. Start PostgreSQL (`ComCon` database)

Using Docker Compose:

```bash
docker compose up -d
```

Or on a local PostgreSQL server, create database `ComCon` and export matching `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`.

Flyway automatically runs `src/main/resources/db/migration/V1__init_schema.sql` on backend startup.

### 4. Start the Spring Boot Backend (`http://localhost:8082`)

Copy `backend/.env.example` values into your shell environment, then run:

```bash
cd backend
./mvnw spring-boot:run
```

On Windows PowerShell:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### 5. Bootstrapping the First Administrator

All new Google Sign-In users are created with `USER` role by default and never auto-promoted. After signing in once with your administrator Google account, promote that account in PostgreSQL:

```sql
UPDATE users SET role = 'ADMIN' WHERE LOWER(email) = 'your-admin@college.edu';
```

Because `DatabaseRoleRefreshFilter` checks the database role on every authenticated request, the promotion takes effect immediately without requiring re-login. Subsequent admins can be managed directly from `/admin/users`.

### 6. Start the Next.js Frontend (`http://localhost:3000`)

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Running Automated Tests

### Backend Tests

```powershell
cd backend
.\mvnw.cmd test
```

### Frontend Tests, Typecheck, Lint & Build

```bash
cd frontend
npm test
npm run typecheck
npm run lint
npm run build
```


## Docker Deployment

See [Deployment Guide](docs/DEPLOYMENT.md) for the separate, same-origin Docker preview and single-host HTTPS deployment. Existing local development commands are unchanged.

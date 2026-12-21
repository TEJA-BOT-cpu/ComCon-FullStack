# ComCon REST API Documentation

Base URL (development): `http://localhost:8082`  
Authentication: Google OAuth 2.0 / OIDC with HTTP-only session cookie (`COMCON_SESSION`) and CSRF token (`XSRF-TOKEN` cookie + `X-XSRF-TOKEN` header for mutating requests).

All authenticated frontend requests must send `credentials: "include"`.

---

## 1. Authentication & Session

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/oauth2/authorization/google` | Public | Initiates Google OAuth 2.0 / OIDC sign-in flow |
| `GET` | `/api/auth/csrf` | Public | Issues/returns CSRF token (`{ token, headerName, parameterName }`) |
| `GET` | `/api/auth/me` | Authenticated | Returns current user (`401` JSON if unauthenticated) |
| `POST` | `/api/auth/logout` | Public / Session | Invalidates HTTP session and clears session cookie |

### `GET /api/auth/me` Response (`200 OK`)

```json
{
  "id": 1,
  "name": "Student Name",
  "email": "student@example.com",
  "profileImage": "https://example.com/profile.jpg",
  "role": "USER"
}
```

---

## 2. Companies

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/companies` | Public | List/search companies (`?q=...&industry=...&featured=true`) |
| `GET` | `/api/industries` | Public | Distinct industry names for filters |
| `GET` | `/api/companies/{id}` | Public | Fetch single company (`404` if missing) |
| `POST` | `/api/companies` | `ADMIN` only | Create company (`201 Created`, `409` on duplicate name) |
| `PUT` | `/api/companies/{id}` | `ADMIN` only | Update company (`200 OK`, `404` if missing) |
| `DELETE` | `/api/companies/{id}` | `ADMIN` only | Delete company (`204 No Content`, `404` if missing) |

### `POST /api/companies` Request Body

```json
{
  "name": "Acme Engineering",
  "logoUrl": "https://acme.example.com/logo.png",
  "industry": "Cloud Software",
  "headquarters": "Bengaluru, India",
  "website": "https://acme.example.com",
  "description": "Enterprise cloud systems provider.",
  "jobRoles": "Software Engineer, SRE",
  "recruitmentProcess": "OA -> 2 Technical Rounds -> Managerial Round",
  "eligibilityCriteria": "B.Tech / M.Tech CSE, IT, ECE",
  "requiredSkills": "Java, Spring Boot, PostgreSQL, TypeScript",
  "preparationInfo": "Focus on DSA, database indexing, and REST architecture.",
  "salaryInfo": null,
  "featured": true
}
```

---

## 3. Alumni Experiences

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/companies/{companyId}/experiences` | Public | List published alumni experiences for a company |
| `POST` | `/api/companies/{companyId}/experiences` | Authenticated (`USER` or `ADMIN`) | Submit an alumni experience (`201 Created`); backend sets `verified=true` and binds `user` from session |
| `GET` | `/api/experiences/mine` | Authenticated | List experiences submitted by the current user |

### `POST /api/companies/{companyId}/experiences` Request Body

```json
{
  "graduationYear": 2025,
  "department": "Computer Science",
  "jobRole": "Software Engineer",
  "placementYear": 2025,
  "interviewDifficulty": "MEDIUM",
  "recruitmentProcess": "Online coding assessment followed by 2 technical and 1 HR interview.",
  "interviewQuestions": "Graph traversal, SQL window functions, REST API design.",
  "preparationStrategy": "Practiced core DSA and relational schema design.",
  "overallExperience": "Structured and supportive interview panel.",
  "adviceForStudents": "Be ready to explain project trade-offs clearly.",
  "rating": 5
}
```

---

## 4. Admin Endpoints (`ADMIN` only)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/stats` | `ADMIN` | Real DB counts + recent companies & experiences |
| `GET` | `/api/admin/users` | `ADMIN` | List all registered users |
| `PUT` | `/api/admin/users/{userId}/role` | `ADMIN` | Update user role (`USER` or `ADMIN`); prevents removing the last `ADMIN` (`409`) |
| `GET` | `/api/admin/experiences` | `ADMIN` | List all alumni experiences for moderation |
| `DELETE` | `/api/admin/experiences/{experienceId}` | `ADMIN` | Remove an alumni experience (`204 No Content`) |

---

## 5. Health Check

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns `{ "status": "UP", "database": "UP" }` or `503` if DB is unreachable |

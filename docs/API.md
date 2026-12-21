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

---

## 6. Structured Placement Data (V2)

The original company endpoints and alumni experience endpoints are unchanged. Existing
free-text fields stay intact; structured records must be provided explicitly by administrators.
No historical placements or salary figures are inferred from old text. All reads are public,
and writes require an authenticated ADMIN and the existing CSRF token.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/companies/{companyId}/placement-profile` | Supplemental company profile (null for fields not yet supplied) |
| PUT | `/api/companies/{companyId}/placement-profile` | Replace supplemental profile |
| GET | `/api/companies/{companyId}/placement-drives` | Drives with roles, newest year first |
| GET | `/api/companies/{companyId}/placement-drives/{driveId}` | Get a single drive |
| POST | `/api/companies/{companyId}/placement-drives` | Create complete drive (201) |
| PUT | `/api/companies/{companyId}/placement-drives/{driveId}` | Replace one drive, including its nested roles (200) |
| DELETE | `/api/companies/{companyId}/placement-drives/{driveId}` | Delete one drive and its children (204) |

A drive belongs to exactly one company. A role belongs to exactly one drive.
Multiple dated drives per company and year are supported. Deleting a drive does
not delete the company or its legacy alumni experiences. Existing company deletion
still removes company-owned data. A drive requested under another company returns 404.

### Supplemental profile request

```json
{
  "foundedYear": 2005,
  "companySize": "1000-5000 employees",
  "careersUrl": "https://example.com/careers"
}
```

All three fields are optional; a null value clears that field on the supplemental
profile endpoint. Legacy company updates do not change these fields. Logo URL
remains supported by the original company API; uploads will be a separate feature.

### Placement drive request (fictional example)

```json
{
  "placementYear": 2026,
  "title": "Campus recruitment",
  "driveDate": "2026-03-15",
  "notes": "On-campus placement drive",
  "roles": [
    {
      "title": "Software Engineer",
      "employmentType": "FULL_TIME",
      "location": "Hyderabad",
      "description": "Develop backend and frontend applications.",
      "annualCtcInr": 1200000,
      "annualBaseSalaryInr": 900000,
      "joiningBonusInr": 50000,
      "monthlyStipendInr": null,
      "preparationGuidance": "Practice coding, SQL and CS fundamentals.",
      "skills": ["Java", "SQL", "DSA"],
      "eligibility": {
        "branches": ["CSE", "ECE"],
        "minimumCgpa": 7.5,
        "graduationYear": 2026,
        "maxActiveBacklogs": 0,
        "minimumPercentage": null,
        "additionalRequirements": "See official placement notice"
      },
      "rounds": [
        {"name": "Online Assessment", "roundType": "CODING", "durationMinutes": 90, "difficulty": "MEDIUM"},
        {"name": "Technical Interview", "roundType": "TECHNICAL", "durationMinutes": 60}
      ],
      "placementRecord": {
        "appliedCount": 100,
        "shortlistedCount": 30,
        "selectedCount": 10
      }
    },
    {
      "title": "Software Intern",
      "employmentType": "INTERNSHIP",
      "monthlyStipendInr": 25000
    }
  ]
}
```

- Required: drive title, placement year (1990–2100), at least one role, and each
  role's title and employment type. Maximum 30 roles per drive and 30 rounds per role.
- Employment types: FULL_TIME, INTERNSHIP, INTERNSHIP_WITH_PPO, CONTRACT, OTHER.
- Monetary amounts are INR rupees, not lakhs. CTC and base salary are annual;
  joining bonus is one-time; stipend is monthly. Omitted/unknown amounts are null,
  not zero. Base salary cannot exceed total CTC when both values are known.
- Eligibility can be omitted when unknown. A missing/empty branches list means
  "not provided", not "all branches automatically eligible". CGPA is on a 10-point scale.
- Rounds have sequential numbers assigned from request order. Difficulty is
  optional: EASY, MEDIUM, HARD. Skills/branches are trimmed and deduplicated.
- The optional role-level statistics record must have all three nonnegative counts,
  with selected <= shortlisted <= applied. Do not sum these figures across roles
  to infer unique students when students may have applied to more than one role.
- Responses include the drive ID and company ID, role IDs and order, and round
  numbers. PUT is transactional and completely replaces the specified drive's roles
  with the submitted list. Child IDs may change; they are not external identifiers.
  No other drive is changed. GET returns an empty array for a company with no drives.
- Invalid payloads return 400; missing companies/drives or ownership mismatch return 404.

### Local upgrade

Keep V1 unchanged. Start the backend with the normal environment variables and
Flyway applies `V2__expand_company_schema.sql` to the existing PostgreSQL database.
The current frontend will continue to use the old API; the multi-step placement form
will be integrated in a later frontend change.

Run the regression suite from backend with `mvnw.cmd test` on Windows. In addition
to the original six acceptance tests, the V2 suite checks nested CRUD, legacy data
compatibility, validation, CSRF, authorization and company ownership. The separate PlacementMigrationTests verifies V2 SQL
against H2 PostgreSQL compatibility mode; actual PostgreSQL migration should also be verified locally.

## Advanced placement role search

`GET /api/companies/placement-search` (public, read-only)

Returns a paginated list of **structured job roles**, not a list of companies. The
existing `GET /api/companies` endpoint remains unchanged and still includes
legacy companies without structured drives.

All optional filters are ANDed on the **same role and its own placement drive**.
Distinct matching roles at the same company are returned separately.

| Parameter | Meaning |
| --- | --- |
| `q` | Case-insensitive literal substring across company name, industry, HQ, drive title, role title, role location, and structured skills |
| `industry` | Exact industry name, ignoring case |
| `role`, `location` | Literal substring of role title or job location |
| `placementYear` | Exact placement year (1990–2100) |
| `employmentType` | FULL_TIME, INTERNSHIP, INTERNSHIP_WITH_PPO, CONTRACT, OTHER |
| `minCtc`, `maxCtc` | Inclusive annual CTC bounds in INR, not lakhs; undisclosed CTC excluded when used |
| `skills` | Comma-separated (maximum 20 distinct); all exact skill names, case-insensitive, on a single role |
| `branch` | Exact recorded eligible branch name, ignoring case |
| `cgpa` | Student CGPA (0–10); role minimum must be recorded and no greater |
| `backlogs` | Student active backlog count; recorded role maximum must be at least this value |
| `graduationYear` | Exact recorded graduation year (1990–2100) |
| `percentage` | Student percentage (0–100); role minimum must be recorded and no greater |
| `page`, `size` | Zero-based page (default 0); page size 1–100 (default 20) |

Unknown/unpublished data is **not** treated as eligibility approval. When a
corresponding criterion is supplied, roles with missing values are excluded.
Eligibility filters check only entered structured requirements, not complete
eligibility, recruitment status, or unstructured additional conditions. Past
drives are included. Text filters are bound as parameters and literal keyword
wildcards are escaped. Invalid/range-conflicting parameters return HTTP 400.

Example:
```text
GET /api/companies/placement-search?placementYear=2027&minCtc=600000&skills=Java%2CSQL&branch=CSE&cgpa=8&backlogs=0
```

Response: `{ "items": [...], "page": 0, "size": 20, "totalElements": 1, "totalPages": 1 }`.
Each item contains company, drive and role identifiers and names, industry,
headquarters, placement year/date, job location, employment type, annual CTC,
monthly stipend, recorded minimum CGPA/percentage, graduation year, maximum
backlogs, additional requirements, skills and eligible branches. Unavailable
numeric or text fields are null; unavailable lists are empty arrays. Results
are ordered by placement year descending, company name, drive ID descending,
role order and role ID. All filtering and pagination occur in the database.

## Public placement analytics

`GET /api/companies/placement-analytics` is a public read-only aggregate endpoint.
Optionally provide `placementYear=2027` (1990–2100 inclusive); omit the parameter
for all years. Invalid values return HTTP 400. It does not expose student identities
or individual user records.

The response has the following fields:

- `placementYear`: selected year or null for all years.
- `summary`: the aggregate for that selection (see below).
- `yearlyTrends`: every published year, ascending, with its own summary. This
  retains historical context even when the main selection is one year.
- `companies`: at most ten companies with structured drives in the selection,
  each containing `companyId`, `companyName`, `industry` and a summary. Ordered by
  reported selections descending, companies with no reported outcomes last, then
  number of roles descending and company name/ID.
- `topSkills`: at most ten distinct normalized skill names with `skill` and
  `roleCount` (number of distinct roles requesting that skill), ordered by role
  count descending then normalized skill name. Case and leading/trailing spaces
  are ignored for grouping.

Each summary contains:

| Field | Meaning |
| --- | --- |
| `companyCount` | Distinct companies with structured drives, not all legacy profiles |
| `driveCount`, `roleCount` | Published drives and roles |
| `reportedOutcomeRoles` | Roles with a placement record |
| `appliedCount`, `shortlistedCount`, `selectedCount` | Sums across reported role outcomes; null if no records |
| `selectionRatePercent` | Reported selections divided by reported applications × 100, rounded to two decimals; null if no applications |
| `reportedCtcRoles` | Roles with disclosed annual CTC, including explicit zero |
| `minimumCtcInr`, `averageCtcInr`, `maximumCtcInr` | Annual CTC in INR; average is unweighted per disclosed role, rounded to two decimals; null if no disclosed CTC |

These are **role-based aggregates**, not unique student counts, college-wide
placement rates, or student-weighted salary statistics. A student may have
applied to multiple roles or drives. Unknown values are not interpreted as zero;
an explicitly recorded zero remains zero. Monthly stipends, bonuses, eligibility,
skills and recruitment-round joins do not multiply CTC or outcome totals.
The endpoint includes historical and future published drives and uses existing
V2 tables without changing the database schema.

## Company image upload

Company responses include `hasUploadedLogo` (boolean), separate from the existing
`logoUrl` (external URL). Prefer the uploaded logo when true; otherwise use
the external URL. No binary image data is included in company lists or JSON.

| Method | Path | Access | Result |
| --- | --- | --- | --- |
| GET | /api/companies/{id}/logo | Public | 200 image/png or image/jpeg, or 404 |
| PUT | /api/companies/{id}/logo | ADMIN + CSRF | 204; creates or replaces image |
| DELETE | /api/companies/{id}/logo | ADMIN + CSRF | 204; removes uploaded image |

PUT accepts multipart/form-data containing a single part named `file`.
Let the browser set the multipart Content-Type boundary. Include credentials
and the existing CSRF header. PNG, JPEG and WebP files may be uploaded;
the backend decodes the image, limits input and stored output to 2 MiB and
dimensions to 2048 × 2048, and re-encodes (WebP becomes PNG, only the first
frame is retained) to discard original metadata. Invalid files return 400;
oversized requests return 413. The original external URL is unchanged.
DELETE is idempotent for an existing company, and company deletion cascades
to its logo. Flyway V3 creates a separate PostgreSQL bytea table. Images
are publicly readable, and logo GET responses use no-store to avoid stale
replacements. No filesystem or external image storage is required.

## Student personalization (authenticated, private)

All endpoints derive the owner from the current authenticated session. They
accept no user ID. Both USER and ADMIN accounts may maintain **their own**
student workspace; administrators receive no access to other students'
academic profiles or bookmarks through these endpoints. Every state-changing
request requires the existing CSRF header and session cookie. GET responses
containing personal data use `Cache-Control: no-store`.

| Method | Path | Result |
| --- | --- | --- |
| GET | /api/student/profile | 200 own academic profile, or an empty profile |
| PUT | /api/student/profile | 200 saved profile (full replacement) |
| DELETE | /api/student/profile | 204 clears academic data and skills, leaves bookmarks |
| GET | /api/student/saved-companies | 200 own bookmarked company summaries |
| GET | /api/student/saved-companies/{id} | 200 `{"saved":true/false}` |
| PUT | /api/student/saved-companies/{id} | 204 saves the bookmark (idempotent; 404 unknown company) |
| DELETE | /api/student/saved-companies/{id} | 204 removes the bookmark (idempotent) |
| GET | /api/student/recommendations?placementYear=2027&page=0&size=12 | 200 own ranked role matches |

Example PUT profile body:

```json
{
  "branch": "CSE",
  "graduationYear": 2027,
  "cgpa": 8.5,
  "percentage": null,
  "activeBacklogs": 0,
  "skills": ["Java", "SQL", "React"]
}
```

All academic fields are optional. Null means unknown; backlog count 0 means
none. CGPA is 0–10, percentage 0–100 (at most two decimal places), year
1990–2100, backlogs non-negative. No automatic CGPA-to-percentage conversion.
At most 30 distinct skills of at most 100 characters each (50 raw entries
maximum); duplicates are normalized case-insensitively. V4 creates three
additive, foreign-key-protected tables. Deleting users or companies cascades
to their applicable private records. Nothing is written to public user,
company or alumni response objects.

Recommendations cover one **published placement year**, defaulting to the
latest year with roles. Response contains availableYears, placementYear,
page, size (1–50), totalElements, totalPages, counts of the three statuses,
and items with a role (same structure as placement search), eligibilityStatus,
reasons, skillMatchPercent, matchedSkills and skillsToReview. Each role is
evaluated independently:

- MEETS_LISTED_CRITERIA: at least one structured requirement is published,
  all published structured requirements match, and no free-text requirements
  require manual review.
- REVIEW_REQUIRED: student data is missing for a published criterion, no
  structured academic criteria are published, or additional free-text
  requirements need review.
- NOT_ELIGIBLE: a known academic value fails a published requirement.
- Skill coverage = rounded percentage of distinct required skills present in
  the profile, separate from eligibility. It is null if either side has not
  supplied skills. Skills to review are required skills not listed in the
  profile, not evidence of ability or inability.
- Branch and skill names use trimmed case-insensitive exact comparisons;
  no synonym mapping or AI scoring. Missing or undisclosed criteria never
  become a guaranteed eligibility decision.

Matches are sorted by eligibility status, skill coverage (unknown last),
company name and role ID before pagination. For the college-sized initial
dataset, service reads one placement year through the existing bounded role
search and ranks results in memory; larger datasets may need database-side
ranking. This is not a live vacancy listing, and a past drive is not assumed
to be open. The student dashboard at `/student` is reachable from My Profile
and the authenticated account menu. Public browsing remains unchanged.

## Upcoming placement-drive calendar

Public GET `/api/companies/upcoming-drives?from=2027-01-01&to=2027-01-31&day=2027-01-12&page=0&size=12`.

- All dates are ISO date-only strings. The college's calendar uses
  Asia/Kolkata (India Standard Time). Today's date is included, past and
  undated drives are excluded. No time, location or application deadline is
  invented; view the linked placement details for information the admin
  actually published.
- Default range is today through 30 days later (inclusive). Explicit
  ranges may cover up to 93 days, with an optional single selected day
  within that range; years 1990–2100. Maximum page size 50.
- Response: today, from, to, selectedDate, days (date and number of distinct
  scheduled drives in the requested range, unaffected by day filtering or
  pagination), items (drive ID, company ID/name/industry/headquarters, title,
  placement year/date, roleCount), page, size, totalElements, totalPages.
- Results are sorted by date, company name, drive ID. Invalid dates and
  filters return 400. No academic information is exposed.
- Frontend: `/drives`, public calendar with month navigation and selectable
  dates, plus a linked agenda.

## Student schedule notifications

Authenticated endpoints, each scoped to the current session's user:

| Method | Path | Result |
| --- | --- | --- |
| GET | /api/student/notifications?unreadOnly=false&page=0&size=12 | Paginated event history for saved companies, plus unreadCount |
| GET | /api/student/notifications/unread-count | `{"unreadCount":2}` (example) |
| PUT | /api/student/notifications/{id}/read | 204 idempotent; 404 if not visible to the account |
| PUT | /api/student/notifications/read-all | 204 idempotent, marks currently visible events read |

Each notification contains id, companyId, companyName, driveId (null if the
drive has been deleted), eventType, driveTitle, placementYear, driveDate,
previousDriveDate, createdAt and read. Read receipts are account-specific.
GET responses use no-store; PUT requests require credentials and CSRF.

- `SCHEDULED`: an administrator publishes a new dated upcoming drive or
  adds an upcoming date to an existing undated drive.
- `RESCHEDULED`: a published date changes to another date today or later.
- `CANCELLED`: an upcoming drive is deleted, its date is cleared, or its date
  moves into the past. The notice is labelled "No longer upcoming" rather than
  claiming the event itself was definitively cancelled.
- Saving a drive with the same date does not create another notice.
  Past-only and undated drives do not generate upcoming alerts.
- V5 creates the shared schedule event log and per-user read receipts, plus
  an index on drive dates. Existing future-dated drives are backfilled.
  Updates and delete notices are written in the same transaction as admin
  mutations. Concurrent updates to the same drive lock its row.
- A student's current saved companies determine which events are visible,
  including earlier events from those companies. Unbookmarking hides the
  company's event history; re-bookmarking restores it with existing read
  state. Deleting a company removes its events; deleting a drive preserves
  historical events but clears their linked drive ID. Event records are
  historical snapshots; current dates always come from the calendar.
- The navbar bell polls unread count every 30 seconds while mounted and
  refreshes on focus or confirmed bookmark/read changes. The inbox at
  `/notifications` supports All/Unread, mark read/all read and manual refresh.
  This is an **in-app schedule notification** feature. There are no background
  countdown reminders, email, SMS, browser push, or external message services.

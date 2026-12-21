# ComCon deployment

This configuration is for **one Docker host**. The existing development setup
(`docker-compose.yml`, Next dev on 3000 and Spring on 8082) remains unchanged.

The deployment uses a separate Compose project and PostgreSQL volume. It starts
with an empty database, applies all Flyway migrations (V1–V5), and does not copy
local users, logos, companies or placements. Never run `down -v` unless you
intentionally want to permanently delete deployment data.

## Architecture

The browser communicates with Caddy at one public origin. Caddy routes
`/api/*`, `/oauth2/*`, and `/login/oauth2/*` to Spring; everything else goes
to Next.js. Next.js server-side public reads use `http://backend:8082` over
the private Docker network. PostgreSQL is reachable from Spring, not exposed
to the host. Only Caddy publishes ports.

This keeps browser session cookies and XSRF cookies on one origin. The Next
build contains no Google credentials and uses relative API paths. The backend
container runs Java 21; the frontend runs Node 24. Both application containers
run as non-root users. Health checks enforce startup ordering.

## 1. Local deployment preview (Windows PowerShell)

Run commands from the project root in a **new** terminal so that environment
variables exported for your development backend do not override the deployment
env file. Start Docker Desktop first. Use a separate env file:

```powershell
Copy-Item .env.deploy.example .env.deploy
notepad .env.deploy
```

Fill in the three blank values: DB_PASSWORD, GOOGLE_CLIENT_ID,
GOOGLE_CLIENT_SECRET. Choose a new database password (at least 20 characters;
a random 32-character hexadecimal password is fine). You can generate one
locally with `[guid]::NewGuid().ToString("N")`. Do not share your credentials.

In Google Auth Platform > Clients, add these to your web OAuth client, or create
a separate local-preview client:

- Authorized JavaScript origin: `http://localhost:8080`
- Authorized redirect URI: `http://localhost:8080/login/oauth2/code/google`

Keep your existing development entries for 3000 / 8082. If your Google app
is in testing, add your own Google account to the allowed test users.

Check the configuration without printing interpolated secrets and start:

```powershell
docker compose --env-file .env.deploy -f compose.deploy.yml config --quiet
docker compose --env-file .env.deploy -f compose.deploy.yml up --build -d --wait
docker compose --env-file .env.deploy -f compose.deploy.yml ps
Invoke-RestMethod http://localhost:8080/api/health
```

The first build pulls Linux container images and installs dependencies, so it
can take several minutes. Visit `http://localhost:8080`. Use this origin,
not port 3000 or 8082, for all preview tests. Do not try to open PostgreSQL
from another container project. Check backend logs if the health check fails:

```powershell
docker compose --env-file .env.deploy -f compose.deploy.yml logs --tail=100 backend
```

The new database has no admin. Sign in with Google, then bootstrap an admin
using the deployment database (replace the example **verified** email):

```powershell
docker compose --env-file .env.deploy -f compose.deploy.yml exec postgres psql -U comcon -d ComCon -c "UPDATE users SET role='ADMIN' WHERE LOWER(email)='your-admin@example.com';"
```

Verify sign-in, sign-out, company creation/logo upload, student bookmarks,
upcoming drives and notifications, and confirm normal students cannot access
admin APIs. Use an incognito window for a second account. Restarting the
backend may sign you out because sessions are stored in the backend process.

Stop the preview while preserving data:

```powershell
docker compose --env-file .env.deploy -f compose.deploy.yml down
```

## 2. Move to a public HTTPS host

Choose a Linux server with Docker Engine and Docker Compose, a domain name,
and DNS records pointing at the server. Ensure inbound TCP 80/443 reaches the
host and restrict any SSH access. Do not open 5432, 8082, or 3000.

Clone the repository, create a **new** .env.deploy on the server, and use
different real credentials. The following is an example of the non-secret
settings; substitute your real domain:

```dotenv
PUBLIC_ORIGIN=https://comcon.example.org
BIND_IP=0.0.0.0
HTTP_PORT=80
HTTPS_PORT=443
SESSION_COOKIE_SECURE=true
DB_USERNAME=comcon
```

No trailing slash is allowed in PUBLIC_ORIGIN. The deployment backend refuses
non-loopback HTTP origins, insecure HTTPS cookies, malformed origins, weak
database passwords and mismatched OAuth callbacks. The reverse proxy expects
the public origin to use standard HTTPS port 443.

In your production Google OAuth web client, set the corresponding HTTPS origin
and exact callback (`https://comcon.example.org/login/oauth2/code/google`).
Configure the consent screen, authorized domains and test users/publishing
status as appropriate; do not reuse a localhost-only configuration.
Follow the same Compose config, up, and health commands as above (using the
HTTPS domain for the health request). Caddy requests and renews the public
TLS certificate when DNS and reachability are correct. Keep its /data volume.

Set up database backups and monitor logs/disk. Before a public launch,
verify the Google login flow from an external browser and inspect cookies
(COMCON_SESSION should be Secure and HttpOnly; XSRF-TOKEN Secure but readable
by the SPA). Verify origin and access-control behavior on the live server.
The existing application opens Google sign-in to all eligible Google accounts;
college-domain-only access is not enabled by this change.

## 3. Backups

Before updating an existing deployment, take a PostgreSQL custom-format dump
and copy it off the host into protected storage. The following commands
avoid piping binary backup data through Windows PowerShell:

```powershell
docker compose --env-file .env.deploy -f compose.deploy.yml exec -T postgres pg_dump -U comcon -d ComCon -Fc -f /tmp/comcon-backup.dump
docker compose --env-file .env.deploy -f compose.deploy.yml cp postgres:/tmp/comcon-backup.dump ./comcon-backup.dump
docker compose --env-file .env.deploy -f compose.deploy.yml exec -T postgres rm /tmp/comcon-backup.dump
```

Treat backups as sensitive because they contain user records. A restore should
first be tested on a separate empty database using pg_restore. Do not overwrite
the development database or production database without a verified backup.
For existing volumes, modifying DB_PASSWORD in the env file does not rotate
the database role password automatically.

This is a single-instance deployment; it is not a security audit or a
high-availability architecture. Before publishing, run dependency/container
vulnerability scans, verify backups, and configure monitoring and abuse
controls appropriate to the public audience.

# Student free-tier cloud deployment

Use this optional split deployment for demonstrations. The existing local development
and Docker/Caddy deployment remain unchanged.

- Neon: PostgreSQL 16, direct (unpooled) connection to the production branch.
- Render: Docker web service from the backend directory, health path /api/health.
- Vercel: Next.js from the frontend directory, personal Hobby plan.

The backend may sleep and lose its in-memory sessions. The database persists subject
to Neon free plan limits. Warm /api/health in a browser before sign-in if the backend
has been idle. Free instances and their quotas are not suitable for guaranteed
production uptime. Never use automated keep-alive traffic to circumvent free-tier limits.

## Render setup

Use branch main, root directory backend, Dockerfile ./Dockerfile, build context .
and the Free instance type. Set health check path /api/health. For a running service
there is no code change needed. Environment variables:

- SPRING_DATASOURCE_URL: jdbc:postgresql://YOUR_NEON_HOST:5432/comcon?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory
- DB_USERNAME: your Neon database role
- DB_PASSWORD: your private Neon password (not the local password)
- BACKEND_PORT: 10000
- SESSION_COOKIE_SECURE: true
- GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET: the real Google OAuth credentials
- JAVA_TOOL_OPTIONS: -Xmx192m -XX:+UseSerialGC -Xss512k (adjust based on measured memory)
- FRONTEND_URL and CORS_ALLOWED_ORIGINS: https://example.invalid until the Vercel URL is known

Use a direct Neon endpoint for Flyway. Do not put credentials into the JDBC URL
or GitHub. The deployment profile is for the separate Caddy stack; do not set
SPRING_PROFILES_ACTIVE=deployment for this managed database setup.

## Vercel

Import the GitHub repository. Select Next.js, root directory frontend, and the Hobby
plan. Keep the default build settings. Add all three environment variables for
Production before deployment:

- COMCON_CLOUD_PROXY: true
- NEXT_PUBLIC_API_URL: /
- INTERNAL_API_URL: the actual HTTPS Render backend **origin**, no /api or trailing path.

Browser API and OAuth traffic stays on the Vercel origin, with external rewrites
forwarding /api, /oauth2 and /login/oauth2 to Render. Server-rendered public pages
fetch Render directly. The Vercel configuration disables rewrite caching on those
paths. Do not store database or Google credentials in the frontend project.

Only use the stable production domain for login, not a rotating preview URL. Open
the Render health endpoint first if it is asleep. Then verify the Vercel URL
with /api/health appended. It should return JSON, not an HTML loading page.

## Google sign-in

Once the Vercel production hostname is confirmed, add/update these three Render
environment variables (use the actual origin, not the example):

- FRONTEND_URL: https://comcon-example.vercel.app
- CORS_ALLOWED_ORIGINS: https://comcon-example.vercel.app
- SPRING_SECURITY_OAUTH2_CLIENT_REGISTRATION_GOOGLE_REDIRECT_URI:
  https://comcon-example.vercel.app/login/oauth2/code/google

Keep SESSION_COOKIE_SECURE=true. Save changes and redeploy the backend.

Add the same Vercel HTTPS origin and exact callback to the Google Web OAuth client.
Retain local development callback URLs. Use test users if the Google consent
configuration is in testing mode. Perform login on Vercel (not Render).

After login, inspect browser cookies: COMCON_SESSION must be Secure and HttpOnly;
XSRF-TOKEN should be Secure and readable by the SPA. Test two accounts, logout,
admin changes, student bookmarks, drive notifications, logo uploads, and role
restrictions. Bootstrap the first admin in Neon's SQL Editor only after sign-in.

Neither Vercel nor Render runs the local Compose stack. Keep the local .env and
.env.deploy unchanged; the managed services have their own configuration and
new database. Do not expose database, OAuth secrets, or sensitive logs.

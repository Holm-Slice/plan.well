# Dev site setup

The dev site deploys from the `dev` branch: Vercel serves the frontend, Render
runs the API in `server/`, and Supabase hosts the Postgres database.

Keep passwords and connection strings out of Git and chat. Enter them only in
the dashboards below.

## 1. Supabase (database)

1. Create a project named `planwell-dev` in **East US (Ohio)**, the same region
   as the API in `render.yaml`. Use a generated password of letters and numbers
   only; other characters need percent-encoding in the connection string.
2. Open **Integrations → Data API** and turn **Enable Data API** off. The app
   doesn't use it.
3. Click **Connect** and copy the **Session pooler** string (port `5432`). The
   direct connection won't work, because it needs IPv6. Put your password in
   place of `[YOUR-PASSWORD]`.

## 2. Render (API)

1. Choose **New → Blueprint**, pick the `plan.well` repo and select the `dev`
   branch. Render reads `render.yaml`.
2. Fill in the values it asks for:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | the Supabase session pooler string |
   | `ALLOWED_ORIGINS` | `http://localhost:5173` for now |

3. After it deploys, open `https://<your-api>.onrender.com/health`. It should
   show `{"ok":true}`. Copy the address without `/health`.

Database migrations run each time the API starts.

## 3. Vercel (frontend)

1. Import the `plan.well` repo. Keep the root directory and the detected Vite
   settings.
2. Add the environment variable `VITE_API_URL` with the Render address, with no
   slash at the end.
3. Deploy. This first build uses `main` and may fail; that's expected.
4. In **Project Settings → Environments → Production → Branch Tracking**, change
   the branch to `dev` and save. The next push to `dev` deploys the site.

## 4. Connect the two

In Render, set `ALLOWED_ORIGINS` to the main Vercel address, such as
`https://planwell-dev.vercel.app`, with no slash at the end. Until then, the
site can't reach the API. Vercel's per-commit preview addresses aren't allowed.

## 5. Check the rate limiter's proxy setting

Render doesn't document how many proxies it uses, so measure it once:

1. In Render, set `LOG_PROXY_HEADERS` to `true` and wait for the redeploy.
2. Open `https://<your-api>.onrender.com/health?proxy=1`.
3. Find the `x-forwarded-for` line in the Render logs. Count from the right-hand
   end to your own public IP address, including it. That number is
   `TRUST_PROXY_HOPS`.
4. Update `TRUST_PROXY_HOPS` in `render.yaml`, then remove `LOG_PROXY_HEADERS`.

## Good to know

The free API sleeps after 15 minutes without traffic, and the next visit takes
about a minute to load.

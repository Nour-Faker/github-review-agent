# Deploy for free

This runs the whole project on free plans, with no credit card:

| Part | Service | Free plan |
|---|---|---|
| App (API + dashboard) | [Render](https://render.com) | Web service, sleeps after 15 min without traffic |
| Database | [Neon](https://neon.tech) | PostgreSQL, 0.5 GB |
| LLM | [GitHub Models](https://github.com/marketplace/models) | OpenAI models with daily limits, using a GitHub token |

Plan on about 20 minutes.

## 1. Create a GitHub token

GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.

- **Repository access:** only the repos you want reviewed.
- **Repository permissions:** *Pull requests: Read and write*, *Issues: Read and write*, *Contents: Read-only*.
- **Account permissions:** *Models: Read-only*. This lets the same token call GitHub Models.

Copy the token. You'll paste it into Render as `GITHUB_TOKEN`.

## 2. Create the database

1. Sign up at [neon.tech](https://neon.tech) and create a project.
2. On the dashboard, click **Connect** and copy the connection string. It looks like
   `postgresql://user:password@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`.

The app creates its tables on first start.

## 3. Make the dashboard password

Run this on your computer, with your own password:

```bash
python -c "from passlib.hash import bcrypt; print(bcrypt.hash('choose-a-password'))"
```

Copy the output (it starts with `$2b$`). That's `ADMIN_PASSWORD_HASH`.

## 4. Deploy on Render

1. Sign up at [render.com](https://render.com) with your GitHub account.
2. Click **New → Blueprint** and pick the `github-review-agent` repo. Render reads `render.yaml`.
3. Fill in the three values it asks for: `GITHUB_TOKEN`, `DATABASE_URL` and `ADMIN_PASSWORD_HASH`.
4. Click **Apply**. The first build takes about 5 minutes.

When it's done, open `https://<your-service>.onrender.com/health`. You should see `"database": "ok"`.
Then open `https://<your-service>.onrender.com` and log in as `admin` with your password.

## 5. Connect a repo

In Render, open the service → **Environment** and copy the value of `GITHUB_WEBHOOK_SECRET` (Render generated it).

In the repo you want reviewed: **Settings → Webhooks → Add webhook**.

- **Payload URL:** `https://<your-service>.onrender.com/webhook`
- **Content type:** `application/json`
- **Secret:** the `GITHUB_WEBHOOK_SECRET` value
- **Events:** *Let me select individual events* → **Pull requests** and **Issue comments**

Open a pull request. Within a few seconds, the agent comments on it.

## Good to know

- **Cold starts:** the free Render service sleeps after 15 minutes. The first request then takes about a minute, and GitHub gives up on a webhook after 10 seconds. Before a demo, open the site once to wake it up. You can also re-send a failed delivery from the webhook's **Recent Deliveries** tab.
- **Limits:** the GitHub Models free tier has rate limits (roughly 150 requests a day for `gpt-4.1-mini`, depending on your Copilot plan) and about 8K tokens of input per request. Each changed file in a PR uses one request, which is plenty for demos.
- **Other providers:** set `LLM_PROVIDER=openai` with `OPENAI_API_KEY`, or `LLM_PROVIDER=azure` with the `AZURE_OPENAI_*` variables.

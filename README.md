# GitHub Review Agent 🤖

**An AI agent that reviews GitHub pull requests automatically.** Open a PR, and within seconds it leaves inline comments on the changed lines, each tagged by severity: 🔴 critical, 🟠 warning or 💡 info.

[![CI](https://github.com/Nour-Faker/github-review-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/Nour-Faker/github-review-agent/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Azure OpenAI](https://img.shields.io/badge/Azure%20OpenAI-GPT--5--mini-0078D4?logo=microsoftazure&logoColor=white)
![React](https://img.shields.io/badge/React-dashboard-61DAFB?logo=react&logoColor=black)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

Built during my summer 2026 internship at **Smartovate LTD**.

![Review history in the dashboard](docs/reviews.png)

---

## What it does

- **Reviews every PR on its own.** A GitHub webhook fires when a PR is opened or updated. The agent fetches the diff, splits it by file and sends each part to the LLM in parallel.
- **Comments where the problem is.** Findings are posted as one GitHub review with inline comments on the exact lines, each labelled with a severity and a category (bug, security, performance, style).
- **Answers questions.** Write `@ai-reviewer why is this function slow?` in a PR comment and the agent replies using the PR's diff as context.
- **Keeps a history.** Every review is stored in PostgreSQL with its critical and warning counts, and shown in a React dashboard.

## How it works

```mermaid
flowchart LR
    GH[GitHub PR opened / updated] -->|signed webhook| API[FastAPI /webhook]
    API --> V{HMAC check,<br/>bot filter,<br/>rate limit}
    V --> D[DiffExtractor<br/>fetch + split diff]
    D --> L[LLMAnalyzer<br/>Azure OpenAI, JSON output]
    L --> C[GitHubCommenter<br/>inline review]
    C --> GH
    L --> DB[(PostgreSQL)]
    DB --> UI[React dashboard]
```

1. **Webhook:** FastAPI checks the `X-Hub-Signature-256` HMAC signature, ignores bots (so it never answers itself) and limits each user to 10 events an hour. It replies `202 Accepted` at once and works in the background.
2. **Diff:** the PR diff is fetched from the GitHub API and split into hunks, keeping each hunk's position so comments land on the right line. PRs over a size limit (configurable from the dashboard) are skipped with a note.
3. **Analysis:** each hunk goes to GPT-5-mini with a prompt that asks for strict JSON: `comment`, `severity`, `category`, `confidence`. Rate-limit errors are retried with exponential backoff.
4. **Comments:** only critical and warning findings are posted, as a single GitHub review. If inline posting fails, the agent falls back to one summary comment.
5. **History:** results are saved to PostgreSQL, shown in the dashboard and broadcast as events on a WebSocket (`/ws/reviews`).

## Screenshots

| Dashboard | Analytics |
|---|---|
| ![Dashboard](docs/dashboard.png) | ![Analytics](docs/analytics.png) |

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11, FastAPI, httpx, asyncio |
| AI | Azure OpenAI (GPT-5-mini), OpenAI or GitHub Models, set by `LLM_PROVIDER` |
| Database | PostgreSQL |
| Security | HMAC-SHA256 webhook verification, JWT login, rate limiting (slowapi) |
| Frontend | React, Recharts, Axios |
| DevOps | Docker, Render or Azure, GitHub Actions CI (39 tests) |

## Run it locally

**Backend**

```bash
git clone https://github.com/Nour-Faker/github-review-agent
cd github-review-agent
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env            # then fill in your values
uvicorn app.main:app --reload
```

**Dashboard**

```bash
cd dashboard
npm install
npm start                       # http://localhost:3000
```

**Connect a repo:** in your repo's *Settings → Webhooks*, add `https://<your-server>/webhook`, content type `application/json`, the same secret as `GITHUB_WEBHOOK_SECRET`, and the *Pull requests* and *Issue comments* events. For local testing, expose port 8000 with a tunnel such as ngrok.

**Deploy for free:** [DEPLOY.md](DEPLOY.md) walks through hosting it on Render, Neon and GitHub Models with no credit card.

**Docker** (builds the dashboard and the API into one image)

```bash
docker build -t github-review-agent .
docker run -p 8000:8000 --env-file .env github-review-agent
```

## Configuration

All settings come from environment variables. See [`.env.example`](.env.example).

| Variable | Purpose |
|---|---|
| `GITHUB_TOKEN` | Token used to read diffs and post comments |
| `GITHUB_WEBHOOK_SECRET` | Secret shared with the GitHub webhook |
| `LLM_PROVIDER` | `azure` (default), `openai` or `github` (free GitHub Models) |
| `GITHUB_MODEL` | Model for GitHub Models, default `openai/gpt-4.1-mini` |
| `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_KEY`, `AZURE_OPENAI_DEPLOYMENT` | Azure OpenAI settings |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | OpenAI settings, if `LLM_PROVIDER=openai` |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET_KEY` | Signs dashboard login tokens |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` | Dashboard login (bcrypt hash). Login is off if unset |
| `ALLOWED_ORIGINS` | CORS origins, comma-separated |

## API

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/webhook` | HMAC | GitHub webhook receiver |
| GET | `/health` | – | Health check with database and LLM status |
| POST | `/auth/login` | – | Get a dashboard token |
| GET | `/api/metrics` | JWT | PR, bug, critical and warning counts |
| GET | `/api/reviews` | JWT | Review history |
| GET | `/api/repos` | JWT | Repositories the token can see |
| POST | `/api/trigger/{owner}/{repo}/{pr}` | JWT | Run a review by hand |
| POST | `/api/summarize/{owner}/{repo}/{pr}` | JWT | AI summary of a PR |
| GET/PATCH | `/api/settings` | JWT | Read or change the PR size limit |
| WS | `/ws/reviews` | – | Live review events |

## Tests

```bash
pytest -v
```

39 tests cover diff parsing, webhook signature checks, the full review pipeline (with GitHub and the LLM mocked) and API authentication. They run on every push with GitHub Actions.

## How the project was run

Four two-week sprints, July to August 2026, tracked as tickets:

| Sprint | Dates | Delivered |
|---|---|---|
| 1 | 1–14 July | Webhook receiver with signature check |
| 2 | 15–28 July | Diff extraction, LLM analysis, retry on rate limits |
| 3 | 29 July – 11 Aug | Inline comments, `@ai-reviewer` mentions, bot-loop prevention |
| 4 | 12–25 Aug | Severity levels, structured output, dashboard, Docker, Azure, CI |

## Author

**Nour Faker**: computer engineering student at ENICarthage.
Summer 2026 internship at Smartovate LTD, supervised by Abdelkhalek Bakkari (CEO & Founder).

[GitHub @Nour-Faker](https://github.com/Nour-Faker)

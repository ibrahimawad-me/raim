# Raim Warm Roslyn C# Runner

Persistent `.NET 8` + Roslyn (`Microsoft.CodeAnalysis.CSharp`) HTTP microservice that keeps all .NET BCL `MetadataReference` assemblies hot in memory for **~100–300ms** C# compilation and execution (including `CSE014` Chapter 9 `unsafe` pointer code).

---

## Endpoints

- `GET /health` → `{ "ok": true, "runtime": ".NET Roslyn Warm", "engine": "roslyn-warm" }`
- `POST /run` → accepts `{ "code": "...", "stdin": "..." }`
  - Optional auth: if `RUNNER_API_KEY` is configured, requests must include header `X-Raim-Runner-Key: <key>`.
  - Returns `{ "stdout", "stderr", "exitCode", "diagnostics", "durationMs", "engine": "roslyn-warm", "timedOut" }`.

---

## Local Docker Run & Smoke Test

```bash
cd services/csharp-runner
docker build -t raim-csharp-runner .
docker run --rm -p 8080:8080 -e RUNNER_API_KEY=dev-secret raim-csharp-runner
```

Verify health + `CSE014` Chapter 9 `unsafe` pointers:

```bash
curl http://localhost:8080/health

curl -X POST http://localhost:8080/run \
  -H "Content-Type: application/json" \
  -H "X-Raim-Runner-Key: dev-secret" \
  -d '{"code":"using System; class Program { static void Main() { unsafe { int x = 10; int* p = &x; Console.WriteLine(*p); } } }","stdin":""}'
```

---

## Deploy to Fly.io (Recommended · Always-Warm Edge)

```bash
cd services/csharp-runner
fly launch --name raim-csharp-runner --region fra --no-deploy
fly secrets set RUNNER_API_KEY="$(openssl rand -hex 24)"
fly deploy
```

> Tip: To avoid cold-starts on exam night, keep 1 machine warm in `fly.toml` (`min_machines_running = 1`).

---

## Deploy to Railway

1. Create a new Railway project from this GitHub repo.
2. Set **Root Directory** to `services/csharp-runner` (Railway auto-detects `Dockerfile`).
3. Add environment variable:
   - `RUNNER_API_KEY=<generate a random 32-char secret>`
4. Generate a public domain (e.g. `https://raim-csharp-runner.up.railway.app`) and confirm `/health` returns `200 OK`.

---

## Connect to Raim on Vercel

In your Vercel Project Settings → **Environment Variables**, add:

| Variable | Example Value |
| --- | --- |
| `CSHARP_RUNNER_URL` | `https://raim-csharp-runner.fly.dev` (no trailing slash) |
| `CSHARP_RUNNER_KEY` | `<exact same secret set in RUNNER_API_KEY>` |

Redeploy Vercel. `/api/compile` will automatically route all C# requests to the warm Roslyn runner first (~100–300ms) and silently fall back to Godbolt / Wandbox / Judge0 if the runner is unset, unreachable, or times out.

import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_CODE_BYTES = 16 * 1024;
const MAX_STDIN_BYTES = 4 * 1024;
const FETCH_TIMEOUT_MS = 9000;

type NormalizedLanguage = "cpp" | "csharp";

interface CompileApiResponse {
  ok: boolean;
  stdout: string;
  stderr: string;
  compileOutput: string;
  exitCode: number;
  runtimeMs: number;
  provider: "live" | "local-preview";
  engineLabel: string;
}

interface WandboxResponse {
  status?: string;
  program_output?: string;
  program_error?: string;
  compiler_output?: string;
  compiler_error?: string;
  compiler_message?: string;
  signal?: string;
}

interface Judge0Response {
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | null;
  status?: {
    id: number;
    description?: string;
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
  }
}

async function runViaWandboxCpp(
  code: string,
  stdin: string
): Promise<CompileApiResponse | null> {
  const start = Date.now();
  try {
    const res = await fetchWithTimeout("https://wandbox.org/api/compile.json", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        compiler: "gcc-head",
        options: "warning,gnu++2a",
        code,
        stdin,
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as WandboxResponse;
    const runtimeMs = Math.max(1, Date.now() - start);

    const exitCode =
      typeof data.status === "string" && data.status.trim() !== ""
        ? Number.parseInt(data.status, 10)
        : data.compiler_error
          ? 1
          : 0;

    const stdout = data.program_output ?? "";
    const stderr = data.program_error ?? (data.signal ? `Terminated by signal: ${data.signal}` : "");
    const compileOutput = (data.compiler_error || data.compiler_output || "").trim();
    const ok = exitCode === 0 && !data.signal;

    return {
      ok,
      stdout,
      stderr,
      compileOutput: ok ? "" : compileOutput,
      exitCode: Number.isNaN(exitCode) ? (ok ? 0 : 1) : exitCode,
      runtimeMs,
      provider: "live",
      engineLabel: "Live GCC C++20",
    };
  } catch {
    return null;
  }
}

async function runViaJudge0(
  baseUrl: string,
  language: NormalizedLanguage,
  code: string,
  stdin: string,
  apiKey?: string
): Promise<CompileApiResponse | null> {
  const start = Date.now();
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const endpoint = `${normalizedBase}/submissions?base64_encoded=false&wait=true`;
  const languageId = language === "csharp" ? 51 : 54;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (apiKey) {
    headers["X-Auth-Token"] = apiKey;
    headers["X-RapidAPI-Key"] = apiKey;
  }

  try {
    const res = await fetchWithTimeout(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        language_id: languageId,
        source_code: code,
        stdin,
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as Judge0Response;
    const wallMs = Math.max(1, Date.now() - start);
    const parsedTime =
      typeof data.time === "string" ? Number.parseFloat(data.time) : Number.NaN;
    const runtimeMs = Number.isFinite(parsedTime)
      ? Math.max(1, Math.round(parsedTime * 1000))
      : wallMs;

    const statusId = data.status?.id ?? 0;
    const stdout = data.stdout ?? "";
    const stderr = [data.stderr, data.message].filter(Boolean).join("\n").trim();
    const compileOutput = (data.compile_output ?? "").trim();

    // Judge0 status 3 = Accepted
    const ok = statusId === 3;
    const exitCode = ok ? 0 : statusId || 1;

    return {
      ok,
      stdout,
      stderr:
        !ok && !stderr && !compileOutput && data.status?.description
          ? data.status.description
          : stderr,
      compileOutput,
      exitCode,
      runtimeMs,
      provider: "live",
      engineLabel: "Live Judge0",
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const raw = body as Record<string, unknown>;
  const rawLang = raw.language;
  const language: NormalizedLanguage | null =
    rawLang === "cpp"
      ? "cpp"
      : rawLang === "csharp" || rawLang === "cs"
        ? "csharp"
        : null;

  if (!language) {
    return NextResponse.json(
      { error: "Unsupported language. Expected 'cpp' or 'csharp'." },
      { status: 400 }
    );
  }

  if (typeof raw.code !== "string" || raw.code.trim().length === 0) {
    return NextResponse.json(
      { error: "Code must be a non-empty string." },
      { status: 400 }
    );
  }

  const codeBytes = new TextEncoder().encode(raw.code).length;
  if (codeBytes > MAX_CODE_BYTES) {
    return NextResponse.json(
      { error: "Code exceeds the 16KB maximum limit." },
      { status: 400 }
    );
  }

  const stdin = typeof raw.stdin === "string" ? raw.stdin : "";
  const stdinBytes = new TextEncoder().encode(stdin).length;
  if (stdinBytes > MAX_STDIN_BYTES) {
    return NextResponse.json(
      { error: "stdin exceeds the 4KB maximum limit." },
      { status: 400 }
    );
  }

  const start = Date.now();

  // 1. Optional custom Judge0 endpoint via environment variables
  const customJudge0Url = process.env.JUDGE0_API_URL?.trim();
  const customJudge0Key = process.env.JUDGE0_API_KEY?.trim();
  if (customJudge0Url) {
    const customResult = await runViaJudge0(
      customJudge0Url,
      language,
      raw.code,
      stdin,
      customJudge0Key
    );
    if (customResult) {
      return NextResponse.json(customResult);
    }
  }

  // 2. For C++ 20: Wandbox primary -> Judge0 CE automatic fallback
  if (language === "cpp") {
    const wandboxResult = await runViaWandboxCpp(raw.code, stdin);
    if (wandboxResult) {
      return NextResponse.json(wandboxResult);
    }
  }

  // 3. For C# (and C++ fallback): Public Judge0 CE
  const judge0Result = await runViaJudge0(
    "https://ce.judge0.com",
    language,
    raw.code,
    stdin
  );
  if (judge0Result) {
    return NextResponse.json(judge0Result);
  }

  // 4. Graceful offline/unreachable response so client falls back to local preview
  const fallback: CompileApiResponse = {
    ok: false,
    stdout: "",
    stderr: "Live compilation providers are temporarily unreachable.",
    compileOutput: "",
    exitCode: -1,
    runtimeMs: Math.max(1, Date.now() - start),
    provider: "local-preview",
    engineLabel: "Offline Preview",
  };

  return NextResponse.json(fallback, { status: 200 });
}

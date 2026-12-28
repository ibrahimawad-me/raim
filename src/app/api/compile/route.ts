import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_CODE_BYTES = 16 * 1024;
const MAX_STDIN_BYTES = 4 * 1024;
const FETCH_TIMEOUT_MS = 15000;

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

interface GodboltLine {
  text?: string;
}

interface GodboltResponse {
  code?: number;
  didExecute?: boolean;
  timedOut?: boolean;
  execTime?: number;
  stdout?: GodboltLine[];
  stderr?: GodboltLine[];
  buildResult?: {
    code?: number;
    timedOut?: boolean;
    execTime?: number;
    stdout?: GodboltLine[];
    stderr?: GodboltLine[];
  };
}

interface WandboxResponse {
  status?: string | number;
  program_output?: string;
  program_message?: string;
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

const ANSI_ESCAPE_RE = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;

function stripAnsi(input: string): string {
  return input.replace(ANSI_ESCAPE_RE, "");
}

function joinGodboltLines(lines?: GodboltLine[]): string {
  if (!Array.isArray(lines) || lines.length === 0) return "";
  return stripAnsi(lines.map((l) => l.text ?? "").join("\n"));
}

/**
 * Ensures non-empty stdin always ends with a newline so Console.ReadLine()
 * and std::cin never stall waiting for EOF.
 */
function normalizeStdin(raw: string): string {
  if (!raw) return "";
  return raw.endsWith("\n") ? raw : `${raw}\n`;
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

/**
 * Primary live sandbox: Compiler Explorer (godbolt.org)
 * Supports real GCC 14.2 (C++20) and .NET 10 (C#) with native execution & stdin.
 */
async function runViaGodbolt(
  language: NormalizedLanguage,
  code: string,
  stdin: string
): Promise<CompileApiResponse | null> {
  const start = Date.now();
  const compilerId = language === "csharp" ? "dotnet100csharpcoreclr" : "g142";
  const engineLabel =
    language === "csharp" ? "Live .NET 10 C#" : "Live GCC 14 C++20";
  const endpoint = `https://godbolt.org/api/compiler/${compilerId}/compile`;

  const options: Record<string, unknown> = {
    compilerOptions: { executorRequest: true },
    filters: { execute: true },
    executeParameters: {
      args: [],
      stdin,
    },
  };
  if (language === "cpp") {
    options.userArguments = "-std=c++20";
  }

  try {
    const res = await fetchWithTimeout(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ source: code, options }),
    });

    if (!res.ok) {
      console.warn(`[compile] Godbolt (${compilerId}) HTTP ${res.status}`);
      return null;
    }

    const data = (await res.json()) as GodboltResponse;
    const wallMs = Math.max(1, Date.now() - start);
    const runtimeMs =
      typeof data.execTime === "number" && data.execTime > 0
        ? Math.round(data.execTime)
        : wallMs;

    const buildFailed =
      data.didExecute === false ||
      (typeof data.buildResult?.code === "number" &&
        data.buildResult.code !== 0);

    const buildErrors = [
      joinGodboltLines(data.buildResult?.stderr),
      joinGodboltLines(data.buildResult?.stdout),
    ]
      .filter((s) => s.trim().length > 0)
      .join("\n")
      .trim();

    const stdout = joinGodboltLines(data.stdout);
    const stderr = joinGodboltLines(data.stderr);

    if (buildFailed) {
      return {
        ok: false,
        stdout: "",
        stderr: buildErrors ? "" : stderr || "Compilation failed.",
        compileOutput: buildErrors || stderr || "Compilation failed.",
        exitCode: data.buildResult?.code ?? (data.code ?? 1),
        runtimeMs,
        provider: "live",
        engineLabel,
      };
    }

    const exitCode = typeof data.code === "number" ? data.code : 0;
    const ok = exitCode === 0 && !data.timedOut;

    return {
      ok,
      stdout,
      stderr: data.timedOut
        ? stderr || "Execution timed out."
        : stderr,
      compileOutput: "",
      exitCode,
      runtimeMs,
      provider: "live",
      engineLabel,
    };
  } catch (err) {
    console.warn(
      `[compile] Godbolt (${compilerId}) error:`,
      err instanceof Error ? err.message : String(err)
    );
    return null;
  }
}

/**
 * Secondary live sandbox: Wandbox (wandbox.org)
 */
async function runViaWandbox(
  language: NormalizedLanguage,
  code: string,
  stdin: string
): Promise<CompileApiResponse | null> {
  const start = Date.now();
  const compiler = language === "csharp" ? "dotnetcore-8.0.402" : "gcc-head";
  const engineLabel =
    language === "csharp" ? "Live .NET 8 C#" : "Live GCC C++20";

  const payload: Record<string, string> = {
    compiler,
    code,
    stdin,
  };
  if (language === "cpp") {
    payload.options = "warning,gnu++2a";
  }

  try {
    const res = await fetchWithTimeout("https://wandbox.org/api/compile.json", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      console.warn(`[compile] Wandbox (${compiler}) HTTP ${res.status}`);
      return null;
    }

    const data = (await res.json()) as WandboxResponse;
    const runtimeMs = Math.max(1, Date.now() - start);

    const hasStatus =
      data.status !== undefined &&
      data.status !== null &&
      String(data.status).trim() !== "";
    const parsedExit = hasStatus ? Number.parseInt(String(data.status), 10) : 0;

    const stdout = stripAnsi(data.program_output ?? data.program_message ?? "");
    const programErr = stripAnsi(
      data.program_error ??
        (data.signal ? `Terminated by signal: ${data.signal}` : "")
    );
    const compileRaw = stripAnsi(
      data.compiler_error ||
        data.compiler_message ||
        data.compiler_output ||
        ""
    ).trim();

    const exitCode = Number.isNaN(parsedExit) ? 1 : parsedExit;
    const ok = exitCode === 0 && !data.signal;

    return {
      ok,
      stdout,
      stderr: programErr,
      compileOutput: ok ? "" : compileRaw,
      exitCode,
      runtimeMs,
      provider: "live",
      engineLabel,
    };
  } catch (err) {
    console.warn(
      `[compile] Wandbox (${compiler}) error:`,
      err instanceof Error ? err.message : String(err)
    );
    return null;
  }
}

/**
 * Tertiary / Custom live sandbox: Judge0 CE (or env-configured JUDGE0_API_URL)
 */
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

    if (!res.ok) {
      console.warn(`[compile] Judge0 (${normalizedBase}) HTTP ${res.status}`);
      return null;
    }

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
  } catch (err) {
    console.warn(
      `[compile] Judge0 (${normalizedBase}) error:`,
      err instanceof Error ? err.message : String(err)
    );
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

  const rawStdin = typeof raw.stdin === "string" ? raw.stdin : "";
  const stdinBytes = new TextEncoder().encode(rawStdin).length;
  if (stdinBytes > MAX_STDIN_BYTES) {
    return NextResponse.json(
      { error: "stdin exceeds the 4KB maximum limit." },
      { status: 400 }
    );
  }

  const stdin = normalizeStdin(rawStdin);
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

  // 2. Primary: Compiler Explorer (Godbolt) — GCC 14.2 C++20 & .NET 10 C#
  const godboltResult = await runViaGodbolt(language, raw.code, stdin);
  if (godboltResult) {
    return NextResponse.json(godboltResult);
  }

  // 3. Secondary Fallback: Wandbox
  const wandboxResult = await runViaWandbox(language, raw.code, stdin);
  if (wandboxResult) {
    return NextResponse.json(wandboxResult);
  }

  // 4. Tertiary Fallback: Public Judge0 CE
  const judge0Result = await runViaJudge0(
    "https://ce.judge0.com",
    language,
    raw.code,
    stdin
  );
  if (judge0Result) {
    return NextResponse.json(judge0Result);
  }

  // 5. All live providers failed with network/5xx -> graceful offline fallback
  console.warn(
    `[compile] All live providers unreachable for ${language}; signaling local-preview fallback.`
  );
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

import { NextResponse } from "next/server";

export const runtime = "edge";

const MAX_CODE_BYTES = 16 * 1024;
const MAX_STDIN_BYTES = 4 * 1024;
const ROSLYN_TIMEOUT_MS = 5000;
const FETCH_TIMEOUT_MS = 12000;
const HEDGE_DELAY_MS = 3000;

const EDGE_CACHE_MAX_ENTRIES = 50;
const EDGE_CACHE_TTL_MS = 10 * 60 * 1000;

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

interface ProviderExecutionOutcome {
  response: CompileApiResponse;
  cacheable: boolean;
}

interface EdgeCacheEntry {
  response: CompileApiResponse;
  expiresAt: number;
}

const EDGE_COMPILE_CACHE = new Map<string, EdgeCacheEntry>();

function makeEdgeCacheKey(
  language: NormalizedLanguage,
  code: string,
  stdin: string
): string {
  const normalizedCode = code.replace(/\r\n/g, "\n");
  return `${language}\u0000${normalizedCode}\u0000${stdin}`;
}

function readEdgeCache(key: string): CompileApiResponse | null {
  const entry = EDGE_COMPILE_CACHE.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    EDGE_COMPILE_CACHE.delete(key);
    return null;
  }
  EDGE_COMPILE_CACHE.delete(key);
  EDGE_COMPILE_CACHE.set(key, entry);
  return { ...entry.response };
}

function writeEdgeCache(key: string, outcome: ProviderExecutionOutcome): void {
  if (
    !outcome.cacheable ||
    !outcome.response.ok ||
    outcome.response.provider !== "live"
  ) {
    return;
  }

  const now = Date.now();
  if (EDGE_COMPILE_CACHE.has(key)) {
    EDGE_COMPILE_CACHE.delete(key);
  } else if (EDGE_COMPILE_CACHE.size >= EDGE_CACHE_MAX_ENTRIES) {
    // Sweep expired entries first; otherwise evict oldest LRU entry
    for (const [k, v] of EDGE_COMPILE_CACHE) {
      if (now > v.expiresAt) {
        EDGE_COMPILE_CACHE.delete(k);
      }
    }
    if (EDGE_COMPILE_CACHE.size >= EDGE_CACHE_MAX_ENTRIES) {
      const oldestKey = EDGE_COMPILE_CACHE.keys().next().value;
      if (oldestKey !== undefined) {
        EDGE_COMPILE_CACHE.delete(oldestKey);
      }
    }
  }

  EDGE_COMPILE_CACHE.set(key, {
    response: { ...outcome.response },
    expiresAt: now + EDGE_CACHE_TTL_MS,
  });
}

interface RoslynDiagnostic {
  line?: number;
  column?: number;
  code?: string;
  message?: string;
  severity?: string;
}

interface RoslynRunnerResponse {
  stdout?: string;
  stderr?: string;
  exitCode?: number;
  diagnostics?: RoslynDiagnostic[];
  durationMs?: number;
  engine?: string;
  timedOut?: boolean;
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

/**
 * Strips noisy remote sandbox temp paths and MSBuild project suffixes from
 * C# (Roslyn / Mono) and C++ (GCC) compiler/runtime diagnostics while keeping
 * exact line/column numbers, error codes, and messages intact.
 */
function cleanCompilerDiagnostics(text: string): string {
  if (!text) return "";
  return (
    stripAnsi(text)
      .replace(/\r\n/g, "\n")
      // Strip trailing MSBuild project path suffix e.g. [/app/example.csproj]
      .replace(/[ \t]+\[(?:\/|[A-Za-z]:\\)[^\]]*\.csproj\]/g, "")
      // C# (Godbolt / Mono / Roslyn): /tmp/.../Program.cs(14,9): -> Line 14, Col 9:
      .replace(
        /(^|\n)[ \t]*(?:[^\s:(\n]+[\\/])?[A-Za-z0-9_.-]+\.cs\((\d+)\s*,\s*(\d+)\)\s*:/g,
        "$1Line $2, Col $3:"
      )
      .replace(
        /(^|\n)[ \t]*(?:[^\s:(\n]+[\\/])?[A-Za-z0-9_.-]+\.cs\((\d+)\)\s*:/g,
        "$1Line $2:"
      )
      // C# runtime stack trace file paths: in /app/example.cs:line 14 -> (Line 14)
      .replace(
        /\bin[ \t]+(?:[^\s:\n]+[\\/])?[A-Za-z0-9_.-]+\.cs:line[ \t]+(\d+)/g,
        "(Line $1)"
      )
      // C++ (GCC): <source>:14:9: or /tmp/.../prog.cc:14:9: -> Line 14, Col 9:
      .replace(
        /(^|\n)[ \t]*(?:<source>|(?:[^\s:\n]+[\\/])?[A-Za-z0-9_.-]+\.(?:cpp|cc|cxx|c\+\+|c|hpp|h)):(\d+):(\d+):/g,
        "$1Line $2, Col $3:"
      )
      .replace(
        /(^|\n)[ \t]*(?:<source>|(?:[^\s:\n]+[\\/])?[A-Za-z0-9_.-]+\.(?:cpp|cc|cxx|c\+\+|c|hpp|h)):(\d+):/g,
        "$1Line $2:"
      )
      // C++ GCC function-context header: <source>: In function ... -> In function ...
      .replace(
        /(^|\n)[ \t]*(?:<source>|(?:[^\s:\n]+[\\/])?[A-Za-z0-9_.-]+\.(?:cpp|cc|cxx|c\+\+|c|hpp|h)):[ \t]+(In[ \t]+(?:function|member function|constructor|destructor)\b)/g,
        "$1$2"
      )
  );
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
  const normalized = raw.replace(/\r\n/g, "\n");
  if (!normalized) return "";
  return normalized.endsWith("\n") ? normalized : `${normalized}\n`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = FETCH_TIMEOUT_MS,
  parentSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const onParentAbort = () => controller.abort();

  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort();
    } else {
      parentSignal.addEventListener("abort", onParentAbort, { once: true });
    }
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
    if (parentSignal) {
      parentSignal.removeEventListener("abort", onParentAbort);
    }
  }
}

/**
 * Fast-path warm in-memory Roslyn microservice (services/csharp-runner).
 * Activated automatically for C# when CSHARP_RUNNER_URL is configured; returns
 * null on timeout/5xx/network failure so callers fall back silently to Godbolt/Wandbox.
 */
async function runViaRoslynRunner(
  baseUrl: string,
  code: string,
  stdin: string,
  apiKey?: string,
  signal?: AbortSignal
): Promise<ProviderExecutionOutcome | null> {
  const start = Date.now();
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const endpoint = `${normalizedBase}/run`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (apiKey) {
    headers["X-Raim-Runner-Key"] = apiKey;
  }

  try {
    const res = await fetchWithTimeout(
      endpoint,
      {
        method: "POST",
        headers,
        body: JSON.stringify({ code, stdin }),
      },
      ROSLYN_TIMEOUT_MS,
      signal
    );

    if (!res.ok) {
      console.warn(`[compile] Roslyn runner (${normalizedBase}) HTTP ${res.status}`);
      return null;
    }

    const data = (await res.json()) as RoslynRunnerResponse;
    const wallMs = Math.max(1, Date.now() - start);
    const runtimeMs =
      typeof data.durationMs === "number" && data.durationMs > 0
        ? Math.round(data.durationMs)
        : wallMs;

    const timedOut = Boolean(data.timedOut);
    const diagnostics = Array.isArray(data.diagnostics) ? data.diagnostics : [];
    const formattedDiagnostics = diagnostics
      .filter((d) => Boolean(d && typeof d.message === "string" && d.message.trim()))
      .map((d) => {
        const line = typeof d.line === "number" && d.line > 0 ? d.line : 1;
        const col = typeof d.column === "number" && d.column > 0 ? d.column : 1;
        const codeTag = d.code ? `${d.code}: ` : "";
        return `Line ${line}, Col ${col}: ${codeTag}${d.message!.trim()}`;
      })
      .join("\n");

    const stdout = stripAnsi(data.stdout ?? "");
    const stderr = cleanCompilerDiagnostics(data.stderr ?? "");
    const exitCode = typeof data.exitCode === "number" ? data.exitCode : 0;
    const hasCompileErrors = formattedDiagnostics.length > 0;
    const ok = !hasCompileErrors && !timedOut && exitCode === 0;

    return {
      response: {
        ok,
        stdout,
        stderr: timedOut ? stderr || "Execution timed out." : stderr,
        compileOutput: hasCompileErrors ? formattedDiagnostics : "",
        exitCode: hasCompileErrors ? exitCode || 1 : exitCode,
        runtimeMs,
        provider: "live",
        engineLabel: "Roslyn Warm .NET",
      },
      cacheable: ok && !timedOut,
    };
  } catch (err) {
    if (!signal?.aborted) {
      console.warn(
        `[compile] Roslyn runner (${normalizedBase}) error:`,
        err instanceof Error ? err.message : String(err)
      );
    }
    return null;
  }
}

/**
 * Primary live sandbox (#1 by measured speed): Compiler Explorer (godbolt.org)
 * Supports GCC 14.2 (C++20) and .NET 10 CoreCLR (C# with `-unsafe` enabled).
 */
async function runViaGodbolt(
  language: NormalizedLanguage,
  code: string,
  stdin: string,
  signal?: AbortSignal
): Promise<ProviderExecutionOutcome | null> {
  const start = Date.now();
  const compilerId = language === "csharp" ? "dotnet100csharpcoreclr" : "g142";
  const engineLabel =
    language === "csharp" ? "Live .NET 10 C#" : "Live GCC 14 C++20";
  const endpoint = `https://godbolt.org/api/compiler/${compilerId}/compile`;

  const options: Record<string, unknown> = {
    userArguments: language === "cpp" ? "-std=c++20" : "-unsafe",
    compilerOptions: { executorRequest: true },
    filters: { execute: true },
    executeParameters: {
      args: [],
      stdin,
    },
  };

  try {
    const res = await fetchWithTimeout(
      endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ source: code, options }),
      },
      FETCH_TIMEOUT_MS,
      signal
    );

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

    const buildTimedOut = Boolean(data.buildResult?.timedOut);
    const execTimedOut = Boolean(data.timedOut);
    const anyTimeout = buildTimedOut || execTimedOut;

    const buildFailed =
      data.didExecute === false ||
      (typeof data.buildResult?.code === "number" &&
        data.buildResult.code !== 0);

    const buildErrors = cleanCompilerDiagnostics(
      [
        joinGodboltLines(data.buildResult?.stderr),
        joinGodboltLines(data.buildResult?.stdout),
      ]
        .filter((s) => s.trim().length > 0)
        .join("\n")
        .trim()
    );

    const stdout = joinGodboltLines(data.stdout);
    const stderr = cleanCompilerDiagnostics(joinGodboltLines(data.stderr));

    if (buildFailed) {
      return {
        response: {
          ok: false,
          stdout: "",
          stderr: buildErrors ? "" : stderr || "Compilation failed.",
          compileOutput: buildErrors || stderr || "Compilation failed.",
          exitCode: data.buildResult?.code ?? (data.code ?? 1),
          runtimeMs,
          provider: "live",
          engineLabel,
        },
        cacheable: false,
      };
    }

    const exitCode = typeof data.code === "number" ? data.code : 0;
    const ok = exitCode === 0 && !execTimedOut;

    return {
      response: {
        ok,
        stdout,
        stderr: execTimedOut ? stderr || "Execution timed out." : stderr,
        compileOutput: "",
        exitCode,
        runtimeMs,
        provider: "live",
        engineLabel,
      },
      cacheable: ok && !anyTimeout,
    };
  } catch (err) {
    if (!signal?.aborted) {
      console.warn(
        `[compile] Godbolt (${compilerId}) error:`,
        err instanceof Error ? err.message : String(err)
      );
    }
    return null;
  }
}

/**
 * Secondary hedged live sandbox (#2 by measured speed): Wandbox (wandbox.org)
 * Uses `mono-6.12.0.199` + `-unsafe` for C# and `gcc-head` (C++20) for C++.
 */
async function runViaWandbox(
  language: NormalizedLanguage,
  code: string,
  stdin: string,
  signal?: AbortSignal
): Promise<ProviderExecutionOutcome | null> {
  const start = Date.now();
  const compiler = language === "csharp" ? "mono-6.12.0.199" : "gcc-head";
  const engineLabel =
    language === "csharp" ? "Live Mono C# (.NET)" : "Live GCC C++20";

  const payload: Record<string, string> = {
    compiler,
    code,
    stdin,
  };
  if (language === "csharp") {
    payload["compiler-option-raw"] = "-unsafe";
  } else {
    payload.options = "warning,gnu++2a";
  }

  try {
    const res = await fetchWithTimeout(
      "https://wandbox.org/api/compile.json",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      },
      FETCH_TIMEOUT_MS,
      signal
    );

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

    const rawCompilerDiag = stripAnsi(
      data.compiler_error ||
        data.compiler_message ||
        data.compiler_output ||
        ""
    ).trim();

    // Guard against internal Wandbox container ulimit faults so they fall over cleanly
    if (
      parsedExit === 153 ||
      /File size limit exceeded\(core dumped\)/i.test(rawCompilerDiag)
    ) {
      console.warn(`[compile] Wandbox (${compiler}) internal sandbox limit`);
      return null;
    }

    const compileClean = cleanCompilerDiagnostics(rawCompilerDiag);
    const stdout = stripAnsi(data.program_output ?? data.program_message ?? "");
    const programErr = cleanCompilerDiagnostics(
      data.program_error ??
        (data.signal ? `Terminated by signal: ${data.signal}` : "")
    );

    const exitCode = Number.isNaN(parsedExit) ? 1 : parsedExit;
    const ok = exitCode === 0 && !data.signal;
    const timedOutBySignal =
      Boolean(data.signal) && /SIGXCPU|SIGKILL|SIGTERM/i.test(data.signal ?? "");

    return {
      response: {
        ok,
        stdout,
        stderr: programErr,
        compileOutput: ok ? "" : compileClean,
        exitCode,
        runtimeMs,
        provider: "live",
        engineLabel,
      },
      cacheable: ok && !timedOutBySignal,
    };
  } catch (err) {
    if (!signal?.aborted) {
      console.warn(
        `[compile] Wandbox (${compiler}) error:`,
        err instanceof Error ? err.message : String(err)
      );
    }
    return null;
  }
}

/**
 * Optional custom live sandbox override via JUDGE0_API_URL / JUDGE0_API_KEY env vars.
 */
async function runViaCustomJudge0(
  baseUrl: string,
  language: NormalizedLanguage,
  code: string,
  stdin: string,
  apiKey?: string,
  signal?: AbortSignal
): Promise<ProviderExecutionOutcome | null> {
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

  const submissionBody: Record<string, unknown> = {
    language_id: languageId,
    source_code: code,
    stdin,
  };
  if (language === "csharp") {
    submissionBody.compiler_options = "-unsafe";
  }

  try {
    const res = await fetchWithTimeout(
      endpoint,
      {
        method: "POST",
        headers,
        body: JSON.stringify(submissionBody),
      },
      FETCH_TIMEOUT_MS,
      signal
    );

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
    const stderr = cleanCompilerDiagnostics(
      [data.stderr, data.message].filter(Boolean).join("\n").trim()
    );
    const compileOutput = cleanCompilerDiagnostics(
      (data.compile_output ?? "").trim()
    );

    // Judge0 status 3 = Accepted; status 5 = Time Limit Exceeded; >= 13 = Internal Error
    if (statusId >= 13) return null;
    const ok = statusId === 3;
    const exitCode = ok ? 0 : statusId || 1;

    return {
      response: {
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
      },
      cacheable: ok,
    };
  } catch (err) {
    if (!signal?.aborted) {
      console.warn(
        `[compile] Judge0 (${normalizedBase}) error:`,
        err instanceof Error ? err.message : String(err)
      );
    }
    return null;
  }
}

/**
 * Hedged execution coordinator:
 * Starts `primaryFn` immediately; if it has not settled within `hedgeDelayMs`
 * (or fails early with `null`), launches `secondaryFn` concurrently and resolves
 * with the first valid non-null outcome, immediately aborting the losing leg.
 */
async function runHedgedProviders(
  primaryFn: (signal: AbortSignal) => Promise<ProviderExecutionOutcome | null>,
  secondaryFn: (signal: AbortSignal) => Promise<ProviderExecutionOutcome | null>,
  requestSignal?: AbortSignal,
  hedgeDelayMs = HEDGE_DELAY_MS
): Promise<ProviderExecutionOutcome | null> {
  const primaryController = new AbortController();
  const secondaryController = new AbortController();

  const onRequestAbort = () => {
    primaryController.abort();
    secondaryController.abort();
  };

  if (requestSignal) {
    if (requestSignal.aborted) {
      onRequestAbort();
      return null;
    }
    requestSignal.addEventListener("abort", onRequestAbort, { once: true });
  }

  try {
    return await new Promise<ProviderExecutionOutcome | null>((resolve) => {
      let settled = false;
      let primaryDone = false;
      let secondaryStarted = false;
      let secondaryDone = false;
      let hedgeTimer: ReturnType<typeof setTimeout> | null = null;

      const finish = (winner: ProviderExecutionOutcome | null) => {
        if (settled) return;
        settled = true;
        if (hedgeTimer !== null) {
          clearTimeout(hedgeTimer);
          hedgeTimer = null;
        }
        primaryController.abort();
        secondaryController.abort();
        resolve(winner);
      };

      const launchSecondary = () => {
        if (settled || secondaryStarted) return;
        secondaryStarted = true;
        if (hedgeTimer !== null) {
          clearTimeout(hedgeTimer);
          hedgeTimer = null;
        }
        secondaryFn(secondaryController.signal)
          .then((res) => {
            secondaryDone = true;
            if (res) {
              finish(res);
            } else if (primaryDone) {
              finish(null);
            }
          })
          .catch(() => {
            secondaryDone = true;
            if (primaryDone) finish(null);
          });
      };

      hedgeTimer = setTimeout(launchSecondary, hedgeDelayMs);

      primaryFn(primaryController.signal)
        .then((res) => {
          primaryDone = true;
          if (res) {
            finish(res);
          } else if (!secondaryStarted) {
            launchSecondary();
          } else if (secondaryDone) {
            finish(null);
          }
        })
        .catch(() => {
          primaryDone = true;
          if (!secondaryStarted) {
            launchSecondary();
          } else if (secondaryDone) {
            finish(null);
          }
        });
    });
  } finally {
    if (requestSignal) {
      requestSignal.removeEventListener("abort", onRequestAbort);
    }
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

  const code = raw.code;
  const codeBytes = new TextEncoder().encode(code).length;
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
  const cacheKey = makeEdgeCacheKey(language, code, stdin);

  // 0. Edge Isolate LRU Cache (protects shared Vercel IPs on exam night)
  const edgeCached = readEdgeCache(cacheKey);
  if (edgeCached) {
    return NextResponse.json(edgeCached);
  }

  const start = Date.now();

  // 1. Primary Warm Roslyn Microservice fast path for C# (when CSHARP_RUNNER_URL is configured)
  const roslynRunnerUrl = process.env.CSHARP_RUNNER_URL?.trim();
  const roslynRunnerKey = process.env.CSHARP_RUNNER_KEY?.trim();
  if (language === "csharp" && roslynRunnerUrl) {
    const roslynOutcome = await runViaRoslynRunner(
      roslynRunnerUrl,
      code,
      stdin,
      roslynRunnerKey,
      request.signal
    );
    if (roslynOutcome) {
      writeEdgeCache(cacheKey, roslynOutcome);
      return NextResponse.json(roslynOutcome.response);
    }
  }

  // 2. Optional custom Judge0 endpoint via environment variables
  const customJudge0Url = process.env.JUDGE0_API_URL?.trim();
  const customJudge0Key = process.env.JUDGE0_API_KEY?.trim();
  if (customJudge0Url) {
    const customOutcome = await runViaCustomJudge0(
      customJudge0Url,
      language,
      code,
      stdin,
      customJudge0Key,
      request.signal
    );
    if (customOutcome) {
      writeEdgeCache(cacheKey, customOutcome);
      return NextResponse.json(customOutcome.response);
    }
  }

  // 2. Hedged Primary + Secondary: Godbolt (#1 speed) hedged at 3000ms by Wandbox (#2 speed)
  const hedgedOutcome = await runHedgedProviders(
    (sig) => runViaGodbolt(language, code, stdin, sig),
    (sig) => runViaWandbox(language, code, stdin, sig),
    request.signal,
    HEDGE_DELAY_MS
  );
  if (hedgedOutcome) {
    writeEdgeCache(cacheKey, hedgedOutcome);
    return NextResponse.json(hedgedOutcome.response);
  }

  // 3. All live providers failed with network/5xx -> graceful offline fallback (never cached)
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

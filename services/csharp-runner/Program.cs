using System.Collections.Immutable;
using System.Diagnostics;
using System.Reflection;
using System.Runtime.Loader;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;

var builder = WebApplication.CreateBuilder(args);

// Honor PORT env var cleanly across Fly.io, Railway, Render, and Docker
var port = Environment.GetEnvironmentVariable("PORT") ?? "8080";
builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
});

var app = builder.Build();

var configuredApiKey = Environment.GetEnvironmentVariable("RUNNER_API_KEY")?.Trim();
var engine = new WarmRoslynEngine();

// Warm up Roslyn JIT + metadata caches once at startup
engine.WarmUp();

app.MapGet("/health", () =>
    Results.Ok(new
    {
        ok = true,
        runtime = ".NET Roslyn Warm",
        engine = "roslyn-warm",
    })
);

app.MapPost("/run", async (HttpRequest httpRequest, RunRequest? payload, CancellationToken ct) =>
{
    if (!string.IsNullOrEmpty(configuredApiKey))
    {
        var providedKey = httpRequest.Headers["X-Raim-Runner-Key"].FirstOrDefault() ?? string.Empty;
        if (!ConstantTimeEquals(providedKey, configuredApiKey))
        {
            return Results.Json(new { error = "Unauthorized runner request." }, statusCode: 401);
        }
    }

    if (payload is null || string.IsNullOrWhiteSpace(payload.Code))
    {
        return Results.BadRequest(new { error = "Code must be a non-empty string." });
    }

    if (Encoding.UTF8.GetByteCount(payload.Code) > 32 * 1024)
    {
        return Results.BadRequest(new { error = "Code exceeds the 32KB runner limit." });
    }

    var stdin = payload.Stdin ?? string.Empty;
    if (Encoding.UTF8.GetByteCount(stdin) > 8 * 1024)
    {
        return Results.BadRequest(new { error = "stdin exceeds the 8KB runner limit." });
    }

    var result = await engine.CompileAndRunAsync(payload.Code, stdin, ct);
    return Results.Ok(result);
});

app.Run();

static bool ConstantTimeEquals(string a, string b)
{
    var aBytes = Encoding.UTF8.GetBytes(a);
    var bBytes = Encoding.UTF8.GetBytes(b);
    return aBytes.Length == bBytes.Length &&
           CryptographicOperations.FixedTimeEquals(aBytes, bBytes);
}

sealed record RunRequest(string Code, string? Stdin);

sealed record RunnerDiagnostic(
    int Line,
    int Column,
    string Code,
    string Message,
    string Severity
);

sealed record RunResponse(
    string Stdout,
    string Stderr,
    int ExitCode,
    IReadOnlyList<RunnerDiagnostic> Diagnostics,
    long DurationMs,
    string Engine,
    bool TimedOut
);

sealed class OutputLimitExceededException : Exception
{
    public OutputLimitExceededException(string message) : base(message) { }
}

sealed class CappedStringWriter : TextWriter
{
    private readonly StringBuilder _sb = new();
    private readonly int _maxChars;

    public CappedStringWriter(int maxChars)
    {
        _maxChars = maxChars;
    }

    public override Encoding Encoding => Encoding.UTF8;

    public override void Write(char value)
    {
        if (_sb.Length + 1 > _maxChars)
            throw new OutputLimitExceededException($"Output exceeded the {_maxChars / 1024}KB safety limit.");
        _sb.Append(value);
    }

    public override void Write(string? value)
    {
        if (string.IsNullOrEmpty(value)) return;
        if (_sb.Length + value.Length > _maxChars)
            throw new OutputLimitExceededException($"Output exceeded the {_maxChars / 1024}KB safety limit.");
        _sb.Append(value);
    }

    public override void Write(char[] buffer, int index, int count)
    {
        if (count <= 0) return;
        if (_sb.Length + count > _maxChars)
            throw new OutputLimitExceededException($"Output exceeded the {_maxChars / 1024}KB safety limit.");
        _sb.Append(buffer, index, count);
    }

    public override string ToString() => _sb.ToString();
}

sealed class CollectibleRunnerContext : AssemblyLoadContext
{
    public CollectibleRunnerContext() : base(isCollectible: true) { }
    protected override Assembly? Load(AssemblyName assemblyName) => null;
}

sealed class WarmRoslynEngine
{
    private const int ExecutionTimeoutMs = 4000;
    private const int MaxOutputChars = 64 * 1024;
    private static readonly CSharpParseOptions ParseOptions =
        CSharpParseOptions.Default.WithLanguageVersion(LanguageVersion.Latest);

    private readonly ImmutableArray<MetadataReference> _references;
    private readonly SemaphoreSlim _consoleGate = new(1, 1);

    private static readonly string[] BlockedNamespacePrefixes =
    {
        "System.IO",
        "System.Net",
        "System.Diagnostics",
        "System.Reflection",
        "System.Runtime.InteropServices",
        "System.Runtime.Loader",
        "System.Security",
        "System.Threading.Tasks.Parallel",
        "Microsoft.Win32",
    };

    private static readonly HashSet<string> BlockedTypeNames = new(StringComparer.Ordinal)
    {
        "Process",
        "ProcessStartInfo",
        "File",
        "Directory",
        "FileInfo",
        "DirectoryInfo",
        "FileStream",
        "StreamWriter",
        "StreamReader",
        "Path",
        "DriveInfo",
        "HttpClient",
        "WebClient",
        "Socket",
        "TcpClient",
        "UdpClient",
        "Dns",
        "Environment",
        "AppDomain",
        "Assembly",
        "AssemblyLoadContext",
        "DllImport",
        "DllImportAttribute",
        "LibraryImport",
        "LibraryImportAttribute",
        "Marshal",
        "NativeLibrary",
        "Thread",
        "ThreadPool",
        "GC",
    };

    public WarmRoslynEngine()
    {
        var tpa = AppContext.GetData("TRUSTED_PLATFORM_ASSEMBLIES") as string ?? string.Empty;
        var refs = ImmutableArray.CreateBuilder<MetadataReference>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var path in tpa.Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries))
        {
            if (seen.Add(path) && File.Exists(path))
            {
                refs.Add(MetadataReference.CreateFromFile(path));
            }
        }

        _references = refs.ToImmutable();
    }

    public void WarmUp()
    {
        try
        {
            _ = CompileAndRunAsync(
                "using System; class _Warmup { static void Main() { unsafe { int x = 1; int* p = &x; Console.Write(*p); } } }",
                string.Empty,
                CancellationToken.None
            ).GetAwaiter().GetResult();
        }
        catch
        {
            // Warmup is best-effort only.
        }
    }

    public async Task<RunResponse> CompileAndRunAsync(string code, string stdin, CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();

        var syntaxTree = CSharpSyntaxTree.ParseText(
            code,
            ParseOptions,
            path: "Program.cs",
            encoding: Encoding.UTF8
        );

        // 1. AST Safety Guard (blocks file/process/network/reflection abuse while allowing unsafe pointers)
        var safetyViolations = InspectSafety(syntaxTree);
        if (safetyViolations.Count > 0)
        {
            sw.Stop();
            return new RunResponse(
                Stdout: string.Empty,
                Stderr: string.Empty,
                ExitCode: 1,
                Diagnostics: safetyViolations,
                DurationMs: Math.Max(1, sw.ElapsedMilliseconds),
                Engine: "roslyn-warm",
                TimedOut: false
            );
        }

        // 2. Warm In-Memory Roslyn Compilation (AllowUnsafe = true for CSE014 Ch. 9 pointers)
        var assemblyName = $"RaimSubmission_{Guid.NewGuid():N}";
        var compilation = CSharpCompilation.Create(
            assemblyName: assemblyName,
            syntaxTrees: new[] { syntaxTree },
            references: _references,
            options: new CSharpCompilationOptions(
                outputKind: OutputKind.ConsoleApplication,
                allowUnsafe: true,
                optimizationLevel: OptimizationLevel.Debug
            )
        );

        using var peStream = new MemoryStream();
        using var pdbStream = new MemoryStream();
        var emitResult = compilation.Emit(peStream, pdbStream, cancellationToken: ct);

        if (!emitResult.Success)
        {
            var diagnostics = emitResult.Diagnostics
                .Where(d => d.Severity == DiagnosticSeverity.Error)
                .Select(d =>
                {
                    var span = d.Location.GetLineSpan();
                    var line = span.IsValid ? span.StartLinePosition.Line + 1 : 1;
                    var col = span.IsValid ? span.StartLinePosition.Character + 1 : 1;
                    return new RunnerDiagnostic(
                        Line: line,
                        Column: col,
                        Code: d.Id,
                        Message: d.GetMessage(),
                        Severity: d.Severity.ToString()
                    );
                })
                .ToList();

            sw.Stop();
            return new RunResponse(
                Stdout: string.Empty,
                Stderr: string.Empty,
                ExitCode: 1,
                Diagnostics: diagnostics,
                DurationMs: Math.Max(1, sw.ElapsedMilliseconds),
                Engine: "roslyn-warm",
                TimedOut: false
            );
        }

        peStream.Position = 0;
        pdbStream.Position = 0;

        // 3. Serialized Console Redirection + Collectible AssemblyLoadContext Execution
        var gateAcquired = await _consoleGate.WaitAsync(TimeSpan.FromSeconds(5), ct);
        if (!gateAcquired)
        {
            sw.Stop();
            return new RunResponse(
                Stdout: string.Empty,
                Stderr: "Runner is busy. Please retry.",
                ExitCode: 1,
                Diagnostics: Array.Empty<RunnerDiagnostic>(),
                DurationMs: Math.Max(1, sw.ElapsedMilliseconds),
                Engine: "roslyn-warm",
                TimedOut: true
            );
        }

        try
        {
            var execResult = await ExecuteAssemblyAsync(peStream, pdbStream, stdin);
            sw.Stop();
            return new RunResponse(
                Stdout: execResult.Stdout,
                Stderr: execResult.Stderr,
                ExitCode: execResult.ExitCode,
                Diagnostics: Array.Empty<RunnerDiagnostic>(),
                DurationMs: Math.Max(1, sw.ElapsedMilliseconds),
                Engine: "roslyn-warm",
                TimedOut: execResult.TimedOut
            );
        }
        finally
        {
            _consoleGate.Release();
        }
    }

    private static List<RunnerDiagnostic> InspectSafety(SyntaxTree tree)
    {
        var violations = new List<RunnerDiagnostic>();
        var root = tree.GetRoot();

        foreach (var usingDir in root.DescendantNodes().OfType<UsingDirectiveSyntax>())
        {
            var name = usingDir.Name?.ToString() ?? string.Empty;
            if (IsBlockedNamespace(name))
            {
                violations.Add(CreateSafetyDiagnostic(
                    usingDir,
                    $"Namespace '{name}' is restricted in the Raim C# sandbox."
                ));
            }
        }

        foreach (var memberAccess in root.DescendantNodes().OfType<MemberAccessExpressionSyntax>())
        {
            var full = memberAccess.ToString();
            var lhs = memberAccess.Expression.ToString();
            if (IsBlockedNamespace(lhs) || BlockedTypeNames.Contains(lhs))
            {
                violations.Add(CreateSafetyDiagnostic(
                    memberAccess,
                    $"API '{full}' is restricted in the Raim C# sandbox."
                ));
            }
        }

        foreach (var qualified in root.DescendantNodes().OfType<QualifiedNameSyntax>())
        {
            var full = qualified.ToString();
            if (IsBlockedNamespace(full))
            {
                violations.Add(CreateSafetyDiagnostic(
                    qualified,
                    $"Namespace or type '{full}' is restricted in the Raim C# sandbox."
                ));
            }
        }

        foreach (var attr in root.DescendantNodes().OfType<AttributeSyntax>())
        {
            var attrName = attr.Name.ToString();
            if (BlockedTypeNames.Contains(attrName) ||
                attrName.EndsWith("DllImport", StringComparison.Ordinal) ||
                attrName.EndsWith("LibraryImport", StringComparison.Ordinal))
            {
                violations.Add(CreateSafetyDiagnostic(
                    attr,
                    $"Attribute '[{attrName}]' is restricted in the Raim C# sandbox."
                ));
            }
        }

        return violations
            .GroupBy(v => (v.Line, v.Column, v.Message))
            .Select(g => g.First())
            .Take(8)
            .ToList();
    }

    private static bool IsBlockedNamespace(string candidate)
    {
        foreach (var prefix in BlockedNamespacePrefixes)
        {
            if (candidate.Equals(prefix, StringComparison.Ordinal) ||
                candidate.StartsWith(prefix + ".", StringComparison.Ordinal))
            {
                return true;
            }
        }
        return false;
    }

    private static RunnerDiagnostic CreateSafetyDiagnostic(SyntaxNode node, string message)
    {
        var span = node.GetLocation().GetLineSpan();
        return new RunnerDiagnostic(
            Line: span.IsValid ? span.StartLinePosition.Line + 1 : 1,
            Column: span.IsValid ? span.StartLinePosition.Character + 1 : 1,
            Code: "RAIM001",
            Message: message,
            Severity: "Error"
        );
    }

    private static async Task<(string Stdout, string Stderr, int ExitCode, bool TimedOut)> ExecuteAssemblyAsync(
        MemoryStream peStream,
        MemoryStream pdbStream,
        string stdin
    )
    {
        var origIn = Console.In;
        var origOut = Console.Out;
        var origErr = Console.Error;

        using var inputReader = new StringReader(stdin);
        using var stdoutWriter = new CappedStringWriter(MaxOutputChars);
        using var stderrWriter = new CappedStringWriter(MaxOutputChars);

        Console.SetIn(inputReader);
        Console.SetOut(stdoutWriter);
        Console.SetError(stderrWriter);

        var alc = new CollectibleRunnerContext();
        try
        {
            var assembly = alc.LoadFromStream(peStream, pdbStream);
            var entryPoint = assembly.EntryPoint;
            if (entryPoint is null)
            {
                return (string.Empty, "CS5001: Program does not contain a static 'Main' method.", 1, false);
            }

            var invokeParams = entryPoint.GetParameters().Length == 0
                ? null
                : new object[] { Array.Empty<string>() };

            var runTask = Task.Run(() =>
            {
                var ret = entryPoint.Invoke(null, invokeParams);
                if (ret is Task<int> intTask)
                {
                    return intTask.GetAwaiter().GetResult();
                }
                if (ret is Task voidTask)
                {
                    voidTask.GetAwaiter().GetResult();
                    return 0;
                }
                if (ret is int code)
                {
                    return code;
                }
                return 0;
            });

            var completed = await Task.WhenAny(runTask, Task.Delay(ExecutionTimeoutMs));
            if (completed != runTask)
            {
                return (
                    stdoutWriter.ToString(),
                    $"Execution timed out after {ExecutionTimeoutMs / 1000}s.",
                    124,
                    true
                );
            }

            try
            {
                var exitCode = await runTask;
                return (stdoutWriter.ToString(), stderrWriter.ToString(), exitCode, false);
            }
            catch (Exception ex)
            {
                var unwrapped = ex is TargetInvocationException tie && tie.InnerException is not null
                    ? tie.InnerException
                    : ex;

                if (unwrapped is OutputLimitExceededException)
                {
                    return (stdoutWriter.ToString(), unwrapped.Message, 1, false);
                }

                var errText = FormatRuntimeException(unwrapped);
                var combinedErr = string.IsNullOrEmpty(stderrWriter.ToString())
                    ? errText
                    : $"{stderrWriter}\n{errText}";

                return (stdoutWriter.ToString(), combinedErr, 1, false);
            }
        }
        finally
        {
            Console.SetIn(origIn);
            Console.SetOut(origOut);
            Console.SetError(origErr);
            alc.Unload();
        }
    }

    private static string FormatRuntimeException(Exception ex)
    {
        var sb = new StringBuilder();
        sb.Append($"Unhandled exception. {ex.GetType().FullName}: {ex.Message}");
        if (!string.IsNullOrWhiteSpace(ex.StackTrace))
        {
            foreach (var rawLine in ex.StackTrace.Split('\n'))
            {
                var line = rawLine.TrimEnd('\r');
                if (line.Contains("Program.cs", StringComparison.OrdinalIgnoreCase))
                {
                    sb.Append('\n').Append(line);
                }
            }
        }
        return sb.ToString();
    }
}

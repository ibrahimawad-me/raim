export type SyntaxTokenType =
  | "comment"
  | "preprocessor"
  | "string"
  | "keyword"
  | "number"
  | "operator"
  | "plain";

export interface SyntaxToken {
  type: SyntaxTokenType;
  value: string;
}

const CPP_CS_KEYWORDS = new Set([
  // C++ & C# core keywords + CSE014 Chapter 1–10 (including Ch. 9 unsafe pointers)
  "abstract",
  "as",
  "auto",
  "base",
  "bool",
  "break",
  "byte",
  "case",
  "catch",
  "char",
  "checked",
  "class",
  "const",
  "constexpr",
  "continue",
  "decimal",
  "default",
  "delegate",
  "delete",
  "do",
  "double",
  "else",
  "enum",
  "event",
  "explicit",
  "extern",
  "false",
  "finally",
  "fixed",
  "float",
  "for",
  "foreach",
  "friend",
  "get",
  "goto",
  "if",
  "implicit",
  "in",
  "inline",
  "int",
  "interface",
  "internal",
  "is",
  "lock",
  "long",
  "nameof",
  "namespace",
  "new",
  "nint",
  "nuint",
  "null",
  "nullptr",
  "object",
  "operator",
  "out",
  "override",
  "params",
  "private",
  "protected",
  "public",
  "readonly",
  "ref",
  "return",
  "sbyte",
  "sealed",
  "set",
  "short",
  "signed",
  "sizeof",
  "stackalloc",
  "static",
  "static_cast",
  "string",
  "struct",
  "switch",
  "template",
  "this",
  "throw",
  "true",
  "try",
  "typedef",
  "typename",
  "typeof",
  "uint",
  "ulong",
  "unchecked",
  "unsafe",
  "unsigned",
  "ushort",
  "using",
  "value",
  "var",
  "virtual",
  "void",
  "volatile",
  "when",
  "while",
  "yield",
  // Common CSE014 .NET BCL entry types
  "Array",
  "Console",
  "Convert",
  "Math",
  "String",
]);

/**
 * Lightweight, zero-dependency C++ / C# syntax tokenizer for Raim's
 * "Obsidian Studio" syntax palette.
 */
export function tokenizeCode(code: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  const len = code.length;
  let i = 0;

  const push = (type: SyntaxTokenType, value: string) => {
    if (!value) return;
    const last = tokens[tokens.length - 1];
    if (last && last.type === type) {
      last.value += value;
    } else {
      tokens.push({ type, value });
    }
  };

  while (i < len) {
    const ch = code[i];
    const next = code[i + 1];

    // Line comment: // ...
    if (ch === "/" && next === "/") {
      const start = i;
      i += 2;
      while (i < len && code[i] !== "\n") i++;
      push("comment", code.slice(start, i));
      continue;
    }

    // Block comment: /* ... */
    if (ch === "/" && next === "*") {
      const start = i;
      i += 2;
      while (i < len && !(code[i] === "*" && code[i + 1] === "/")) i++;
      if (i < len) i += 2;
      push("comment", code.slice(start, i));
      continue;
    }

    // Preprocessor directive (#include, #define, #region, etc.)
    if (ch === "#") {
      const start = i;
      i++;
      while (i < len && /[a-zA-Z0-9_]/.test(code[i])) i++;
      push("preprocessor", code.slice(start, i));
      continue;
    }

    // C# interpolated / verbatim string prefixes: $"...", @"...", $@"...", @$"..."
    if (
      (ch === "$" || ch === "@") &&
      (next === '"' ||
        ((next === "$" || next === "@") &&
          next !== ch &&
          code[i + 2] === '"'))
    ) {
      const start = i;
      const isVerbatim = ch === "@" || next === "@";
      i += next === '"' ? 2 : 3;
      while (i < len) {
        if (isVerbatim && code[i] === '"' && code[i + 1] === '"') {
          i += 2;
          continue;
        }
        if (!isVerbatim && code[i] === "\\" && i + 1 < len) {
          i += 2;
          continue;
        }
        if (code[i] === '"' || (!isVerbatim && code[i] === "\n")) {
          break;
        }
        i++;
      }
      if (i < len && code[i] === '"') i++;
      push("string", code.slice(start, i));
      continue;
    }

    // Standard string or char literal
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const start = i;
      i++;
      while (i < len && code[i] !== quote && code[i] !== "\n") {
        if (code[i] === "\\" && i + 1 < len) i += 2;
        else i++;
      }
      if (i < len && code[i] === quote) i++;
      push("string", code.slice(start, i));
      continue;
    }

    // Angle-bracket header right after #include: <iostream>
    if (ch === "<") {
      const prevNonSpace = (() => {
        for (let k = tokens.length - 1; k >= 0; k--) {
          if (tokens[k].value.trim() !== "") return tokens[k];
        }
        return null;
      })();
      if (
        prevNonSpace &&
        prevNonSpace.type === "preprocessor" &&
        prevNonSpace.value === "#include"
      ) {
        const start = i;
        i++;
        while (i < len && code[i] !== ">" && code[i] !== "\n") i++;
        if (i < len && code[i] === ">") i++;
        push("string", code.slice(start, i));
        continue;
      }
    }

    // Numeric literal (int, float, decimal, hex, binary)
    if (/[0-9]/.test(ch)) {
      const start = i;
      if (ch === "0" && (next === "x" || next === "X")) {
        i += 2;
        while (i < len && /[0-9a-fA-F_]/.test(code[i])) i++;
      } else if (ch === "0" && (next === "b" || next === "B")) {
        i += 2;
        while (i < len && /[01_]/.test(code[i])) i++;
      } else {
        i++;
        while (i < len && /[0-9._]/.test(code[i])) i++;
        while (i < len && /[fFuUlLmMdD]/.test(code[i])) {
          i++;
        }
      }
      push("number", code.slice(start, i));
      continue;
    }

    // Identifier or Keyword
    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      i++;
      while (i < len && /[a-zA-Z0-9_]/.test(code[i])) i++;
      const word = code.slice(start, i);
      push(CPP_CS_KEYWORDS.has(word) ? "keyword" : "plain", word);
      continue;
    }

    // Operators & punctuation
    if (/[+\-*/%=!<>&|^~?:;,.(){}[\]]/.test(ch)) {
      push("operator", ch);
      i++;
      continue;
    }

    // Whitespace / other
    push("plain", ch);
    i++;
  }

  return tokens;
}

export function tokenColorVar(type: SyntaxTokenType): string {
  switch (type) {
    case "keyword":
      return "var(--syn-keyword)";
    case "string":
      return "var(--syn-string)";
    case "number":
      return "var(--syn-number)";
    case "preprocessor":
      return "var(--syn-preproc)";
    case "comment":
      return "var(--syn-comment)";
    case "operator":
      return "var(--syn-operator)";
    default:
      return "var(--syn-ident)";
  }
}

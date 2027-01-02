import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const SUBJECTS_DIR = path.join(ROOT_DIR, "src", "content", "subjects");
const GENERATED_PDFS_PATH = path.join(
  ROOT_DIR,
  "src",
  "content",
  "generated",
  "pdfs.json"
);
const PUBLIC_DIR = path.join(ROOT_DIR, "public");

const require = createRequire(import.meta.url);

const VALID_PDF_CATEGORIES = new Set([
  "lecture",
  "summary",
  "bank",
  "sheet",
  "resource",
]);
const VALID_CODE_LANGUAGES = new Set(["csharp", "cpp", "cs"]);
const VALID_SOURCE_BADGES = new Set([
  "doctor",
  "past-exam",
  "lab-assignment",
  "lecture",
]);

const errors = [];
const warnings = [];

function addError(scope, message) {
  errors.push(`[ERROR] ${scope}: ${message}`);
}

function addWarning(scope, message) {
  warnings.push(`[WARN]  ${scope}: ${message}`);
}

/**
 * Loads a TypeScript data module (such as arabic-101.ts, mgt-101.ts)
 * cleanly in-memory by transpiling with TypeScript and resolving @/* JSON imports.
 */
function loadTsDataModule(absFilePath) {
  const source = fs.readFileSync(absFilePath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      resolveJsonModule: true,
    },
    fileName: absFilePath,
  });

  const moduleExports = {};
  const moduleObj = { exports: moduleExports };

  const customRequire = (specifier) => {
    let resolved = specifier;
    if (specifier.startsWith("@/")) {
      resolved = path.join(ROOT_DIR, "src", specifier.slice(2));
    } else if (specifier.startsWith(".")) {
      resolved = path.resolve(path.dirname(absFilePath), specifier);
    }
    if (fs.existsSync(resolved) && resolved.endsWith(".json")) {
      return JSON.parse(fs.readFileSync(resolved, "utf8"));
    }
    if (fs.existsSync(`${resolved}.json`)) {
      return JSON.parse(fs.readFileSync(`${resolved}.json`, "utf8"));
    }
    if (fs.existsSync(`${resolved}.ts`)) {
      return loadTsDataModule(`${resolved}.ts`);
    }
    return require(resolved);
  };

  const sandbox = {
    exports: moduleExports,
    module: moduleObj,
    require: customRequire,
    __filename: absFilePath,
    __dirname: path.dirname(absFilePath),
  };

  vm.runInNewContext(transpiled.outputText, sandbox, {
    filename: absFilePath,
  });
  return moduleObj.exports;
}

function isNonEmptyString(val) {
  return typeof val === "string" && val.trim().length > 0;
}

function validateOptionalString(val, scope, fieldName) {
  if (val !== undefined && !isNonEmptyString(val)) {
    addError(scope, `\`${fieldName}\` must be a non-empty string when present.`);
  }
}

function validateOptionalStringArray(val, scope, fieldName) {
  if (val === undefined) return;
  if (!Array.isArray(val) || val.length === 0) {
    addError(
      scope,
      `\`${fieldName}\` must be a non-empty string array when present.`
    );
    return;
  }
  val.forEach((item, idx) => {
    if (!isNonEmptyString(item)) {
      addError(
        scope,
        `\`${fieldName}[${idx}]\` must be a non-empty string.`
      );
    }
  });
}

function validateOptionalMasriTable(block, blockRef, blockType) {
  if (block.masriHeaders !== undefined) {
    if (
      !Array.isArray(block.masriHeaders) ||
      block.masriHeaders.length !== block.headers.length
    ) {
      addError(
        blockRef,
        `\`${blockType}.masriHeaders\` must match \`headers\` length (${block.headers.length}) when present.`
      );
    } else {
      block.masriHeaders.forEach((h, idx) => {
        if (!isNonEmptyString(h)) {
          addError(
            blockRef,
            `\`${blockType}.masriHeaders[${idx}]\` must be a non-empty string.`
          );
        }
      });
    }
  }
  if (block.masriRows !== undefined) {
    if (!Array.isArray(block.masriRows) || block.masriRows.length === 0) {
      addError(
        blockRef,
        `\`${blockType}.masriRows\` must be a non-empty 2D array when present.`
      );
    } else {
      const expectedCols = Array.isArray(block.masriHeaders)
        ? block.masriHeaders.length
        : block.headers.length;
      block.masriRows.forEach((row, rIdx) => {
        if (!Array.isArray(row) || row.length !== expectedCols) {
          addError(
            blockRef,
            `\`${blockType}.masriRows[${rIdx}]\` length (${
              Array.isArray(row) ? row.length : "non-array"
            }) must match column count (${expectedCols}).`
          );
        }
      });
    }
  }
}

function validateLocalImageUrl(imageUrl, ref) {
  if (imageUrl === undefined) return;
  if (!isNonEmptyString(imageUrl) || !imageUrl.startsWith("/images/")) {
    addError(
      ref,
      `\`imageUrl\` ("${String(imageUrl)}") must be a relative path starting with "/images/".`
    );
    return;
  }
  const decodedRel = imageUrl
    .split("/")
    .filter(Boolean)
    .map((seg) => decodeURIComponent(seg))
    .join(path.sep);
  const diskPath = path.join(PUBLIC_DIR, decodedRel);
  if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) {
    addError(
      ref,
      `Local image path "${imageUrl}" does not exist on disk at public/${decodedRel}.`
    );
  }
}

function validateWrittenProblems(written, sourceLabel, globalSeenIds) {
  if (!Array.isArray(written)) {
    addError(sourceLabel, `Expected written problems array, got ${typeof written}`);
    return 0;
  }

  let validCount = 0;
  written.forEach((item, idx) => {
    const wRef =
      item && typeof item === "object" && isNonEmptyString(item.id)
        ? `${sourceLabel}#${item.id}`
        : `${sourceLabel}[index=${idx}]`;

    if (!item || typeof item !== "object") {
      addError(wRef, "Written problem entry must be an object.");
      return;
    }
    if (!isNonEmptyString(item.id)) {
      addError(wRef, "Missing or empty written problem `id`.");
    } else {
      const prev = globalSeenIds.get(item.id);
      if (prev) {
        addError(wRef, `Duplicate written problem ID "${item.id}" (already defined in ${prev}).`);
      } else {
        globalSeenIds.set(item.id, sourceLabel);
      }
    }
    if (!isNonEmptyString(item.lectureId)) {
      addError(wRef, "Missing or empty `lectureId`.");
    }
    if (!isNonEmptyString(item.title)) {
      addError(wRef, "Missing or empty `title`.");
    }
    if (!isNonEmptyString(item.prompt)) {
      addError(wRef, "Missing or empty `prompt`.");
    }
    if (!isNonEmptyString(item.sourceRef)) {
      addError(wRef, "Missing or empty `sourceRef`.");
    }
    if (!VALID_SOURCE_BADGES.has(item.sourceBadge)) {
      addError(wRef, `Invalid \`sourceBadge\` "${String(item.sourceBadge)}".`);
    }
    validateOptionalString(item.titleAr, wRef, "titleAr");
    validateOptionalString(item.sourceRefAr, wRef, "sourceRefAr");
    validateOptionalString(item.promptAr, wRef, "promptAr");
    validateOptionalString(item.imageAlt, wRef, "imageAlt");
    validateOptionalString(item.finalAnswer, wRef, "finalAnswer");
    validateOptionalString(item.finalAnswerAr, wRef, "finalAnswerAr");
    validateLocalImageUrl(item.imageUrl, wRef);
    if (!Array.isArray(item.solutionStepsEn) || item.solutionStepsEn.length === 0) {
      addError(wRef, "`solutionStepsEn` must be a non-empty string array.");
    }
    if (!Array.isArray(item.solutionStepsAr) || item.solutionStepsAr.length === 0) {
      addError(wRef, "`solutionStepsAr` must be a non-empty string array.");
    }
    validCount += 1;
  });

  return validCount;
}

function validateQuestionList(questions, sourceLabel, globalSeenIds) {
  if (!Array.isArray(questions)) {
    addError(sourceLabel, `Expected questions array, got ${typeof questions}`);
    return 0;
  }

  let validCount = 0;
  questions.forEach((q, idx) => {
    const qRef =
      q && typeof q === "object" && isNonEmptyString(q.id)
        ? `${sourceLabel}#${q.id}`
        : `${sourceLabel}[index=${idx}]`;

    if (!q || typeof q !== "object") {
      addError(qRef, "Question entry must be an object.");
      return;
    }

    if (!isNonEmptyString(q.id)) {
      addError(qRef, "Missing or empty question `id`.");
    } else {
      const prevSource = globalSeenIds.get(q.id);
      if (prevSource) {
        addError(
          qRef,
          `Duplicate question ID "${q.id}" (already defined in ${prevSource}).`
        );
      } else {
        globalSeenIds.set(q.id, sourceLabel);
      }
    }

    const promptText = q.question ?? q.prompt;
    if (!isNonEmptyString(promptText)) {
      addError(qRef, "Question prompt (`question`) must be a non-empty string.");
    }

    if (!Array.isArray(q.options) || q.options.length < 2) {
      addError(
        qRef,
        `Question \`options\` must be an array with >= 2 choices (got ${
          Array.isArray(q.options) ? q.options.length : typeof q.options
        }).`
      );
      return;
    }

    q.options.forEach((opt, optIdx) => {
      if (!isNonEmptyString(opt)) {
        addError(qRef, `Option at index ${optIdx} must be a non-empty string.`);
      }
    });

    const hasIndex = typeof q.correctIndex === "number";
    const hasText = isNonEmptyString(q.correctAnswerText);

    if (!hasIndex && !hasText) {
      addError(
        qRef,
        "Question must specify `correctIndex` or `correctAnswerText`."
      );
    }

    if (hasIndex) {
      if (
        !Number.isInteger(q.correctIndex) ||
        q.correctIndex < 0 ||
        q.correctIndex >= q.options.length
      ) {
        addError(
          qRef,
          `\`correctIndex\` (${q.correctIndex}) is out of bounds for options length ${q.options.length}.`
        );
      } else if (hasText && q.options[q.correctIndex] !== q.correctAnswerText) {
        addError(
          qRef,
          `\`correctIndex\` (${q.correctIndex} -> "${q.options[q.correctIndex]}") does not match \`correctAnswerText\` ("${q.correctAnswerText}").`
        );
      }
    } else if (hasText) {
      const derivedIdx = q.options.indexOf(q.correctAnswerText);
      if (derivedIdx < 0 || derivedIdx >= q.options.length) {
        addError(
          qRef,
          `\`correctAnswerText\` ("${q.correctAnswerText}") does not match any entry in \`options\`.`
        );
      }
    }

    if (q.sourceBadge !== undefined && !VALID_SOURCE_BADGES.has(q.sourceBadge)) {
      addError(
        qRef,
        `Invalid \`sourceBadge\` "${String(q.sourceBadge)}". Allowed values: doctor | past-exam | lab-assignment | lecture.`
      );
    }

    validateOptionalString(q.explanationAr, qRef, "explanationAr");
    validateOptionalString(q.explanationEn, qRef, "explanationEn");
    validateOptionalString(q.imageAlt, qRef, "imageAlt");
    validateLocalImageUrl(q.imageUrl, qRef);

    if (q.traceTable !== undefined) {
      const tt = q.traceTable;
      if (
        !tt ||
        typeof tt !== "object" ||
        !Array.isArray(tt.headers) ||
        tt.headers.length < 1 ||
        !Array.isArray(tt.rows) ||
        tt.rows.length === 0
      ) {
        addError(
          qRef,
          "`traceTable` requires non-empty `headers` and `rows` arrays when present."
        );
      } else {
        tt.rows.forEach((row, rIdx) => {
          if (!Array.isArray(row) || row.length !== tt.headers.length) {
            addError(
              qRef,
              `\`traceTable.rows[${rIdx}]\` length must match headers length (${tt.headers.length}).`
            );
          }
        });
      }
    }

    if (
      !isNonEmptyString(q.explanation) &&
      !isNonEmptyString(q.explanationAr) &&
      !isNonEmptyString(q.explanationEn)
    ) {
      addWarning(qRef, "Question `explanation` is empty.");
    }

    validCount += 1;
  });

  return validCount;
}

function validateLearnBlock(block, blockRef) {
  if (!block || typeof block !== "object") {
    addError(blockRef, "Learn block must be an object.");
    return;
  }

  switch (block.type) {
    case "bullets":
    case "traps": {
      if (!Array.isArray(block.items) || block.items.length === 0) {
        addError(
          blockRef,
          `\`${block.type}\` block requires a non-empty \`items\` string array.`
        );
      } else {
        block.items.forEach((item, i) => {
          if (!isNonEmptyString(item)) {
            addError(
              blockRef,
              `\`${block.type}.items[${i}]\` must be a non-empty string.`
            );
          }
        });
      }
      validateOptionalString(block.masriTitle, blockRef, `${block.type}.masriTitle`);
      validateOptionalStringArray(block.masriItems, blockRef, `${block.type}.masriItems`);
      break;
    }

    case "compare": {
      if (!Array.isArray(block.headers) || block.headers.length < 2) {
        addError(
          blockRef,
          "`compare` block requires `headers` array with at least 2 columns."
        );
        return;
      }
      if (!Array.isArray(block.rows) || block.rows.length === 0) {
        addError(
          blockRef,
          "`compare` block requires a non-empty `rows` 2D array."
        );
        return;
      }
      block.rows.forEach((row, rIdx) => {
        if (!Array.isArray(row) || row.length !== block.headers.length) {
          addError(
            blockRef,
            `\`compare.rows[${rIdx}]\` length (${
              Array.isArray(row) ? row.length : "non-array"
            }) must match headers length (${block.headers.length}).`
          );
        }
      });
      validateOptionalString(block.masriTitle, blockRef, "compare.masriTitle");
      validateOptionalMasriTable(block, blockRef, "compare");
      break;
    }

    case "code": {
      if (!VALID_CODE_LANGUAGES.has(block.language)) {
        addError(
          blockRef,
          `\`code\` block language must be one of csharp | cpp | cs (got "${block.language}").`
        );
      }
      if (!isNonEmptyString(block.code)) {
        addError(blockRef, "`code` block requires non-empty `code` string.");
      }
      validateOptionalString(block.masriCaption, blockRef, "code.masriCaption");
      break;
    }

    case "formula": {
      if (!isNonEmptyString(block.latex)) {
        addError(blockRef, "`formula` block requires non-empty `latex` string.");
      }
      validateOptionalString(block.masriTitle, blockRef, "formula.masriTitle");
      validateOptionalString(block.masriNote, blockRef, "formula.masriNote");
      if (!Array.isArray(block.symbols)) {
        addError(blockRef, "`formula` block requires `symbols` array.");
      } else {
        block.symbols.forEach((sym, sIdx) => {
          if (
            !sym ||
            typeof sym !== "object" ||
            !isNonEmptyString(sym.symbol) ||
            !isNonEmptyString(sym.meaning)
          ) {
            addError(
              blockRef,
              `\`formula.symbols[${sIdx}]\` requires non-empty \`symbol\` and \`meaning\`.`
            );
          } else {
            validateOptionalString(
              sym.masriMeaning,
              blockRef,
              `formula.symbols[${sIdx}].masriMeaning`
            );
          }
        });
      }
      if (block.workedExample !== undefined) {
        const we = block.workedExample;
        if (
          !we ||
          typeof we !== "object" ||
          !isNonEmptyString(we.given) ||
          !Array.isArray(we.steps) ||
          we.steps.length === 0 ||
          !isNonEmptyString(we.result)
        ) {
          addError(
            blockRef,
            "`formula.workedExample` requires non-empty `given`, `steps[]`, and `result`."
          );
        } else {
          validateOptionalString(
            we.masriGiven,
            blockRef,
            "formula.workedExample.masriGiven"
          );
          validateOptionalStringArray(
            we.masriSteps,
            blockRef,
            "formula.workedExample.masriSteps"
          );
          validateOptionalString(
            we.masriResult,
            blockRef,
            "formula.workedExample.masriResult"
          );
        }
      }
      break;
    }

    case "intuition": {
      if (!isNonEmptyString(block.title)) {
        addError(blockRef, "`intuition` block requires non-empty `title` string.");
      }
      if (!isNonEmptyString(block.body)) {
        addError(blockRef, "`intuition` block requires non-empty `body` string.");
      }
      if (
        block.keyTakeaway !== undefined &&
        !isNonEmptyString(block.keyTakeaway)
      ) {
        addError(
          blockRef,
          "`intuition.keyTakeaway` must be a non-empty string when present."
        );
      }
      validateOptionalString(block.masriTitle, blockRef, "intuition.masriTitle");
      validateOptionalString(block.masriBody, blockRef, "intuition.masriBody");
      validateOptionalString(
        block.masriKeyTakeaway,
        blockRef,
        "intuition.masriKeyTakeaway"
      );
      break;
    }

    case "decisionMatrix": {
      if (!isNonEmptyString(block.title)) {
        addError(
          blockRef,
          "`decisionMatrix` block requires non-empty `title` string."
        );
      }
      if (!Array.isArray(block.headers) || block.headers.length < 2) {
        addError(
          blockRef,
          "`decisionMatrix` block requires `headers` array with at least 2 columns."
        );
        return;
      }
      if (!Array.isArray(block.rows) || block.rows.length === 0) {
        addError(
          blockRef,
          "`decisionMatrix` block requires a non-empty `rows` 2D array."
        );
        return;
      }
      block.rows.forEach((row, rIdx) => {
        if (!Array.isArray(row) || row.length !== block.headers.length) {
          addError(
            blockRef,
            `\`decisionMatrix.rows[${rIdx}]\` length (${
              Array.isArray(row) ? row.length : "non-array"
            }) must match headers length (${block.headers.length}).`
          );
        }
      });
      validateOptionalString(
        block.masriTitle,
        blockRef,
        "decisionMatrix.masriTitle"
      );
      validateOptionalMasriTable(block, blockRef, "decisionMatrix");
      break;
    }

    case "workedExample": {
      if (!isNonEmptyString(block.title)) {
        addError(
          blockRef,
          "`workedExample` block requires non-empty `title` string."
        );
      }
      if (!isNonEmptyString(block.problem)) {
        addError(
          blockRef,
          "`workedExample` block requires non-empty `problem` string."
        );
      }
      if (block.code !== undefined && !isNonEmptyString(block.code)) {
        addError(
          blockRef,
          "`workedExample.code` must be a non-empty string when present."
        );
      }
      if (!Array.isArray(block.steps) || block.steps.length === 0) {
        addError(
          blockRef,
          "`workedExample` block requires a non-empty `steps` string array."
        );
      } else {
        block.steps.forEach((step, sIdx) => {
          if (!isNonEmptyString(step)) {
            addError(
              blockRef,
              `\`workedExample.steps[${sIdx}]\` must be a non-empty string.`
            );
          }
        });
      }
      if (block.traceTable !== undefined) {
        const tt = block.traceTable;
        if (
          !tt ||
          typeof tt !== "object" ||
          !Array.isArray(tt.headers) ||
          tt.headers.length < 1 ||
          !Array.isArray(tt.rows) ||
          tt.rows.length === 0
        ) {
          addError(
            blockRef,
            "`workedExample.traceTable` requires non-empty `headers` and `rows` arrays."
          );
        } else {
          tt.rows.forEach((row, rIdx) => {
            if (!Array.isArray(row) || row.length !== tt.headers.length) {
              addError(
                blockRef,
                `\`workedExample.traceTable.rows[${rIdx}]\` length (${
                  Array.isArray(row) ? row.length : "non-array"
                }) must match headers length (${tt.headers.length}).`
              );
            }
          });
        }
      }
      if (!isNonEmptyString(block.finalAnswer)) {
        addError(
          blockRef,
          "`workedExample` block requires non-empty `finalAnswer` string."
        );
      }
      validateOptionalString(
        block.masriTitle,
        blockRef,
        "workedExample.masriTitle"
      );
      validateOptionalString(
        block.masriProblem,
        blockRef,
        "workedExample.masriProblem"
      );
      validateOptionalStringArray(
        block.masriSteps,
        blockRef,
        "workedExample.masriSteps"
      );
      validateOptionalString(
        block.masriFinalAnswer,
        blockRef,
        "workedExample.masriFinalAnswer"
      );
      break;
    }

    case "selfCheck": {
      if (block.title !== undefined && !isNonEmptyString(block.title)) {
        addError(
          blockRef,
          "`selfCheck.title` must be a non-empty string when present."
        );
      }
      validateOptionalString(
        block.masriTitle,
        blockRef,
        "selfCheck.masriTitle"
      );
      if (!Array.isArray(block.items) || block.items.length === 0) {
        addError(
          blockRef,
          "`selfCheck` block requires a non-empty `items` array."
        );
      } else {
        block.items.forEach((item, iIdx) => {
          if (
            !item ||
            typeof item !== "object" ||
            !isNonEmptyString(item.question) ||
            !isNonEmptyString(item.answer)
          ) {
            addError(
              blockRef,
              `\`selfCheck.items[${iIdx}]\` requires non-empty \`question\` and \`answer\`.`
            );
          } else {
            if (item.code !== undefined && !isNonEmptyString(item.code)) {
              addError(
                blockRef,
                `\`selfCheck.items[${iIdx}].code\` must be a non-empty string when present.`
              );
            }
            if (
              item.explanation !== undefined &&
              !isNonEmptyString(item.explanation)
            ) {
              addError(
                blockRef,
                `\`selfCheck.items[${iIdx}].explanation\` must be a non-empty string when present.`
              );
            }
            validateOptionalString(
              item.masriQuestion,
              blockRef,
              `selfCheck.items[${iIdx}].masriQuestion`
            );
            validateOptionalString(
              item.masriAnswer,
              blockRef,
              `selfCheck.items[${iIdx}].masriAnswer`
            );
            validateOptionalString(
              item.masriExplanation,
              blockRef,
              `selfCheck.items[${iIdx}].masriExplanation`
            );
          }
        });
      }
      break;
    }

    default:
      addError(
        blockRef,
        `Unknown Learn block type "${String(block.type)}". Expected bullets | compare | code | formula | traps | intuition | decisionMatrix | workedExample | selfCheck.`
      );
  }
}

function validateLectures(lectures, sourceLabel) {
  if (!Array.isArray(lectures)) {
    addError(sourceLabel, `Expected lectures array, got ${typeof lectures}`);
    return { lectureCount: 0, blockCount: 0 };
  }

  let blockCount = 0;
  lectures.forEach((lec, lIdx) => {
    const lRef =
      lec && isNonEmptyString(lec.id)
        ? `${sourceLabel}#${lec.id}`
        : `${sourceLabel}[lecture=${lIdx}]`;

    if (!lec || typeof lec !== "object") {
      addError(lRef, "Lecture must be an object.");
      return;
    }
    if (!isNonEmptyString(lec.id) || !isNonEmptyString(lec.title)) {
      addError(lRef, "Lecture requires non-empty `id` and `title`.");
    }
    if (
      lec.estimatedMinutes !== undefined &&
      (typeof lec.estimatedMinutes !== "number" ||
        !Number.isFinite(lec.estimatedMinutes) ||
        lec.estimatedMinutes <= 0)
    ) {
      addError(
        lRef,
        "`estimatedMinutes` must be a positive number when present."
      );
    }
    if (
      lec.relatedDeck !== undefined &&
      !isNonEmptyString(lec.relatedDeck)
    ) {
      addError(lRef, "`relatedDeck` must be a non-empty string when present.");
    }
    validateOptionalString(lec.masriTitle, lRef, "masriTitle");
    validateOptionalString(lec.masriSummary, lRef, "masriSummary");
    validateOptionalStringArray(lec.masriBody, lRef, "masriBody");
    validateOptionalStringArray(lec.examTraps, lRef, "examTraps");
    if (!Array.isArray(lec.sections)) {
      addError(lRef, "Lecture requires `sections` array.");
      return;
    }

    lec.sections.forEach((sec, sIdx) => {
      const sRef =
        sec && isNonEmptyString(sec.id)
          ? `${lRef}/${sec.id}`
          : `${lRef}[section=${sIdx}]`;

      if (!sec || typeof sec !== "object") {
        addError(sRef, "Lesson section must be an object.");
        return;
      }
      if (!isNonEmptyString(sec.id) || !isNonEmptyString(sec.title)) {
        addError(sRef, "Lesson section requires non-empty `id` and `title`.");
      }
      const hasBlocks = Array.isArray(sec.blocks) && sec.blocks.length > 0;
      if (!isNonEmptyString(sec.content) && !hasBlocks) {
        addError(
          sRef,
          "Lesson section must have non-empty `content` or at least one `blocks` item."
        );
      }
      validateOptionalString(sec.masriTitle, sRef, "masriTitle");
      validateOptionalString(sec.masriGuidingQuestion, sRef, "masriGuidingQuestion");
      validateOptionalString(sec.masriContent, sRef, "masriContent");
      validateOptionalStringArray(sec.masriBody, sRef, "masriBody");
      validateOptionalString(sec.masriExamNote, sRef, "masriExamNote");
      validateOptionalString(sec.masriRememberBox, sRef, "masriRememberBox");
      validateOptionalStringArray(sec.masriQuickSummary, sRef, "masriQuickSummary");
      if (sec.codeSnippet && typeof sec.codeSnippet === "object") {
        validateOptionalString(
          sec.codeSnippet.masriCaption,
          sRef,
          "codeSnippet.masriCaption"
        );
      }
      if (Array.isArray(sec.blocks)) {
        sec.blocks.forEach((block, bIdx) => {
          blockCount += 1;
          validateLearnBlock(block, `${sRef}/blocks[${bIdx}]`);
        });
      }
    });
  });

  return { lectureCount: lectures.length, blockCount };
}

function validateExamNightJson(sheet, sourceLabel) {
  if (sheet === null || sheet === undefined) return;
  if (typeof sheet !== "object" || Array.isArray(sheet)) {
    addError(sourceLabel, "Exam night JSON must be an object.");
    return;
  }
  for (const key of ["keyNumbers", "distinctions", "keyFormulasOrProofs"]) {
    if (sheet[key] !== undefined && !Array.isArray(sheet[key])) {
      addError(sourceLabel, `\`${key}\` must be an array when present.`);
    }
  }
  if (Array.isArray(sheet.keyNumbers)) {
    sheet.keyNumbers.forEach((item, idx) => {
      if (!item || typeof item !== "object") return;
      const ref = `${sourceLabel}.keyNumbers[${idx}]`;
      validateOptionalString(item.labelAr, ref, "labelAr");
      validateOptionalString(item.valueAr, ref, "valueAr");
      validateOptionalString(item.noteAr, ref, "noteAr");
    });
  }
  if (Array.isArray(sheet.distinctions)) {
    sheet.distinctions.forEach((item, idx) => {
      if (!item || typeof item !== "object") return;
      const ref = `${sourceLabel}.distinctions[${idx}]`;
      validateOptionalString(item.leftLabelAr, ref, "leftLabelAr");
      validateOptionalString(item.rightLabelAr, ref, "rightLabelAr");
      validateOptionalString(item.leftDetailAr, ref, "leftDetailAr");
      validateOptionalString(item.rightDetailAr, ref, "rightDetailAr");
      validateOptionalString(item.examTrapAr, ref, "examTrapAr");
    });
  }
  if (Array.isArray(sheet.keyFormulasOrProofs)) {
    sheet.keyFormulasOrProofs.forEach((item, idx) => {
      if (!item || typeof item !== "object") return;
      const ref = `${sourceLabel}.keyFormulasOrProofs[${idx}]`;
      validateOptionalString(item.titleAr, ref, "titleAr");
      validateOptionalString(item.noteAr, ref, "noteAr");
    });
  }
}

function validateGeneratedPdfs() {
  if (!fs.existsSync(GENERATED_PDFS_PATH)) {
    addError(
      "src/content/generated/pdfs.json",
      "File does not exist. Run `npm run sync:pdfs` first."
    );
    return 0;
  }

  const parsed = JSON.parse(fs.readFileSync(GENERATED_PDFS_PATH, "utf8"));
  if (!Array.isArray(parsed)) {
    addError("src/content/generated/pdfs.json", "Root value must be an array.");
    return 0;
  }

  parsed.forEach((pdf, idx) => {
    const pRef = `pdfs.json[${pdf?.id ?? idx}]`;
    if (!pdf || typeof pdf !== "object") {
      addError(pRef, "PDF entry must be an object.");
      return;
    }
    if (
      !isNonEmptyString(pdf.id) ||
      !isNonEmptyString(pdf.subjectId) ||
      !isNonEmptyString(pdf.title) ||
      !isNonEmptyString(pdf.url)
    ) {
      addError(pRef, "PDF entry requires non-empty id, subjectId, title, and url.");
      return;
    }
    if (!VALID_PDF_CATEGORIES.has(pdf.category)) {
      addError(pRef, `Invalid PDF category "${pdf.category}".`);
    }

    if (!pdf.isExternal && pdf.url.startsWith("/")) {
      const decodedRel = pdf.url
        .split("/")
        .filter(Boolean)
        .map((seg) => decodeURIComponent(seg))
        .join(path.sep);
      const diskPath = path.join(PUBLIC_DIR, decodedRel);
      if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) {
        addError(
          pRef,
          `Local PDF path "${pdf.url}" does not exist on disk at public/${decodedRel}.`
        );
      }
    }
  });

  return parsed.length;
}

function main() {
  const globalSeenQuestionIds = new Map();
  const globalSeenWrittenIds = new Map();
  let totalQuestions = 0;
  let totalWritten = 0;
  let totalLectures = 0;
  let totalBlocks = 0;

  // 1. Validate Base TS Subject Bundles (LAN011, MGT101)
  const baseTsModules = [
    { file: "arabic-101.ts", exportName: "ARABIC_101_RAW" },
    { file: "mgt-101.ts", exportName: "MGT_101_RAW" },
  ];

  for (const mod of baseTsModules) {
    const absPath = path.join(SUBJECTS_DIR, mod.file);
    const relLabel = `src/content/subjects/${mod.file}`;
    const loaded = loadTsDataModule(absPath);
    const raw = loaded[mod.exportName];
    if (!raw || typeof raw !== "object") {
      addError(relLabel, `Missing expected export ${mod.exportName}`);
      continue;
    }
    totalQuestions += validateQuestionList(
      raw.questions ?? [],
      relLabel,
      globalSeenQuestionIds
    );
    const lecStats = validateLectures(raw.lectures ?? [], relLabel);
    totalLectures += lecStats.lectureCount;
    totalBlocks += lecStats.blockCount;
    validateExamNightJson(raw.examNightSheet, relLabel);
  }

  // 2. Validate All Modular Per-Subject JSON Folders under src/content/subjects/<subjectId>/
  const subjectFolders = fs
    .readdirSync(SUBJECTS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("."))
    .map((d) => d.name)
    .sort();

  for (const folder of subjectFolders) {
    const folderAbs = path.join(SUBJECTS_DIR, folder);
    const qFile = path.join(folderAbs, "questions.json");
    const lFile = path.join(folderAbs, "learn.json");
    const eFile = path.join(folderAbs, "exam-night.json");
    const wFile = path.join(folderAbs, "written.json");

    if (fs.existsSync(qFile)) {
      const rel = `src/content/subjects/${folder}/questions.json`;
      try {
        const qJson = JSON.parse(fs.readFileSync(qFile, "utf8"));
        totalQuestions += validateQuestionList(
          qJson,
          rel,
          globalSeenQuestionIds
        );
      } catch (err) {
        addError(rel, `Invalid JSON: ${err.message}`);
      }
    }

    if (fs.existsSync(lFile)) {
      const rel = `src/content/subjects/${folder}/learn.json`;
      try {
        const lJson = JSON.parse(fs.readFileSync(lFile, "utf8"));
        const stats = validateLectures(lJson, rel);
        totalLectures += stats.lectureCount;
        totalBlocks += stats.blockCount;
      } catch (err) {
        addError(rel, `Invalid JSON: ${err.message}`);
      }
    }

    if (fs.existsSync(eFile)) {
      const rel = `src/content/subjects/${folder}/exam-night.json`;
      try {
        const eJson = JSON.parse(fs.readFileSync(eFile, "utf8"));
        validateExamNightJson(eJson, rel);
      } catch (err) {
        addError(rel, `Invalid JSON: ${err.message}`);
      }
    }

    if (fs.existsSync(wFile)) {
      const rel = `src/content/subjects/${folder}/written.json`;
      try {
        const wJson = JSON.parse(fs.readFileSync(wFile, "utf8"));
        totalWritten += validateWrittenProblems(
          wJson,
          rel,
          globalSeenWrittenIds
        );
      } catch (err) {
        addError(rel, `Invalid JSON: ${err.message}`);
      }
    }
  }

  // 3. Validate Generated PDFs Index
  const pdfCount = validateGeneratedPdfs();

  for (const w of warnings) {
    console.warn(w);
  }

  if (errors.length > 0) {
    for (const e of errors) {
      console.error(e);
    }
    console.error(
      `\n[validate:content] FAILED with ${errors.length} error(s) and ${warnings.length} warning(s).`
    );
    process.exit(1);
  }

  console.log(
    `[validate:content] OK — ${subjectFolders.length} modular subject folders, ${totalLectures} lectures, ${totalBlocks} modular Learn blocks, ${totalQuestions} unique verified questions, ${totalWritten} written problems, ${pdfCount} synced PDFs (${warnings.length} warnings, 0 errors).`
  );
}

main();

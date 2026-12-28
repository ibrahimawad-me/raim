import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const PDFS_ROOT = path.join(ROOT_DIR, "public", "pdfs");
const EXTERNAL_LINKS_PATH = path.join(PDFS_ROOT, "external-links.json");
const OUTPUT_DIR = path.join(ROOT_DIR, "src", "content", "generated");
const OUTPUT_PATH = path.join(OUTPUT_DIR, "pdfs.json");

const CATEGORY_ORDER = {
  lecture: 0,
  summary: 1,
  bank: 2,
  sheet: 3,
  resource: 4,
};

const VALID_CATEGORIES = new Set(Object.keys(CATEGORY_ORDER));
const ARABIC_RE = /[\u0600-\u06FF]/;

const PREFIX_RULES = [
  {
    regex: /^lec[-_\s]*(.*)$/i,
    category: "lecture",
    enLabel: "Lecture",
    arLabel: "محاضرة",
  },
  {
    regex: /^sum[-_\s]*(.*)$/i,
    category: "summary",
    enLabel: "Summary",
    arLabel: "ملخص",
  },
  {
    regex: /^bank[-_\s]*(.*)$/i,
    category: "bank",
    enLabel: "Test Bank",
    arLabel: "بنك أسئلة",
  },
  {
    regex: /^sheet[-_\s]*(.*)$/i,
    category: "sheet",
    enLabel: "Sheet",
    arLabel: "شيت",
  },
  {
    regex: /^lab[-_\s]*(.*)$/i,
    category: "sheet",
    enLabel: "Lab",
    arLabel: "معمل",
  },
];

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "1 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function cleanWords(raw) {
  return raw
    .normalize("NFC")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseFilename(filename) {
  const base = filename.replace(/\.pdf$/i, "").trim();

  for (const rule of PREFIX_RULES) {
    const match = rule.regex.exec(base);
    if (!match) continue;

    const restRaw = match[1] ?? "";
    const numMatch = /^(\d+(?:[-–]\d+)?)(?:[-_\s]+(.*))?$/.exec(restRaw.trim());
    const numberToken = numMatch ? numMatch[1] : null;
    const tailText = cleanWords(numMatch ? numMatch[2] ?? "" : restRaw);
    const hasArabic = ARABIC_RE.test(tailText);
    const prefixLabel = hasArabic ? rule.arLabel : rule.enLabel;

    let title;
    if (numberToken && tailText) {
      title = `${prefixLabel} ${numberToken} — ${tailText}`;
    } else if (numberToken) {
      title = `${prefixLabel} ${numberToken}`;
    } else if (tailText) {
      title = `${prefixLabel} — ${tailText}`;
    } else {
      title = prefixLabel;
    }

    return {
      category: rule.category,
      title,
    };
  }

  return {
    category: "resource",
    title: cleanWords(base) || base,
  };
}

function encodeUrlSegment(segment) {
  return encodeURIComponent(segment);
}

function scanLocalPdfs() {
  const items = [];
  if (!fs.existsSync(PDFS_ROOT)) {
    return items;
  }

  const subjectDirs = fs
    .readdirSync(PDFS_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  for (const subjectId of subjectDirs) {
    const folderPath = path.join(PDFS_ROOT, subjectId);
    const files = fs
      .readdirSync(folderPath, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isFile() &&
          !entry.name.startsWith(".") &&
          /\.pdf$/i.test(entry.name)
      )
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    for (const fileName of files) {
      const fullPath = path.join(folderPath, fileName);
      const stat = fs.statSync(fullPath);
      const { category, title } = parseFilename(fileName);
      const slug = fileName
        .replace(/\.pdf$/i, "")
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
        .replace(/^-+|-+$/g, "");

      items.push({
        id: `${subjectId}-pdf-${slug || "doc"}`,
        subjectId,
        title,
        category,
        url: `/pdfs/${encodeUrlSegment(subjectId)}/${encodeUrlSegment(fileName)}`,
        fileName,
        sizeLabel: formatBytes(stat.size),
        isExternal: false,
      });
    }
  }

  return items;
}

function loadExternalLinks() {
  if (!fs.existsSync(EXTERNAL_LINKS_PATH)) {
    return [];
  }

  const raw = fs.readFileSync(EXTERNAL_LINKS_PATH, "utf8").trim();
  if (!raw) return [];

  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(
      `public/pdfs/external-links.json must be a JSON array, got ${typeof parsed}`
    );
  }

  return parsed.map((entry, idx) => {
    if (!entry || typeof entry !== "object") {
      throw new Error(`Invalid entry at index ${idx} in external-links.json`);
    }
    const subjectId = String(entry.subjectId ?? "").trim();
    const title = String(entry.title ?? "").trim();
    const titleAr =
      typeof entry.titleAr === "string" && entry.titleAr.trim()
        ? entry.titleAr.trim()
        : undefined;
    const rawCat = String(entry.category ?? "resource")
      .trim()
      .toLowerCase();
    const category = VALID_CATEGORIES.has(rawCat) ? rawCat : "resource";
    const url = String(entry.url ?? "").trim();
    const sizeLabel =
      typeof entry.sizeLabel === "string" && entry.sizeLabel.trim()
        ? entry.sizeLabel.trim()
        : undefined;

    if (!subjectId || !title || !url) {
      throw new Error(
        `External PDF link at index ${idx} requires subjectId, title, and url.`
      );
    }

    const isExternal = /^https?:\/\//i.test(url);
    const idSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const record = {
      id:
        typeof entry.id === "string" && entry.id.trim()
          ? entry.id.trim()
          : `${subjectId}-ext-${idx + 1}-${idSlug || "link"}`,
      subjectId,
      title,
      ...(titleAr ? { titleAr } : {}),
      category,
      url,
      ...(sizeLabel ? { sizeLabel } : {}),
      isExternal,
    };

    return record;
  });
}

function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const localItems = scanLocalPdfs();
  const externalItems = loadExternalLinks();

  const merged = [...localItems, ...externalItems].sort((a, b) => {
    if (a.subjectId !== b.subjectId) {
      return a.subjectId.localeCompare(b.subjectId);
    }
    const catDiff =
      (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99);
    if (catDiff !== 0) return catDiff;
    return a.title.localeCompare(b.title, undefined, { numeric: true });
  });

  const nextJson = `${JSON.stringify(merged, null, 2)}\n`;
  const prevJson = fs.existsSync(OUTPUT_PATH)
    ? fs.readFileSync(OUTPUT_PATH, "utf8")
    : null;

  if (prevJson !== nextJson) {
    fs.writeFileSync(OUTPUT_PATH, nextJson, "utf8");
  }

  console.log(
    `[sync:pdfs] Synced ${merged.length} PDF entries (${localItems.length} local, ${externalItems.length} external) -> src/content/generated/pdfs.json`
  );
}

main();

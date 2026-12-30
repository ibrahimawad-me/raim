import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LEGACY_SUBJECT_ID_MAP, resolveSubjectId } from "@/content/aliases";
import { getSubjectContent } from "@/content/subjects";
import { SubjectWorkspaceClient } from "@/components/workspace/SubjectWorkspaceClient";

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function firstParam(
  params: SearchParamsRecord,
  ...keys: string[]
): string | undefined {
  for (const key of keys) {
    const val = params[key];
    if (typeof val === "string" && val.trim()) return val.trim();
    if (Array.isArray(val) && val[0]?.trim()) return val[0].trim();
  }
  return undefined;
}

function cleanSnippet(raw: string, maxLen: number): string {
  const cleaned = raw.replace(/`/g, "").replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

function stripLeadingUnitPrefix(title: string): string {
  return title
    .replace(/^(?:Lecture|Unit|Module|Chapter)\s+\d+\s*[·:\-—]\s*/i, "")
    .trim();
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ subjectId: string }>;
  searchParams: Promise<SearchParamsRecord>;
}): Promise<Metadata> {
  const { subjectId } = await params;
  const resolvedSearch = await searchParams;
  const canonicalId = resolveSubjectId(subjectId);
  const bundle = getSubjectContent(canonicalId);

  if (!bundle) {
    return {
      title: "Subject Not Found — Raim",
      description:
        "Structured lecture notes, verified exam banks, and live code sandbox.",
    };
  }

  const { subject, lectures, questions } = bundle;
  const qParam = firstParam(resolvedSearch, "q", "question");
  const unitParam = firstParam(resolvedSearch, "unit", "lesson");

  // 1. Shared Question Deep-Link Metadata
  if (qParam) {
    const qIdx = questions.findIndex(
      (q) => q.id.toLowerCase() === qParam.toLowerCase()
    );
    if (qIdx >= 0) {
      const matchedQ = questions[qIdx];
      const qNum = qIdx + 1;
      const lec = lectures.find((l) => l.id === matchedQ.lectureId);
      const title = `${subject.code} · Q${qNum} — Raim`;
      const description = cleanSnippet(matchedQ.question, 145);

      const ogParams = new URLSearchParams({
        kind: "question",
        code: subject.code,
        badge: `Q${qNum}`,
        title: cleanSnippet(matchedQ.question, 125),
        subtitle: lec
          ? `${lec.title} · ${matchedQ.type === "mcq" ? "Multiple Choice" : "True / False"}`
          : subject.title,
        meta: `${subject.code} · ${subject.title}`,
      });
      const ogImageUrl = `/api/og?${ogParams.toString()}`;

      return {
        title,
        description,
        openGraph: {
          type: "website",
          siteName: "Raim",
          title,
          description,
          images: [{ url: ogImageUrl, width: 1200, height: 630, alt: title }],
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
          images: [ogImageUrl],
        },
      };
    }
  }

  // 2. Shared Lesson / Unit Deep-Link Metadata
  if (unitParam) {
    const lowered = unitParam.toLowerCase();
    let matchedLecture = lectures.find(
      (l) =>
        l.id.toLowerCase() === lowered ||
        String(l.number) === lowered ||
        l.sections.some((s) => s.id.toLowerCase() === lowered)
    );
    const matchedSection = matchedLecture?.sections.find(
      (s) => s.id.toLowerCase() === lowered
    );

    if (!matchedLecture) {
      matchedLecture = lectures.find((l) =>
        l.title.toLowerCase().includes(lowered)
      );
    }

    if (matchedLecture) {
      const cleanUnitTitle =
        stripLeadingUnitPrefix(matchedLecture.title) || matchedLecture.title;
      const title = `${subject.code} · Unit ${matchedLecture.number}: ${cleanUnitTitle} — Raim`;
      const rawDesc =
        matchedSection?.guidingQuestion ||
        matchedLecture.summary ||
        subject.description;
      const description = cleanSnippet(rawDesc, 155);

      const ogParams = new URLSearchParams({
        kind: "lesson",
        code: subject.code,
        badge: `UNIT ${String(matchedLecture.number).padStart(2, "0")}`,
        title: cleanSnippet(cleanUnitTitle, 115),
        subtitle: cleanSnippet(rawDesc, 150),
        meta: `${subject.code} · ${subject.title}`,
      });
      const ogImageUrl = `/api/og?${ogParams.toString()}`;

      return {
        title,
        description,
        openGraph: {
          type: "website",
          siteName: "Raim",
          title,
          description,
          images: [{ url: ogImageUrl, width: 1200, height: 630, alt: title }],
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
          images: [ogImageUrl],
        },
      };
    }
  }

  // 3. Subject Root Metadata
  const title = `${subject.code} · ${subject.title} — Raim`;
  const countsPrefix =
    subject.questionCount > 0 || subject.lectureCount > 0
      ? `${subject.questionCount} verified questions · ${subject.lectureCount} units — `
      : "";
  const description = cleanSnippet(`${countsPrefix}${subject.description}`, 160);

  const ogParams = new URLSearchParams({
    kind: "subject",
    code: subject.code,
    badge:
      subject.questionCount > 0
        ? `${subject.questionCount} QS · ${subject.lectureCount} UNITS`
        : "WORKSPACE",
    title: cleanSnippet(subject.title, 110),
    subtitle: cleanSnippet(subject.description, 150),
    meta: `Level ${subject.level} · Semester ${subject.semester} · ${subject.verificationBadge}`,
  });
  const ogImageUrl = `/api/og?${ogParams.toString()}`;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "Raim",
      title,
      description,
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function SubjectWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ subjectId: string }>;
  searchParams: Promise<SearchParamsRecord>;
}) {
  const { subjectId } = await params;
  const canonicalId = LEGACY_SUBJECT_ID_MAP[subjectId];

  if (canonicalId) {
    const resolvedSearch = await searchParams;
    const qs = new URLSearchParams();
    for (const [key, val] of Object.entries(resolvedSearch)) {
      if (typeof val === "string") {
        qs.set(key, val);
      } else if (Array.isArray(val)) {
        for (const item of val) {
          qs.append(key, item);
        }
      }
    }
    const queryStr = qs.toString();
    redirect(
      queryStr
        ? `/subjects/${canonicalId}?${queryStr}`
        : `/subjects/${canonicalId}`
    );
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
          <div className="surface-card h-44 rounded-2xl" />
        </div>
      }
    >
      <SubjectWorkspaceClient subjectId={subjectId} />
    </Suspense>
  );
}

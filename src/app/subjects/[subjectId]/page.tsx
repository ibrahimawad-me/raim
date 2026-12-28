import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { LEGACY_SUBJECT_ID_MAP } from "@/content/aliases";
import { SubjectWorkspaceClient } from "@/components/workspace/SubjectWorkspaceClient";

export default async function SubjectWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ subjectId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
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

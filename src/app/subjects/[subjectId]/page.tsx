import React, { Suspense } from "react";
import { SubjectWorkspaceClient } from "@/components/workspace/SubjectWorkspaceClient";

export default async function SubjectWorkspacePage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const { subjectId } = await params;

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

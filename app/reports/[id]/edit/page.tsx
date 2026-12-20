import Link from "next/link";
import EditReport from "@/app/components/reports/EditReport";
import { Suspense } from "react";
import { AuthSession } from "@/lib/local-types";
import { getSessionPromise } from "@/lib/check-user-auth";
import { getFullReport } from "@/app/reports/[id]/actions";


export default async function Page({ params }: { params: { id: string } }) {
  const { id } = await params;

  const sessionPromise: Promise<AuthSession | null> = getSessionPromise();
  const reportActionPromise = getFullReport(id);

  return (
    <div className="px-4 py-4 sm:px-8">
      <h1 className="text-2xl font-bold text-center">
        Edit Report {id}
      </h1>
      <Link
        href="/reports"
        className="text-link hover:underline"
      >
        &larr; Back to reports
      </Link>
      <Suspense fallback={<div>Loading...</div>}>
        <EditReport
          reportActionPromise={reportActionPromise}
          sessionPromise={sessionPromise}
        />
      </Suspense>
    </div>
  );
}

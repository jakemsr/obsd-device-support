import { Suspense } from "react";
import Link from "next/link";
import ReportDisplay from "@/app/components/reports/ReportDisplay";
import { getSessionPromise } from "@/lib/check-user-auth";


export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {

  const { id } = await params;
  const sessionPromise = getSessionPromise();

  return (
    <div className="px-4 py-4 sm:px-8">
      <div>
        <h1 className="text-2xl font-bold text-center mb-4">
          Report ID {id}
        </h1>
      </div>
      <div className="mb-4">
        <Link
          href="/reports"
          className="text-link hover:underline"
        >
          &larr; Back to reports
        </Link>
      </div>

      <Suspense fallback={<div>Loading report...</div>}>
        <ReportDisplay id={id} sessionPromise={sessionPromise} />
      </Suspense>

    </div>
  );
}

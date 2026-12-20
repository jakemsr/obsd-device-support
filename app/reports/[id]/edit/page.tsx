import Link from "next/link";
import EditReport from "@/app/components/reports/EditReport";
import { Suspense } from "react";
import { getSessionPromise } from "@/lib/check-user-auth";
import { getFullReport } from "@/app/reports/[id]/actions";
import { report_status } from "@/app/generated/prisma/enums";


export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const sessionPromise = getSessionPromise();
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
        <ReportEditor
          reportActionPromise={reportActionPromise}
          sessionPromise={sessionPromise}
        />
      </Suspense>
    </div>
  );
}

interface ReportEditorProps {
  reportActionPromise: ReturnType<typeof getFullReport>;
  sessionPromise: ReturnType<typeof getSessionPromise>;
}

async function ReportEditor({ reportActionPromise, sessionPromise }: ReportEditorProps) {
  const [reportResult, session] = await Promise.all([reportActionPromise, sessionPromise]);

  if (!session?.user) {
    return <div>You must be logged in to edit a report.</div>;
  }

  if (!reportResult.ok) {
    return <div>{reportResult.error}</div>;
  }

  const report = reportResult.data;
  if (!report) {
    return <div>Report not found</div>;
  }

  if (session.user.id !== report.user_id) {
    return <div>Not authorized to edit this report</div>;
  }

  if (report.status !== report_status.pending) {
    return <div>Cannot edit a report with status {report.status.replaceAll("_", " ")}</div>;
  }

  return <EditReport report={report} />;
}

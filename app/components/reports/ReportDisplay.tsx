import Link from "next/link";
import { report_status } from "@/app/generated/prisma/enums";
import { LinkButton } from "@/app/components/Button";
import { Suspense } from "react";
import { getFullReport } from "@/lib/get-full-report";
import SourceDisplay from "@/app/components/reports/SourceDisplay";
import ShowReportDevices from "@/app/components/reports/ShowReportDevices";
import ShowReviews from "./ShowReviews";
import { AuthSession } from "@/lib/local-types";


interface ReportDisplayProps {
  id: string;
  sessionPromise: Promise<AuthSession | null>;
  editingReviewId?: bigint;
}

const ReportDisplay = async ({ id, sessionPromise, editingReviewId }: ReportDisplayProps) => {

  const result = await getFullReport(id);

  if (!result.ok) {
    return <div>{result.error}</div>;
  }

  if (!result.data) {
    return <div>Report {id} not found!</div>
  }

  const report = result.data;
  const session = await sessionPromise;

  if (!session || !session.user ||
    !(session.user.id === report.user_id || session.user.role === "editor")) {
    return (
      <div>
        You must be logged in to view this report, or you do not have permission to view it.
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="grid grid-cols-3">
          <div className="font-bold">
            Status:
          </div>
          <div className="col-span-2">
           {report.status.split("_").join(" ")}
          </div>
          <div className="font-bold">
            Submitted by:
          </div>
          <div className="col-span-2 wrap-anywhere">
           {report.user.email}
          </div>
          <div className="font-bold">
            Created At:
          </div>
          <div className="col-span-2">
            {report.created_at.toLocaleString()}
          </div>
          <div className="font-bold">
            Updated At:
          </div>
          <div className="col-span-2">
            {report.updated_at.toLocaleString()}
          </div>
          <div className="font-bold">
            Reason:
          </div>
          <div className="col-span-2">
            {report.reason}
          </div>
          {report.withdrawn_at && (
            <>
              <div className="font-bold">
                Withdrawn At:
              </div>
              <div className="col-span-2">
                {report.withdrawn_at.toLocaleString()}
              </div>
            </>
          )}
          {report.withdrawn_note && (
            <>
              <div className="font-bold">
                Withdrawn Note:
              </div>
              <div className="col-span-2">
                {report.withdrawn_note}
              </div>
            </>
          )}
        </div>
        {session.user.id === report.user_id && report.status === report_status.pending && (
          <div className="w-fit">
            <Link href={`/reports/${id}/edit`}>
              <LinkButton>
                Edit Report
              </LinkButton>
            </Link>
          </div>
        )}
      </div>

      {report.sources.length > 0 && (
        <div className="mt-4">
          <div className="font-bold">
            Sources:
          </div>
          {report.sources.map((source, index) => (
            <div
              className="px-4"
              key={source.id}
            >
              <SourceDisplay index={index} source={source} />
            </div>
          ))}
        </div>
      )}

      <Suspense fallback={<div className="px-4 mt-2">Loading devices...</div>}>
        <ShowReportDevices report={report} />
      </Suspense>

      <Suspense fallback={<div>Loading reviews...</div>}>
        <ShowReviews report={report} session={session} editingReviewId={editingReviewId} />
      </Suspense>
    </div>
  )
}

export default ReportDisplay;

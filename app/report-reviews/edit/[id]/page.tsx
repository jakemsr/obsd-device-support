import ReportDisplay from "@/app/components/reports/ReportDisplay";
import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { getSessionPromise } from "@/lib/check-user-auth";
import type { AuthSession } from "@/lib/local-types";
import EditReview from "@/app/components/report-reviews/EditReview";
import { reviewVerifications } from "@/app/report-reviews/verification-data";
import { getFullReport } from "@/lib/get-full-report";
import { numericId } from "@/lib/zod-helpers";


export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {

  const { id } = await params;

  return (
    <div className="px-4">
      <div className="mb-4 text-2xl font-bold text-center">
        <h1>Edit Report Review</h1>
      </div>
      <Suspense fallback={<div>Loading review editor...</div>}>
        <ReviewEditor id={id} sessionPromise={getSessionPromise()} />
      </Suspense>
    </div>
  );
}

async function ReviewEditor({ id, sessionPromise }: {
  id: string;
  sessionPromise: Promise<AuthSession | null>;
}) {
  const session = await sessionPromise;
  if (session?.user.role !== "editor") {
    return <div>Not authorized to edit this review</div>;
  }

  const reviewId = numericId.safeParse(id);
  if (!reviewId.success) return <div>Review unavailable for editing</div>;

  const review = await prisma.report_reviews.findUnique({
    where: { id: BigInt(reviewId.data), reviewer_id: session.user.id, completed_at: null },
    select: {
      id: true, report_id: true, notes: true, completed_at: true,
      report: { select: { status: true } },
    },
  });
  if (!review) return <div>Review unavailable for editing</div>;

  const [verifications, report] = await Promise.all([
    reviewVerifications(review.report_id),
    getFullReport(review.report_id.toString()),
  ]);
  const checks = report.ok && report.data &&
    report.data.user_id !== session.user.id
    ? report.data.reported_devices.flatMap(device =>
        device.reported_other_device_names.map(name => ({
          id: name.id,
          name: `${name.vendor_name} ${name.product_name}`.trim(),
          device: `${device.bus} ${device.vendor_id}:${device.product_id}`,
        }))
      )
    : [];
  return (
    <>
      <ReportDisplay
        id={String(review.report_id)}
        sessionPromise={sessionPromise}
        editingReviewId={review.id}
      />
      <EditReview review={review} verifications={verifications} checks={checks} />
    </>
  );
}

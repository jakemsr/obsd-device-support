import ReportDisplay from "@/app/components/reports/ReportDisplay";
import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { getSessionPromise } from "@/lib/check-user-auth";
import { AuthSession, ReportReview } from "@/lib/local-types";
import EditReview from "@/app/components/report-reviews/EditReview";
import ShowReviews from "@/app/components/reports/ShowReviews";
import { reviewVerifications } from "@/app/report-reviews/verification-data";
import { getCachedReport } from "@/app/components/reports/getCachedReport";


export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {

  const { id } = await params;

  const review: ReportReview | null = await prisma.report_reviews.findUnique({
    where: { id: BigInt(id) },
    include: {
      report: true,
      reviewer: true,
    }
  });

  if (!review) {
    return <div>Report Review not found</div>;
  }

  const sessionPromise: Promise<AuthSession | null> = getSessionPromise();

  const reviewsPromise: Promise<ReportReview[]> = prisma.report_reviews.findMany({
    where: { report_id: BigInt(review.report_id) },
    include: {
      report: true,
      reviewer: true,
    },
  });

  return (
    <div className="px-4">
      <div className="mb-4 text-2xl font-bold text-center">
        <h1>Edit Report Review</h1>
      </div>
      <Suspense fallback={<div>Loading Report...</div>}>
        <ReportDisplay id={String(review.report_id)} sessionPromise={sessionPromise} />
      </Suspense>

      <Suspense fallback={<div className="px-4 mt-2">Loading reviews...</div>}>
        <ShowReviews
          reviewsPromise={reviewsPromise}
          sessionPromise={sessionPromise}
          reportId={review.report_id}
          editingReviewId={review.completed_at === null ? review.id : undefined}
        />
      </Suspense>

      {review.completed_at === null && (
        <Suspense fallback={<div>Loading review editor...</div>}>
          <ReviewEditor review={review} sessionPromise={sessionPromise} />
        </Suspense>
      )}
    </div>
  );

}

async function ReviewEditor({ review, sessionPromise }: {
  review: ReportReview;
  sessionPromise: Promise<AuthSession | null>;
}) {
  const session = await sessionPromise;
  if (session?.user.role !== "editor") return null;
  const [verifications, report] = await Promise.all([
    reviewVerifications(review.report_id),
    getCachedReport(review.report_id.toString()),
  ]);
  const checks = session.user.id === review.reviewer_id && report.ok && report.data &&
    report.data.user_id !== session.user.id
    ? report.data.reported_devices.flatMap(device =>
        device.reported_other_device_names.map(name => ({
          id: name.id,
          name: `${name.vendor_name} ${name.product_name}`.trim(),
          device: `${device.bus} ${device.vendor_id}:${device.product_id}`,
        }))
      )
    : [];
  return <EditReview review={review} verifications={verifications} checks={checks} />;
}

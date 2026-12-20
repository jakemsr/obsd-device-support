import { reviewVerifications } from "@/app/report-reviews/verification-data";
import ReviewVerifications from "@/app/components/report-reviews/ReviewVerifications";
import ReviewCompletedToast from "@/app/components/report-reviews/ReviewCompletedToast";
import type { AuthSession, FullReport } from "@/lib/local-types";
import StartReviewButton from '@/app/components/report-reviews/StartReviewButton';
import prisma from "@/lib/prisma";
import { LinkButton } from '@/app/components/Button';
import { roles } from '@/app/generated/prisma/enums';
import Link from 'next/link';


interface ShowReviewsProps {
  report: FullReport;
  session: AuthSession;
  editingReviewId?: bigint;
}

const ShowReviews = async ({ report, session, editingReviewId }: ShowReviewsProps) => {
  const reportId = report.id;
  const userId = session.user.id;
  const isEditor = session.user.role === roles.editor;
  // EditReview displays its own verification history.
  const [reviews, history] = await Promise.all([
    prisma.report_reviews.findMany({
      where: { report_id: reportId },
      select: {
        id: true, reviewer_id: true, created_at: true, completed_at: true, notes: true,
        reviewer: { select: { email: true } },
      },
    }),
    editingReviewId === undefined ? reviewVerifications(reportId) : [],
  ]);
  const showReviews = reviews.filter(review => review.id !== editingReviewId);
  const addReview = isEditor && editingReviewId === undefined && userId !== report.user_id &&
    reviews.every(review => review.reviewer_id !== userId);

  return (
    <div className="mt-4">
      <div className="font-bold">
        Reviews:
      </div>
      <div className="px-4">
        {showReviews.length > 0 ? (
          <div className="sm:max-w-1/2">
          {showReviews.map((review, index) => (
            <div
              key={review.id}
              className="grid grid-cols-3 mt-2"
            >
              <div className="font-bold col-span-3">
                Review #{index + 1}
              </div>
              <div className="font-bold col-span-1">
                Reviewer:
              </div>
              <div className="col-span-2">
                {review.reviewer.email}
              </div>
              <div className="font-bold col-span-1">
                Created At:
              </div>
              <div className="col-span-2">
                {review.created_at.toLocaleString()}</div>
              {review.completed_at && (
                <>
                {isEditor && review.reviewer_id === userId && (
                  <ReviewCompletedToast reviewId={review.id.toString()} />
                )}
                <div className="font-bold col-span-1">
                  Completed At:
                </div>
                <div className="col-span-2">
                  {review.completed_at.toLocaleString()}
                </div>
                </>
              )}
              <div className="font-bold col-span-1">
                Notes:
              </div>
              <div className="col-span-2">
                {review.notes}
              </div>
              {isEditor && review.reviewer_id === userId && review.completed_at === null && (
                <div className="col-span-3 w-fit mt-2">
                  <Link href={`/report-reviews/edit/${review.id}`}>
                    <LinkButton>
                      Update Review
                    </LinkButton>
                  </Link>
                </div>
              )}
            </div>
          ))}
          </div>
        ) : (
          <>
            {reviews.length === 0 && <div>No reviews yet.</div>}
          </>
        )}
        {history.length > 0 && <ReviewVerifications verifications={history} />}
        {addReview && (
          <div className="mt-4">
            <StartReviewButton
              reportId={reportId}
              userId={userId}
              checks={report.reported_devices.flatMap(device =>
                device.reported_other_device_names.map(name => ({
                  id: name.id,
                  latest: history.find(result => result.nameId === name.id),
                  name: `${name.vendor_name} ${name.product_name}`.trim(),
                  device: `${device.bus} ${device.vendor_id}:${device.product_id}`,
                }))
              )}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ShowReviews;

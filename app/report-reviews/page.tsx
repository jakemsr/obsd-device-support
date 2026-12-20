import { Suspense } from "react";
import prisma from "@/lib/prisma";
import ListReviews from "@/app/components/report-reviews/ListReviews";
import { getCurrentUser } from "@/lib/check-user-auth";


export default async function Page() {
  const user = await getCurrentUser();
  if (!user) return <div>You must be logged in to view reviews.</div>;

  const reviewsPromise = prisma.report_reviews.findMany({
    where: user.role === "editor" ? {} : { report: { user_id: user.id } },
    select: {
      id: true, report_id: true, notes: true, created_at: true, completed_at: true,
      reviewer: { select: { email: true } },
    },
  });

  return (
    <div className="flex flex-col items-center">
      <h1 className="text-2xl font-bold mb-4">
        Report Reviews
      </h1>
      <Suspense fallback={<div>Loading...</div>}>
        <ListReviews reviewsPromise={reviewsPromise} />
      </Suspense>
    </div>
  )
}

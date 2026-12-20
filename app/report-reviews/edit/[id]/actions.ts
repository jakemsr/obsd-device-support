'use server'

import { ActionResult } from "@/lib/local-types";
import prisma from "@/lib/prisma";
import { report_status } from "@/app/generated/prisma/enums";
import { refresh } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { getCurrentUser } from "@/lib/check-user-auth";
import { formatFieldName, numericId, requiredString } from "@/lib/zod-helpers";
import { z } from "zod";

const updateReviewSchema = z.object({
  reviewId: numericId,
  notes: requiredString,
  completed: z.literal("on").nullable().transform(value => value === "on"),
  reportStatus: z.enum(report_status),
});

export async function updateReview(formData: FormData): Promise<ActionResult<string>> {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "editor") {
    return {
      ok: false,
      error: "Access denied"
    };
  }

  const result = updateReviewSchema.safeParse({
    reviewId: formData.get("reviewId"),
    notes: formData.get("notes"),
    completed: formData.get("completed"),
    reportStatus: formData.get("reportStatus"),
  });
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }
  const { reviewId, notes, completed, reportStatus } = result.data;

  let saved;
  try {
    saved = await prisma.report_reviews.update({
      where: { id: BigInt(reviewId), reviewer_id: currentUser.id, completed_at: null },
      select: { id: true, report_id: true, completed_at: true },
      data: {
        notes,
        completed_at: completed ? new Date() : null,
        report: {
          update: {
            status: reportStatus === "pending" ? "under_review" : reportStatus
          }
        }
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      error: message
    };
  }

  if (saved.completed_at) {
    redirect(`/reports/${saved.report_id}?completedReview=${saved.id}`, RedirectType.replace);
  }
  refresh();

  return {
    ok: true,
    data: "Successfully updated review"
  };
}

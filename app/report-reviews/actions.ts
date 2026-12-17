"use server"

import { refresh } from "next/cache";
import { ActionResult } from "@/lib/local-types";
import { getCurrentUser } from "@/lib/check-user-auth";
import prisma from "@/lib/prisma";
import { formatFieldName, numericId, requiredString } from "@/lib/zod-helpers";
import { z } from "zod";

const submitReviewSchema = z.object({
  reportId: numericId,
  userId: requiredString,
  note: requiredString,
});

export async function submitReview(formData: FormData): Promise<ActionResult<string>> {
  const userId = formData.get("userId");

  const user = await getCurrentUser();
  if (user?.role !== "editor" || userId !== user.id) {
    return {
      ok: false,
      error: "Access denied"
    };
  }

  const result = submitReviewSchema.safeParse({
    reportId: formData.get("reportId"),
    userId,
    note: formData.get("note"),
  });
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, error: `${formatFieldName(issue.path)}: ${issue.message}` };
  }
  const { reportId, note } = result.data;

  try {
    await prisma.$transaction(async tx => {
      const id = BigInt(reportId);
      await tx.reports.updateMany({
        where: { id, status: "pending", user_id: { not: userId } },
        data: { status: "under_review" },
      });
      await tx.reports.update({
        where: {
          id,
          user_id: { not: userId },
          reportReviews: { none: { reviewer_id: userId } },
        },
        data: {
          reportReviews: { create: { reviewer_id: userId, notes: note } },
        },
      });
    });
  } catch {
    return {
      ok: false,
      error: "An error occurred while saving the review"
    };
  }

  refresh();
  
  return {
    ok: true,
    data: "Review successfully saved"
  };
}

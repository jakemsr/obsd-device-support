"use client";

import { useEffect } from "react";
import { toast } from "sonner";

export default function ReviewCompletedToast({ reviewId }: { reviewId: string }) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("completedReview") !== reviewId) return;

    url.searchParams.delete("completedReview");
    window.history.replaceState(null, "", url);
    toast.success("Successfully updated review");
  }, [reviewId]);

  return null;
}

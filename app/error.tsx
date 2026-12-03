"use client";

import { useEffect } from "react";
import { Button } from "@/app/components/Button";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main role="alert" className="flex min-h-[50svh] flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <Button type="button" onClick={retry}>Try again</Button>
    </main>
  );
}

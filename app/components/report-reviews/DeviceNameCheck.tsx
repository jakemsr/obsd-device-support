import VerificationResult from "./VerificationResult";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/app/components/Button";
import { assessName, searchName } from "@/app/report-reviews/verification-actions";
import type { Verification } from "@/app/report-reviews/verification-data";

export type NameCheck = {
  id: bigint;
  name: string;
  device: string;
  latest?: Verification;
};

export default function DeviceNameCheck({ id, name, device, latest, onSaved }: NameCheck & {
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [result, setResult] = useState(latest);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const [step, setStep] = useState<"search" | "assess">("search");

  function run(action: "search" | "assess") {
    setFailed(false);
    setStep(action);
    function showError() {
      setFailed(true);
      toast.error(action === "assess" ? "OpenAI assessment failed." : "Brave search failed.", {
        description: `${name} (${device}). Please try again.`,
      });
    }
    startTransition(async () => {
      try {
        const response = action === "search" ? await searchName(id) : await assessName(id, result!.id);
        if ("error" in response) return showError();
        setResult(response.data);
        onSaved?.();
      } catch {
        showError();
      } finally {
        // Starting a search can change the report status even if Brave fails.
        router.refresh();
      }
    });
  }

  return (
    <li className="space-y-3 rounded border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <strong className="wrap-anywhere">{name}</strong>
        <code>{device}</code>
        <Button type="button" disabled={pending} onClick={() => run("search")}>
          {pending && step === "search" ? "Searching…" : result ? "Search Brave again" : "Search Brave"}
          <span className="sr-only"> for {name} against {device}</span>
        </Button>
      </div>
      {failed && step === "search" && (
        <p role="alert" className="font-medium text-red-700 dark:text-red-300">
          We could not complete the Brave search. Please try again.
        </p>
      )}
      {result && (
        <>
          <VerificationResult result={result} />
          {!result.model && result.sources.some(s => s.snippets.length) && (
            <Button type="button" disabled={pending} onClick={() => run("assess")}>
              {pending && step === "assess" ? "Assessing…" : "Assess snippets with OpenAI"}
            </Button>
          )}
          {failed && step === "assess" && (
            <p role="alert" className="font-medium text-red-700 dark:text-red-300">
              We could not complete the OpenAI assessment. Your snippets are still available. Please try again.
            </p>
          )}
        </>
      )}
    </li>
  );
}

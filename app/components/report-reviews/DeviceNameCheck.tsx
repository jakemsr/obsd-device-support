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

export default function DeviceNameCheck({ id, name, device, latest }: NameCheck) {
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
        router.refresh();
      } catch {
        showError();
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
          <p className="text-sm wrap-anywhere">Brave query: {result.query}</p>
          {result.verdict && (
            <p role="status" className="font-semibold">
              OpenAI assessment ({result.model}): {result.verdict}
            </p>
          )}
          <ol className="space-y-3">
            {result.sources.map(source => (
              <li key={source.id} className="space-y-1 wrap-anywhere">
                {source.source_id}.{" "}
                {/^https?:\/\//i.test(source.url) ? (
                  <a className="text-link underline" href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.title || source.url}
                  </a>
                ) : source.title || source.url}
                {source.hostname && <span className="text-sm"> ({source.hostname})</span>}
                {source.snippets.map((snippet, index) => (
                  <blockquote className="border-l-2 pl-3 text-sm" key={index}>{snippet}</blockquote>
                ))}
                {source.assessment && (
                  <p><strong>{source.assessment}</strong> — {source.explanation}</p>
                )}
              </li>
            ))}
          </ol>
          {!result.sources.some(s => s.snippets.length) ? (
            <p>Brave returned no snippets for this name.</p>
          ) : !result.model && (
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

import type { Verification } from "@/app/report-reviews/verification-data";

export default function VerificationResult({ result }: { result: Verification }) {
  return (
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
      {!result.sources.some(s => s.snippets.length) && (
        <p>Brave returned no snippets for this name.</p>
      )}
    </>
  );
}

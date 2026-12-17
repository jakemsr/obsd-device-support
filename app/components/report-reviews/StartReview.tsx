'use client'

import { Button } from '@/app/components/Button'
import { submitReview } from "@/app/report-reviews/actions";
import { toast } from "sonner";


interface StartReviewProps {
  reportId: bigint;
  userId: string;
  checks: { id: bigint; name: string; device: string }[];
}

const StartReview = ({ reportId, userId, checks }: StartReviewProps) => {

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = await submitReview(formData);
    if (result.ok) {
      toast.success(result.data);
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div>
      <h3 className="font-bold">Start new review</h3>
      {checks.length > 0 && (
        <section className="my-4 space-y-2">
          <h4 className="font-semibold">Device name checks</h4>
          <p className="text-sm">Automated VID:PID checks are coming soon.</p>
          <ul className="space-y-2">
            {checks.map(({ id, name, device }) => (
              <li key={id} className="flex flex-wrap items-center gap-2">
                <span className="wrap-anywhere">{name}</span>
                <code>{device}</code>
                <div className="opacity-60">
                  <Button type="button" disabled>
                    Start check
                    <span className="sr-only"> for {name} against {device}</span>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <form onSubmit={handleSubmit}>
        <input type="hidden" name="reportId" value={reportId.toString()} />
        <input type="hidden" name="userId" value={userId} />
        <textarea
          name="note"
          placeholder="Write your review here..."
          className="w-80 h-20"
        />
        <Button type="submit">
          Save Review
        </Button>
      </form>
    </div>
  )
}

export default StartReview

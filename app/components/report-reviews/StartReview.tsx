'use client'

import DeviceNameCheck, { type NameCheck } from "./DeviceNameCheck";
import { Button } from '@/app/components/Button'
import { submitReview } from "@/app/report-reviews/actions";
import { toast } from "sonner";


interface StartReviewProps {
  reportId: bigint;
  userId: string;
  checks: NameCheck[];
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
          <p className="text-sm">Review the Brave snippets yourself or ask OpenAI to assess them.</p>
          <ul className="space-y-3">
            {checks.map(check => <DeviceNameCheck key={check.id} {...check} />)}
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

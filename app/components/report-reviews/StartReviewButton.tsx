'use client'

import { useState } from 'react'
import StartReview from "@/app/components/report-reviews/StartReview"
import { Button } from '@/app/components/Button'

export default function StartReviewButton(props: React.ComponentProps<typeof StartReview>) {
  const [isLoaded, setIsLoaded] = useState(false)

  return (
    <div className="space-y-4">
      <Button 
        onClick={() => setIsLoaded(!isLoaded)}
      >
        {isLoaded ? 'Hide' : 'Start New Review'}
      </Button>

      {/* Conditionally render the client component */}
      {isLoaded && <StartReview {...props} />}
    </div>
  )
}

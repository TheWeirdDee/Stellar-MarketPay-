import { useState } from "react";
import type { Job } from "@/utils/types";
import RatingForm from "@/components/RatingForm";

export interface JobRatingSectionProps {
  job: Job;
  publicKey: string | null;
  isClient: boolean;
  isFreelancer: boolean;
}

export default function JobRatingSection({
  job,
  publicKey,
  isClient,
  isFreelancer,
}: JobRatingSectionProps) {
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  if (job.status !== "completed" || !publicKey || ratingSubmitted) {
    return null;
  }

  return (
    <div className="mt-6">
      {isClient && job.freelancerAddress && (
        <RatingForm
          jobId={job.id}
          ratedAddress={job.freelancerAddress}
          ratedLabel="the freelancer"
          onSuccess={() => setRatingSubmitted(true)}
        />
      )}
      {isFreelancer && (
        <RatingForm
          jobId={job.id}
          ratedAddress={job.clientAddress}
          ratedLabel="the client"
          onSuccess={() => setRatingSubmitted(true)}
        />
      )}
    </div>
  );
}

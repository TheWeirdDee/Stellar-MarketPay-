import { useState } from "react";
import type { Job } from "@/utils/types";
import ApplicationForm from "@/components/ApplicationForm";

export interface JobApplySectionProps {
  job: Job;
  publicKey: string | null;
  isClient: boolean;
  hasApplied: boolean;
  prefillData: any;
  onApplicationSuccess: () => void;
  showApplyForm?: boolean;
  setShowApplyForm?: (show: boolean) => void;
}

export default function JobApplySection({
  job,
  publicKey,
  isClient,
  hasApplied,
  prefillData,
  onApplicationSuccess,
  showApplyForm: controlledShowApplyForm,
  setShowApplyForm: controlledSetShowApplyForm,
}: JobApplySectionProps) {
  const [internalShowApplyForm, setInternalShowApplyForm] = useState(false);
  const showApplyForm = controlledShowApplyForm ?? internalShowApplyForm;
  const setShowApplyForm = controlledSetShowApplyForm ?? setInternalShowApplyForm;

  if (job.status !== "open" || isClient) return null;

  return (
    <>
      {hasApplied && !showApplyForm ? (
        <div className="card text-center py-8 border-market-500/20 mb-6">
          <p className="text-market-400 font-medium mb-1">Application submitted</p>
          <p className="text-amber-800 text-sm">
            The client will review your proposal shortly.
          </p>
        </div>
      ) : showApplyForm && publicKey ? (
        <ApplicationForm
          job={job}
          publicKey={publicKey}
          prefillData={prefillData}
          onSuccess={onApplicationSuccess}
        />
      ) : (
        <div className="text-center mb-6">
          <button
            onClick={() => setShowApplyForm(true)}
            className="btn-primary text-sm sm:text-base px-6 sm:px-10 py-2.5 sm:py-3.5 w-full sm:w-auto"
          >
            Apply for this Job
          </button>
        </div>
      )}
    </>
  );
}

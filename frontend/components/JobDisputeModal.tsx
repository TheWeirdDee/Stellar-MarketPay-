import { useState } from "react";
import type { Job } from "@/utils/types";
import { raiseDispute, fetchJob } from "@/lib/api";
import DisputeWizard from "@/components/DisputeWizard";

export interface JobDisputeModalProps {
  job: Job;
  publicKey: string | null;
  isOpen: boolean;
  onClose: () => void;
  onJobUpdated: (job: Job) => void;
}

export default function JobDisputeModal({
  job,
  publicKey,
  isOpen,
  onClose,
  onJobUpdated,
}: JobDisputeModalProps) {
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeDescription, setDisputeDescription] = useState("");
  const [raisingDispute, setRaisingDispute] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showDisputeWizard, setShowDisputeWizard] = useState(false);

  const handleRaiseDispute = async () => {
    if (!publicKey || !job) return;
    if (!disputeReason || !disputeDescription) {
      setActionError("Please provide both a reason and a description.");
      return;
    }

    setRaisingDispute(true);
    setActionError(null);

    try {
      await raiseDispute(job.id, { reason: disputeReason, description: disputeDescription });
      const refreshedJob = await fetchJob(job.id);
      onJobUpdated(refreshedJob);
      onClose();
    } catch (e: any) {
      setActionError(e.response?.data?.error || "Failed to raise dispute.");
    } finally {
      setRaisingDispute(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
        <button
          type="button"
          aria-label="Close dispute dialog"
          className="absolute inset-0 w-full bg-ink-950/80 backdrop-blur-sm cursor-default"
          onClick={onClose}
        />
        <div className="relative w-full max-w-md bg-ink-900 border border-market-500/20 rounded-2xl p-4 sm:p-6 shadow-2xl animate-scale-in max-h-[90vh] overflow-y-auto">
          <h3 className="font-display text-lg sm:text-xl font-bold text-amber-100 mb-2">Raise a Dispute</h3>
          <p className="text-xs sm:text-sm text-amber-800 mb-4">Flag this job for admin review. This will block escrow release until resolved.</p>

          <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-lg">🤖</span>
              <span className="text-xs text-amber-200">First time filing a dispute?</span>
            </div>
            <button
              type="button"
              onClick={() => setShowDisputeWizard(true)}
              className="text-xs font-semibold text-market-400 hover:text-market-300 underline"
            >
              Launch Dispute Assistant →
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="reason" className="label">Reason</label>
              <select id="reason"
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                className="input-field"
              >
                <option value="">Select a reason</option>
                <option value="Quality of work">Quality of work</option>
                <option value="Non-delivery">Non-delivery</option>
                <option value="Communication issues">Communication issues</option>
                <option value="Unfair terms">Unfair terms</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="description" className="label">Description</label>
              <textarea id="description"
                value={disputeDescription}
                onChange={(e) => setDisputeDescription(e.target.value)}
                className="input-field min-h-[100px]"
                placeholder="Describe the issue in detail..."
              />
            </div>
          </div>

          {actionError && (
            <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
              {actionError}
            </div>
          )}

          <div className="flex gap-3 mt-6">
            <button
              onClick={onClose}
              className="btn-secondary flex-1 text-xs sm:text-sm py-2.5 min-h-[44px]"
            >
              Cancel
            </button>
            <button
              onClick={handleRaiseDispute}
              disabled={raisingDispute}
              className="btn-primary flex-1 text-xs sm:text-sm py-2.5 min-h-[44px]"
            >
              {raisingDispute ? "Submitting..." : "Raise Dispute"}
            </button>
          </div>
        </div>
      </div>

      {showDisputeWizard && job && (
        <DisputeWizard
          jobId={job.id}
          isOpen={showDisputeWizard}
          initialReason={disputeReason}
          initialDescription={disputeDescription}
          onClose={() => setShowDisputeWizard(false)}
          onPrefillForm={({ reason, description }) => {
            setDisputeReason(reason);
            setDisputeDescription(description);
            setShowDisputeWizard(false);
          }}
          onComplete={() => {
            setShowDisputeWizard(false);
            onClose();
            fetchJob(job.id).then(onJobUpdated);
          }}
        />
      )}
    </>
  );
}

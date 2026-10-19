import { useState } from "react";
import type { Job } from "@/utils/types";
import { inviteFreelancer } from "@/lib/api";

export interface JobInviteModalProps {
  job: Job;
  publicKey: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function JobInviteModal({
  job,
  publicKey,
  isOpen,
  onClose,
}: JobInviteModalProps) {
  const [inviteFreelancerAddress, setInviteFreelancerAddress] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const handleClose = () => {
    setInviteFreelancerAddress("");
    setInviteError(null);
    onClose();
  };

  const handleInvite = async () => {
    if (!publicKey || !job) return;
    if (!inviteFreelancerAddress || !/^G[A-Z0-9]{55}$/.test(inviteFreelancerAddress)) {
      setInviteError("Please enter a valid Stellar public key (starts with G, 56 characters)");
      return;
    }

    setInviting(true);
    setInviteError(null);

    try {
      await inviteFreelancer(job.id, inviteFreelancerAddress);
      handleClose();
    } catch (e: any) {
      setInviteError(e.response?.data?.error || "Failed to invite freelancer.");
    } finally {
      setInviting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close invite dialog"
        className="absolute inset-0 w-full bg-ink-950/80 backdrop-blur-sm cursor-default"
        onClick={handleClose}
      />
      <div className="relative w-full max-w-md bg-ink-900 border border-market-500/20 rounded-2xl p-4 sm:p-6 shadow-2xl animate-scale-in">
        <h3 className="font-display text-lg sm:text-xl font-bold text-amber-100 mb-2">Invite Freelancer</h3>
        <p className="text-xs sm:text-sm text-amber-800 mb-6">Enter the freelancer&apos;s Stellar public key to invite them to this job.</p>

        <div className="space-y-4">
          <div>
            <label htmlFor="freelancer-public-key" className="label">Freelancer Public Key</label>
            <input id="freelancer-public-key"
              type="text"
              value={inviteFreelancerAddress}
              onChange={(e) => setInviteFreelancerAddress(e.target.value)}
              className="input-field"
              placeholder="G..."
              maxLength={56}
            />
            <p className="text-xs text-amber-800 mt-1">Must start with G and be 56 characters long</p>
          </div>
        </div>

        {inviteError && (
          <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
            {inviteError}
          </div>
        )}

        <div className="flex gap-3 mt-6">
          <button
            onClick={handleClose}
            className="btn-secondary flex-1 text-xs sm:text-sm py-2.5 min-h-[44px]"
          >
            Cancel
          </button>
          <button
            onClick={handleInvite}
            disabled={inviting}
            className="btn-primary flex-1 text-xs sm:text-sm py-2.5 min-h-[44px]"
          >
            {inviting ? "Inviting..." : "Send Invitation"}
          </button>
        </div>
      </div>
    </div>
  );
}

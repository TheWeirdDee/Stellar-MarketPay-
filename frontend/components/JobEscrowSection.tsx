import { useState } from "react";
import type { Job } from "@/utils/types";
import type { Transaction } from "@stellar/stellar-sdk";
import WalletConnect from "@/components/WalletConnect";
import ConfirmDialog from "@/components/ConfirmDialog";
import FeeEstimationModal from "@/components/FeeEstimationModal";
import { releaseEscrow, fetchJob } from "@/lib/api";
import { buildReleaseEscrowTransaction, submitSignedSorobanTransaction } from "@/lib/stellar";
import { signTransactionWithWallet } from "@/lib/wallet";

export interface JobEscrowSectionProps {
  job: Job;
  isClient: boolean;
  publicKey: string | null;
  onConnect: (pk: string) => void;
  onJobUpdated: (job: Job) => void;
  onEscrowReleased?: () => void;
}

export default function JobEscrowSection({
  job,
  isClient,
  publicKey,
  onConnect,
  onJobUpdated,
  onEscrowReleased,
}: JobEscrowSectionProps) {
  const [releasingEscrow, setReleasingEscrow] = useState(false);
  const [releaseSuccess, setReleaseSuccess] = useState(false);
  const [showReleaseConfirm, setShowReleaseConfirm] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Escrow timeout state
  const [timeoutLedger] = useState<number | null>(null);
  const [currentLedger] = useState(0);
  const [timeoutCountdown] = useState<string | null>(null);
  const [timeoutRefundSuccess] = useState(false);
  const [pendingTimeoutRefund, setPendingTimeoutRefund] = useState<Transaction | null>(null);

  const showTimeoutSection = Boolean(
    job.escrowContractId &&
    timeoutLedger &&
    job.status !== "completed" &&
    job.status !== "cancelled"
  );

  const showEscrowRelease = isClient && job.status === "in_progress";

  const handleReleaseEscrow = async () => {
    if (!publicKey || !job) return;
    if (!job.escrowContractId) {
      setActionError("This job has no escrow contract ID.");
      return;
    }

    setReleasingEscrow(true);
    setActionError(null);

    try {
      const prepared = await buildReleaseEscrowTransaction(job.escrowContractId, job.id, publicKey);
      const { signedXDR, error: signError } = await signTransactionWithWallet(prepared.toXDR());

      if (signError || !signedXDR) {
        setActionError(signError || "Signing was cancelled.");
        return;
      }

      const { hash } = await submitSignedSorobanTransaction(signedXDR);
      await releaseEscrow(job.id, publicKey, hash);

      const refreshedJob = await fetchJob(job.id);
      onJobUpdated(refreshedJob);
      setReleaseSuccess(true);
      setShowReleaseConfirm(false);

      if (onEscrowReleased) {
        onEscrowReleased();
      }
    } catch (error: unknown) {
      setActionError(error instanceof Error ? error.message : "Could not complete escrow release.");
    } finally {
      setReleasingEscrow(false);
    }
  };

  const handleConfirmTimeoutRefundFee = (_details: { maxFeeMultiplier: number; maxFeeStroops: bigint }) => {
    console.debug(
      `[FeeEstimationModal] User confirmed with maxFeeMultiplier=${_details.maxFeeMultiplier}, maxFeeStroops=${_details.maxFeeStroops.toString()}`
    );
    setPendingTimeoutRefund(null);
  };

  const handleCancelTimeoutRefundFee = () => {
    setPendingTimeoutRefund(null);
  };

  if (!showTimeoutSection && !showEscrowRelease && !actionError) {
    return null;
  }

  return (
    <>
      {/* ── Escrow timeout countdown + refund UI ── */}
      {showTimeoutSection && (
        <div className="card mb-6">
          <h2 className="font-display text-lg font-bold text-amber-100 mb-3">Escrow Timeout</h2>

          {timeoutRefundSuccess ? (
            <div>
              <p className="text-market-400 font-medium">Timeout refund processed successfully.</p>
            </div>
          ) : timeoutCountdown && currentLedger < (timeoutLedger ?? 0) ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-amber-700">Auto-refund available in:</span>
              <span className="font-mono text-sm text-market-400 bg-market-500/8 px-3 py-1 rounded border border-market-500/15">
                {timeoutCountdown}
              </span>
            </div>
          ) : isClient && currentLedger >= (timeoutLedger ?? 0) ? (
            <div>
              <p className="text-sm text-red-400 mb-3">
                The freelancer did not start work within the timeout period. You can claim a refund.
              </p>
              <WalletConnect onConnect={onConnect} />
            </div>
          ) : (
            <p className="text-sm text-amber-700">
              Timeout period has expired. Only the client can claim a refund.
            </p>
          )}
        </div>
      )}

      {/* ── Escrow release (client, in_progress) ── */}
      {showEscrowRelease && (
        <div className="card mb-6">
          <h2 className="font-display text-lg sm:text-xl font-bold text-amber-100 mb-3">
            Escrow
          </h2>

          <button
            onClick={() => setShowReleaseConfirm(true)}
            disabled={releasingEscrow}
            className="btn-primary w-full sm:w-auto"
          >
            {releasingEscrow ? "Releasing..." : "Release Escrow"}
          </button>

          <ConfirmDialog
            open={showReleaseConfirm}
            title="Release Escrow"
            description="This will release all escrowed funds to the freelancer. This is an irreversible on-chain action."
            confirmLabel="Yes, Release Escrow"
            variant="danger"
            requireTypedConfirm
            typedConfirmText="CONFIRM"
            actionDetails={`Job: ${job?.title || ""} · Amount: ${job?.budget || ""} ${job?.currency || ""}`}
            onConfirm={handleReleaseEscrow}
            onCancel={() => setShowReleaseConfirm(false)}
            loading={releasingEscrow}
          />

          {releaseSuccess && (
            <p className="mt-3 text-emerald-400 text-sm">Escrow released successfully.</p>
          )}
        </div>
      )}

      {actionError && (
        <p className="mt-3 mb-6 text-red-400 text-sm">{actionError}</p>
      )}

      {pendingTimeoutRefund && publicKey && (
        <FeeEstimationModal
          transaction={pendingTimeoutRefund}
          functionName="timeout_refund"
          payerPublicKey={publicKey}
          onConfirm={handleConfirmTimeoutRefundFee}
          onCancel={handleCancelTimeoutRefundFee}
        />
      )}
    </>
  );
}

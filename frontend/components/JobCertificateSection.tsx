import { useEffect, useState } from "react";
import Link from "next/link";
import type { Job } from "@/utils/types";
import { fetchNftCertificateByJob, mintCompletionCertificate } from "@/lib/api";
import { buildMintCertificateTx, submitSignedSorobanTransaction } from "@/lib/stellar";
import { signTransactionWithWallet } from "@/lib/wallet";

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

export interface JobCertificateSectionProps {
  job: Job;
  publicKey: string | null;
  isClient: boolean;
}

export default function JobCertificateSection({
  job,
  publicKey,
  isClient,
}: JobCertificateSectionProps) {
  const [mintingCertificate, setMintingCertificate] = useState(false);
  const [certificateMinted, setCertificateMinted] = useState(false);
  const [certificateError, setCertificateError] = useState<string | null>(null);

  useEffect(() => {
    if (!job.id || job.status !== "completed") return;
    let cancelled = false;
    fetchNftCertificateByJob(job.id)
      .then(() => {
        if (!cancelled) setCertificateMinted(true);
      })
      .catch(() => {
        // No certificate yet or backend unavailable — treat as unminted.
      });
    return () => {
      cancelled = true;
    };
  }, [job.id, job.status]);

  const handleMintCertificate = async () => {
    if (!publicKey || !job) return;
    if (!job.escrowContractId) {
      setCertificateError("This job has no escrow contract ID, so a certificate cannot be minted.");
      return;
    }

    setMintingCertificate(true);
    setCertificateError(null);

    try {
      const prepared = await buildMintCertificateTx(job.escrowContractId, job.id, job.title, publicKey);
      const { signedXDR, error: signError } = await signTransactionWithWallet(prepared.toXDR());

      if (signError || !signedXDR) {
        setCertificateError(signError || "Signing was cancelled.");
        return;
      }

      const { hash } = await submitSignedSorobanTransaction(signedXDR);
      await mintCompletionCertificate({
        jobId: job.id,
        clientAddress: publicKey,
        contractTxHash: hash,
      });
      setCertificateMinted(true);
    } catch (error: unknown) {
      setCertificateError(
        error instanceof Error ? error.message : "Could not mint the completion certificate.",
      );
    } finally {
      setMintingCertificate(false);
    }
  };

  if (job.status !== "completed" || !publicKey) return null;

  return (
    <div className="card mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl" aria-hidden="true">🏅</span>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-amber-100">
              Proof-of-Work Certificate
            </h2>
            <p className="text-xs text-amber-800 mt-0.5">
              Minted as an on-chain Soroban NFT to the freelancer when the escrow was released.
            </p>
          </div>
        </div>

        {certificateMinted ? (
          <Link
            href={`/certificates/job/${job.id}`}
            className="btn-primary text-sm whitespace-nowrap text-center"
          >
            View Certificate ↗
          </Link>
        ) : isClient ? (
          <button
            onClick={handleMintCertificate}
            disabled={mintingCertificate}
            className="btn-primary text-sm whitespace-nowrap"
          >
            {mintingCertificate ? "Minting certificate…" : "Mint Certificate"}
          </button>
        ) : (
          <p className="text-xs text-amber-800 text-right">
            The client mints the certificate when they release the escrow.
          </p>
        )}
      </div>

      {mintingCertificate && (
        <p className="mt-3 text-market-400 text-sm flex items-center gap-2">
          <Spinner /> Sign the mint transaction in your wallet to award the certificate…
        </p>
      )}
      {certificateError && (
        <p className="mt-3 text-red-400 text-sm">{certificateError}</p>
      )}
      {certificateMinted && (
        <p className="mt-3 text-emerald-400 text-sm">
          Certificate minted successfully — share it with anyone via its public URL.
        </p>
      )}
    </div>
  );
}

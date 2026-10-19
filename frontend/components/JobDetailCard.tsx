import type { Job } from "@/utils/types";
import {
  formatXLM,
  formatDate,
  timeAgo,
  shortenAddress,
  statusLabel,
  statusClass,
  formatUSDEquivalent,
} from "@/utils/format";
import { accountUrl } from "@/lib/stellar";
import ReputationBadge from "@/components/ReputationBadge";

export interface JobDetailCardProps {
  job: Job;
  applicationCount: number;
  xlmPriceUsd: number | null;
  isClient: boolean;
  actionError: string | null;
  onShare: () => void;
  onInvite: () => void;
}

export default function JobDetailCard({
  job,
  applicationCount,
  xlmPriceUsd,
  isClient,
  actionError,
  onShare,
  onInvite,
}: JobDetailCardProps) {
  return (
    <div className="card mb-6">
      <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-5">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className={statusClass(job.status)}>{statusLabel(job.status)}</span>
            <span className="text-xs text-amber-800 bg-ink-700 px-2.5 py-1 rounded-full border border-market-500/10">
              {job.category}
            </span>
            {job.boosted && new Date(job.boostedUntil || "") > new Date() && (
              <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                Featured
              </span>
            )}
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-amber-100 leading-snug">
            {job.title}
          </h1>

          <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap gap-3 text-xs sm:text-sm text-amber-700">
              <span>Posted {timeAgo(job.createdAt)}</span>
              <span>{applicationCount} application{applicationCount === 1 ? "" : "s"}</span>
              {job.deadline && <span>Deadline: {formatDate(job.deadline)}</span>}
            </div>

            <div className="sm:text-right">
              <p className="text-xs text-amber-800 mb-1">Budget</p>
              <p className="font-mono font-bold text-xl sm:text-2xl text-market-400">{formatXLM(job.budget)} {job.currency}</p>
              {xlmPriceUsd !== null && (
                <p className="text-xs text-amber-700 mt-1">
                  {formatUSDEquivalent(job.budget, xlmPriceUsd)}
                </p>
              )}
              <div className="flex flex-col sm:items-end gap-1.5 mt-2">
                <a
                  href={accountUrl(job.clientAddress)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs sm:text-sm text-amber-700 hover:text-market-400 transition-colors"
                >
                  Client: {shortenAddress(job.clientAddress)} ↗
                </a>
                <ReputationBadge userId={job.clientAddress} size="sm" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="prose prose-sm max-w-none">
        <h3 className="font-display text-base font-semibold text-amber-300 mb-3">
          Description
        </h3>
        <p className="text-amber-700/90 leading-relaxed whitespace-pre-wrap font-body text-sm">
          {job.description}
        </p>
      </div>

      {job.skills?.length > 0 && (
        <div className="mt-5">
          <h3 className="font-display text-base font-semibold text-amber-300 mb-3">
            Required Skills
          </h3>
          <div className="flex flex-wrap gap-2">
            {job.skills.map((skill) => (
              <span
                key={skill}
                className="text-sm bg-market-500/8 text-market-500/80 border border-market-500/15 px-3 py-1 rounded-full"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {actionError && (
        <div className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {actionError}
        </div>
      )}

      <div className="mt-5 flex gap-4">
        <button
          onClick={onShare}
          className="text-xs text-market-400 hover:text-market-300 underline"
        >
          Share job
        </button>
        {isClient && job.visibility === "invite_only" && (
          <button
            onClick={onInvite}
            className="text-xs text-market-400 hover:text-market-300 underline"
          >
            Invite freelancer
          </button>
        )}
      </div>
    </div>
  );
}

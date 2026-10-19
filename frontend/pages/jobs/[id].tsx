import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import type { GetServerSideProps } from "next";

import SubmitDeliverableHash from "@/components/SubmitDeliverableHash";
import TimeTracker from "@/components/TimeTracker";
import ShareJobModal from "@/components/ShareJobModal";

import JobDetailHead from "@/components/JobDetailHead";
import JobDetailSkeleton from "@/components/JobDetailSkeleton";
import JobDetailCard from "@/components/JobDetailCard";
import JobApplicationsSection from "@/components/JobApplicationsSection";
import JobApplySection from "@/components/JobApplySection";
import JobEscrowSection from "@/components/JobEscrowSection";
import JobCertificateSection from "@/components/JobCertificateSection";
import JobRatingSection from "@/components/JobRatingSection";
import JobDisputeModal from "@/components/JobDisputeModal";
import JobInviteModal from "@/components/JobInviteModal";

import { usePriceContext } from "@/contexts/PriceContext";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import { useRealtimeBids } from "@/hooks/useRealtimeBids";

import {
  fetchJob,
  fetchApplications,
  fetchApplicationsPage,
  acceptApplication,
} from "@/lib/api";
import { optionalClientEnv } from "@/lib/env";
import type { Application, Job } from "@/utils/types";

// ── Site-wide canonical origin used in OG/Twitter meta tags (#487) ─────────
const SITE_URL =
  optionalClientEnv(
    "NEXT_PUBLIC_SITE_URL",
    "https://marketpay.stellar.org",
  ).replace(/\/$/, "");
const BACKEND_URL =
  optionalClientEnv("NEXT_PUBLIC_API_URL", "http://localhost:4000").replace(/\/$/, "");

interface JobDetailProps {
  publicKey: string | null;
  onConnect: (pk: string) => void;
  /** Server-rendered snapshot of the job used for SEO/social meta tags. */
  ssrJob?: Pick<
    Job,
    | "id"
    | "title"
    | "description"
    | "category"
    | "budget"
    | "currency"
    | "status"
    | "skills"
    | "clientAddress"
    | "createdAt"
  > | null;
  /** Origin used for canonical / og:url / og:image — request-host or build-time fallback. */
  ogBaseUrl: string;
}

/**
 * Server-side data fetch used to populate Open Graph and Twitter Card
 * meta tags before HTML reaches the social-media crawler.
 */
export const getServerSideProps: GetServerSideProps<
  Pick<JobDetailProps, "ssrJob" | "ogBaseUrl">
> = async ({ params, req }) => {
  const jobId = typeof params?.id === "string" ? params.id : "";
  const host =
    (req?.headers?.["x-forwarded-host"] as string | undefined) ||
    (req?.headers?.host as string | undefined) ||
    "";
  const proto =
    (req?.headers?.["x-forwarded-proto"] as string | undefined) ||
    (req?.headers?.["x-forwarded-protocol"] as string | undefined) ||
    "https";
  const ogBaseUrl = host
    ? `${proto}://${host}`
    : SITE_URL;

  if (!jobId) return { notFound: true };

  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (req?.headers?.cookie) headers.cookie = req.headers.cookie;
    if (req?.headers?.["user-agent"]) headers["user-agent"] = req.headers["user-agent"];

    const res = await fetch(`${BACKEND_URL}/api/jobs/${encodeURIComponent(jobId)}`, {
      headers,
      cache: "no-store",
    });
    if (res.status === 404) return { notFound: true };
    if (!res.ok) return { props: { ssrJob: null, ogBaseUrl } };
    const body = await res.json();
    const data = body?.data;
    if (!body?.success || !data || typeof data !== "object" || !data.id) {
      return { props: { ssrJob: null, ogBaseUrl } };
    }
    const ssrJob: JobDetailProps["ssrJob"] = {
      id: String(data.id),
      title: String(data.title || ""),
      description: String(data.description || ""),
      category: String(data.category || ""),
      budget: String(data.budget || ""),
      currency: String(data.currency || "XLM") as Job["currency"],
      status: String(data.status || "open") as Job["status"],
      skills: Array.isArray(data.skills) ? data.skills.map(String) : [],
      clientAddress: String(data.clientAddress || ""),
      createdAt: String(data.createdAt || ""),
    };
    return { props: { ssrJob, ogBaseUrl } };
  } catch {
    return { props: { ssrJob: null, ogBaseUrl } };
  }
};

export default function JobDetail({ publicKey, onConnect, ssrJob, ogBaseUrl }: JobDetailProps) {
  const { xlmPriceUsd } = usePriceContext();
  const router = useRouter();
  const jobId = typeof router.query.id === "string" ? router.query.id : null;

  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [applicationsCursor, setApplicationsCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMoreApplications, setLoadingMoreApplications] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [prefillData, setPrefillData] = useState<any>(null);

  const { addRecentJob } = useRecentlyViewed();

  const isClient = Boolean(publicKey && job?.clientAddress === publicKey);
  const isFreelancer = Boolean(publicKey && job?.freelancerAddress === publicKey);
  const hasApplied = applications.some((a) => a.freelancerAddress === publicKey);

  const fetchAppsForJob = useCallback(async (): Promise<Application[]> => {
    if (!jobId) return [];
    try {
      return await fetchApplications(jobId);
    } catch {
      return [];
    }
  }, [jobId]);

  const {
    applications: realtimeApplications,
  } = useRealtimeBids({
    jobId: jobId ?? "",
    initialApplications: applications,
    fetchApplications: fetchAppsForJob,
  });

  useEffect(() => {
    if (!jobId || !router.isReady) return;

    const { prefill } = router.query;
    if (typeof prefill === "string") {
      try {
        setPrefillData(JSON.parse(Buffer.from(prefill, "base64").toString("utf8")));
      } catch {
        setPrefillData(null);
      }
    }

    Promise.all([fetchJob(jobId), fetchApplicationsPage(jobId)])
      .then(([loadedJob, applicationsPage]) => {
        setJob(loadedJob);
        setApplications(applicationsPage.applications);
        setApplicationsCursor(applicationsPage.nextCursor);
        addRecentJob(jobId);
      })
      .catch(() => router.push("/jobs"))
      .finally(() => setLoading(false));
  }, [jobId, router.isReady, router, addRecentJob]);

  const loadMoreApplications = async () => {
    if (!jobId || !applicationsCursor || loadingMoreApplications) return;
    setLoadingMoreApplications(true);
    try {
      const page = await fetchApplicationsPage(jobId, applicationsCursor);
      setApplications((prev) => [...prev, ...page.applications]);
      setApplicationsCursor(page.nextCursor);
    } catch {
      setActionError("Failed to load more applications.");
    } finally {
      setLoadingMoreApplications(false);
    }
  };

  const handleAcceptApplication = async (applicationId: string) => {
    if (!publicKey || !jobId) return;
    try {
      setActionError(null);
      await acceptApplication(applicationId, publicKey);
      const [updatedJob, updatedApplications] = await Promise.all([
        fetchJob(jobId),
        fetchApplications(jobId),
      ]);
      setJob(updatedJob);
      setApplications(updatedApplications);
    } catch {
      setActionError("Failed to accept application.");
    }
  };

  if (loading) {
    return <JobDetailSkeleton />;
  }

  if (!job) {
    return (
      <>
        <JobDetailHead job={null} ssrJob={ssrJob} ogBaseUrl={ogBaseUrl} />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 text-center">
          <p className="text-amber-700">Loading job…</p>
        </div>
      </>
    );
  }

  return (
    <>
      <JobDetailHead job={job} ssrJob={ssrJob} ogBaseUrl={ogBaseUrl} />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 animate-fade-in">
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-amber-800 hover:text-amber-400 transition-colors mb-6 min-h-[44px]"
        >
          ← Back to Jobs
        </Link>

        {/* ── Job detail card ── */}
        <JobDetailCard
          job={job}
          applicationCount={realtimeApplications.length}
          xlmPriceUsd={xlmPriceUsd}
          isClient={isClient}
          actionError={actionError}
          onShare={() => setShowShareModal(true)}
          onInvite={() => setShowInviteModal(true)}
        />

        {/* ── TimeTracker ── */}
        {(isFreelancer || isClient) && job.status === "in_progress" && (
          <TimeTracker jobId={job.id} isFreelancer={isFreelancer} isClient={isClient} />
        )}

        {isFreelancer && job.status === "in_progress" && publicKey && (
          <SubmitDeliverableHash jobId={job.id} freelancerAddress={publicKey} />
        )}

        {/* ── Applications list (client only, real-time via RealtimeBidComparison) ── */}
        <JobApplicationsSection
          job={job}
          applications={applications}
          applicationsCursor={applicationsCursor}
          isClient={isClient}
          clientAddress={publicKey || job.clientAddress}
          fetchApplications={fetchAppsForJob}
          onAcceptApplication={handleAcceptApplication}
          onLoadMore={loadMoreApplications}
          loadingMore={loadingMoreApplications}
        />

        {/* ── Apply section (non-client, open jobs) ── */}
        <JobApplySection
          job={job}
          publicKey={publicKey}
          isClient={isClient}
          hasApplied={hasApplied}
          prefillData={prefillData}
          onApplicationSuccess={() => {
            fetchApplicationsPage(job.id).then((page) => {
              setApplications(page.applications);
              setApplicationsCursor(page.nextCursor);
            });
          }}
        />

        {/* ── Escrow timeout countdown + refund UI & release ── */}
        <JobEscrowSection
          job={job}
          isClient={isClient}
          publicKey={publicKey}
          onConnect={onConnect}
          onJobUpdated={setJob}
        />

        {/* ── Proof-of-work certificate (after completion) ── */}
        <JobCertificateSection
          job={job}
          publicKey={publicKey}
          isClient={isClient}
        />

        {/* ── Rating form (after completion) ── */}
        <JobRatingSection
          job={job}
          publicKey={publicKey}
          isClient={isClient}
          isFreelancer={isFreelancer}
        />
      </div>

      {/* ── Modals ── */}
      {showShareModal && (
        <ShareJobModal job={job} onClose={() => setShowShareModal(false)} />
      )}

      {/* ── Dispute modal ── */}
      <JobDisputeModal
        job={job}
        publicKey={publicKey}
        isOpen={showDisputeModal}
        onClose={() => setShowDisputeModal(false)}
        onJobUpdated={setJob}
      />

      {/* ── Invite Freelancer modal ── */}
      <JobInviteModal
        job={job}
        publicKey={publicKey}
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
      />
    </>
  );
}

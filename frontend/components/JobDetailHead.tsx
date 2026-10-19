import Head from "next/head";
import type { Job } from "@/utils/types";
import { formatXLM } from "@/utils/format";
import { optionalClientEnv } from "@/lib/env";

const SITE_URL =
  optionalClientEnv(
    "NEXT_PUBLIC_SITE_URL",
    "https://marketpay.stellar.org",
  ).replace(/\/$/, "");
const TWITTER_SITE_HANDLE = optionalClientEnv("NEXT_PUBLIC_TWITTER_SITE", "");

export interface JobDetailHeadProps {
  job: Job | null;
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
  ogBaseUrl: string;
}

function truncate(text: string, max = 200): string {
  if (!text) return "";
  if (text.length <= max) return text;
  const slice = text.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? slice.slice(0, lastSpace) : slice).trim()}…`;
}

export default function JobDetailHead({ job, ssrJob, ogBaseUrl }: JobDetailHeadProps) {
  const baseUrl = ogBaseUrl || SITE_URL;

  const ogImageUrlFor = (id: string | undefined) =>
    id ? `${baseUrl}/api/og/${id}` : `${baseUrl}/api/og/missing`;

  if (!job) {
    const metaJob = ssrJob ?? null;
    const metaTitle = metaJob?.title
      ? `${metaJob.title} - Stellar MarketPay`
      : "Job - Stellar MarketPay";
    const metaDescription = truncate(metaJob?.description || "", 200);
    const metaUrl = `${baseUrl}/jobs/${metaJob?.id || ""}`;
    const metaImage = ogImageUrlFor(metaJob?.id);

    return (
      <Head>
        <title>{metaTitle}</title>
        <meta name="description" content={metaDescription} />
        <link rel="canonical" href={metaUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Stellar MarketPay" />
        <meta property="og:title" content={metaJob?.title || "Open job on Stellar MarketPay"} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:url" content={metaUrl} />
        <meta property="og:image" content={metaImage} />
        <meta property="og:image:secure_url" content={metaImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={`${metaJob?.title || "Job preview"} on Stellar MarketPay`} />
        <meta property="og:locale" content="en_US" />
        <meta name="twitter:card" content="summary_large_image" />
        {TWITTER_SITE_HANDLE ? (
          <meta name="twitter:site" content={TWITTER_SITE_HANDLE} />
        ) : null}
        <meta name="twitter:title" content={metaJob?.title || "Open job on Stellar MarketPay"} />
        <meta name="twitter:description" content={metaDescription} />
        <meta name="twitter:image" content={metaImage} />
        <meta name="twitter:image:alt" content={`${metaJob?.title || "Job preview"} on Stellar MarketPay`} />
      </Head>
    );
  }

  const ogTitle = job.title;
  const ogDescription = truncate(job.description, 200);
  const ogUrl = `${baseUrl}/jobs/${job.id}`;
  const ogImage = ogImageUrlFor(job.id);
  const ogBudget = `${formatXLM(job.budget, 2)} ${job.currency}`.trim();

  return (
    <Head>
      <title>{job.title} - Stellar MarketPay</title>
      <meta name="description" content={ogDescription} />
      <link rel="canonical" href={ogUrl} />

      {/* ── Open Graph (#487) ───────────────────────────────────────── */}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Stellar MarketPay" />
      <meta property="og:title" content={ogTitle} />
      <meta property="og:description" content={ogDescription} />
      <meta property="og:url" content={ogUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:secure_url" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={`${job.title} — ${ogBudget} on Stellar MarketPay`} />
      <meta property="og:locale" content="en_US" />

      {/* ── Twitter Card (#487) ─────────────────────────────────────── */}
      <meta name="twitter:card" content="summary_large_image" />
      {TWITTER_SITE_HANDLE ? (
        <meta name="twitter:site" content={TWITTER_SITE_HANDLE} />
      ) : null}
      <meta name="twitter:title" content={ogTitle} />
      <meta name="twitter:description" content={ogDescription} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={`${job.title} — ${ogBudget} on Stellar MarketPay`} />
    </Head>
  );
}

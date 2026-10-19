import type { Application, Job } from "@/utils/types";
import RealtimeBidComparison from "@/components/RealtimeBidComparison";

export interface JobApplicationsSectionProps {
  job: Job;
  applications: Application[];
  applicationsCursor: string | null;
  isClient: boolean;
  clientAddress: string;
  fetchApplications: () => Promise<Application[]>;
  onAcceptApplication: (applicationId: string) => Promise<void>;
  onLoadMore: () => Promise<void>;
  loadingMore: boolean;
}

export default function JobApplicationsSection({
  job,
  applications,
  applicationsCursor,
  isClient,
  clientAddress,
  fetchApplications,
  onAcceptApplication,
  onLoadMore,
  loadingMore,
}: JobApplicationsSectionProps) {
  if (!isClient) return null;

  return (
    <div className="mb-6">
      <RealtimeBidComparison
        jobId={job.id}
        initialApplications={applications}
        isClient={isClient}
        clientAddress={clientAddress}
        fetchApplications={fetchApplications}
        onAcceptApplication={onAcceptApplication}
      />
      {applicationsCursor && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={loadingMore}
          className="btn-secondary mt-4 w-full"
        >
          {loadingMore ? "Loading applications..." : "Load more applications"}
        </button>
      )}
    </div>
  );
}

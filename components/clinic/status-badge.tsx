import { LISTING_STATUS_LABELS, type ListingStatus } from "@/lib/constants";

const STYLES: Record<ListingStatus, string> = {
  pending: "bg-peach-light text-ink",
  needs_changes: "bg-blush text-ink",
  published: "bg-mint text-forest",
  adopted: "bg-peach text-ink",
  removed: "bg-ink-muted/15 text-ink",
};

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-0.5 text-sm font-bold ${STYLES[status]}`}>
      {LISTING_STATUS_LABELS[status]}
    </span>
  );
}

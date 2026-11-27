import { FeedSkeleton } from "@/components/FeedSkeleton";

/** Shown instantly while any signed-in page (feed, /new, friends, profiles…) loads on the server. */
export default function Loading() {
  return <FeedSkeleton />;
}

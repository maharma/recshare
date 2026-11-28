import { FeedbackForm } from "@/components/FeedbackForm";

export const metadata = { title: "Send feedback · Tipster" };

export default function FeedbackPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Send feedback</h1>
        <p className="text-sm text-muted">Found a bug or have an idea? We read every message.</p>
      </div>
      <div className="card p-5">
        <FeedbackForm />
      </div>
    </div>
  );
}

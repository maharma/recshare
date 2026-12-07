import { FeedbackForm } from "@/components/FeedbackForm";
import { getOptionalSession } from "@/lib/session";

export const metadata = { title: "Send feedback · Tipster", robots: { index: false } };

export default async function FeedbackPage() {
  const session = await getOptionalSession();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Send feedback</h1>
        <p className="text-sm text-muted">
          Found a bug or have an idea? We read every message.
          {!session && " No account needed: feedback you send here is anonymous."}
        </p>
      </div>
      <div className="card p-5">
        <FeedbackForm />
      </div>
    </div>
  );
}

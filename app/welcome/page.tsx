import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { ProfileForm } from "@/components/ProfileForm";

export const metadata = { title: "Welcome · RecShare" };

export default async function WelcomePage() {
  const { supabase, user, profile } = await getSession();
  if (profile.display_name) redirect("/");

  const { data: contacts } = await supabase
    .from("profile_contacts")
    .select("email, phone")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-2xl">👋</div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome to RecShare</h1>
          <p className="mt-1 text-sm text-muted">Tell your friends who you are.</p>
        </div>
        <div className="card p-6 shadow-sm">
          <ProfileForm
            profile={profile}
            contacts={contacts}
            signInEmail={user.email || null}
            signInPhone={user.phone || null}
            onboarding
          />
        </div>
      </div>
    </main>
  );
}

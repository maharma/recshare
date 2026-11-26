import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/session";
import { ProfileForm } from "@/components/ProfileForm";

export const metadata = { title: "Edit profile · RecShare" };

export default async function EditProfilePage() {
  const { supabase, user, profile } = await getSession();
  const { data: contacts } = await supabase
    .from("profile_contacts")
    .select("email, phone")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <div className="space-y-5">
      <Link href="/me" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} /> Back
      </Link>
      <h1 className="text-xl font-bold tracking-tight">Edit profile</h1>
      <div className="card p-5">
        <ProfileForm
          profile={profile}
          contacts={contacts}
          signInEmail={user.email || null}
          signInPhone={user.phone || null}
        />
      </div>
    </div>
  );
}

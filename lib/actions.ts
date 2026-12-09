"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailNotificationsFrom } from "@/lib/email";
import { ownVersionOf } from "@/lib/queries";
import { RETURN_COOKIE, returnPathFromCookie } from "@/lib/returnTo";
import { isCategory, MAX_PHOTOS } from "@/lib/types";
import { isValidSubscription, pushAdmin, pushNotificationsFrom, pushTest } from "@/lib/push";

export type FormState = { error?: string; message?: string } | undefined;

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function str(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, user: data.user };
}

/** Pushes and emails the notifications this person just caused. Run it in `after()`, so it never delays them. */
function notifyFrom(userId: string) {
  return Promise.allSettled([pushNotificationsFrom(userId), emailNotificationsFrom(userId)]);
}

/** Uploads an optional image from the form to the user's folder; returns its public URL. */
async function uploadImage(supabase: SupabaseClient, userId: string, file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return { url: null as string | null };
  if (!file.type.startsWith("image/")) return { error: "Please upload an image file." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "Image must be 5 MB or smaller." };

  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("rec-images").upload(path, file, { contentType: file.type });
  if (error) return { error: `Image upload failed: ${error.message}` };
  return { url: supabase.storage.from("rec-images").getPublicUrl(path).data.publicUrl };
}

/** Whether a URL is a photo in the user's own folder of our image bucket, as uploaded by `uploadPhoto`. */
function isOwnPhoto(url: string, userId: string) {
  try {
    const u = new URL(url);
    return (
      u.origin === new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin &&
      u.pathname.startsWith(`/storage/v1/object/public/rec-images/${userId}/`) &&
      !u.pathname.includes("..") &&
      !u.search &&
      !u.hash
    );
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Feedback
// ---------------------------------------------------------------------------

const MAX_FEEDBACK_CHARS = 2000;

/** Signed in, the feedback records who sent it. Signed out, it's anonymous. */
export async function sendFeedback(_prev: FormState, formData: FormData): Promise<FormState> {
  const message = str(formData, "message");
  if (!message) return { error: "Please write your feedback first." };
  if (message.length > MAX_FEEDBACK_CHARS) return { error: "Please keep feedback under 2,000 characters." };
  const sent: FormState = { message: "Thanks! Your feedback has been sent." };
  // A field people can't see (FeedbackForm), so only bots fill it in. Act as if it worked so they move on.
  if (str(formData, "website")) return sent;

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  // Visitors can't write to the table themselves, so the server sends theirs with the secret key.
  const db = data.user ? supabase : createAdminClient();
  if (!db) return { error: "Feedback can't be sent right now. Please try again later." };
  const { error } = await db.from("feedback").insert({ message });
  if (error) return { error: error.message };
  return sent;
}

// ---------------------------------------------------------------------------
// Auth / profile
// ---------------------------------------------------------------------------

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();

  const displayName = str(formData, "display_name");
  const bio = str(formData, "bio");
  if (!displayName) return { error: "Please enter your name." };
  if (displayName.length > 60) return { error: "Name must be 60 characters or fewer." };
  if (bio.length > 280) return { error: "Bio must be 280 characters or fewer." };

  const avatar = await uploadImage(supabase, user.id, formData.get("avatar"));
  if (avatar.error) return { error: avatar.error };

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName, bio: bio || null, ...(avatar.url ? { avatar_url: avatar.url } : {}) })
    .eq("id", user.id);
  if (error) return { error: error.message };

  // The sign-in identifier is verified and fixed; the other one is optional and helps friends find you.
  const contacts: { email?: string | null; phone?: string | null } = {};
  if (!user.email) {
    const email = str(formData, "email").toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "That email doesn't look right." };
    contacts.email = email || null;
  }
  if (!user.phone) {
    const phone = str(formData, "phone").replace(/[^0-9]/g, "");
    if (phone && (phone.length < 6 || phone.length > 15))
      return { error: "Enter the mobile number with country code, e.g. 919876543210." };
    contacts.phone = phone || null;
  }
  if (Object.keys(contacts).length) {
    const { error: cErr } = await supabase.from("profile_contacts").update(contacts).eq("user_id", user.id);
    if (cErr) {
      return {
        error: cErr.code === "23505" ? "That email or number is already used by another account." : cErr.message,
      };
    }
  }

  revalidatePath("/", "layout");
  if (str(formData, "next") === "home") {
    // Signed up from a shared recommendation: go back to it now that they have a name.
    const jar = await cookies();
    const back = returnPathFromCookie(jar.get(RETURN_COOKIE)?.value);
    jar.delete(RETURN_COOKIE);
    redirect(back ?? "/");
  }
  return { message: "Profile saved." };
}

// ---------------------------------------------------------------------------
// Recommendations
// ---------------------------------------------------------------------------

export async function saveRecommendation(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();

  const id = str(formData, "id");
  const category = str(formData, "category");
  const title = str(formData, "title");
  const description = str(formData, "description");
  let linkUrl = str(formData, "link_url");
  const location = str(formData, "location_text");
  const ratingRaw = str(formData, "rating");

  if (!isCategory(category)) return { error: "Pick a category." };
  if (!title) return { error: "Give it a title." };
  if (title.length > 120) return { error: "Title must be 120 characters or fewer." };
  if (description.length > 2000) return { error: "Description is too long." };
  if (linkUrl && !/^https?:\/\//i.test(linkUrl)) linkUrl = `https://${linkUrl}`;
  if (linkUrl) {
    try {
      new URL(linkUrl);
    } catch {
      return { error: "That link doesn't look right." };
    }
  }
  const rating = ratingRaw ? Number(ratingRaw) : null;
  if (rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 5))
    return { error: "Rating must be 1–5." };

  // Optional: it can be saved now and sent to friends later, or just shared by link.
  const recipients = pickedRecipients(formData);

  // The browser uploads photos itself (RecForm) and sends their URLs, in order.
  const photos = [...new Set(formData.getAll("image_urls").filter((v): v is string => typeof v === "string"))];
  if (photos.length > MAX_PHOTOS) return { error: `Add up to ${MAX_PHOTOS} photos.` };
  if (!photos.every((url) => isOwnPhoto(url, user.id))) return { error: "A photo couldn't be saved. Please add it again." };

  const fields = {
    category,
    title,
    description: description || null,
    link_url: linkUrl || null,
    location_text: location || null,
    rating,
    is_public: formData.get("is_public") === "on",
    image_urls: photos,
  };

  let recId = id;
  if (id) {
    const { error } = await supabase
      .from("recommendations")
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await supabase
      .from("recommendations")
      .insert({ ...fields, user_id: user.id })
      .select("id")
      .single();
    if (error) return { error: error.message };
    recId = data.id;
  }

  const recipErr = await setRecipients(supabase, recId, recipients);
  if (recipErr) {
    // Sending failed, so don't leave a half-made new one behind: trying again would make a duplicate.
    if (!id) await supabase.from("recommendations").delete().eq("id", recId).eq("user_id", user.id);
    return { error: recipErr };
  }

  after(() => notifyFrom(user.id));
  revalidatePath("/");
  redirect(`/r/${recId}`);
}

/**
 * Sends a recommendation to more friends. Only adds people: nobody it went to before is removed or notified again.
 *
 * One you received goes out as your own recommendation of the same thing. The original stays as its author left it:
 * they chose who sees it, so their note, rating and photo are not copied.
 */
export async function sendToMore(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const recipients = pickedRecipients(formData);
  if (!recipients.length) return { error: "Pick at least one friend to send it to." };

  const note = str(formData, "description");
  if (note.length > 2000) return { error: "Description is too long." };

  // Yours, or one a friend sent you (RLS).
  const { data: rec } = await supabase
    .from("recommendations")
    .select("id, user_id, category, title, link_url, location_text")
    .eq("id", str(formData, "id"))
    .maybeSingle();
  if (!rec) return { error: "That recommendation isn't there anymore." };

  let ownId: string | undefined = rec.id;
  let created = false;
  if (rec.user_id !== user.id) {
    const { own, error: ownErr } = await ownVersionOf(supabase, user.id, rec);
    if (ownErr) return { error: ownErr.message };
    ownId = own?.id;
    if (!ownId) {
      const { category, title, link_url, location_text } = rec;
      const { data, error } = await supabase
        .from("recommendations")
        .insert({ category, title, link_url, location_text, description: note || null, user_id: user.id })
        .select("id")
        .single();
      if (error) return { error: error.message };
      ownId = data.id as string;
      created = true;
    }
  }

  const error = await addRecipients(supabase, ownId!, recipients);
  if (error) {
    // Don't leave a brand-new recommendation behind that nobody was sent.
    if (created) await supabase.from("recommendations").delete().eq("id", ownId!).eq("user_id", user.id);
    return { error };
  }

  after(() => notifyFrom(user.id));
  revalidatePath("/");
  redirect(`/r/${ownId}`);
}

/** The friends chosen in the recipient picker, without repeats. */
function pickedRecipients(formData: FormData) {
  return [...new Set(formData.getAll("recipients").filter((v): v is string => typeof v === "string" && !!v))];
}

/** Adds recipients, skipping anyone who already has it. RLS only allows current friends. Returns an error message. */
async function addRecipients(supabase: SupabaseClient, recId: string, recipients: string[]) {
  if (!recipients.length) return null;
  // Someone who only opened its link gets it properly sent now (and notified), so swap their row.
  const { error: swapErr } = await supabase
    .from("recommendation_recipients")
    .delete()
    .eq("recommendation_id", recId)
    .eq("via_link", true)
    .in("recipient_id", recipients);
  if (swapErr) return swapErr.message;
  const { error } = await supabase.from("recommendation_recipients").upsert(
    recipients.map((recipient_id) => ({ recommendation_id: recId, recipient_id })),
    { onConflict: "recommendation_id,recipient_id", ignoreDuplicates: true },
  );
  if (!error) return null;
  return error.code === "42501" ? "You can only send recommendations to your friends." : error.message;
}

/** Makes the friends a recommendation was sent to exactly `recipients`. People who opened its link keep it. */
async function setRecipients(supabase: SupabaseClient, recId: string, recipients: string[]) {
  const { data: current, error: readErr } = await supabase
    .from("recommendation_recipients")
    .select("recipient_id")
    .eq("recommendation_id", recId)
    .eq("via_link", false);
  if (readErr) return readErr.message;
  const have = new Set((current ?? []).map((r) => r.recipient_id as string));
  const toRemove = [...have].filter((r) => !recipients.includes(r));

  const addErr = await addRecipients(
    supabase,
    recId,
    recipients.filter((r) => !have.has(r)),
  );
  if (addErr) return addErr;
  if (toRemove.length) {
    const { error } = await supabase
      .from("recommendation_recipients")
      .delete()
      .eq("recommendation_id", recId)
      .in("recipient_id", toRemove);
    if (error) return error.message;
  }
  return null;
}

/**
 * Makes one of your recommendations public (on Explore, and anyone with the link can see it) or private (only you and
 * recipients).
 */
export async function setRecommendationPublic(id: string, isPublic: boolean): Promise<{ error?: string }> {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("recommendations")
    .update({ is_public: isPublic === true })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { error: "Couldn't save that. Please try again." };
  revalidatePath(`/r/${id}`);
  revalidatePath("/me");
  return {};
}

export async function deleteRecommendation(formData: FormData) {
  const { supabase, user } = await requireUser();
  await supabase.from("recommendations").delete().eq("id", str(formData, "id")).eq("user_id", user.id);
  revalidatePath("/");
  redirect("/me");
}

export async function toggleLike(formData: FormData) {
  const { supabase, user } = await requireUser();
  const id = str(formData, "id");
  if (str(formData, "liked") === "true") {
    await supabase.from("recommendation_likes").delete().eq("recommendation_id", id).eq("user_id", user.id);
  } else {
    await supabase.from("recommendation_likes").insert({ recommendation_id: id, user_id: user.id });
  }
  revalidatePath("/", "layout");
}

/** Adds a recommendation to your watch list, ignores it, or (kind = "") clears the mark. */
export async function setMark(recId: string, kind: "watch" | "ignore" | "") {
  const { supabase, user } = await requireUser();
  const table = () => supabase.from("recommendation_marks");
  let error: { message: string } | null = null;

  if (!kind) {
    ({ error } = await table().delete().eq("user_id", user.id).eq("recommendation_id", recId));
  } else {
    // Not an upsert: ON CONFLICT DO UPDATE needs UPDATE rights on every column, but users may only
    // change `kind` / `created_at`. Update an existing mark, else insert a new one.
    const res = await table()
      .update({ kind, created_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .eq("recommendation_id", recId)
      .select("recommendation_id");
    error = res.error;
    if (!error && !res.data?.length) {
      ({ error } = await table().insert({ user_id: user.id, recommendation_id: recId, kind }));
    }
  }

  if (error) return { error: "Couldn't save that. Please try again." };
  revalidatePath("/", "layout");
  return {};
}

// ---------------------------------------------------------------------------
// Friends
// ---------------------------------------------------------------------------

export type PersonResult = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  relation: "friends" | "outgoing" | "incoming" | null;
};

/** People search for the add-friend box: partial name, or a full email / mobile number. */
export async function searchPeople(query: string): Promise<{ results: PersonResult[]; error?: string }> {
  const { supabase } = await requireUser();
  const q = query.trim();
  if (q.length < 2) return { results: [] };
  const { data, error } = await supabase.rpc("search_users", { q });
  if (error) return { results: [], error: error.message };
  return { results: (data ?? []) as PersonResult[] };
}

export async function sendFriendRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const targetId = str(formData, "user_id");
  if (!targetId) return { error: "Pick someone to add." };
  if (targetId === user.id) return { error: "That's you!" };

  const { data: target } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", targetId)
    .maybeSingle();
  if (!target) return { error: "That person isn't on Tipster anymore." };
  const name = target.display_name || "They";

  const { data: existing } = await supabase
    .from("friendships")
    .select("id, status, requester_id")
    .or(
      `and(requester_id.eq.${user.id},addressee_id.eq.${target.id}),and(requester_id.eq.${target.id},addressee_id.eq.${user.id})`,
    )
    .maybeSingle();

  if (existing?.status === "accepted") return { message: `You're already friends with ${name}.` };
  if (existing && existing.requester_id === target.id) {
    // They already asked us: accept it.
    await supabase.from("friendships").update({ status: "accepted" }).eq("id", existing.id);
    after(() => notifyFrom(user.id));
    revalidatePath("/", "layout");
    return { message: `${name} had already sent you a request. You're now friends!` };
  }
  if (existing) return { message: `Request to ${name} is still pending.` };

  const { error: insErr } = await supabase
    .from("friendships")
    .insert({ requester_id: user.id, addressee_id: target.id });
  if (insErr) return { error: insErr.message };

  after(() => notifyFrom(user.id));
  revalidatePath("/friends");
  return { message: `Friend request sent to ${name}.` };
}

export async function respondFriendRequest(formData: FormData) {
  const { supabase, user } = await requireUser();
  const id = str(formData, "id");
  if (str(formData, "accept") === "true") {
    await supabase.from("friendships").update({ status: "accepted" }).eq("id", id).eq("addressee_id", user.id);
    after(() => notifyFrom(user.id));
  } else {
    await supabase.from("friendships").delete().eq("id", id);
  }
  revalidatePath("/", "layout");
}

export async function removeFriendship(formData: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("friendships").delete().eq("id", str(formData, "id"));
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

/** Marks your unread notifications read: all of them, or only those about one recommendation. */
export async function markNotificationsRead(recommendationId?: string) {
  const { supabase, user } = await requireUser();
  let query = supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (typeof recommendationId === "string") query = query.eq("recommendation_id", recommendationId);
  await query;
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Push notifications (this device's subscription; sending lives in lib/push.ts)
// ---------------------------------------------------------------------------

/** Saves this device's push subscription for the signed-in user (moving it over if another account had it). */
export async function savePushSubscription(sub: unknown): Promise<{ error?: string }> {
  const { user } = await requireUser();
  if (!isValidSubscription(sub)) return { error: "This browser gave an unexpected push subscription." };
  const admin = pushAdmin();
  if (!admin) return { error: "Push notifications aren't set up on this server." };
  const { error } = await admin
    .from("push_subscriptions")
    .upsert(
      { endpoint: sub.endpoint, user_id: user.id, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      { onConflict: "endpoint" },
    );
  return error ? { error: "Couldn't turn on notifications. Please try again." } : {};
}

/** Stops pushes to this device (turning notifications off, or signing out). */
export async function deletePushSubscription(endpoint: string) {
  const { user } = await requireUser();
  if (typeof endpoint !== "string") return;
  await pushAdmin()?.from("push_subscriptions").delete().eq("endpoint", endpoint).eq("user_id", user.id);
}

/** Turns notification emails on or off for the signed-in user (sending lives in lib/email.ts). */
export async function setEmailNotifications(on: boolean): Promise<{ error?: string }> {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("profile_contacts")
    .update({ email_notifications: on === true })
    .eq("user_id", user.id);
  if (error) return { error: "Couldn't save that. Please try again." };
  revalidatePath("/notifications");
  return {};
}

export async function sendTestPush(): Promise<{ error?: string }> {
  const { user } = await requireUser();
  if (!pushAdmin()) return { error: "Push notifications aren't set up on this server." };
  const sent = await pushTest(user.id);
  return sent ? {} : { error: "Couldn't reach this device. Try turning notifications off and on again." };
}

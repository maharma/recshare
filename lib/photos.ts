import { createClient } from "@/lib/supabase/client";

// Browser-only helpers for recommendation photos. They upload straight to Storage rather than through a server action,
// because several photos would be more than a request to the server may carry.

/** The rec-images bucket refuses bigger files. */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 2048;

/**
 * Shrinks a photo to at most 2048 px on its longest side and saves it as a JPEG. That keeps uploads small, and drops
 * its EXIF data, such as where it was taken. GIFs are kept as they are so they still move, and so is anything the
 * browser can't decode.
 */
export async function preparePhoto(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // JPEG has no transparency: put see-through PNGs on white rather than black.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

const EXTENSIONS: Record<string, string> = { "image/gif": "gif", "image/png": "png", "image/webp": "webp" };

/** Uploads a photo into the user's own folder (Storage only allows that) and returns its public URL. */
export async function uploadPhoto(userId: string, photo: Blob) {
  const supabase = createClient();
  const path = `${userId}/${crypto.randomUUID()}.${EXTENSIONS[photo.type] ?? "jpg"}`;
  const { error } = await supabase.storage.from("rec-images").upload(path, photo, { contentType: photo.type || "image/jpeg" });
  if (error) throw error;
  return supabase.storage.from("rec-images").getPublicUrl(path).data.publicUrl;
}

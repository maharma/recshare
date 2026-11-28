import { isPlaceId, type PlaceSuggestion } from "@/lib/places";
import { suggestGuard, unavailable } from "@/lib/suggest";

type Prediction = {
  placePrediction?: {
    placeId?: string;
    structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } };
  };
};

/**
 * Google Places suggestions: GET /api/suggest/places?q=moti+mahal,+delhi
 * Names and addresses are only passed through for display. They must not be stored or cached; only the
 * place ID may be kept (Google Places policy).
 */
export async function GET(req: Request) {
  const denied = await suggestGuard();
  if (denied) return denied;

  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!key) return unavailable();
  const input = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 200);
  if (input.length < 3) return Response.json({ results: [] });

  try {
    const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask":
          "suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat.mainText.text,suggestions.placePrediction.structuredFormat.secondaryText.text",
      },
      // Bias to nowhere: otherwise Google favours places near the server, not near the person.
      body: JSON.stringify({
        input,
        languageCode: "en",
        locationBias: { rectangle: { low: { latitude: -90, longitude: -180 }, high: { latitude: 90, longitude: 180 } } },
      }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("places autocomplete failed", res.status);
      return unavailable();
    }
    const body = (await res.json()) as { suggestions?: Prediction[] };
    const results: PlaceSuggestion[] = (body.suggestions ?? []).flatMap(({ placePrediction: p }) =>
      isPlaceId(p?.placeId) && p?.structuredFormat?.mainText?.text
        ? [{ placeId: p.placeId, name: p.structuredFormat.mainText.text, detail: p.structuredFormat.secondaryText?.text ?? "" }]
        : [],
    );
    return Response.json({ results }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return unavailable();
  }
}

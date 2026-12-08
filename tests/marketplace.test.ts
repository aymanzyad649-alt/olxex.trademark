import { describe, expect, it } from "vitest";

const configuredBaseUrl = process.env.APP_BASE_URL;
if (!configuredBaseUrl) {
  throw new Error(
    "APP_BASE_URL is required. Set it to the OLXEX instance under test; refusing an implicit localhost target.",
  );
}

const baseUrl = new URL(configuredBaseUrl);
const isLoopback = ["localhost", "127.0.0.1", "::1"].includes(baseUrl.hostname);
if (
  !["http:", "https:"].includes(baseUrl.protocol) ||
  baseUrl.username ||
  baseUrl.password ||
  (!isLoopback && baseUrl.protocol !== "https:") ||
  baseUrl.hostname === "olxex-production.up.railway.app"
) {
  throw new Error("APP_BASE_URL must be an HTTP(S) local address or HTTPS non-production Staging URL.");
}

type Listing = { id: string; title: string };

function readListings(html: string): Listing[] {
  return [...html.matchAll(/<a\b[^>]*href="\/ads\/([^"?#]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    .flatMap((match) => {
      const id = match[1];
      const body = match[2] ?? "";
      const title = body.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/)?.[1];
      if (!id || id === "new" || !title) return [];

      return [{
        id,
        title: title.replace(/<[^>]+>/g, "").trim(),
      }];
    });
}

function combinedFilterUrl(): string {
  const params = new URLSearchParams({
    q: "حالة ممتازة",
    category: "electronics",
    city: "القاهرة",
    min: "10000",
    max: "30000",
    sort: "cheapest",
  });
  return `/ads?${params}`;
}

async function getHtml(path: string): Promise<{ status: number; html: string }> {
  const target = new URL(path, baseUrl);
  const response = await fetch(target, { redirect: "manual" });
  const location = response.headers.get("location");
  if (
    response.status >= 300 &&
    response.status < 400 &&
    location &&
    new URL(location, target).origin !== baseUrl.origin
  ) {
    throw new Error("OLXEX test target attempted to redirect outside APP_BASE_URL.");
  }

  const html = await response.text();
  if (!html.includes("أوكليكس")) {
    throw new Error("APP_BASE_URL did not return the OLXEX application identity.");
  }
  return { status: response.status, html };
}

describe("marketplace browsing", () => {
  it("combines keyword, category, city, price range, and sort filters", async () => {
    const response = await getHtml(combinedFilterUrl());
    const titles = readListings(response.html).map((listing) => listing.title);

    expect(response.status).toBe(200);
    expect(titles).toEqual([
      "ساعة أبل Watch Series 9 - 45mm",
      "بلايستيشن 5 مع 3 ألعاب",
    ]);
  }, 30000);

  it("preserves the combined filter results and labels after a refresh", async () => {
    const first = await getHtml(combinedFilterUrl());
    const refreshed = await getHtml(combinedFilterUrl());

    expect(readListings(refreshed.html).map((listing) => listing.id)).toEqual(
      readListings(first.html).map((listing) => listing.id),
    );
    expect(refreshed.html).toContain("بحث: حالة ممتازة");
    expect(refreshed.html).toContain("القسم: إلكترونيات");
    expect(refreshed.html).toContain("المدينة: القاهرة");
    expect(refreshed.html).toContain("السعر: 10000 - 30000");
  }, 30000);

  it("clears every filter and restores the unfiltered listing set", async () => {
    const filtered = await getHtml(combinedFilterUrl());
    const unfiltered = await getHtml("/ads");
    const filteredListings = readListings(filtered.html);
    const allListings = readListings(unfiltered.html);

    expect(filtered.html).toMatch(/<a\b[^>]*href="\/ads"[^>]*>مسح الكل<\/a>/);
    expect(allListings.length).toBeGreaterThan(filteredListings.length);
    expect(allListings.some((listing) => listing.title.includes("تويوتا كامري"))).toBe(true);
  }, 30000);

  it("opens a listing directly from its public ad URL", async () => {
    const listingPage = await getHtml("/ads");
    const listing = readListings(listingPage.html).find((item) =>
      item.title.startsWith("آيفون 15 برو"),
    );

    expect(listing).toBeDefined();
    if (!listing) throw new Error("The seeded iPhone listing is missing.");

    const detailPage = await getHtml(`/ads/${listing.id}`);

    expect(detailPage.status).toBe(200);
    expect(detailPage.html).toContain(listing.title);
  }, 30000);
});

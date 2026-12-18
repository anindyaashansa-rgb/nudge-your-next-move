import { describe, expect, it } from "vitest";
import { EMPTY_EVENT, SAMPLE_EVENT, applyEventOverrides, confirmedEvent, eventSource, extractReadableTextFromEventHtml, isSafePublicHttpUrl, localExtractEventFacts, normalizeEventFacts, screenshotError, topicChips } from "./event-input";

const extracted = { name: "Community Night", dateText: null, venue: null, topic: "AI", language: null, format: null, languageEvidence: null, formatEvidence: null };

describe("event intake facts", () => {
  it("preserves a URL without treating it as retrieved event information", () => {
    expect(eventSource("https://lu.ma/community")).toEqual({ sourceUrl: "https://lu.ma/community", details: "" });
  });
  it("can separate supplied details from an unread URL", () => {
    expect(eventSource("https://lu.ma/community\nCommunity Night").details).toBe("Community Night");
  });
  it("keeps missing date and venue empty rather than fabricating facts", () => {
    expect(normalizeEventFacts(extracted)).toEqual({ ...EMPTY_EVENT, name: "Community Night", topic: "AI", startDateTime: undefined, endDateTime: undefined });
  });
  it("does not infer language from the source text language", () => {
    expect(normalizeEventFacts({ ...extracted, language: "English" }, "Community Night").language).toBe("");
  });
  it("requires evidence from the supplied text for event language", () => {
    expect(normalizeEventFacts({ ...extracted, language: "English", languageEvidence: "Language: English" }, "Language: English").language).toBe("English");
    expect(normalizeEventFacts({ ...extracted, language: "English", languageEvidence: "Language: English" }, "Community Night").language).toBe("");
  });
  it("does not assume event format without evidence", () => {
    expect(normalizeEventFacts({ ...extracted, format: "Networking" }, "Community Night").format).toBe("");
  });
  it("requires a title and stores only the reviewed values with confirmation", () => {
    expect(confirmedEvent(EMPTY_EVENT, {})).toBeUndefined();
    const edited = { ...EMPTY_EVENT, name: "My edited title", dateText: "Tomorrow evening" };
    expect(confirmedEvent(edited, { sourceUrl: "https://lu.ma/community" })).toMatchObject({ name: "My edited title", dateText: "Tomorrow evening", confirmed: true, sourceUrl: "https://lu.ma/community", type: "Other" });
    expect(confirmedEvent(edited, {})).not.toHaveProperty("date");
  });
  it("marks the single fictional sample as sample data when confirmed", () => {
    expect(confirmedEvent(SAMPLE_EVENT, { isSample: true })).toMatchObject({ name: "Product & AI Community Night", isSample: true, confirmed: true });
  });
  it("rejects empty, oversized, and unsupported screenshots", () => {
    expect(screenshotError({ type: "image/png", size: 1000 })).toBeNull();
    expect(screenshotError({ type: "image/png", size: 0 })).not.toBeNull();
    expect(screenshotError({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).not.toBeNull();
    expect(screenshotError({ type: "image/heic", size: 1000 })).not.toBeNull();
  });
  it("keeps at most three concise distinct topics", () => {
    expect(topicChips("Product; AI; Careers; Design; AI")).toEqual(["Product", "AI", "Careers"]);
  });
  it("does not invent networking timing from an event start time", () => {
    expect(normalizeEventFacts({ ...extracted, networkingText: "18:00" }, "Event starts at 18:00").networkingText).toBe("");
  });
  it("keeps explicit agenda networking periods with source evidence", () => {
    expect(normalizeEventFacts({ ...extracted, networkingText: "19:30", networkingEvidence: "19:30 Networking" }, "18:00 Talks\n19:30 Networking").networkingText).toBe("19:30");
  });
  it("keeps registration timing only with explicit source evidence", () => {
    expect(normalizeEventFacts({ ...extracted, registrationText: "17:45", registrationEvidence: "17:45 Registration" }, "17:45 Registration").registrationText).toBe("17:45");
    expect(normalizeEventFacts({ ...extracted, registrationText: "17:45", registrationEvidence: "17:45 Registration" }, "Event starts 18:00").registrationText).toBe("");
  });
  it("lets user edits including cleared values override later extraction", () => {
    const updated = applyEventOverrides({ ...EMPTY_EVENT, name: "AI title", venue: "AI venue" }, { name: "My corrected title", venue: "" });
    expect(confirmedEvent(updated, {})).toMatchObject({ name: "My corrected title", venue: undefined });
  });
  it("allows preparation without a date, venue, or language", () => {
    expect(confirmedEvent({ ...EMPTY_EVENT, name: "An event" }, {})).toMatchObject({ name: "An event", dateText: undefined, venue: undefined, language: undefined });
  });

  it("validates public event URLs against localhost/private IP SSRF targets", () => {
    expect(isSafePublicHttpUrl("https://lu.ma/warsaw-fintech")?.hostname).toBe("lu.ma");
    expect(isSafePublicHttpUrl("https://www.meetup.com/warsaw-ai/events/123/")?.hostname).toBe("www.meetup.com");
    expect(isSafePublicHttpUrl("http://localhost:3000/secret")).toBeNull();
    expect(isSafePublicHttpUrl("http://127.0.0.1:8080/admin")).toBeNull();
    expect(isSafePublicHttpUrl("http://169.254.169.254/latest/meta-data")).toBeNull();
    expect(isSafePublicHttpUrl("http://[::1]/test")).toBeNull();
    expect(isSafePublicHttpUrl("ftp://lu.ma/event")).toBeNull();
  });

  it("extracts structured JSON-LD Event facts and visible agenda text from public event HTML", () => {
    const html = `<!doctype html><html><head>
      <title>Warsaw FinTech &amp; AI Night · Luma</title>
      <script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Event",
        name: "Warsaw FinTech & AI Night",
        startDate: "24 December 2026, 18:00",
        location: { "@type": "Place", name: "CIC Warsaw", address: { streetAddress: "Chmielna 73", addressLocality: "Warsaw" } },
        description: "Practical talks on payment reliability and AI product leadership.",
      })}</script>
    </head><body>
      <main>
        <p>18:20 Karolina Wiśniewska, VP Product at PayBridge</p>
        <p>19:30 Open networking</p>
      </main>
    </body></html>`;
    const readable = extractReadableTextFromEventHtml(html);
    expect(readable).toContain("Title: Warsaw FinTech & AI Night");
    expect(readable).toContain("Where: CIC Warsaw, Chmielna 73, Warsaw");
    expect(readable).toContain("Karolina Wiśniewska");
    const parsed = localExtractEventFacts(readable);
    expect(parsed.name).toBe("Warsaw FinTech & AI Night");
    expect(parsed.venue).toBe("CIC Warsaw, Chmielna 73, Warsaw");
  });

  it("extracts Luma-style __NEXT_DATA__ events, converts ISO timestamps cleanly, and recognizes bare lu.ma links", () => {
    expect(eventSource("lu.ma/warsaw-product")).toEqual({
      sourceUrl: "https://lu.ma/warsaw-product",
      details: "",
    });
    const nextHtml = `<!doctype html><html><head><title>Luma</title></head><body>
      <script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
        props: {
          pageProps: {
            initialData: {
              data: {
                event: {
                  name: "Warsaw Product Leaders Mixer",
                  start_at: "2026-12-28T18:30:00.000+01:00",
                  end_at: "2026-12-28T21:00:00.000+01:00",
                  geo_address_info: { full_address: "Google for Startups Campus Warsaw" },
                },
                description_mirror: {
                  type: "doc",
                  content: [
                    { type: "paragraph", content: [{ type: "text", text: "18:45 Panel with Marta Kowalska on AI product strategy." }] },
                  ],
                },
              },
            },
          },
        },
      })}</script>
    </body></html>`;
    const readable = extractReadableTextFromEventHtml(nextHtml);
    const parsed = localExtractEventFacts(readable);
    expect(parsed.name).toBe("Warsaw Product Leaders Mixer");
    expect(parsed.dateText).toBe("28 December 2026, 18:30–21:00");
    expect(parsed.startDateTime).toBe("2026-12-28T18:30");
    expect(parsed.endDateTime).toBe("2026-12-28T21:00");
    expect(parsed.venue).toBe("Google for Startups Campus Warsaw");
    expect(readable).toContain("Marta Kowalska");
  });
});
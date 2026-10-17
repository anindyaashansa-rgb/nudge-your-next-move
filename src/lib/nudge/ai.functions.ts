import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const GUARD = `You write for Nudge, a calm networking companion for international students and people new to a country.
Rules: warm, grounded, humble, human, calm. No pickup-artist or manipulation tactics, no aggressive sales networking, never "fake confidence" or "dominate". Frame networking as mutual curiosity. Every phrase under 20 words. Simple natural English for non-native speakers. No emojis.`;

const strList = { type: "array", items: { type: "string" } };
const SCHEMAS: Record<string, object> = {
  intros: { type: "object", properties: { items: strList }, required: ["items"], additionalProperties: false },
  parse: {
    type: "object",
    properties: { name: { type: "string" }, type: { type: "string" }, topic: { type: "string" } },
    required: ["name", "type", "topic"],
    additionalProperties: false,
  },
  prep: {
    type: "object",
    properties: {
      anchors: strList,
      openers: strList,
      keepGoing: strList,
      exit: { type: "string" },
      reality: { type: "string" },
    },
    required: ["anchors", "openers", "keepGoing", "exit", "reality"],
    additionalProperties: false,
  },
  nudge: {
    type: "object",
    properties: { action: { type: "string" }, words: { type: "string" }, why: { type: "string" } },
    required: ["action", "words", "why"],
    additionalProperties: false,
  },
};

const PROMPTS: Record<string, string> = {
  intros: "Write exactly 3 short, natural one-sentence self-introductions (answer to 'What do you do?') for this person. Not a job pitch.",
  parse:
    "Extract the event from this pasted text. name: short event title. type: one of Meetup, Panel discussion, Mixer, Conference, Careers night, Workshop, Other. topic: target audience/topic in under 8 words.",
  prep:
    "Create a 30-second event prep. anchors: 3 alternative 1-2 sentence casual introductions tailored to profile, industry and event type. openers: 3 low-pressure opening lines for this event type. keepGoing: 2 questions inviting the other person to talk. exit: 1 graceful exit line. reality: 1 calming reassurance sentence.",
  nudge:
    "The user is at a professional event in this situation. Give ONE fresh option different from those listed. action: an immediate physical micro-action. words: exact words to say. why: one sentence on why it works.",
};

export const aiGenerate = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ kind: z.enum(["intros", "parse", "prep", "nudge"]), context: z.string().max(4000) }),
  )
  .handler(async ({ data }) => {
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) return { ok: false as const, error: "missing key" };
    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Lovable-API-Key": key,
          Authorization: `Bearer ${key}`,
          "X-Lovable-AIG-SDK": "fetch",
        },
        body: JSON.stringify({
          model: "openai/gpt-6-astra",
          stream: true,
          store: false,
          reasoning: { effort: "low" },
          instructions: GUARD,
          input: `${PROMPTS[data.kind]}\n\n${data.context}`,
          text: { format: { type: "json_schema", name: data.kind, strict: true, schema: SCHEMAS[data.kind] } },
        }),
      });
      if (!res.ok || !res.body) {
        const t = await res.text().catch(() => "");
        console.error("AI error", res.status, t);
        return { ok: false as const, error: `status ${res.status}` };
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let out = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const ev = JSON.parse(payload);
            if (ev.type === "response.output_text.delta") out += ev.delta;
          } catch {
            /* skip */
          }
        }
      }
      return { ok: true as const, json: out };
    } catch (e) {
      console.error(e);
      return { ok: false as const, error: "network" };
    }
  });

export async function ai<T>(kind: "intros" | "parse" | "prep" | "nudge", context: string): Promise<T | null> {
  try {
    const r = await Promise.race([
      aiGenerate({ data: { kind, context } }),
      new Promise<null>((res) => setTimeout(() => res(null), 20000)),
    ]);
    if (!r || !r.ok) return null;
    return JSON.parse(r.json) as T;
  } catch {
    return null;
  }
}

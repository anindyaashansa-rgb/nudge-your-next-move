import type { NudgeCard, Prep, Profile, Situation } from "./types";

export const STAGES = [
  "Student / early career",
  "Working professional",
  "In transition",
  "Building / working independently",
  "Other",
];
export const STAGE_HELPERS: Record<string, string> = {
  "Student / early career": "Studying, recently graduated, or starting your career",
  "Working professional": "Currently working in your field or profession",
  "In transition": "Between roles, changing careers, or returning to work",
  "Building / working independently": "Founder, freelancer, consultant, or side-project builder",
};

export function resolveStage(selection: string | null | undefined, other = ""): string | null | undefined {
  if (selection === null) return null;
  if (!selection || !STAGES.includes(selection)) return undefined;
  if (selection === "Other") return other.trim() || undefined;
  return selection;
}

export function professionalContext(stage: string | null | undefined) {
  return stage
    ? `Professional situation (self-reported): ${stage}`
    : "Professional situation: unknown. Do not infer or invent a professional situation, role, career stage, or employment status from other information.";
}
export const INDUSTRIES = [
  "Product",
  "AI / Data",
  "Software / Engineering",
  "Design / UX",
  "Marketing / Communications",
  "Sales / Partnerships",
  "Finance",
  "Consulting / Strategy",
  "Operations",
  "People / HR",
  "Research / Education",
  "Creative / Media",
  "Other",
];
export const INDUSTRY_HELPERS: Record<string, string> = {
  "AI & Data": "AI, ML, analytics, data science",
  Technology: "Software, IT, cybersecurity, developer roles",
  Product: "Product management, product operations",
  "Design & UX": "UX/UI, research, service design",
};
export const GOALS = [
  "Understand the local professional scene",
  "Meet peers in my field",
  "Explore career opportunities",
  "Get advice or mentorship",
  "Find collaborators",
  "Share what I’m building",
  "Something else",
];

export function resolveGoal(selection: string | null | undefined, other = ""): string | undefined {
  if (!selection || !GOALS.includes(selection)) return undefined;
  return selection === "Something else" ? other.trim() || undefined : selection;
}

export const FEELINGS = [
  "I dread them and feel awkward",
  "I find it hard to start conversations",
  "I do okay once talking, but approach feels hard",
  "I am fine, but want better quality conversations",
];
export const CHALLENGES = [
  "Starting a conversation",
  "Joining an existing group",
  "Keeping the conversation going",
  "Remembering details after we meet",
  "Following up and staying in touch",
  "Something else",
];

const CHALLENGE_SHORT: Record<string, string> = {
  "Knowing who to approach": "Knowing who to approach",
  "Starting a conversation": "Starting conversations",
  "Joining an existing group": "Joining groups",
  "Keeping the conversation going": "Keeping conversations going",
  "Navigating the event on my own": "Navigating events solo",
  "Ending conversations naturally": "Ending conversations",
  "Remembering details after we meet": "Remembering details",
  "Following up afterward": "Following up",
  "Following up and staying in touch": "Following up & staying in touch",
  "Keeping connections alive over time": "Keeping connections alive",
};
/** Display-only label; stored challenge values stay unchanged. */
export function challengeDisplay(challenge: string): string {
  return CHALLENGE_SHORT[challenge] ?? challenge;
}

export function toggleChallenge(selected: string[], choice: string): string[] {
  if (!CHALLENGES.includes(choice)) return selected;
  if (selected.includes(choice)) return selected.filter((item) => item !== choice);
  if (selected.length >= 2) return selected;
  return [...selected, choice];
}

export function replaceChallenge(selected: string[], previous: string, next: string): string[] {
  if (!selected.includes(previous) || !CHALLENGES.includes(next) || selected.includes(next)) return selected;
  return selected.map((item) => item === previous ? next : item);
}

export function resolveChallenges(selected: string[] | null, other = ""): string[] | null | undefined {
  if (selected === null) return null;
  if (selected.length < 1 || selected.length > 2 || new Set(selected).size !== selected.length || selected.some((item) => !CHALLENGES.includes(item))) return undefined;
  if (selected.includes("Something else") && !other.trim()) return undefined;
  return selected.map((item) => item === "Something else" ? other.trim() : item);
}

export const EVENT_TYPES = [
  "Meetup",
  "Panel discussion",
  "Mixer",
  "Conference",
  "Careers night",
  "Workshop",
  "Other",
];

export const PRESETS = [
  { name: "Melbourne AI Founders Mixer", type: "Mixer", topic: "AI startups and founders", venue: "Collins St, Melbourne" },
  { name: "Product Management Community Night", type: "Meetup", topic: "Product management", venue: "Cremorne" },
  { name: "Women in Tech Networking Drinks", type: "Mixer", topic: "Women in technology", venue: "Southbank" },
  { name: "Early Career Finance & Consulting Panel", type: "Panel discussion", topic: "Finance and consulting careers", venue: "CBD" },
];

export function industryShort(industry?: string) {
  if (!industry || industry === "Other") return "your field";
  return industry.split(" / ")[0]!.split(" & ")[0]!;
}

export function targetOptions(profile: Profile | null) {
  return [
    "Just stay for 45 minutes and observe",
    "Have 1 real conversation",
    "Have 2–3 conversations",
    `Connect with someone working in ${industryShort(profile?.industry)}`,
    "Find someone to ask 1 specific question to",
  ];
}

export function shortTarget(t?: string) {
  if (!t) return "Be curious";
  if (t.startsWith("Just stay")) return "45 min, just observe";
  if (t.startsWith("Have 1")) return "1 real conversation";
  if (t.startsWith("Have 2")) return "2–3 conversations";
  if (t.startsWith("Connect")) return t.replace("Connect with someone working in", "Meet someone in");
  return "Ask 1 good question";
}

const STAGE_PHRASE: Record<string, string> = {
  "Student / early career": "I'm early in my career",
  "Working professional": "I'm working and building my network",
  "In transition": "I'm figuring out my next step",
  "Building / working independently": "I'm working independently",
  "International student": "I'm studying here",
  "Recent graduate": "I just finished my degree",
  "Professional new to this city / country": "I recently moved here",
  "Career changer": "I'm moving into a new field",
  Other: "I'm exploring what's next",
};

export function fallbackIntros(p: Partial<Profile>): string[] {
  const field = industryShort(p.industry).toLowerCase();
  const base = p.stage ? (STAGE_PHRASE[p.stage] ?? "I'm here to meet people") : "I'm here to meet people";
  const specialty = (p.specialty || p.exploring)?.trim();
  const city = p.location?.split(",")[0]?.trim();

  if (!specialty && !city) {
    return [
      `${base} around ${field}, and I've been getting more interested in where it's heading.`,
      `I'm still getting to know the ${field} scene here, so I'm mostly here to listen and learn.`,
      `${base}. ${field.charAt(0).toUpperCase() + field.slice(1)} is where most of my curiosity is right now.`,
    ];
  }

  const place = city ? ` here in ${city}` : " here";
  return [
    `${base} in ${field}${specialty ? `, focused on ${specialty}` : ""}${city ? `. Still getting to know the community in ${city}` : ""}.`,
    `I'm getting to know the ${specialty || field} scene${place}, mostly curious to hear what people are working on.`,
    `${base}. Right now most of my focus is around ${specialty || field}.`,
  ];
}

function conversationalPhrase(topic: string): string {
  const trimmed = topic.trim();
  if (!trimmed) return "";
  const firstWord = trimmed.split(/\s+/)[0] ?? "";
  // Preserve acronyms and CamelCase terms like AI, UX, PM, PSD3, FinTech
  if (/^[A-Z0-9]{2,}$/.test(firstWord) || /[a-z][A-Z]/.test(firstWord)) return trimmed;
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

type AgendaTalk = {
  title: string;
  speakerFull?: string | undefined;
  speakerFirst?: string | undefined;
  detail?: string | undefined;
};

const NON_SPEAKER_PREFIX =
  /^(?:am|pm|a\.m\.|p\.m\.|cet|cest|gmt|utc|est|pst|ist|tba|tbd|room|hall|stage|floor|building|venue|location|address|online|zoom|teams|meet|cic|campus|hub|office|ul\.|al\.|street|st\.|warsaw|krakow|wroclaw|gdansk|poland|berlin|london)\b/i;

function extractValidSpeaker(rawCandidate: string | undefined): { speakerFull: string; speakerFirst: string } | null {
  const cleaned = rawCandidate?.trim().replace(/^by\s+/i, "").trim();
  if (!cleaned || cleaned.length < 3 || cleaned.length > 55 || /\d/.test(cleaned)) return null;
  if (NON_SPEAKER_PREFIX.test(cleaned)) return null;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 4) return null;
  if (!words.every((w) => /^[\p{L}.'’-]+$/u.test(w))) return null;
  const honorific = /^(?:dr|prof|mr|ms|mrs)\.?$/i.test(words[0] ?? "");
  const speakerFirst = (honorific ? words[1] : words[0])?.replace(/^[.'’-]+|[.'’-]+$/g, "");
  if (!speakerFirst || speakerFirst.length < 2) return null;
  return { speakerFull: cleaned, speakerFirst };
}

function isValidTalkTitle(
  rawTitle: string,
  skipTitle: RegExp,
  venue?: string,
): boolean {
  const t = rawTitle.trim().replace(/^[“"']+|[”"']+$/g, "").trim();
  if (!t || t.length > 140) return false;
  if ((t.match(/\p{L}/gu)?.length ?? 0) < 4) return false;
  if (skipTitle.test(t)) return false;
  if (/^(?:[ap]\.?m\.?|\d{1,2}(?::\d{2})?(?:\s*[ap]\.?m\.?)?|(?:gmt|utc|cet|cest|est|edt|pst|pdt|ist|bst|eet|eest)(?:[+-]\d{1,2}(?::\d{2})?)?)$/i.test(t)) {
    return false;
  }
  if (/^\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(t)) return false;
  if (venue && t.length >= 4 && venue.toLowerCase().includes(t.toLowerCase())) return false;
  return true;
}

function extractAgendaHighlights(sourceText?: string, venue?: string): {
  talks: AgendaTalk[];
  hasTopicTables: boolean;
  hasCoffeeArea: boolean;
} {
  if (!sourceText?.trim()) return { talks: [], hasTopicTables: false, hasCoffeeArea: false };
  const lines = sourceText
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s•*-]+/, "").trim())
    .filter(Boolean);

  const skipTitle =
    /^(?:registration|check-in|doors?\s+open|welcome|opening\s+remarks|closing\s+remarks|wrap-?up|audience\s+q&a|live\s+audience\s+q&a|q&a|open\s+networking|networking|mingling|drinks|pizza|food|refreshments|lunch|dinner|afterparty|break|coffee(?:\s+break)?)\b/i;
  const timeToken = String.raw`(?:\d{1,2}:\d{2}(?:\s*[ap]\.?m\.?)?|\d{1,2}\s*[ap]\.?m\.?)`;
  const tzToken = String.raw`(?:\s*(?:CET|CEST|UTC|GMT|EST|EDT|PST|PDT|IST|BST|EET|EEST)(?:[+-]\d{1,2}(?::\d{2})?)?)?`;
  const pureTimeLine = new RegExp(`^${timeToken}(?:\\s*(?:[–—-]|to)\\s*${timeToken})?${tzToken}$`, "i");
  const timeLine = new RegExp(
    `^(${timeToken}(?:\\s*(?:[–—-]|to)\\s*${timeToken})?${tzToken})(?:\\s*[:|·•—–-]\\s*|\\s+)(.+)$`,
    "i",
  );
  const talks: AgendaTalk[] = [];

  for (let i = 0; i < lines.length && talks.length < 3; i++) {
    const line = lines[i]!;
    if (pureTimeLine.test(line)) continue;
    const match = timeLine.exec(line);
    if (!match?.[2]) continue;
    const rest = match[2].trim();
    if (!isValidTalkTitle(rest, skipTitle, venue)) continue;

    // Pattern A: "Talk Title — Speaker Name, Role, Company (optional detail)"
    const dashSplit = rest.split(/\s+[—–-]\s+/);
    if (dashSplit.length >= 2 && dashSplit[0] && dashSplit[1]) {
      const title = dashSplit[0].trim();
      if (!isValidTalkTitle(title, skipTitle, venue)) continue;
      const speakerAndDetail = dashSplit.slice(1).join(" — ").trim();
      const parenMatch = /\(([^()]{8,220})\)\s*$/.exec(speakerAndDetail);
      const detail = parenMatch?.[1]?.trim();
      const speakerPart = (parenMatch ? speakerAndDetail.slice(0, parenMatch.index) : speakerAndDetail).trim();
      const speaker = extractValidSpeaker(speakerPart.split(",")[0]);
      talks.push({
        title,
        ...(speaker ? speaker : {}),
        ...(detail ? { detail } : {}),
      });
      continue;
    }

    // Pattern B: Two-line agenda ("18:10–18:40 Talk Title" followed by "Speaker Name, Role, Company")
    const nextLine = lines[i + 1];
    if (
      nextLine &&
      !pureTimeLine.test(nextLine) &&
      !timeLine.test(nextLine) &&
      !/^(?:topics?|agenda|where|when|venue|location|language)\s*:/i.test(nextLine) &&
      nextLine.includes(",")
    ) {
      const speaker = extractValidSpeaker(nextLine.split(",")[0]);
      if (speaker) {
        const thirdLine = lines[i + 2];
        const topicLine = thirdLine ? /^topics?\s*:\s*(.+)$/i.exec(thirdLine)?.[1]?.trim() : undefined;
        talks.push({
          title: rest,
          ...speaker,
          ...(topicLine ? { detail: topicLine } : {}),
        });
        continue;
      }
    }
    talks.push({ title: rest });
  }

  return {
    talks,
    hasTopicTables: /\btopic\s+tables?\b/i.test(sourceText),
    hasCoffeeArea: /\b(?:coffee\s+bar|caf[eé]\s+lounge|welcome\s+coffee|welcome\s+drinks)\b/i.test(sourceText),
  };
}

const OPENERS: Record<string, string[]> = {
  "Panel discussion": [
    "What did you think of the panel so far?",
    "Did any point from the speakers stay with you?",
    "Have you been to one of these panels before?",
  ],
  Conference: [
    "Which talk has been your favourite so far?",
    "Is this your first time at this conference?",
    "What made you pick this session?",
  ],
  Workshop: [
    "Have you done a workshop like this before?",
    "What are you hoping to take away today?",
    "Did that last exercise make sense to you?",
  ],
  "Careers night": [
    "Which companies have you chatted with so far?",
    "Is this your first careers night here?",
    "What area are you most curious about?",
  ],
};
const DEFAULT_OPENERS = [
  "Have you been to one of these before?",
  "What brought you along tonight?",
  "How do you know the organisers?",
];

export const EVENT_GOALS = [
  "Meet people in my field",
  "Learn something useful",
  "Explore career opportunities",
  "Find potential collaborators",
  "Talk to a speaker",
  "Feel more comfortable networking",
  "Use my usual goal",
];

export function resolveEventGoal(selection: string | undefined, usualGoal?: string): string | undefined {
  if (!selection || !EVENT_GOALS.includes(selection)) return undefined;
  return selection === "Use my usual goal" ? usualGoal : selection;
}

const AIMS: Record<string, string> = {
  "Meet people in my field": "Have one conversation with someone in {field} and learn what they're working on.",
  "Meet peers in my field": "Have one conversation with someone in {field} and learn what they're working on.",
  "Understand the local professional scene": "Ask one person how the {field} community works here and which groups or teams stand out.",
  "Learn something useful": "Take away one idea from the talks and ask one person what they thought of it.",
  "Get advice or mentorship": "Have one honest conversation with someone experienced in {field} about a real decision you're weighing.",
  "Explore career opportunities": "Have one conversation about where someone's team or field is heading.",
  "Find potential collaborators": "Find one person working on something close to your interests and learn what they're building.",
  "Find collaborators": "Find one person working on something close to your interests and learn what they're building.",
  "Share what I’m building": "Learn what one other builder is working on, and share what you're building in one clear sentence.",
  "Talk to a speaker": "Ask one speaker a short question about something they said.",
  "Feel more comfortable networking": "Start one conversation, however short, and notice that it went fine.",
};

type GoalBucket = "default" | "peers" | "learn" | "career" | "collaborate" | "speaker" | "comfort";

function classifyEventGoal(goal?: string): GoalBucket {
  const g = goal?.trim().toLowerCase();
  if (!g) return "default";
  if (g.includes("speaker")) return "speaker";
  if (g.includes("comfortable")) return "comfort";
  if (g.includes("career") || g.includes("role") || g.includes("job") || g.includes("opportunit")) return "career";
  if (g.includes("collaborat") || g.includes("building") || g.includes("co-founder") || g.includes("partner")) return "collaborate";
  if (g.includes("learn") || g.includes("advice") || g.includes("mentor")) return "learn";
  if (g.includes("field") || g.includes("peer") || g.includes("scene")) return "peers";
  return "peers";
}

/** Deterministic: turns the user's chosen event intention into one small behavioral aim (no quotas). */
export function aimForIntention(intention: string | undefined, industry?: string): string {
  const template = intention ? AIMS[intention] : undefined;
  if (!template) return "Have one genuine conversation and learn one thing you didn't know before.";
  const field = industry && industry !== "Other" ? industryShort(industry).toLowerCase() : "your field";
  return template.replace("{field}", field);
}

export function fallbackPrep(
  p: Profile | null,
  eventType: string,
  event?: {
    name?: string | undefined;
    topic?: string | undefined;
    networkingText?: string | undefined;
    venue?: string | undefined;
    eventGoal?: string | undefined;
    sourceText?: string | undefined;
  },
): Prep {
  const field = industryShort(p?.industry).toLowerCase();
  const specialty = (p?.specialty || p?.exploring)?.trim();
  const city = p?.location?.split(",")[0]?.trim();
  const place = city ? ` here in ${city}` : " here";
  const baseStage = p?.stage ? (STAGE_PHRASE[p.stage] ?? "I'm here to meet people") : "I'm here to meet people";
  const bucket = classifyEventGoal(event?.eventGoal);

  const topics = (event?.topic ?? "")
    .split(/\s*[;,|]\s*/)
    .map((t) => t.trim())
    .filter(Boolean);
  const primaryTopic = topics[0];
  const secondaryTopic = topics[1];
  const { talks, hasTopicTables, hasCoffeeArea } = extractAgendaHighlights(event?.sourceText, event?.venue);

  const primaryPhrase = primaryTopic ? conversationalPhrase(primaryTopic) : "";
  const secondaryPhrase = secondaryTopic ? conversationalPhrase(secondaryTopic) : "";
  const focusTopic = primaryPhrase || specialty || field;

  // 0. Intros (If they ask about you) tailored to eventGoal + profile context
  const baseIntros = fallbackIntros(p ?? {});
  let goalLeadIntro: string | null = null;
  if (!p?.intro && bucket !== "default") {
    const baseWithField = `${baseStage} around ${specialty || field}`;
    if (bucket === "career") {
      goalLeadIntro = `${baseWithField}, and I'm exploring what teams${place} are building right now.`;
    } else if (bucket === "learn") {
      goalLeadIntro = `${baseWithField}. Mostly here to learn how other teams are approaching ${focusTopic} in practice.`;
    } else if (bucket === "collaborate") {
      goalLeadIntro = `${baseWithField}. I've been exploring ideas around ${focusTopic} and keen to meet others building in this space.`;
    } else if (bucket === "speaker") {
      goalLeadIntro = `${baseWithField}. Tonight's sessions on ${focusTopic} are right in line with what I've been focused on.`;
    } else if (bucket === "comfort") {
      goalLeadIntro = `${baseWithField}. Just taking it easy tonight and getting to know a few people${place}.`;
    } else if (bucket === "peers") {
      goalLeadIntro = `${baseWithField}${city ? `, and getting to know other ${field} folks in ${city}` : ", and keen to hear what others are working on"}.`;
    }
  }
  const anchors = p?.intro
    ? [p.intro, ...baseIntros.slice(0, 2)]
    : goalLeadIntro
      ? [goalLeadIntro, ...baseIntros.filter((a) => a !== goalLeadIntro).slice(0, 2)]
      : baseIntros;

  // 1. How to start (startTip + 3 openers < 20 words, adapted to eventGoal)
  const baseOpeners = OPENERS[eventType] ?? DEFAULT_OPENERS;
  let startTip =
    "Start with something you both share right now, like the talk, the room, or the coffee line, before introducing yourself.";
  let goalOpener: string | null = null;

  if (bucket === "career") {
    startTip =
      "Ask what people’s teams are building rather than opening with job hunting. Curious product questions naturally reveal who is growing.";
    goalOpener = primaryPhrase
      ? `What kind of ${primaryPhrase} work brought you out tonight?`
      : "What kind of problems is your team focused on right now?";
  } else if (bucket === "learn") {
    startTip =
      "Use a reaction right after a session wraps up. Asking what someone made of an idea skips small talk completely.";
    goalOpener = talks[0]
      ? "Which idea from that session stood out most to you?"
      : primaryPhrase
        ? `What’s the most useful thing you’ve seen around ${primaryPhrase} lately?`
        : "Which part of this topic caught your interest most?";
  } else if (bucket === "collaborate") {
    startTip =
      "Lead with curiosity about what they are building or experimenting with before pitching your own project.";
    goalOpener = primaryPhrase
      ? `Are you building something around ${primaryPhrase}, or exploring ideas right now?`
      : "Are you tinkering with a project right now, or mostly exploring ideas?";
  } else if (bucket === "speaker") {
    startTip =
      "Reference one specific point from the speaker’s session rather than general praise, and keep your question concise.";
    goalOpener = talks[0]?.speakerFirst
      ? `What did you make of ${talks[0].speakerFirst}’s point earlier?`
      : "Really enjoyed that session, could I ask one quick follow-up?";
  } else if (bucket === "comfort") {
    startTip =
      "Pick the easiest shared moment in the room, like the coffee line or an open seat, so there is zero pressure to perform.";
    goalOpener = "Is this your first time at one of these, or do you come often?";
  }

  const contextOpeners =
    primaryPhrase || talks.length > 0
      ? [
          primaryPhrase
            ? `What brought you out? More the ${primaryPhrase} side, or ${secondaryPhrase || "meeting people"}?`
            : baseOpeners[0]!,
          talks[0] ? "Which talk caught your eye when you signed up?" : baseOpeners[1]!,
          hasTopicTables
            ? "Are you checking out one of the topic tables, or just seeing who’s around?"
            : baseOpeners[2]!,
        ]
      : baseOpeners;

  const openers = goalOpener
    ? [goalOpener, ...contextOpeners.filter((o) => o !== goalOpener)].slice(0, 3)
    : contextOpeners;

  // 2. Know before you go: readable conversation fuel, zero em-dashes
  const knowBefore: string[] = [];
  for (const talk of talks.slice(0, 2)) {
    const who = talk.speakerFull ? `${talk.speakerFull}: ` : "";
    const detail = talk.detail ? ` (${talk.detail})` : "";
    knowBefore.push(`${who}“${talk.title}”${detail}`);
  }
  if (hasTopicTables) {
    knowBefore.push("Networking includes optional topic tables, so it’s easy to join a conversation even if you arrive solo.");
  } else if (event?.networkingText) {
    knowBefore.push(`Open networking runs ${event.networkingText}. Pick one point from the talks to ask someone about afterward.`);
  }
  if (knowBefore.length < 3 && topics.length > 0 && talks.length === 0) {
    knowBefore.unshift(`Main themes: ${topics.join(", ")}.`);
  }

  // 3. Two questions to have ready (< 20 words each, adapted to eventGoal)
  const firstSpeaker = talks[0]?.speakerFirst;
  const secondSpeaker = talks[1]?.speakerFirst;
  let attendeeQuestion = primaryPhrase
    ? `Are you working around ${primaryPhrase} right now, or mostly exploring where it’s heading?`
    : "What did you think of the last session?";
  let secondIsSpeaker = Boolean(firstSpeaker);
  let secondQuestion = firstSpeaker
    ? `${firstSpeaker}, what was the hardest trade-off you ran into in practice with that approach?`
    : `Are you working with ${field} already, or mostly exploring it?`;

  if (bucket === "career") {
    attendeeQuestion = "What kinds of problems is your team spending the most energy on right now?";
    secondQuestion = firstSpeaker
      ? `${firstSpeaker}, what skills matter most on your team when tackling that problem?`
      : `Where do you see local ${field} teams needing the most help lately?`;
  } else if (bucket === "learn") {
    attendeeQuestion = primaryPhrase
      ? `What’s one lesson around ${primaryPhrase} you had to learn in practice?`
      : "Did anything from that session match what you’re seeing in your own work?";
  } else if (bucket === "collaborate") {
    attendeeQuestion = "What are you building or experimenting with that you’re most excited about lately?";
    secondQuestion = firstSpeaker
      ? `${firstSpeaker}, what was the hardest assumption to validate early on?`
      : "What part of what you’re building has been trickiest to test so far?";
  } else if (bucket === "speaker") {
    attendeeQuestion = firstSpeaker
      ? `Which part of ${firstSpeaker}’s talk matched what you’re seeing in practice?`
      : "Which point from the speaker stood out most to you?";
    secondIsSpeaker = true;
    secondQuestion = secondSpeaker
      ? `${secondSpeaker}, how does your team decide when a guardrail is strict enough?`
      : firstSpeaker
        ? `${firstSpeaker}, what surprised your team most once real users tried it?`
        : "Could you share one concrete example of how that worked in practice?";
  } else if (bucket === "comfort") {
    attendeeQuestion = "How did you hear about this event?";
    secondIsSpeaker = false;
    secondQuestion = "Did any point from the talks stand out to you so far?";
  }

  // 4. First move tailored to eventGoal + Onboarding Q4 challenge + room setup
  const primaryChallenge = p?.challenges?.[0];
  let firstMove =
    "Look for a small group with space for one more person. Listen for a moment, then step in during a natural pause.";
  let firstMoveWords = "Mind if I join?";

  if (bucket === "speaker") {
    firstMove =
      "Sit in the front half during the sessions so raising your hand in Q&A feels natural, or wait two minutes by the stage while the first rush clears.";
    firstMoveWords = "Really enjoyed your talk. Could I ask one quick question about that trade-off?";
  } else if (bucket === "career") {
    firstMove = hasTopicTables
      ? "Notice anyone mentioning their team during Q&A, then head to the topic tables to hear what local teams are building."
      : "Listen during Q&A for anyone mentioning their team’s work, then say hello afterward and ask what they’re building.";
    firstMoveWords = "Heard your point earlier, what kind of work is your team building?";
  } else if (bucket === "collaborate") {
    firstMove = hasTopicTables
      ? "Head to the topic tables or near the coffee bar right after Q&A, where active builders tend to compare notes."
      : "Look for people still debating the talk near the front or coffee area, and ask what they’re building.";
    firstMoveWords = "Are you building something in this space too?";
  } else if (bucket === "learn") {
    firstMove =
      "Turn to someone seated nearby or at the coffee bar right after a session wraps up, while everyone has the same talk on their mind.";
    firstMoveWords = "What did you make of that last talk?";
  } else if (bucket === "comfort") {
    firstMove = hasCoffeeArea
      ? "Grab a coffee or water first and take a breath. Say hello to one person standing nearby, and treat a two-minute chat as a full win."
      : "Find an open seat or stand near the drinks area first. Say hello to one person arriving solo, with zero pressure to stay long.";
    firstMoveWords = "Hi, is this seat free?";
  } else if (primaryChallenge === "Starting a conversation") {
    firstMove = hasCoffeeArea
      ? "Start near the coffee area or open seats before the talks begin. Waiting in line makes a quick hello feel completely natural."
      : "Stand near the drinks area or an open seat where others arrive solo, and say hello before groups settle in.";
    firstMoveWords = "Is this your first time at one of these, or do you come often?";
  } else if (primaryChallenge === "Joining an existing group") {
    firstMove = hasTopicTables
      ? "Head over to one of the topic tables once networking opens. They’re set up specifically for people joining on their own."
      : "Look for a group of three standing with an open gap rather than a tight pair, then step in during a pause.";
    firstMoveWords = hasTopicTables ? "Mind if I join this table?" : "Mind if I join?";
  } else if (primaryChallenge === "Keeping the conversation going") {
    firstMove =
      "Once you’ve said hello, ask what kind of problem has been taking most of their focus lately. People relax when talking about real work.";
    firstMoveWords = "What kind of problems have been taking most of your focus lately?";
  } else if (
    primaryChallenge === "Remembering details after we meet" ||
    primaryChallenge === "Following up and staying in touch"
  ) {
    firstMove =
      "Focus on one unhurried conversation instead of rushing around the room. Right after you wrap up, take 15 seconds to jot down what mattered.";
    firstMoveWords = "I really enjoyed chatting. Shall we connect on LinkedIn?";
  } else if (hasTopicTables) {
    firstMove =
      "Start near one of the topic tables or the coffee area, where joining a conversation feels effortless.";
    firstMoveWords = "Mind if I join?";
  }

  // 5. Deeper 3-minute prep grounded in eventGoal + user specialty + event themes/speakers
  const focusLabel = specialty ? `${field} (${specialty})` : field;
  const extraSpeakerQuestions = [
    ...(secondSpeaker
      ? [`${secondSpeaker}, how does your team decide when a guardrail is strict enough in production?`]
      : []),
    ...(firstSpeaker
      ? [`${firstSpeaker}, what surprised you most once real customers started using it?`]
      : []),
  ].slice(0, 2);

  let angle = primaryPhrase
    ? `Your background in ${focusLabel} connects naturally to ${primaryPhrase}. Share one practical observation from your work instead of a full bio.`
    : `Your interest in ${focusLabel} gives you an easy way into conversations about where things are heading.`;
  let listenFor = talks[0]?.detail
    ? `Listen for one real trade-off around ${talks[0].detail.slice(0, 120)}. It gives you an easy question to bring up during networking.`
    : primaryPhrase
      ? `Listen for one concrete trade-off or example in ${primaryPhrase} that you can ask someone’s take on afterward.`
      : "Listen for one concrete example or a surprising point. That gives you something specific to ask about later.";
  let whoToLookFor = hasTopicTables
    ? `Look for someone lingering near the ${primaryPhrase || "topic"} table or coffee area right after Q&A.`
    : "Look for someone who asked a practical question, or someone standing on their own between sessions.";
  let success = "One real conversation and one person worth following up with is a genuinely good event.";

  if (bucket === "career") {
    angle = `Frame your ${focusLabel} background around the problems you enjoy solving, so team leads immediately picture working with you.`;
    listenFor = "Listen for speakers or attendees mentioning growing pains, bottlenecks, or new product bets on their teams.";
    whoToLookFor = "Look for team leads, hiring managers, or practitioners talking concretely about what their team is shipping next.";
    success = "Learning how one or two local teams work and finding one person to follow up with next week is a strong outcome.";
  } else if (bucket === "learn") {
    angle = `Bring one question from your own curiosity in ${focusLabel} and compare how others in the room approach it.`;
    listenFor = "Listen for one counter-intuitive lesson or trade-off that didn’t make it onto the slides.";
    whoToLookFor = "Look for attendees who asked sharp questions during Q&A or lingered to debate a point afterward.";
    success = "Walking out with one practical idea you can apply and one thoughtful perspective on it is a great event.";
  } else if (bucket === "collaborate") {
    angle = `Share what problem space excites you in ${focusLabel} in one plain sentence, then ask what they’re experimenting with.`;
    listenFor = "Listen for people talking about prototypes, side projects, or gaps they wish existed in tools today.";
    whoToLookFor = "Look for hands-on engineers, designers, or founders comparing notes on what they’re building.";
    success = "Meeting one builder with complementary skills to grab a follow-up coffee with is a clear win.";
  } else if (bucket === "speaker") {
    angle = `Connect one concrete part of the talk to what you’ve noticed in ${focusLabel}, without pitching a long backstory.`;
    listenFor = firstSpeaker
      ? `Listen for one real-world constraint ${firstSpeaker} glossed over quickly due to time.`
      : "Listen for one specific example or trade-off the speaker didn’t have time to unpack fully.";
    whoToLookFor = "If the speaker has a long line, chat with the person waiting beside you since you already care about the same topic.";
    success = "Asking one concise, memorable question during Q&A or afterward (and noting their name to thank them on LinkedIn) is plenty.";
  } else if (bucket === "comfort") {
    angle = "You don’t need a polished pitch tonight. Simple curiosity about what brought someone else out does all the work.";
    listenFor = "Notice one relatable moment from the talks or room setup that makes an easy icebreaker.";
    whoToLookFor = "Look for another solo attendee grabbing water, checking the schedule, or sitting with an open seat nearby.";
    success = "Having one friendly two-minute exchange and leaving whenever your energy feels done counts as a complete win.";
  }

  return {
    anchors,
    openers,
    keepGoing: [attendeeQuestion, secondQuestion],
    exit: "Really nice meeting you. I'm going to grab a drink, but let's connect on LinkedIn.",
    reality:
      "Most people here feel slightly awkward too. You don't need to impress anyone, just be curious.",
    goalTonight: aimForIntention(event?.eventGoal, p?.industry),
    secondIsSpeaker,
    startTip,
    firstMove,
    firstMoveWords,
    knowBefore: knowBefore.slice(0, 3),
    deeper: {
      angle,
      listenFor,
      whoToLookFor,
      speakerQuestions: extraSpeakerQuestions,
      speakerListen: talks[0] ? `One concrete lesson from “${talks[0].title}” you want to compare with your own experience.` : "",
      exitLine: "Really nice talking. I'm going to look around a bit before the next session.",
      whenToConnect:
        "Connect when there’s a real reason to continue the conversation later, then jot a quick note in People while it’s fresh.",
      success,
    },
  };
}

export const SITUATIONS: Situation[] = [
  { id: "arrived", label: "I just arrived and everyone is in groups" },
  { id: "alone", label: "I'm standing alone holding a drink / looking at my phone" },
  { id: "join", label: "I want to join a group of 2–3 people" },
  { id: "died", label: "The conversation died and it feels awkward" },
  { id: "leave", label: "I want to leave this conversation politely" },
  { id: "break", label: "I need a break" },
];

export function smallerNudge(situation: string): NudgeCard {
  if (situation === "break") return {
    action: "Stay where you feel comfortable. Take one slow breath.",
    words: "",
    why: "You can pause without deciding what comes next.",
  };
  return {
    action: situation === "join"
      ? "Notice one group with a gap. You can just observe for now; you don't need to approach."
      : situation === "leave" || situation === "died"
        ? "Take one breath. You don't need to fill every pause or explain yourself."
        : "Put your phone down for a moment and look around. No conversation needed yet.",
    words: "",
    why: "Noticing your surroundings is a small step. Talking can wait until you're ready.",
  };
}

export const NUDGES: Record<string, NudgeCard[]> = {
  break: [
    {
      action: "Step somewhere quieter and have some water. You can return when you're ready, or leave.",
      words: "I'm going to take a quick break. Nice chatting with you.",
      why: "A pause is allowed. You don't owe anyone a longer conversation.",
    },
    {
      action: "Find a comfortable spot away from the conversation. Let yourself stop for a few minutes.",
      words: "I'll step away for a moment. Enjoy the evening!",
      why: "A short, kind goodbye is enough. Rest doesn't undo the steps you've taken.",
    },
  ],
  arrived: [
    {
      action: "Walk to the drinks or food table. It's the easiest place to start talking.",
      words: "Hi! Have you tried any of the food yet?",
      why: "People at the food table are waiting too, so a small comment feels normal.",
    },
    {
      action: "Find the name-tag or welcome desk and ask a quick question.",
      words: "Hi, is this your first time at this event?",
      why: "Others near the entrance are often new as well and glad to chat.",
    },
    {
      action: "Look for someone else standing alone near the edge of the room.",
      words: "Hi, I'm new here. Mind if I say hello?",
      why: "Someone alone is usually relieved when another person makes the first move.",
    },
  ],
  alone: [
    {
      action: "Put your phone away and turn your body toward the room.",
      words: "Hi, how's your evening going so far?",
      why: "An open posture tells people you're happy to talk.",
    },
    {
      action: "Step next to someone also standing alone. Smile first.",
      words: "Do you know many people here tonight?",
      why: "It's a shared situation, so the question feels friendly, not forward.",
    },
    {
      action: "Comment on something you can both see: the venue, the talk, the food.",
      words: "This place is nice. Have you been here before?",
      why: "Shared surroundings are the lowest-pressure topic there is.",
    },
  ],
  join: [
    {
      action: "Find a group of 3 standing in a loose, open shape. Stand at the gap.",
      words: "Hi, mind if I join you?",
      why: "Open groups of three almost always welcome a fourth person.",
    },
    {
      action: "Stand close and listen for a moment. Nod. Wait for a pause.",
      words: "Sorry to jump in, that sounds interesting. What are you discussing?",
      why: "Listening first shows respect, so people make room for you.",
    },
    {
      action: "Make eye contact with the person facing you and smile.",
      words: "Hi, I'm new here. Is this a good group to join?",
      why: "A little honesty makes people want to include you.",
    },
  ],
  died: [
    {
      action: "Take a breath. A short pause is normal, not a failure.",
      words: "So what's keeping you busy at the moment?",
      why: "Open questions give the other person something easy to talk about.",
    },
    {
      action: "Go back to something they said earlier.",
      words: "You mentioned your work earlier. How did you get into that?",
      why: "People enjoy being remembered. It shows you were listening.",
    },
    {
      action: "Bring in the event itself.",
      words: "What did you think of tonight so far?",
      why: "The event is a shared topic you can always return to.",
    },
  ],
  leave: [
    {
      action: "Wait for a natural pause, then smile and offer a handshake.",
      words: "Really nice meeting you. I'm going to grab a drink. Enjoy the night!",
      why: "A warm, clear exit feels kind to both people.",
    },
    {
      action: "Suggest staying in touch before you step away.",
      words: "I've enjoyed this. Could we connect on LinkedIn?",
      why: "Ending with a next step makes the goodbye feel positive.",
    },
    {
      action: "Mention you want to meet a few more people. That's normal here.",
      words: "Great chatting! I'll go say hello to a few more people.",
      why: "Everyone expects people to move around at events.",
    },
  ],
};

export const INTENTS: { id: string; label: string; phrases: string[] }[] = [
  {
    id: "ask",
    label: "Ask what someone does, without sounding transactional",
    phrases: ["What kind of work keeps you busy these days?", "What are you working on at the moment?"],
  },
  {
    id: "join",
    label: "Join a group of 2–3 people already talking",
    phrases: ["Hi, mind if I join you?", "Sorry to jump in. That sounds interesting!"],
  },
  {
    id: "clarify",
    label: "Clarify something you didn't understand",
    phrases: ["Sorry, could you say that again?", "I'm not sure I followed. What do you mean by that?"],
  },
  {
    id: "linkedin",
    label: "Ask for someone's LinkedIn gracefully",
    phrases: ["I've enjoyed this. Would you like to connect on LinkedIn?", "Could I find you on LinkedIn to stay in touch?"],
  },
  {
    id: "exit",
    label: "Step away from a conversation politely",
    phrases: ["It was lovely meeting you. I'll let you mingle.", "Great chatting! I'm going to grab a drink."],
  },
];

export function wordCount(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

export function guessEvent(text: string) {
  const lower = text.toLowerCase();
  const type =
    EVENT_TYPES.find((t) => lower.includes(t.toLowerCase().split(" ")[0]!)) ??
    (lower.includes("drinks") || lower.includes("networking") ? "Mixer" : lower.includes("panel") ? "Panel discussion" : "Meetup");
  const firstLine = text.split("\n").map((l) => l.trim()).find((l) => l.length > 3 && !l.startsWith("http")) ?? "";
  return { name: firstLine.slice(0, 70), type, topic: "" };
}

export const PLACE_TENURES = ["Just getting started", "I know a few people", "I know quite a few people", "I’m fairly established"] as const;

export const CITIES = [
  "Amsterdam, Netherlands", "Athens, Greece", "Auckland, New Zealand", "Austin, United States", "Bangalore, India", "Bangkok, Thailand", "Barcelona, Spain", "Beijing, China", "Berlin, Germany", "Boston, United States", "Brisbane, Australia", "Brussels, Belgium", "Bucharest, Romania", "Budapest, Hungary", "Buenos Aires, Argentina", "Cairo, Egypt", "Calgary, Canada", "Cape Town, South Africa", "Chicago, United States", "Colombo, Sri Lanka", "Copenhagen, Denmark", "Dubai, United Arab Emirates", "Dublin, Ireland", "Edinburgh, United Kingdom", "Frankfurt, Germany", "Gdańsk, Poland", "Geneva, Switzerland", "Hamburg, Germany", "Helsinki, Finland", "Ho Chi Minh City, Vietnam", "Hong Kong, China", "Istanbul, Türkiye", "Jakarta, Indonesia", "Johannesburg, South Africa", "Kraków, Poland", "Kuala Lumpur, Malaysia", "Lagos, Nigeria", "Lisbon, Portugal", "London, United Kingdom", "Los Angeles, United States", "Lyon, France", "Madrid, Spain", "Manchester, United Kingdom", "Melbourne, Australia", "Mexico City, Mexico", "Milan, Italy", "Montreal, Canada", "Mumbai, India", "Munich, Germany", "Nairobi, Kenya", "New Delhi, India", "New York, United States", "Oslo, Norway", "Paris, France", "Prague, Czechia", "Rome, Italy", "Rotterdam, Netherlands", "San Francisco, United States", "São Paulo, Brazil", "Seattle, United States", "Seoul, South Korea", "Shanghai, China", "Singapore, Singapore", "Stockholm, Sweden", "Sydney, Australia", "Taipei, Taiwan", "Tallinn, Estonia", "Tel Aviv, Israel", "Tokyo, Japan", "Toronto, Canada", "Vancouver, Canada", "Vienna, Austria", "Vilnius, Lithuania", "Warsaw, Poland", "Washington, United States", "Wrocław, Poland", "Zurich, Switzerland",
];

export function searchCities(query: string, limit = 6): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const starts = CITIES.filter((c) => c.toLowerCase().startsWith(q));
  const contains = CITIES.filter((c) => !starts.includes(c) && c.toLowerCase().includes(q));
  return [...starts, ...contains].slice(0, limit);
}

export function cityOptions(query: string): string[] {
  const city = query.trim();
  if (!city) return [];
  const matches = searchCities(city);
  if (matches.some((match) => match.toLowerCase() === city.toLowerCase())) return matches;
  return [...matches, city];
}

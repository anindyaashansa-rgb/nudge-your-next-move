import { fallbackPrep } from "./content";
import type { NudgeCard, NudgeState, Profile } from "./types";
import type { RoomNudge } from "./room-content";

export const DEMO_EVENT_ID = "shebuilds-sample";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

export function demoEventTiming(now = new Date()) {
  const target =
    now.getHours() >= 21
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const year = target.getFullYear();
  const monthIndex = target.getMonth();
  const day = target.getDate();
  const isoDate = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const humanDate = `${day} ${MONTH_NAMES[monthIndex]} ${year}`;
  return {
    dateText: `${humanDate} · 17:30–21:00`,
    startDateTime: `${isoDate}T17:30`,
    endDateTime: `${isoDate}T21:00`,
    sourceDateLine: `${humanDate}, 17:30–21:00`,
  };
}

export function buildDemoEvent(now = new Date()) {
  const timing = demoEventTiming(now);
  return {
    name: "Product & AI Community Night",
    dateText: timing.dateText,
    startDateTime: timing.startDateTime,
    endDateTime: timing.endDateTime,
    timingVersion: 1 as const,
    venue: "CIC Warsaw, Varso Place, Chmielna 73, Warsaw",
    topic: "AI Product; Reliability; Responsible AI",
    language: "English",
    networkingText: "19:30–21:00",
    registrationText: "17:30–18:00",
    format: "Two talks, Q&A and open networking",
    sourceText: `Fictional sample event: Product & AI Community Night
${timing.sourceDateLine}
CIC Warsaw, Varso Place, Chmielna 73, Warsaw. Language: English.
All speakers and companies below are fictional sample data.
17:30–18:00 Registration and welcome drinks
18:00–18:10 Opening remarks
18:10–18:40 From AI Prototype to Production
Marta Kowalska, Head of Product, Nova Labs
Topics: moving from prototype to production, reliability, evaluation, user trust
18:40–19:10 Building AI Products People Can Trust
Daniel Meyer, AI Product Lead, Flowbit
Topics: responsible AI, guardrails, experimentation, reliability
19:10–19:30 Q&A
19:30–21:00 Open networking`,
  };
}

export const DEMO_EVENT = buildDemoEvent();

export const DEMO_STORY = {
  name: "Maya",
  goal: "Have one useful conversation about how AI is changing product work, and notice where your interests might fit.",
  startTip: "Start with something you already share: the session, the event, or what’s happening around you.",
  opener: "What brought you to this event?",
  intro: "I’m figuring out my next step around product and fintech, and I’ve been getting more interested in AI product work.",
  questions: ["Are you already working with AI in your product, or mostly exploring it?", "Marta, which product skills become most important when moving an AI prototype into production?"],
  knowBefore: [
    "Prototype → production: Marta will discuss reliability, evaluation, and user trust.",
    "Responsible AI: Daniel will cover guardrails and the balance between experimentation and reliability.",
    "Conversation fuel: listen for one point you agree with, disagree with, or want an example of.",
  ],
  firstMove: "Look for a small group with space for another person. Listen for a moment, then join when there’s a natural pause.",
  firstMoveWords: "Mind if I join?",
  note: "We talked about AI reliability and my project. She said she’d like to see it when it’s ready.",
  discussed: "AI reliability and Maya’s project",
  interest: "She’d be interested in seeing the project when it’s ready.",
  commitment: "No explicit commitment recorded.",
  nextStep: "Share the project when it’s ready, if Maya wants to.",
  draft: "Hi Lena, it was great meeting you at Product & AI Community Night and talking about AI reliability and product work. I’m still working on the project we discussed and would be happy to share it once it’s ready.",
  reflection: "Maya found it easier to start conversations immediately after a session than during an unstructured break.",
  worked: "Talking immediately after a session felt easier.",
  nextTime: "Start the first conversation near the transition after a session.",
  deeper: {
    angle: "Your interest in AI gives you an easy way into conversations about how it's changing product work in practice.",
    listenFor: "Listen for one concrete example of where AI reliability became difficult in practice. That gives you something specific to ask about later.",
    whoToLookFor: "Look for someone working in product or AI who seems interested in how AI gets used with real customers.",
    speakerQuestions: ["Marta, how do you evaluate reliability before launching an AI product?", "Daniel, how do you balance experimentation with guardrails?"],
    speakerListen: "One practical example of evaluation, guardrails, or building user trust.",
    exitLine: "Really nice talking. I'm going to look around a bit before the next session.",
    whenToConnect: "Connect when there's a clear reason to continue the conversation later, not just because you met.",
    success: "A good night could simply be one useful conversation and one new idea you want to follow up on.",
  },
};

export const DEMO_GROUP_NUDGES: NudgeCard[] = [
  { action: "Don’t make joining a group your first task. Stay near the next session area and wait for a natural transition when people start moving.", words: "Hey, what did you think of that session?", why: "Start one two-minute conversation." },
  { action: "Look for someone leaving the session on their own. Walk alongside them briefly, with space to leave.", words: "What stood out to you in that session?", why: "Exchange one thought. You don’t need to join a group." },
];
export const DEMO_SMALLER_GROUP: NudgeCard = {
  action: "Move closer to where people are gathering for the next session. You don’t need to approach anyone yet.",
  words: "If someone sits nearby: ‘Hey, is this seat free?’",
  why: "Just get comfortable in the space.",
};

export const DEMO_PROFILE: Profile = {
  stage: "In transition", industry: "Product", specialty: "Fintech",
  goal: "Explore career opportunities", challenges: ["Joining an existing group", "Following up and staying in touch"],
  location: "Warsaw, Poland", placeTenure: "Just getting started", feeling: "", intro: DEMO_STORY.intro,
};

export function demoGroupNudge(level: number, strategy: number): RoomNudge {
  if (level > 0) return {
    nextMove: level === 1 ? "Move closer to where people are talking and spend a minute noticing where conversations naturally open up. You don’t need to join one yet." : "Choose one possible opening from where you are. You don’t need to move or speak yet.",
    cue: "No opener needed yet. Just notice one possible opening.", example: null, forNow: "Choosing one possible group is enough.",
  };
  if (strategy % 2 === 1) return {
    nextMove: "Skip the group for now. When people start moving between sessions, look for one person who is also between conversations.",
    cue: "Use one specific point from the talk as your shared context.", example: "That point about trust was interesting. What did you make of it?", forNow: "One short exchange is enough.",
  };
  return {
    nextMove: "Look for a pair or small group with a little space at the edge. Listen for a moment first, then move closer when there’s a natural pause.",
    cue: "Join through what they’re already talking about rather than restarting the conversation with an introduction.", example: "Were you talking about the last session?",
    forNow: "You only need to enter the conversation. You don’t need to carry it.",
  };
}

export function createDemoState(now = new Date()): NudgeState {
  const profile: Profile = { ...DEMO_PROFILE, challenges: [...(DEMO_PROFILE.challenges ?? [])] };
  const prep = fallbackPrep(profile, "Meetup");
  const demoEvent = buildDemoEvent(now);
  return {
    profile,
    demoJourney: { mode: "guided", onboardingStep: 0 },
    activeEventId: DEMO_EVENT_ID,
    events: [{
      id: DEMO_EVENT_ID,
      ...demoEvent,
      type: "Meetup",
      target: "Have 1 real conversation",
      confirmed: true,
      isSample: true,
      steps: 0,
      createdAt: 0,
      prep: {
        ...prep,
        goalTonight: DEMO_STORY.goal,
        anchors: [DEMO_STORY.intro],
        openers: [DEMO_STORY.opener],
        keepGoing: [...DEMO_STORY.questions],
        secondIsSpeaker: true,
        knowBefore: [...DEMO_STORY.knowBefore],
        startTip: DEMO_STORY.startTip,
        firstMove: DEMO_STORY.firstMove,
        firstMoveWords: DEMO_STORY.firstMoveWords,
        deeper: { ...DEMO_STORY.deeper },
      },
    }],
  };
}

/** Refresh old tab-scoped fixtures without losing demo notes, edits or progress. */
export function canonicalDemoState(state: NudgeState, now = new Date()): NudgeState {
  const canonical = createDemoState(now).events[0];
  if (!canonical?.prep) return state;
  const prep = canonical.prep;
  const demoEvent = buildDemoEvent(now);
  return { ...state, demoJourney: state.demoJourney ?? { mode: "guided", onboardingStep: 0 }, events: state.events.map((event) => event.id === DEMO_EVENT_ID
    ? { ...event, ...demoEvent, prep: { ...prep, ...event.prep } } : event) };
}
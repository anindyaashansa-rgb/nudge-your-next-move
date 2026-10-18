export type Profile = {
  stage: string | null;
  industry: string;
  exploring?: string | undefined;
  specialty?: string | undefined;
  goal: string;
  feeling: string;
  challenges?: string[] | null;
  intro: string;
  location?: string;
  placeTenure?: string | null;
};

export type DeeperPrep = {
  angle: string;
  listenFor: string;
  whoToLookFor: string;
  exitLine: string;
  whenToConnect: string;
  success: string;
  speakerQuestions?: string[];
  speakerListen?: string;
};

export type Prep = {
  anchors: string[];
  openers: string[];
  keepGoing: string[];
  exit: string;
  reality: string;
  goalTonight?: string;
  /** True only when confirmed speaker/session info exists, so keepGoing[1] is a speaker question. */
  secondIsSpeaker?: boolean;
  firstMove?: string;
  /** Optional example wording for the first move; the action stands alone without it. */
  firstMoveWords?: string;
  /** Short conversational strategy shown before any example opener. */
  startTip?: string;
  knowBefore?: string[];
  deeper?: DeeperPrep;
};

export type NudgeEvent = {
  id: string;
  name: string;
  type: string;
  date?: string | undefined;
  dateText?: string | undefined;
  startDateTime?: string | undefined;
  endDateTime?: string | undefined;
  /** Prevent reinterpreting deliberately unknown timing as a legacy record. */
  timingVersion?: 1;
  networkingText?: string | undefined;
  registrationText?: string | undefined;
  language?: string | undefined;
  format?: string | undefined;
  sourceText?: string | undefined;
  sourceUrl?: string | undefined;
  confirmed?: boolean;
  isSample?: boolean;
  demoFollowUp?: string;
  demoReflectionApproved?: boolean;
  demoReview?: { discussed: string; interest: string; commitment: string; nextStep: string } | undefined;
  venue?: string | undefined;
  topic?: string | undefined;
  target?: string | undefined;
  eventGoal?: string | undefined;
  prep?: Prep;
  steps: number;
  createdAt: number;
  conversations?: ConversationCapture[];
};

export type ConnectionStatus = "LinkedIn" | "Other" | "Not yet";

export type ConversationCapture = {
  id: string;
  eventId: string;
  name: string;
  note: string;
  connectionStatus: ConnectionStatus | null;
  capturedAt: number;
  review?: ConversationReview;
  followUp?: { status: FollowUpStatus; draft?: string };
};

export type ReviewFields = { discussed: string; theyMentioned: string; commitment: string; possibleNextStep: string };
export type ConversationReview = ReviewFields & { confirmedAt: number };
export type FollowUpStatus = "not_decided" | "later" | "draft_ready" | "no_follow_up" | "done";

export type Situation = { id: string; label: string };
export type NudgeCard = { action: string; words: string; why: string };

export type NudgeState = {
  profile: Profile | null;
  events: NudgeEvent[];
  activeEventId: string | null;
  demoJourney?: { mode: "guided" | "explore"; onboardingStep?: number; followUp?: "yes" | "later" | "no" };
};

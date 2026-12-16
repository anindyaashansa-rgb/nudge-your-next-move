# Nudge Your Next Move

Build a mobile-first web app called **Nudge**.

TAGLINE
Small steps. Real connections.

PRODUCT VISION
Nudge is an AI networking companion for international students, recent graduates and professionals who are building a professional network in a new country.

The problem is not simply finding events.

People can already find and attend professional events, but once they get there they may:
- arrive alone while others already seem grouped,
- not know whom to approach,
- struggle to start or sustain a conversation,
- feel awkward during unstructured breaks,
- be unsure how to introduce themselves without sounding like they are delivering a job pitch,
- and leave without feeling they made meaningful progress.

Nudge helps with the moments immediately before and during a real professional event.

The long-term journey is:
Before you go → In the room → People you met → Keep it going → For next time

FOR THIS FIRST BUILD, IMPLEMENT ONLY:
1. Welcome
2. Smooth profile onboarding
3. Add an event
4. 30-second event preparation
5. “I’m here — give me a nudge”

Do not build follow-ups, people notes or reflections yet.
Keep the architecture ready for them later.

==================================================
DESIGN PRINCIPLES
==================================================

This is a mobile-first product that users may open while travelling to an event or while physically standing at one.

Prioritise:
- very low cognitive load,
- tap-first, type-last,
- one decision per screen,
- progressive disclosure,
- short copy,
- large touch targets,
- easy correction,
- almost no long forms.

Visual style:
- warm off-white background,
- charcoal text,
- restrained teal accent,
- rounded cards,
- generous whitespace,
- calm and friendly,
- modern but not corporate.

Avoid:
- dating-app visual language,
- hearts or swiping,
- gamification,
- streaks,
- leaderboards,
- networking scores,
- overwhelming dashboards,
- long AI chat screens,
- childish motivational language.

Use a simple Nudge text wordmark.

==================================================
SCREEN 1 — WELCOME
==================================================

Display:

Nudge
Small steps. Real connections.

Copy:
“Going to the event is only the first step.
Nudge helps you prepare, get unstuck in the room, and turn showing up into real conversations.”

Primary CTA:
Get started

Keep this screen extremely minimal.

==================================================
ONBOARDING
==================================================

Design rule:
Users should be able to complete onboarding in under 60 seconds with almost no typing.

Flow:

Step 1:
“What best describes where you are right now?”
Options:
- International student
- Recent graduate
- Professional new to this city / country
- Career changer
- Other

Step 2:
“What field or industry are you in or moving into?”
Display common selectable chips + “Other”:
- Tech / Software
- Product & Design
- Business & Finance
- Marketing & Comms
- Healthcare & Life Sciences
- Engineering
- Creative / Arts
- Other

Step 3:
“What is your main goal from attending events right now?”
Options:
- Get a feel for the local professional scene
- Meet peers in similar roles
- Find mentors or career advice
- Discover opportunities without pitching myself
- Practice speaking English / professional communication
- Expand my broader network

Step 4:
“How do professional events usually feel for you?”
Options:
- I dread them and feel awkward
- I find it hard to start conversations
- I do okay once talking, but approach feels hard
- I am fine, but want better quality conversations

Step 5:
“In one sentence, what do you usually say when someone asks ‘What do you do?’”
Provide:
- A text box with placeholder:
  e.g. “I’m studying data science at unimelb and interested in climate tech.”
- A small button:
  “I don’t have a good one yet — generate 3 simple ones for me”
- If tapped, use their onboarding choices to generate 3 short, natural introductions they can tap to select.

Onboarding summary card:
Show their profile summary with a warm, encouraging message:
“You don’t need to work the room. You only need one or two good conversations.”

CTA:
Add your first event

==================================================
BEFORE YOU GO — ADD AN EVENT
==================================================

Users should be able to add an event in 20 seconds.

Input methods:
1. Quick manual add:
- Event name (required)
- Event type:
  selectable chips:
  Meetup / Panel discussion / Mixer / Conference / Careers night / Workshop / Other
- Date & time (optional)
- Location / Venue (optional)

2. Fast-paste option:
- “Paste event description / link text”
- Light parsing / AI extraction to auto-fill:
  - Event name
  - Event type
  - Target audience / topic

3. Demo presets button:
For instant testing/demoing, provide one-tap presets:
- “Melbourne AI Founders Mixer”
- “Product Management Community Night”
- “Women in Tech Networking Drinks”
- “Early Career Finance & Consulting Panel”

==================================================
EVENT-SPECIFIC QUESTION
==================================================

After adding the event, ask only one high-impact question:

“What is your realistic target for this event?”
Options:
- Just stay for 45 minutes and observe
- Have 1 real conversation
- Have 2–3 conversations
- Connect with someone working in [User’s target industry]
- Find someone to ask 1 specific question to

==================================================
30-SECOND PREP
==================================================

Once an event is added, immediately generate a calm, highly practical 30-Second Prep view.

This should NOT look like a long article or checklist.
Use short cards with clear visual hierarchy:

Card 1: Your anchor line
A 1–2 sentence natural introduction tailored to:
- their profile,
- their industry,
- the event type.
Keep it casual, authentic, and non-salesy.
Provide:
- Tap to see alternative
- Copy button

Card 2: 3 Low-pressure opening lines
Tailored to the event type.
Examples:
- “Have you been to one of these before?”
- “What brought you along tonight?”
- “Did you catch the first speaker’s point about X?”
Make each easy to tap and read quickly.

Card 3: 2 Easy questions to keep it going
Questions that invite the other person to talk:
- “How did you get into that?”
- “What are you working on that’s keeping you busy at the moment?”

Card 4: Graceful exit line
A polite, comfortable way to end a conversation:
- “It was really great meeting you. I’m going to grab a drink / say hello to a colleague, but let’s connect on LinkedIn!”
- Copy button

Card 5: Reality check
A 1-sentence calming reassurance:
- e.g. “Most people in this room feel slightly awkward too. You do not need to impress anyone; just be curious.”

CTA at bottom:
“Save prep”
and a prominent toggle/button:
“I’m at the event now →”

==================================================
CONVERSATION LANGUAGE
==================================================

A dedicated helper section accessible during prep or in the room:

Feature: “Say it naturally”
Useful for non-native speakers or nervous attendees.
Allows user to pick a common intent and see 2 natural, polite phrasings:
Intents:
- Ask someone what they do without sounding transactional
- Join a group of 2–3 people already talking
- Clarify something you didn’t understand
- Ask for someone’s LinkedIn gracefully
- Step away from a conversation politely

Provide audio playback / pronunciation button (synthesised voice) for each phrase so users can listen quietly before speaking.

==================================================
IN THE ROOM
==================================================

When the user taps “I’m here — give me a nudge”, switch to:

“IN-THE-ROOM MODE”

This mode must be radically simple.
Black/dark or high-contrast subtle theme option or muted clean palette so it does not look like a social media feed or game on their screen.

Top bar:
- Event name
- Target: e.g. “Target: 1 real conversation”
- Status chip: “Active event”

Main screen:
“What’s happening right now?”

Offer 5 situational emergency buttons:
1. “I just arrived and everyone is in groups”
2. “I’m standing alone holding a drink / looking at my phone”
3. “I want to join a group of 2–3 people”
4. “The conversation died and it feels awkward”
5. “I want to leave this conversation politely”

When the user taps any situation:
Do not open a generic AI chat.
Instantly show ONE clear, actionable card with:

1. Immediate micro-action (what physical action to take right now)
   e.g. “Walk toward the food/drinks table or badge desk. It is the easiest place to start talking without needing an excuse.”

2. Exact words to say
   e.g. “Hi, mind if I join you guys?” or “Have you tried the catering yet?”

3. Why this works (1 sentence psychology/social reassurance)
   e.g. “Open groups of 3 almost always welcome a fourth person if you stand slightly open to the circle.”

Buttons on the card:
- “Give me another option”
- “I did it!”
- “Back to situations”

If user taps “I did it!”:
Show subtle, warm encouragement:
“Nice work. That took courage.”
Update small counter: e.g. “1 step taken tonight”.

==================================================
DETERMINISTIC VS AI DESIGN
==================================================

To ensure high reliability, speed, and safety:

- Onboarding, preset events, situation categories, and default scripts should be instantly available offline / client-side using smart deterministic templates.
- AI should be used for:
  - Generating profile introductions from onboarding choices
  - Parsing pasted event text
  - Generating bespoke anchor lines and prep cards
  - Generating alternative situation nudges

Fallbacks must always exist so the app never shows a blank screen or spinner if an API fails.

==================================================
AI GUARDRAILS
==================================================

All AI-generated copy must follow these strict rules:
- Tone: warm, grounded, humble, human, calm.
- Never use pickup-artist tactics, manipulation, or aggressive sales networking techniques.
- Never tell the user to “fake confidence” or “dominate the conversation”.
- Frame networking as mutual curiosity and low-pressure connection.
- Keep all suggested phrases under 20 words.
- Provide simple, natural language suitable for non-native English speakers.

==================================================
FUNCTIONALITY
==================================================

- Mobile-first layout with desktop responsive container (max-w-md centered on desktop).
- Local storage persistence for user profile, added events, prep notes, and progress.
- Clean navigation:
  - Home / Events
  - Prep
  - In The Room
  - Profile / Settings
- Quick reset demo data option in Settings to make testing effortless.
- Light/Dark mode or dedicated low-profile In-The-Room dark theme.

==================================================
JUDGING CRITERIA TO OPTIMISE FOR
==================================================

1. Immediate usability: A user can pick it up and understand it in 5 seconds.
2. Low anxiety UX: Every screen reduces cognitive load and social stress.
3. Realistic value: The phrases and tips must feel like real, normal human conversation, not robotic advice.
4. Polish: Delightful micro-interactions, clean typography, fast transitions.

==================================================
FIRST DELIVERY
==================================================

Implement the full flow above end-to-end with sample data pre-loaded or ready to create, working speech synthesis for phrases, instant emergency nudges, and local state persistence.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://nudge-your-next-move.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/17adfdba-9c6a-4b7b-acc0-25b4e471332b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

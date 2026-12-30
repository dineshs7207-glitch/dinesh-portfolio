# Dinesh Sarikonda: let's talk

The home page is his portfolio. His picture beside his name leads to a room (`/talk`) where visitors talk to an AI version of him.

- **Message:** type, or press the microphone and speak. Speech is typed into the box, and nothing is sent until the visitor presses send. Answers to messages are silent.
- **Call:** press the phone button, in the header or in the room, for a spoken, back-and-forth call. In the portfolio it is a small window to drag, and to resize from any side or corner. It waits until the visitor has finished the sentence, also over a pause (`patience` in `packages/profile/src/hearing.ts`): after a question he keeps listening for about 5 seconds on a computer, 3 on a phone, and gets his answer ready meanwhile (`respect`). He goes on from page to page. Talk over him and he stops, listens and answers (`packages/profile/src/hearing.ts`; on a computer, because phones cannot listen while they play sound). He introduces himself once per visit. After 6 seconds of silence he starts fooling about, and after 20 the call pauses until the visitor carries on (`QUIET` in `apps/web/lib/use-call.ts`).
- **Expressions:** a funny, tough or unrelated question turns him into his comic self for a moment before he answers. The words that trigger each one are in `packages/profile/src/moods.ts`, the drawings in `apps/web/public/comic`.
- **The billboard:** the big frame on the home page advertises his projects, results, experience, skills, certificates and degrees, one banner at a time (`packages/profile/src/billboard.ts`).
- **Projects:** three are on the home page, and "View all projects" opens `/projects` with all of them, in the same tab. Each opens as a write-up beside something to use: Betwēn Us is the live website, Nexora and Balam run inside the page (`apps/web/public/apps`), and the employer projects are small demos with made-up data. Ask him to show one working and he runs it himself, explaining each step (`packages/profile/src/tours.ts`).
- **Another selection on every visit:** the home page mixes the project cards, the sample websites, the screens in the billboard and the big numbers (`packages/profile/src/mixed.ts`). `KEEP_ORDER=1` keeps them in order, for the tests.
- **Websites:** sample sites by type of business, for clients who want one in the same format. They look and open like the projects, but are kept apart from them (`packages/profile/src/websites.ts`), because the businesses are made up. They are also a group on the page with all projects. Add more in the admin under Websites. The sites themselves are at samples.dineshrevanths.tech, and must allow being shown inside this one.
- **Videos:** the newest are on the home page, and `/videos` has all videos and shorts of his YouTube channel, laid out like YouTube. They play on the page. The list comes from the channel's public feed, read again at most every 10 minutes (`apps/web/lib/videos.ts`), so a new video appears by itself. No key is needed. The channel and the list used when YouTube is away are in `packages/profile/src/videos.ts`.
- **Pages:** `/projects` and `/videos` are split into numbered pages (`Pager.tsx`), with more on each page as the list grows.
- **Business card:** at the end of the home page. It can be dragged, thrown and turned over, and the code beside it opens his LinkedIn.
- **Ways to reach him:** email, LinkedIn, X, GitHub, YouTube and Instagram. The addresses are in `packages/profile/src/facts.ts`, and can be changed in the admin.
- **Booking a meeting:** put the address of a booking page, such as a Google Calendar appointment schedule, under Portfolio, Intro, Booking link in the admin. A "Book a meeting" button then appears in the contact section. Without an address there is no button. Visitors book in one of two ways:
  - **In the site's own design:** connect the calendar once under Portfolio, Intro, Booking on your site. The owner puts a small script (`apps/api/src/booking/script.ts`) in their own Google account and pastes its address there. The API works out the free times from the owner's hours and the calendar (`slots.ts`), and the script adds the meeting with a video link, sends the invitation and emails the owner. The key that opens the script is in the database, and visitors never get it. Bookings are limited per visitor, per email address and per day.
  - **On Google's page:** until the calendar is connected, or when it does not answer, a Google booking page opens inside the same window. Any other page opens in a new tab (`lib/booking.ts`).
- **City:** `/city` (the City button at the top) shows the whole portfolio as a small 3D city: a building for every project, a tower for every job, domes for the skills, campuses and balloons for degrees and certificates, shops for the sample websites, kiosks for the links and social media, a cinema for the videos, and his hologram in the middle. Everything opens over the city. Only small robots live there. It is drawn in code from the same facts as the pages (`apps/web/lib/town`, `components/Town.tsx`), so nothing big is downloaded and changes made in the admin show up here too. Without 3D, the list beside it leads to the same places. On a call: "show me the city".
- **Hologram:** his photo in points of light, with a clear band across his eyes and his projects drifting past (`Hologram.tsx`, picture `public/channel/me.webp`). It follows the banners, the mouse, a finger and the scrolling.
- **From page to page:** a dial counts to 100 and the visitor flies through it (`apps/web/lib/travel.ts`). It takes about a second, waits for a slow page, and is left out for people who asked their device for less motion.
- **Ads and screenshots:** every project has a row of screenshots like an app store, with its ad playing first if it has one. Files are in `apps/web/public/ads` and `apps/web/public/shots`. With the site running, `node scripts/shots.mjs` in `apps/web` takes the screenshots again.
- **The robot:** drag it anywhere, press it, then Start. It has nearly forty moves, mixed differently every time (`apps/web/lib/puppet.ts`), and reacts to his answers. It plays hide and seek behind the cards until Stop (`apps/web/components/Buddy.tsx`).
- **The end is the beginning:** scroll past the end and the page starts again.
- **Getting around:** the voice moves the whole site. Say or type "next project", "view all the projects", "open the workout app", "scroll a little", "stop", "show me the screenshots", "play the ad", "go back" or "click on place order" (`packages/profile/src/commands.ts`). It understands nicknames ("the café project", "the fitness one", `names.ts`), rambling around an order, and accents, misheard words and typing slips (`mend.ts`). "Scroll down" glides until "stop here".
- **Guiding on a call:** he says where he is going, and asks what the visitor wants once it is open. For a project: a short explanation, the whole walk-through, or their own questions (`stories.ts`). He waits until a sentence is finished, and drops his answer when the visitor goes on talking.
- **In the visitor's hands:** mute, volume, pause (he stops in the middle of a word and goes on from there), hang up and call again, by button or by voice ("speak up", "volume to 30 percent", "pause the call").
- **Never the same line twice:** prepared lines rotate until all have been used, "I don't know" and "say that again" included, and a sentence the model has already said in the conversation is dropped (`saidBefore`).
- **Being shown around:** "go to work" opens the section, and he asks whether to explain all of it or one. The order he goes through is in `packages/profile/src/walks.ts`. "Stop" and "continue" work at any point. A question about the open project is answered from that project's facts.
- **No repeats:** every subject has at least five ways to be said (`packages/profile/src/variants.ts`), and none comes back before the others were used.
- **Small talk:** typed questions that have nothing to do with work get a dry reply (`packages/profile/src/quips.ts`).

## Stack

| Part | Technology |
|---|---|
| Website (`apps/web`) | React 19, Next.js, TypeScript. Next.js API route in front of the backend |
| API (`apps/api`) | Node.js, NestJS, REST with Swagger, DTO validation, repository pattern |
| AI | An open model (Gemma, through Ollama) and his own voice on our own server, or Azure OpenAI when a key is set. Streamed as it is written |
| Data | PostgreSQL (conversations), Redis (rate limits, daily AI budget, answer cache) |
| Tests | Jest against real PostgreSQL and Redis, Playwright on desktop and phone |
| Delivery | Docker, GitHub Actions |

`packages/profile` holds every fact from the resume. The website and the AI's instructions both read it. What the owner saves in the admin goes over those facts (`content.ts`), so the code stays the original to go back to.

```
browser -> Next.js (web) -> NestJS (api) -> Ollama and the voice, or Azure OpenAI
                                |-> PostgreSQL
                                |-> Redis
```

## The admin

At `/adminlogin`, for the owner only. It has its own look and shares no styles with the portfolio.

- **First time:** the API writes a setup code to its log while nobody owns the admin. Type it in once and choose a passcode. Then add Face ID or a fingerprint under Security.
- **Portfolio:** intro, projects, websites, experience, education, certificates and skills. "Put it live" changes the site, the visitor bot and its spoken lines at once. Every save is a version to go back to. Filmed answers and the resume file don't change.
- **Visitors:** who is here now, where from, for how long, what they opened, and personal links (`/?to=acme-recruiter`). No cookies, and no addresses are stored. Robots and the signed-in owner aren't counted.
- **Guarding it:** the passcode is kept as a scrypt hash and sessions as hashes. Five wrong tries lock an address out for 15 minutes. Changes are only accepted from the site itself.
- **Passcode forgotten:** delete the row in the `owner` table and restart the API. It writes a new setup code to its log.

`SITE_URL` must be the exact address of the site, because Face ID is tied to it. Places come from the DB-IP City Lite file in the API (CC BY 4.0), so no address is sent to anybody.

### Ziva

The owner's assistant, on every admin page and in a room of her own (`/admin/ziva`). She listens, talks and has moods.

- **Orders** (open a page, who came by, what to call the owner, remember, change language, sleep) are found by fixed rules in `apps/api/src/ziva/understand.ts` and work at once, without a model. To teach her a new one, add it there with a test.
- **Conversation** goes to the same model as the visitors' bot, with her own instructions (`ziva.service.ts`). Nothing the model says is ever carried out. After 45 quiet seconds the model reads the visitors' instructions again; until then they get prepared answers.
- **Her voice** is `deploy/ziva_voice.py`, reached through `ZIVA_VOICE_URL`. Without it the browser's voice speaks. There is no real Telugu voice in the model, so a device's own Telugu voice goes first.

### The vault

`/admin/vault` keeps passwords that only the owner can read.

- **Encrypted in the browser** (`apps/web/lib/vault.ts`): one random key seals every entry with AES-256-GCM. That key is sealed with the vault's passcode (PBKDF2, 600,000 rounds) and once for each Face ID (the passkey's PRF secret). The server gets sealed boxes and a proof that the passcode was right, never the passcode or a key.
- **A forgotten passcode can't be reset.** Without it and without Face ID, all that is left is to start over with an empty vault.
- **Warnings:** after the fourth wrong passcode, for the vault or the admin, `apps/api/src/admin/alert.service.ts` sends an email, at most one in half an hour for each. The owner connects a mailbox on the Security page. Its app password is stored in the database as it is, because the server has to use it, so it should be a mailbox for nothing else. `MAIL_SERVER` changes the server (`smtp.gmail.com:465`).

### Their own browsers

Ziva and each bot have a browser that lives on the server (`apps/computer`, Playwright). It opens in a window over any page of the admin: "best Indian restaurants near me", "open the second one", "do they sell biryani?", "Mars, open github.com and tell me what is new".

- **Words become acts by rules** (`apps/api/src/computers/jobs.ts`, `orders.ts`). What stands on a page can only be read out, never carried out.
- **A question** goes to the lines of the page it is about, and to the site's menu or price list when they are not there. The model only gets those lines.
- **She asks first** before pressing anything that pays, sends, books or deletes, and before typing in a password box.
- **Kept apart:** no rights in its container, a network with only the API on it, and a filter (`gate.mjs`) that connects to public addresses only. Downloads are refused. A browser closes after 15 minutes without use, and "Wipe this browser" removes its cookies.
- **Without `COMPUTER_URL`** there are no browsers, and orders go to the laptop.
- **Tests:** `npm test -w @portfolio/computer` (`CHROMIUM` can name a browser that is already there).

### The laptop

`/admin/computers` shows the owner's Windows laptop live, and Ziva uses it by voice: open, search, click, type, scroll, read.

- **The app** (`apps/laptop`, C#, for Windows 10 and 11) always calls the site. Nothing can call the laptop. It is connected once with a code that works for ten minutes, and its key is locked by Windows to that person on that laptop.
- **Two doors:** somebody at the laptop presses "Let Ziva in", and the owner shows a passcode or Face ID once more in the admin. A bar stays on the laptop's screen, F8 stops everything, and she leaves after an hour without an order.
- **A fixed list of acts** (`apps/api/src/computers/laptop.service.ts`), none of which runs a command. What is said becomes an act by rules (`orders.ts`), never by the model, so text on a web page can't give orders.
- **She asks first** before pressing something that pays, sends or deletes, before Enter where it could send, and before typing into a password box. The app decides that. What is typed is never written down.
- **Build it** with `dotnet build -c Release` in `apps/laptop`, then copy `bin/Release/net48/Ziva.exe` to `apps/web/public/laptop/`. To try it against a local site: `Ziva.exe http://localhost:3000`.

### Called by name, and the team

"Come when I call" (Ziva's page and the overview, off by default, kept in this browser) opens the microphone while she is asleep or quiet, and only while this admin tab is in front. After a page is loaded the browser first wants one tap.

- **Names** and their spellings are in `packages/profile/src/calls.ts`. Whatever is said without a name in front goes no further than the page. To tell a name, the sound does go to whoever turns speech into text: Google or Microsoft in Chrome and Edge, our own server elsewhere and on Android in English.
- **A bot that is called** answers from what it knows (`office.service.ts`) until Ziva or another bot is called, or it is told goodbye.
- **"Call a meeting"** brings everybody to the meeting room. The model writes one short scene per question from the bots' own facts, and each line is spoken by its bot. "Thank you everyone" ends it.
- **"Team, find … and check …"** is split by fixed rules in `apps/api/src/team/orders.ts`. What a bot knows it reports at once; the rest it looks up with its own browser. Jobs run one after another, because all bots share one model, and are kept in `team_jobs`. What a web page says is only ever read out, never carried out. Jobs that ran when the server stopped are marked as interrupted.
- **The bots' voices** are Ziva's, spoken slower and played higher (`PITCH` in `apps/web/lib/ziva.ts`).

### The office

`/admin/office` is the building where Ziva and nine little bots work.

- **What is true** (visits, questions, speed, wrong tries) comes from `apps/api/src/office/office.service.ts`. A bot without a source says that nothing is connected. What they think and chat about in `apps/web/lib/office/scene.ts` is only play, so never put facts there.
- **Yes or no:** a bot can only ask for the jobs listed in `bots.ts` there. They are kept in the table `approvals` and happen after the owner's yes. Nothing the model says is carried out.
- **Weather** comes from [Open-Meteo](https://open-meteo.com/) through the server, for a spot rounded to about eleven kilometers. The place is not stored. Only the admin may ask the browser for it. `WEATHER_URL` changes the source.
- **Hearing** is the browser's speech recognition, one language at a time. It only listens after a tap, and stops by itself after a few silences.

## Run it on your computer

Needs only [Node.js](https://nodejs.org) 22 or newer. Double-click `start-windows.bat`, or on a Mac run `bash start-mac.command`. It installs, builds, starts and opens the site. Close the window to stop it.

This way PostgreSQL runs inside the API and saves to `data/`, and a small in-memory store does the job of Redis.

## Run it with Docker

The full setup, with real PostgreSQL and Redis servers, as it would run online:

```bash
cp .env.example .env      # add the Azure values if you have them; change the password before hosting it
docker compose up --build
```

Then open http://localhost:3000. Without the Azure values the site works on prepared answers.

### Turn on the live AI

1. In the Azure portal, create an Azure OpenAI resource and deploy a chat model.
2. Copy `.env.example` to `.env` and put the endpoint, key and deployment name in it.
3. Start the site again.

### Develop

Needs Node 22, PostgreSQL and Redis on their usual ports (database, user and password all `portfolio`), or set `DATABASE_URL` and `REDIS_URL`.

```bash
npm install
npm run dev:api           # http://localhost:4000, Swagger at /api/docs
npm run dev:web           # http://localhost:3000
npm test                  # API tests
npm run build && npm run test:e2e
```

`dev:api` reads its settings from environment variables, not from `.env`.

## Good to know

- **Skill ratings** (0 to 100) are Dinesh's own estimates. Change them in `packages/profile/src/facts.ts`.
- **The big picture on the home page** never talks, because nobody could hear it. It goes through `heroMoments` in `packages/profile/src/films.ts`: quiet moments of him, and things he has done. Add new clips to that list.
- **Free AI on our own server:** `deploy/ai.yml` runs an open model (Ollama) and his own voice (`deploy/voice.py`) beside the site. Without an Azure key he uses them, says each sentence as soon as it is ready, and leaves out any number or amount that is not in his facts. `scripts/talk-check.mjs` compares models.
- **Cost guards:** 20 requests per visitor per 10 minutes, and 500 AI answers a day. After that, or if Azure or Redis fails, visitors get prepared answers.
- **Privacy:** questions and answers are stored without names or addresses, and deleted after 30 days (`RETENTION_DAYS`). Visits are kept for 400 days (`VISIT_DAYS`), with a rough place but no address.
- **Listening in every browser:** Chrome and Edge turn speech into words themselves. Safari goes deaf once the page has played a sound, and Firefox can't do it at all, so there the page records the microphone (`apps/web/lib/microphone.ts`) and our own server finds the words (`deploy/voice.py`; model: [Parakeet TDT 0.6B v2](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2) by NVIDIA, CC BY 4.0). The sound is not kept and goes nowhere else.
- **Proxy:** in production, put one HTTPS proxy in front of `web` that sets `X-Forwarded-For`. Browsers only allow the microphone on HTTPS.
- **His voice** comes from the films in `apps/web/public/films`, named after the entries in `packages/profile/src/answers.json`. Some answers reuse a sentence cut out of a film (`packages/profile/src/lines.ts`). On a call, an answer that was never filmed is said in a voice our own server learnt from the sound of his films (`deploy/voice.py`; model: [Pocket TTS](https://huggingface.co/kyutai/pocket-tts) by Kyutai, CC BY 4.0), with his mouth moving to it: `lib/lips.ts` finds the pieces of `films/talking.mp4` where his mouth opens and closes the way those sounds need. `scripts/voice-check.py` measures how much the voice is like him.
- **His films** play at 48 frames a second. Give a new 24-frame film its extra frames with `scripts/smooth-film.sh` before adding it.
- **A project opens** in a ring of light and sparks that grows out of his picture on a call, or from where you tapped (`lib/conjure.ts`).
- **Dictation and listening on a call** use Chrome's or Edge's own speech recognition, which sends the sound to its maker. Every other browser uses our own server (see above). Typing works everywhere.
- **`apps/web/public/resume.pdf`** is public. The phone number was left out of it on purpose.

## Project guide: start here to work on it

For a person or an AI agent picking the project up. No password, key or server address belongs in this file, because this repository is public. Those notes are kept privately by Dinesh.

### What it is

A portfolio you can talk to. Visitors read about Dinesh's work, or call an AI version of him that listens, answers in his voice with his mouth moving, and shows them around the site.

### Where things are

| Folder | What is in it |
|---|---|
| `packages/profile/src` | What he knows and how he talks. `facts.ts` is the resume, `talk.ts` the AI's instructions and the checks on its answers, `hearing.ts` when to wait and when to answer, `answers.ts` the prepared answers |
| `apps/api/src` | The backend. `ai/` talks to the model and the voice, `interviews/` handles questions, `infra/` the database and Redis |
| `apps/web` | The website. `lib/use-call.ts` runs a call, `lib/recognition.ts` the microphone, `lib/lips.ts` the mouth, `components/` what you see |
| `apps/api/src/admin`, `content`, `visits` | Signing in, saved edits and pictures, and counting visits |
| `apps/api/src/ziva` | The owner's assistant: orders, conversation and memory |
| `apps/computer` | The browsers of Ziva and her bots, on the server |
| `apps/api/src/computers` | The laptop: codes, orders, the screen |
| `apps/laptop` | The Windows app that lets Ziva in |
| `apps/api/src/vault` | The vault: keeps the sealed passwords, counts wrong tries |
| `apps/api/src/team` | Meetings, and the jobs Ziva splits between her bots |
| `apps/api/src/office` | The office: what the bots know, what needs a yes, the weather |
| `apps/web/components/admin` | The admin's pages. The forms are made from `sections` in `packages/profile/src/content.ts` |
| `deploy` | The free model and the voice for a server |
| `apps/api/test`, `apps/web/e2e` | The tests |

### Problems we hit, and what solved them

| Problem | Cause | Fix |
|---|---|---|
| On a call he misheard people and kept talking | From reading the code: his own "let me think" lines came back through the microphone and were taken for the visitor | Echo-cancelled microphone (`recognition.ts`), his own fillers ignored (`wentOnAfter`), at most two of them |
| He answered too soon | He replied at the first pause | About 5 seconds of listening, with the answer prepared in that time |
| A voice, but a still face | The live site was an older version without `films/talking.mp4` | Deploy the current version. His mouth now follows the sound of each sentence |
| He did not sound like himself | A stock voice | A voice learnt from his films (`deploy/voice.py`) |
| He invented work history, such as a tool at the wrong company | A small model fills gaps | `misplaced` and `TALE` in `talk.ts` drop such sentences, and `notesFor` tells him where he used each tool |
| Short or missing answers on access control | The subject was only known by some of its names | `answers.ts` knows RBAC, roles, JWT and permissions; explanations run to 4 to 6 sentences |
| Slow answers | Too many processor threads for a small server | Two threads for the model and two for the voice |

### Where it stands (29 December 2026)

- **Working:** the site, projects and demos, voice control, live calls with the free model, his own voice and matching lips, his YouTube videos, the business card, the hologram and the dial between pages.
- **Known limits:** in Chrome on Android, phones cannot listen while he talks. On your own computer he gives prepared answers unless a model is connected. A small model can still get a detail wrong. Listening in Safari, on iPhones and in Firefox was tested only with a stand-in for those browsers.
- **Not fixed yet:** on Windows, `scripts/local.mjs` can think port 3000 is free when it isn't. Stop the running copy before starting another.
- **Still to check by ear:** a call with a real microphone and speakers, and different accents. Automatic tests feed in the words as text.

### Before you change anything

1. Facts about him go in `facts.ts`, or are edited in the admin. Anything worked out from them when a file loads goes in `derive()` (`packages/profile/src/derive.ts`), or an edit won't reach it. Never let him claim something that isn't there.
2. Run `npm run typecheck`, `npm test` and `npm run build && npm run test:e2e`.
3. Pushing to `main` runs the tests on GitHub. It does not update the live site: that is a separate step on the server.

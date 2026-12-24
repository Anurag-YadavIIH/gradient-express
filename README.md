# Gradient Express

A free, mobile-first game for learning AI/ML, medical imaging, maths and DSA, one short stop at a time.

**Play it: [gradient-express.vercel.app](https://gradient-express.vercel.app)**

## At a glance

- **What:** a web game set on a railway. Each subject is a line, each topic is a stop, and exams are ticket checks.
- **Problem:** interview preparation is long and dull, and reading alone does not stick.
- **Inside:** 95 lessons with derivations, 293 questions and 8 hands-on labs on 10 lines.
- **How it is checked:** automated tests validate every question, recompute every numeric answer and render every formula.
- **Built with:** React, TypeScript, Vite, KaTeX, Canvas, Vitest, GitHub Actions, Vercel.

![Four phone screens: the map with the next stop, a lesson on convolution, the study material page, and a lab that scores a painted lesion](docs/screens.png)

## In plain words

You open a stop and read one idea. The formula behind it opens line by line, so you can guess the next step. Then you answer a few questions, and three cups of chai are your chances. At the end you answer one interview question aloud and write a short note. Questions you miss come back later until you know them.

## What it does

- **Two separate courses:** [AI and ML](https://gradient-express.vercel.app/#/ai) and [DSA](https://gradient-express.vercel.app/#/dsa). Each has its own map, exams, labs and revision, so you can take one or both.
- **Ten lines:** AI and ML has statistics, maths for ML, classical ML, computer vision, medical imaging, data and AI basics, LLMs, and MLOps with healthcare. DSA has two: arrays and search, then trees, graphs and dynamic programming.
- **Three kinds of question:** choose, calculate, or put lines of code in order.
- **Exams:** a 10-question ticket check per line, a 20-question full mock per course, and a daily round that is the same for everyone.
- **Labs:** paint a lesion and get a real Dice score, find a hidden spot by setting a CT window, tune a decision threshold, ride gradient descent, name the image filter, place k-means centres, play binary search, and be a stack.
- **Study material:** hand-picked free videos and notes for all 95 topics, inside each stop and on [one page](https://gradient-express.vercel.app/#/study/ai).
- **Ask a doubt:** every stop has an AI tutor that knows the lesson you are on. It can be wrong, so check it against the lesson.
- **Revision:** a missed question returns until you get it right three times, 1 and 3 days apart.
- **Works offline** after the first visit.

Players sign in with Google. Their name, email, progress and notes are saved in Firebase, and the owner of the site can see them on a private page. Players can delete their account and data at any time. A question typed in Ask a doubt goes to Groq, an AI service, to be answered. The site explains this on its [privacy page](https://gradient-express.vercel.app/#/privacy).

## Why you can trust the answers

Each numeric question carries the expression that produces its answer. The [tests](tests/content.test.ts) run that expression and fail if the stored answer differs. They also check that each choice question has one right and three different wrong options, and that each formula renders. Explanations in words are not covered by tests, so please [report mistakes](https://github.com/Anurag-YadavIIH/gradient-express/issues).

## Worth a closer look

- **Lessons are data, not code.** They live in plain text files with a tiny format, so anyone can fix one. See [CONTRIBUTING.md](CONTRIBUTING.md).
- **The number hunt cannot be won by luck.** The host always keeps the larger half, so only halving wins. See [BinaryHunt.tsx](src/games/BinaryHunt.tsx).
- **The tutor's key stays on the server.** A player sends only a stop id and a question. The server adds the lesson and the rules, so the key cannot be used as a general chatbot. See [api/ask.ts](api/ask.ts).
- **The daily round needs no server.** The date seeds a small random generator, so everyone gets the same five questions. See [Exams.tsx](src/pages/Exams.tsx).

## Quick start

You need Node.js 22 or newer.

```bash
git clone https://github.com/Anurag-YadavIIH/gradient-express.git
cd gradient-express
npm ci
npm run dev
```

Checks and production build:

```bash
npm test
npm run build
```

The live site updates by itself: every push to `main` is built and published by Vercel.

To put your own copy online, import the repository in Vercel. The settings are in `vercel.json`.

The tutor is optional. Add a [Groq](https://console.groq.com) key as `GROQ_API_KEY` (or `groq_api`) under Environment Variables in the Vercel project, then deploy again. Without it the box stays hidden. `npm run dev` runs the game without the tutor.

### Accounts

Accounts are off until you add a Firebase project, and then sign-in is required.

1. Create a project in the [Firebase console](https://console.firebase.google.com) and add a web app to it.
2. Under Authentication, enable Google as a sign-in method and add your site to the authorized domains.
3. Create a Firestore database in production mode and paste in the rules from [firestore.rules](firestore.rules).
4. In Vercel, add the web app's config as `VITE_FIREBASE_CONFIG`, as one line of JSON with double quotes, then deploy again. This config is public by design. The rules protect the data.
5. Sign in to your site once. In Firestore, create a collection `admins` with an empty document named after your user id from the Authentication page. The Me page then shows you all players.

## Repository map

| Path | What it holds |
|---|---|
| `src/content` | All lessons and questions |
| `src/account` | Google sign-in, and saving progress to the account |
| `firestore.rules` | Who may read and write what in the database |
| `src/pages` | Map, lesson, exam, revision and profile screens |
| `src/games` | The eight labs |
| `src/study.txt` | Video and notes links for each stop |
| `api/ask.ts` | The AI tutor, the only code that runs on a server |
| `src/parse.ts` | Reads the lesson format and marks answers |
| `src/store.ts` | Saved progress and the revision schedule |
| `tests` | Checks on lessons, answers and number input |

## Status and limitations

- There is no shared leaderboard.
- The tutor shares one free daily limit between all players. When it is used up, it says so and the lessons go on working.
- Everything is in English.
- The scans in the labs are computer-made drawings, not patient images.
- The lessons are for study. They are not medical or legal advice.

## How this was built

The idea, the choice of topics and the direction are mine. The code and lessons were written with Claude, an AI assistant, and checked with the automated tests above.

## Licence

MIT, see [LICENSE](LICENSE). Fonts: Khand and Hind by Indian Type Foundry, under the SIL Open Font License.

## Contact

Anurag Yadav, [github.com/Anurag-YadavIIH](https://github.com/Anurag-YadavIIH)

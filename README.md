# LinguaNest

**Learn any language from your own study material.**

LinguaNest is a Language Learning Companion (Milestone 5, Flavour C). A learner picks the language they are learning, uploads grammar guides, vocabulary lists and reading passages as PDFs, and then practises with grounded chat, flashcards, quizzes, voice and a study-plan agent. Every answer comes from the learner's own material, with page citations.

- **Live site:** https://linguanest-three.vercel.app
- **API:** https://linguanest-uxed.onrender.com/api/health
- **Demo video (2-3 min):** https://youtu.be/FgvrqujsK4w (a copy is also in this repo: [LinguaNest-demo.mp4](LinguaNest-demo.mp4))
- **Test accounts:** `learner1@test.com` / `Rosary@123` and `learner2@test.com` / `Rosary@123`

## Features

**Accounts and privacy**
- Register and log in (bcrypt passwords, JWT tokens that last 7 days); the session survives a page refresh.
- Every database query is filtered by the logged-in user's id, and each user has their own Pinecone namespace. Another user's conversation, quiz or task answers **404 Not found**.

**Document pipeline**
- Upload a PDF (drag and drop, up to 10 MB). The API checks the type, the size and the first bytes (`%PDF`), so a renamed file is refused.
- The PDF is read page by page, cut into overlapping chunks, embedded with Google `gemini-embedding-001` (768 dimensions), and stored in Pinecone. Status shows Processing → Ready (or Failed with a reason).

**RAG chat with citations**
- Answers stream word by word and show citation chips such as *Portuguese-A1-Food-and-Cafe, p. 2*.
- A question the material does not cover gets "I couldn't find that in your material."
- Conversations are saved; a chat can search all documents or just one.

**Flashcards and quizzes (structured output)**
- The model fills a Zod schema (`server/src/lib/schemas.js`), so every card and question has a fixed, checked shape.
- Flashcards flip on click; "I knew it" / "Still learning" moves the card between Leitner boxes (spaced repetition: next review after 1, 2, 4, 7 or 14 days).
- Quizzes: vocabulary recall, fill the gap and translation. One question at a time, the answer locks, the explanation shows, and **the server scores the attempt**. Past scores are listed in History.
- `GET /api/debug/raw/:quizId` (owner only) shows the raw JSON from the model, before the UI renders it.

**Voice**
- **Ask mode:** speak a question → Whisper transcribes it → the same RAG as chat answers in 2-3 sentences → the browser reads it aloud (Web Speech API text-to-speech, using a voice for the right language).
- **Pronounce mode:** say a word or sentence from your flashcards → word-by-word score (green / red) → hear the correct version.
- Visible states: Idle → Recording (timer) → Transcribing → Thinking → Speaking. Recordings stop after 30 seconds. A blocked microphone shows how to allow it; if voice is down you can type instead.

**Study plan agent**
- Ask "I have a Portuguese test in 5 days, 20 minutes a day, plan it". The model calls tools in a row (`get_schedule`, then `get_due_flashcards`, then `create_study_plan` once with a task for every day), and each call shows as a card with its arguments and result. `create_study_task` adds a single task, and `update_task` changes one. The closing summary lists only the tasks the tools saved.
- The Plan page lists tasks by day with checkboxes, edit and delete. Tasks the agent creates appear straight away; ticks made on the page are what the agent sees next time.
- Asking for a task on a past date makes the tool return `{ ok: false, error: "Date is in the past" }`; the card turns red and the model offers today instead.

**Production readiness**
- 15 AI requests per minute per user, 10 login attempts per 15 minutes per IP.
- One error handler turns Zod and upload errors into clear 400 messages and hides stack traces in production.
- Loading skeletons, empty states with one action, error boxes with Retry, toasts; checked at 375 px and 1280 px.

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>React + Vite on Vercel"] -->|"JWT on every request"| A["Express API<br/>on Render"]
    A --> M[("MongoDB Atlas<br/>users, documents, chats,<br/>cards, quizzes, tasks")]
    A --> P[("Pinecone<br/>one namespace per user")]
    A --> G["Groq<br/>gpt-oss-120b · whisper-large-v3"]
    A --> E["Google Gemini<br/>gemini-embedding-001"]

    subgraph Upload
        U1[PDF] --> U2[Read pages] --> U3["Chunk ~1,000 chars<br/>200 overlap"] --> U4[Embed] --> U5[Upsert to Pinecone]
    end
    subgraph Question
        Q1[Question] --> Q2[Embed] --> Q3["Top 6 chunks<br/>score ≥ 0.3"] --> Q4["Prompt with numbered<br/>sources"] --> Q5["Stream answer<br/>+ citations"]
    end
```

The browser only talks to the API. Only the API holds the keys and talks to MongoDB, Pinecone, Groq and Google. Text-to-speech runs in the browser, so it needs no key.

## Tech stack

| Part | Tool | Hosted on |
| --- | --- | --- |
| Frontend | React 19 (Vite) + Tailwind CSS 4 + shadcn/ui | Vercel |
| API | Node.js + Express | Render |
| Database | MongoDB Atlas + Mongoose | MongoDB Atlas |
| Vector store | Pinecone (serverless) | Pinecone |
| AI | Vercel AI SDK 4 with Groq (openai/gpt-oss-120b, whisper-large-v3) and Google (gemini-embedding-001), all on free tiers | Groq, Google |
| Text-to-speech | Web Speech API (built into the browser) | the learner's browser |
| Validation | Zod 3 | |

## Run it on your computer

You need Node.js 20 or newer, and free accounts on MongoDB Atlas, Pinecone, Groq (console.groq.com) and Google AI Studio (aistudio.google.com). No card is needed for any of them.

1. **Pinecone index:** after step 2's `npm install`, run `node scripts/create-index.js` in `server`. It creates `linguanest` with **dimension 768**, metric **cosine**, serverless (AWS us-east-1). If an older 1536-dimension index exists, run it with `--recreate`.
2. **API**
   ```bash
   cd server
   npm install
   ```
   Copy `server/.env.example` to `server/.env` and fill in your own values. Then:
   ```bash
   npm run dev
   ```
   Open http://localhost:5000/api/health: it should show `"ok": true`.
3. **Client** (in a second terminal)
   ```bash
   cd client
   npm install
   ```
   Copy `client/.env.example` to `client/.env`. Then:
   ```bash
   npm run dev
   ```
   Open http://localhost:5173 and register.

`.env` files are in `.gitignore`. Never commit real keys. Before every push: `git grep -n "sk-"` and `git grep -n "pcsk_"` must print nothing (apart from the placeholders in the `.env.example` files).

## Deploy

- **API on Render:** New → Web Service → this repo → Root Directory `server` → Build `npm install` → Start `npm start` → Instance type Free → add every variable from `.env` (set `NODE_ENV=production`, leave out `PORT`, set `CLIENT_URL` to the Vercel address) → Deploy. The free plan sleeps after 15 minutes idle, so open `/api/health` before a demo.

## Chunking choices

- About **1,000 characters with 200 overlap**, cut at sentence ends and **never across pages**, so each chunk keeps its page number for citations.
- Language material is short and dense (a vocabulary table, one grammar rule with examples), so small chunks keep one idea each and retrieval stays precise. The overlap stops a rule and its example being cut apart.
- Retrieval keeps the top 6 matches with a similarity score of at least 0.3.

## Cost

**Running cost: $0.** Every AI call uses a free tier that needs no card:

| Part | Provider and model | Free-tier limit (Dec 2026) |
| --- | --- | --- |
| Chat, flashcards, quizzes, agent | Groq, `openai/gpt-oss-120b` | about 30 requests and 8,000 tokens a minute, 1,000 requests a day |
| Speech to text | Groq, `whisper-large-v3` | 20 requests a minute, 2,000 a day |
| Embeddings | Google, `gemini-embedding-001` (768 dimensions) | Gemini API free tier |
| Text to speech | the browser (Web Speech API) | unlimited, runs on the learner's device |
| Vectors, database | Pinecone Starter, MongoDB Atlas M0 | free |

One active session (10 chat questions, 1 flashcard set, 1 quiz, 1 study plan, 5 voice questions) uses roughly 40,000 Groq tokens and 5 Whisper calls, well inside the daily limits. **If the app outgrew the free tiers**, the same session on Groq's paid plan would cost well under one US cent (gpt-oss-120b is priced per million tokens and Whisper per hour of audio; check groq.com/pricing on the day, as prices change).

**Why these models:** answers come from the learner's own material, so the model only has to read and rephrase; gpt-oss-120b does that and also handles tool calling and JSON output, which the agent and the quizzes need. A bigger model would be slower and would use up the free limits faster. Whisper large-v3 is the most accurate Whisper for non-English speech, which matters for pronunciation practice. Browser text-to-speech avoids a paid voice API.

**Token controls:** only the top 6 chunks (~1,000 characters each) go to the chat model · 12 chunks for flashcards and quizzes · chat history capped at the last 10 messages · `maxTokens` on every call (1,200 chat, 600 voice, 2,500 flashcards/quiz, 1,500 per agent step) · low reasoning effort for gpt-oss (a small wrapper in `lib/ai.js`) · temperature 0.2 · spoken text capped at 600 characters · recordings stopped at 30 seconds · embeddings made once per upload and reused · 15 AI requests per minute per user · the agent retries with waits (2 s, 4 s, 8 s…) if it meets the per-minute limit.

## Where it can go wrong, and what was done

- **Invented answers:** only retrieved chunks go to the model, a 0.3 score threshold, a prompt that demands a citation after each fact and a fixed "I couldn't find that" answer, temperature 0.2.
- **Bad structured output:** Zod checks every flashcard set and quiz before it is saved.
- **Pronunciation score:** it measures whether Whisper understood the words, not accent quality.
- **Free-tier limits:** if Groq's per-minute limit is reached, the API answers with a clear "please wait" error and the agent retries by itself. Before a demo, open `/api/health` to wake the Render server and avoid back-to-back plans.
- **Voices:** browser text-to-speech depends on the voices installed on the device; if no voice exists for a language, the default voice reads it. Chrome and Edge have the widest choice.

## Project structure

```
linguanest/
  client/                 React app (Vercel)
    src/
      components/ui/      shadcn/ui components
      components/         layout, states, citations, tool-call cards, generate form
      context/            AuthContext
      hooks/              useApi, useRecorder, useLanguages
      lib/                api.js (adds the token), speech.js (TTS playback), utils.js
      pages/              Login, Register, Library, Chat, Flashcards, Quiz, Voice, Plan
  server/                 Express API (Render)
    src/
      config/             settings check (env.js), MongoDB connection (db.js)
      middleware/         auth, upload checks, rate limits, error handler
      models/             User, Document, Conversation, FlashcardSet, Quiz, QuizAttempt, StudyTask
      lib/                pdf, chunk, pinecone, rag, prompts, schemas, agentTools, srs, pronounce, whisper
      services/           ingest (PDF → Pinecone), material (chunks for cards and quizzes)
      routes/             auth, documents, conversations, chat, flashcards, quizzes, voice, agent, tasks, debug
  README.md
```

## API routes

| Method | Route | What it does |
| --- | --- | --- |
| POST | /api/auth/register, /api/auth/login | Create an account / log in |
| GET, PATCH | /api/auth/me | Check the token / change name or languages |
| GET, POST | /api/documents | List / upload a PDF |
| DELETE | /api/documents/:id | Delete a document and its vectors |
| GET, POST | /api/conversations | List / start a chat |
| GET, PATCH, DELETE | /api/conversations/:id | One chat |
| POST | /api/chat | Streamed RAG answer with citations |
| POST | /api/flashcards/generate | Make a flashcard set |
| GET | /api/flashcards, /api/flashcards/review | Sets / cards due now |
| PATCH | /api/flashcards/:setId/cards/:cardId | Known or still learning |
| POST | /api/quizzes/generate | Make a quiz |
| GET | /api/quizzes, /api/quizzes/attempts | Quizzes / score history |
| POST | /api/quizzes/:id/check, /api/quizzes/:id/attempts | Check one answer / score an attempt |
| GET | /api/debug/raw/:quizId | Raw JSON from the model (owner only) |
| POST | /api/voice/transcribe, /ask, /pronounce | Whisper, spoken answer (read aloud by the browser), pronunciation score |
| POST | /api/agent | Study-plan agent with tools |
| GET, POST, PATCH, DELETE | /api/tasks | Plan dashboard |

## Author

Maria de Sousa · Full Stack + AI Engineering Program, WsCube Tech, batch 10.2

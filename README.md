# LinguaNest

**Learn any language from your own study material.**

LinguaNest is a Language Learning Companion (Milestone 5, Flavour C). A learner picks the language they are learning, uploads grammar guides, vocabulary lists and reading passages as PDFs, and then practises with grounded chat, flashcards, quizzes, voice and a study-plan agent. Every answer comes from the learner's own material, with page citations.

- **Live site:** https://YOUR-APP.vercel.app
- **API:** https://YOUR-API.up.railway.app/api/health
- **Demo video (2-3 min):** ADD-LINK
- **Test accounts:** `learner1@test.com` / `ADD-PASSWORD` and `learner2@test.com` / `ADD-PASSWORD`

## Features

**Accounts and privacy**
- Register and log in (bcrypt passwords, JWT tokens that last 7 days); the session survives a page refresh.
- Every database query is filtered by the logged-in user's id, and each user has their own Pinecone namespace. Another user's conversation, quiz or task answers **404 Not found**.

**Document pipeline**
- Upload a PDF (drag and drop, up to 10 MB). The API checks the type, the size and the first bytes (`%PDF`), so a renamed file is refused.
- The PDF is read page by page, cut into overlapping chunks, embedded with `text-embedding-3-small`, and stored in Pinecone. Status shows Processing → Ready (or Failed with a reason).

**RAG chat with citations**
- Answers stream word by word and show citation chips such as *French Vocabulary A1, p. 4*.
- A question the material does not cover gets "I couldn't find that in your material."
- Conversations are saved; a chat can search all documents or just one.

**Flashcards and quizzes (structured output)**
- The model fills a Zod schema (`server/src/lib/schemas.js`), so every card and question has a fixed, checked shape.
- Flashcards flip on click; "I knew it" / "Still learning" moves the card between Leitner boxes (spaced repetition: next review after 1, 2, 4, 7 or 14 days).
- Quizzes: vocabulary recall, fill the gap and translation. One question at a time, the answer locks, the explanation shows, and **the server scores the attempt**. Past scores are listed in History.
- `GET /api/debug/raw/:quizId` (owner only) shows the raw JSON from the model, before the UI renders it.

**Voice**
- **Ask mode:** speak a question → Whisper transcribes it → the same RAG as chat answers in 2-3 sentences → TTS reads it aloud.
- **Pronounce mode:** say a word or sentence from your flashcards → word-by-word score (green / red) → hear the correct version.
- Visible states: Idle → Recording (timer) → Transcribing → Thinking → Speaking. Recordings stop after 30 seconds. A blocked microphone shows how to allow it; if voice is down you can type instead.

**Study plan agent**
- Ask "I have a French test in 7 days, 30 minutes a day, plan it". The model calls tools several times in a row (`get_schedule`, `get_due_flashcards`, `create_study_task` × 7…), and each call shows as a card with its arguments and result.
- The Plan page lists tasks by day with checkboxes, edit and delete. Tasks the agent creates appear straight away; ticks made on the page are what the agent sees next time.
- Asking for a task on a past date makes the tool return `{ ok: false, error: "Date is in the past" }`; the card turns red and the model offers today instead.

**Production readiness**
- 15 AI requests per minute per user, 10 login attempts per 15 minutes per IP.
- One error handler turns Zod and upload errors into clear 400 messages and hides stack traces in production.
- Loading skeletons, empty states with one action, error boxes with Retry, toasts; checked at 375 px and 1280 px.

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>React + Vite on Vercel"] -->|"JWT on every request"| A["Express API<br/>on Railway"]
    A --> M[("MongoDB Atlas<br/>users, documents, chats,<br/>cards, quizzes, tasks")]
    A --> P[("Pinecone<br/>one namespace per user")]
    A --> O["OpenAI<br/>gpt-4o-mini · embeddings<br/>whisper-1 · tts-1"]

    subgraph Upload
        U1[PDF] --> U2[Read pages] --> U3["Chunk ~1,000 chars<br/>200 overlap"] --> U4[Embed] --> U5[Upsert to Pinecone]
    end
    subgraph Question
        Q1[Question] --> Q2[Embed] --> Q3["Top 6 chunks<br/>score ≥ 0.3"] --> Q4["Prompt with numbered<br/>sources"] --> Q5["Stream answer<br/>+ citations"]
    end
```

The browser only talks to the API. Only the API holds the keys and talks to MongoDB, Pinecone and OpenAI.

## Tech stack

| Part | Tool | Hosted on |
| --- | --- | --- |
| Frontend | React 19 (Vite) + Tailwind CSS 4 + shadcn/ui | Vercel |
| API | Node.js + Express | Railway |
| Database | MongoDB Atlas + Mongoose | MongoDB Atlas |
| Vector store | Pinecone (serverless) | Pinecone |
| AI | OpenAI via the Vercel AI SDK 4: gpt-4o-mini, text-embedding-3-small, whisper-1, tts-1 | OpenAI |
| Validation | Zod 3 | |

## Run it on your computer

You need Node.js 20 or newer, and accounts on MongoDB Atlas, OpenAI and Pinecone.

1. **Pinecone index:** create an index named `linguanest`, **dimension 1536**, metric **cosine**, serverless (AWS us-east-1).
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

- **API on Railway:** New Project → Deploy from GitHub → this repo → Settings → Root Directory `server` → add every variable from `.env` (set `NODE_ENV=production` and `CLIENT_URL` to the Vercel address) → Generate Domain.
- **Client on Vercel:** Add New Project → this repo → Root Directory `client` → Framework Vite → add `VITE_API_URL=https://YOUR-API.up.railway.app` → Deploy. `client/vercel.json` makes page refreshes on routes like `/chat` work.

## Chunking choices

- About **1,000 characters with 200 overlap**, cut at sentence ends and **never across pages**, so each chunk keeps its page number for citations.
- Language material is short and dense (a vocabulary table, one grammar rule with examples), so small chunks keep one idea each and retrieval stays precise. The overlap stops a rule and its example being cut apart.
- Retrieval keeps the top 6 matches with a similarity score of at least 0.3.

## Cost

Prices from openai.com/pricing (check them on the day you submit). One active session:

| Activity in one session | Model | Approx. cost (USD) |
| --- | --- | --- |
| 10 chat questions (~2,500 tokens in, 300 out each) | gpt-4o-mini | 0.006 |
| 1 flashcard set + 1 quiz | gpt-4o-mini | 0.003 |
| 1 study plan (agent, ~12 steps) | gpt-4o-mini | 0.005 |
| 5 voice questions of 10 s | whisper-1 | 0.005 |
| 5 spoken answers of ~300 characters | tts-1 | 0.023 |
| 1 PDF of 30 pages embedded | text-embedding-3-small | 0.0003 |
| **Total per session** | | **about 0.04** |

At 20 sessions a month that is under $1 per active user; Pinecone and Atlas stay on free tiers.

**Why gpt-4o-mini:** answers come from the learner's own material, so the model only has to read and rephrase. Mini is far cheaper and faster than a bigger model.

**Token controls:** only the top 6 chunks (~1,000 characters each) go to the model · chat history capped at the last 10 messages · `maxTokens` on every call (600 chat, 300 voice, 2,000 flashcards/quiz, 800 agent) · temperature 0.2 · TTS text capped at 600 characters · recordings stopped at 30 seconds · embeddings made once per upload and reused · rate limits per user.

## Where it can go wrong, and what was done

- **Invented answers:** only retrieved chunks go to the model, a 0.3 score threshold, a prompt that demands a citation after each fact and a fixed "I couldn't find that" answer, temperature 0.2.
- **Bad structured output:** Zod checks every flashcard set and quiz before it is saved.
- **Pronunciation score:** it measures whether Whisper understood the words, not accent quality.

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
  server/                 Express API (Railway)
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
| POST | /api/voice/transcribe, /ask, /speak, /pronounce | Whisper, spoken answer, TTS, pronunciation score |
| POST | /api/agent | Study-plan agent with tools |
| GET, POST, PATCH, DELETE | /api/tasks | Plan dashboard |

## Author

Maria de Sousa · Full Stack + AI Engineering Program, WsCube Tech, batch 10.2

# CaptionAi

CaptionAi is a social caption workspace for medical and dental practices. The original static MVP remains in the root, and the production SaaS migration now lives in `src/` and `prisma/` as a Next.js App Router application.

## Run It

Install dependencies, generate Prisma, and run the Next.js app:

```powershell
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

Then open:

```text
http://localhost:3000
```

Create an encryption key for `.env.local`:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## What Works Now

- Auth: sign up and log in with email/password.
- Practice profile: name, specialty, location, topics, tone, and voice sample.
- Knowledge bank: quick unstructured notes from the practice.
- Caption generation: creates drafts from profile context, voice sample, selected topic, and recent notes.
- Draft library: copy, delete, filter, and schedule generated captions.
- Postiz settings: stores the API key server-side, fetches accounts, and flips captions to scheduled.

## Production Backend

The backend is implemented with Next.js route handlers, Clerk auth, Prisma, PostgreSQL, OpenAI, and Postiz.

Suggested endpoints:

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/me`
- `GET /api/practice`
- `PUT /api/practice`
- `POST /api/notes`
- `GET /api/notes`
- `DELETE /api/notes/:id`
- `POST /api/captions/generate`
- `GET /api/captions`
- `DELETE /api/captions/:id`
- `POST /api/postiz/connect`
- `GET /api/postiz/accounts`
- `POST /api/captions/:id/schedule`

## OpenAI

Set `OPENAI_API_KEY` to use GPT-4o for real generation. Without it, the backend uses a local fallback generator so the product still works during development.

```powershell
$env:OPENAI_API_KEY="your_key"
$env:OPENAI_MODEL="gpt-4o"
```

## Postiz

Set `POSTIZ_BASE_URL` to call a live Postiz API. Without it, account fetch and scheduling use demo responses.

```powershell
$env:POSTIZ_BASE_URL="https://your-postiz-api.example.com"
```

The caption generation endpoint should assemble:

1. Practice profile
2. Voice samples
3. Recent knowledge-bank notes
4. Optional requested topic
5. Requested caption count

Then call GPT-4o and persist every returned caption as a draft.

## Suggested Tables

- `users`
- `practices`
- `voice_samples`
- `knowledge_notes`
- `captions`
- `postiz_credentials`
- `postiz_accounts`

Store Postiz keys encrypted server-side. Do not expose OpenAI or Postiz secrets in client JavaScript.

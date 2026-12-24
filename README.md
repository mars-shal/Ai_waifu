# Waifu Chat

AI companion chat app built with Next.js App Router, React 19, Tailwind CSS v4 and Payload CMS (Figma Make template).

## Features

- **Puter auth** — sign in / sign up through Puter, with a guest fallback when Puter isn't reachable
- **Puter AI** — replies via `puter.ai.chat` with a model picker (Sonnet, Opus, GPT-5, Gemini, DeepSeek) plus an offline reply fallback
- **Companions** — create partners with a name, personality, relationship, memory mode and default model
- **Sessions** — sidebar lists pinned companions and recent chats; history persists locally
- **Claude-style dark UI** — sidebar workspace, hero composer, recent cards, companion builder, voice input and spoken replies

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Home hero composer (shows auth screen when signed out) |
| `/login`, `/signup` | Puter sign-in / sign-up screen |
| `/companion` | Create a companion |
| `/chat` | Active chat thread |
| `/admin` | Payload admin panel |

## Scripts

```bash
pnpm dev        # next dev on $PORT
pnpm build      # payload build
pnpm start      # production server
pnpm format     # oxfmt
```

Environment: Puter auth/AI requires network access to `https://js.puter.com/v2/`. Without it, the app falls back to guest sign-in and local demo replies.

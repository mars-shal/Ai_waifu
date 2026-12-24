<div align="center">

# 💬 Waifu Chat

**AI companions with a personality, a memory, and a model you pick.**

A dark, keyboard-friendly chat workspace where you create partners to talk to —
each with their own name, temperament, relationship, memory mode and AI model —
powered by [Puter](https://puter.com) and persisted entirely in your browser.

[![License: MIT](https://img.shields.io/badge/License-MIT-e06d06?style=flat-square)](./LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-0e0c0c?style=flat-square)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-0e0c0c?style=flat-square)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-0e0c0c?style=flat-square)](https://tailwindcss.com)
[![Payload CMS](https://img.shields.io/badge/Payload-4-0e0c0c?style=flat-square)](https://payloadcms.com)

</div>

---

## ✨ What it does

- **Companions, not chats** — create partners with a name, personality
  (Soft / Spicy / Tsundere / Loyal), relationship style, memory mode and a
  default model. They live in the sidebar under *Partners*.
- **Real AI, zero keys** — replies come from `puter.ai.chat` with a built-in
  model picker: Sonnet 4.5, Opus 4.5, GPT-5, GPT-5 mini, Gemini 2.5 Flash,
  DeepSeek V3. No API keys, no backend secrets.
- **Follow-ups that feel human** — after a reply lands, the companion waits a
  beat, shows typing dots again and drops a short spontaneous follow-up that
  references your actual conversation (always in *Auto* mode, occasionally in
  *Manual*).
- **Memory modes** — *Ephemeral* forgets everything, *Short-Term* keeps the
  last 12 messages, *Long-Term* keeps the whole session.
- **Sessions & search** — every conversation is a session in the sidebar;
  search filters partners and chats together.
- **Voice & privacy** — mic input and spoken replies via the Web Speech APIs,
  chat history stays in `localStorage`, and a local reply engine covers you
  when Puter isn't reachable.

<p align="center">
  <img src="docs/screenshot.png" alt="Waifu Chat home screen" width="820" />
</p>

## 🧱 Stack

| Layer      | Tech                                                        |
| ---------- | ----------------------------------------------------------- |
| Framework  | Next.js 16 (App Router) · React 19 · TypeScript             |
| Styling    | Tailwind CSS v4 · custom dark theme (`#0e0c0c` + palette)   |
| Font       | Space Grotesk (self-hosted via `next/font`)                 |
| Auth & AI  | [Puter.js](https://docs.puter.com) — auth, chat, no keys    |
| Content    | Payload CMS 4 (admin at `/admin`, Figma Make template)      |
| State      | Module store + `useSyncExternalStore` (survives navigation)  |

## 🚀 Quick start

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

### Deploying to Vercel

The full-stack app (with the Payload `/admin`) is deployed through Figma Make's
**Publish** — its backend env vars are platform-owned. To host the chat app on
**Vercel**, use the standalone frontend in [`web/`](./web):

- In your Vercel project settings, set **Root Directory** to `web`
- That's it — no environment variables needed. `web/` is a plain Next.js 16
  app (Puter auth + AI + localStorage, no Payload), builds statically and
  serves all five routes.


Sign in with **Puter** (one tap) or continue as a guest — guests get the full
UI with a local placeholder reply engine.

| Script               | What it does                    |
| -------------------- | ------------------------------- |
| `pnpm dev`           | Dev server on `$PORT`           |
| `pnpm build`         | Production build (`payload build`) |
| `pnpm start`         | Production server               |
| `pnpm format`        | Format with `oxfmt`             |

## 🗺 Routes

| Route         | Purpose                                  |
| ------------- | ---------------------------------------- |
| `/`           | Hero composer (auth screen when signed out) |
| `/login` `/signup` | Puter sign-in / sign-up            |
| `/companion`  | Create a companion                       |
| `/chat`       | Active chat thread                       |
| `/admin`      | Payload admin panel                      |

## 📁 Structure

```
src/
├── app/(frontend)/        # The app: workspace, auth, companion builder
│   ├── workspace.tsx      # Shell, sidebar, composer, store, Puter wiring
│   └── styles.css         # Theme tokens (Hallmark-stamped)
├── app/(payload)/         # Payload admin/API (platform-managed)
├── collections/           # Admins, Media, Folders, Tags
└── lib/                   # Site settings + custom code helpers
```

## 🔒 Privacy

Chats, companions and sessions live in your browser's `localStorage`.
Nothing is stored server-side; Puter handles only auth and model calls.

## 📄 License

[MIT](./LICENSE) — free to use, remix and ship.

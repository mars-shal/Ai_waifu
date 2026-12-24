<div align="center">

# 💬 Waifu Chat

**AI companions with a personality, a memory, and a model you pick.**

A dark, keyboard-friendly chat workspace where you create partners to talk to —
each with their own name, temperament, relationship, memory mode and AI model —
powered by [Puter](https://puter.com), persisted entirely in your browser.

[![License: MIT](https://img.shields.io/badge/License-MIT-e06d06?style=flat-square)](./LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-0e0c0c?style=flat-square)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-0e0c0c?style=flat-square)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-0e0c0c?style=flat-square)](https://tailwindcss.com)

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
- **Voice & privacy** — chat history stays in `localStorage`, and a local
  reply engine covers you when Puter isn't reachable.

<p align="center">
  <img src="docs/screenshot.png" alt="Waifu Chat home screen" width="820" />
</p>

## 🧱 Stack

| Layer     | Tech                                                      |
| --------- | --------------------------------------------------------- |
| Framework | Next.js 16 (App Router) · React 19 · TypeScript           |
| Styling   | Tailwind CSS v4 · custom dark theme (`#0e0c0c` + palette) |
| Font      | Space Grotesk (self-hosted via `next/font`)               |
| Auth & AI | [Puter.js](https://docs.puter.com) — auth, chat, no keys  |
| State     | Module store + `useSyncExternalStore` (survives navigation) |

## 🚀 Quick start

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Sign in with **Puter** (one tap) or continue as a guest — guests get the full
UI with a local placeholder reply engine.

| Script        | What it does          |
| ------------- | --------------------- |
| `pnpm dev`    | Dev server on `$PORT` |
| `pnpm build`  | Production build      |
| `pnpm start`  | Production server     |
| `pnpm format` | Format with `oxfmt`   |

## ▲ Deploy to Vercel

Import the repo into Vercel and deploy — it's a plain Next.js app, so zero
environment variables are required. All five routes prerender statically.

## 🗺 Routes

| Route                  | Purpose                                     |
| ---------------------- | ------------------------------------------- |
| `/`                    | Hero composer (auth screen when signed out) |
| `/login` `/signup`     | Puter sign-in / sign-up                     |
| `/companion`           | Create a companion                          |
| `/chat`                | Active chat thread                          |

## 📁 Structure

```
src/app/
├── layout.tsx        # Root layout, Space Grotesk, Puter script
├── workspace.tsx     # Shell, sidebar, composer, store, Puter wiring
├── styles.css        # Theme tokens
├── page.tsx          # Home
├── login/ signup/    # Puter auth screens
├── companion/        # Companion builder
└── chat/             # Chat thread
```

## 🔒 Privacy

Chats, companions and sessions live in your browser's `localStorage`.
Nothing is stored server-side; Puter handles only auth and model calls.

## 📄 License

[MIT](./LICENSE) — free to use, remix and ship.

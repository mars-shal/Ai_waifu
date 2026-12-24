# Waifu Chat — standalone web app

The chat app as a plain **Next.js 16** project — no Payload, no Figma platform
env. This is the version to host on **Vercel**.

## Deploy

1. Import this repo into Vercel (or point an existing project at it).
2. Project settings → **General → Root Directory** → `web`.
3. Deploy. No environment variables required.

Everything (Puter auth, `puter.ai.chat`, sessions, companions) runs client-side;
chats persist in the browser's `localStorage`.

## Develop

```bash
corepack pnpm install   # or: pnpm install
pnpm dev                # http://localhost:3000
pnpm build && pnpm start
```

Routes: `/` home · `/login` `/signup` Puter auth · `/companion` builder · `/chat` thread.

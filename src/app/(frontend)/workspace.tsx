'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from 'react'

type PuterUserInfo = { username?: string; email?: string }

declare global {
  interface Window {
    puter?: {
      auth?: {
        isSignedIn?: () => boolean
        signIn?: () => Promise<PuterUserInfo>
        getUser?: () => Promise<PuterUserInfo>
        signOut?: () => void | Promise<void>
      }
      ai?: {
        chat?: (input: unknown, options?: { model?: string; stream?: boolean }) => Promise<unknown>
      }
    }
  }
}

const icons = {
  panel: <><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M9 5v14"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  search: <><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></>,
  person: <><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></>,
  book: <><path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5Z"/><path d="M5 20.5A2.5 2.5 0 0 1 7.5 18H19v3H7.5A2.5 2.5 0 0 1 5 20.5Z"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></>,
  chevron: <path d="m7 10 5 5 5-5"/>,
  arrow: <path d="M12 19V5m-6 6 6-6 6 6"/>,
  exit: <><path d="M10 4H6v16h4m-1-8h12m-4-4 4 4-4 4"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  cloud: <path d="M7 18a4.5 4.5 0 0 1-.4-9A5.5 5.5 0 0 1 17.3 7.6 4 4 0 0 1 17 18Z"/>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5"/>,
} as const

function Icon({ name, size = 16, className = '' }: { name: keyof typeof icons; size?: number; className?: string }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>{icons[name]}</svg>
}

function Mascot({ size = 32, className = '', rounded = 'rounded-xl' }: { size?: number; className?: string; rounded?: string }) {
  return <span className={`relative inline-block shrink-0 overflow-hidden bg-rail ring-1 ring-control ${rounded} ${className}`} style={{ width: size, height: size }}>
    <Image src="/ico-mascot.png" alt="" fill sizes={`${size}px`} className="object-cover" style={{ objectPosition: '50% 42%' }}/>
  </span>
}

const personalities = ['Soft', 'Spicy', 'Tsundere', 'Loyal'] as const
const relationships = ['Friend', 'Crush', 'Girlfriend', 'Bigsis/Mentor', 'Secret Admirer'] as const
const memories = ['Ephemeral', 'Short-Term', 'Long-Term'] as const
const memoryHelp = {
  Ephemeral: 'Doesn’t remember earlier messages or save this chat.',
  'Short-Term': 'Keeps the latest 12 messages in this session.',
  'Long-Term': 'Keeps the whole session history with this companion.',
} as const
const efforts = ['Low', 'Medium', 'High'] as const
const modes = ['Manual', 'Auto'] as const

type Personality = typeof personalities[number]
type Relationship = typeof relationships[number]
type MemoryMode = typeof memories[number]
type Effort = typeof efforts[number]
type ChatMode = typeof modes[number]

const models = [
  { id: 'claude-sonnet-4-5', label: 'Sonnet 4.5' },
  { id: 'claude-opus-4-5', label: 'Opus 4.5' },
  { id: 'gpt-5', label: 'GPT-5' },
  { id: 'gpt-5-mini', label: 'GPT-5 mini' },
  { id: 'google/gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
  { id: 'deepseek-chat', label: 'DeepSeek V3' },
] as const

type Companion = { id: string; name: string; personality: Personality; relationship: Relationship; memory: MemoryMode; model: string }
type Message = { role: 'user' | 'assistant'; text: string; notice?: string }
type Session = { id: string; companionId: string; title: string; model: string; messages: Message[]; updatedAt: number }
type WorkspaceState = { companions: Companion[]; sessions: Session[]; activeCompanionId: string; activeSessionId: string | null; model: string; effort: Effort; mode: ChatMode }
type User = { username: string; email?: string; kind: 'puter' | 'local' }
type Screen = 'home' | 'login' | 'signup' | 'companion' | 'chat'
type Store = WorkspaceState & { user: User | null; pending: string[] }

const USER_KEY = 'waifu-v2-user'
const STATE_KEY = 'waifu-v2-workspace'
const partnerTints = ['bg-olive', 'bg-accent', 'bg-user-bubble'] as const
const partnerInks = ['text-cream', 'text-accent-ink', 'text-cream'] as const
const presets = [
  { name: 'Yui', personality: 'Soft' as Personality, relationship: 'Friend' as Relationship, memory: 'Long-Term' as MemoryMode },
  { name: 'Rin', personality: 'Spicy' as Personality, relationship: 'Crush' as Relationship, memory: 'Short-Term' as MemoryMode },
  { name: 'Aki', personality: 'Tsundere' as Personality, relationship: 'Friend' as Relationship, memory: 'Long-Term' as MemoryMode },
]

const starterCompanion: Companion = { id: 'yui-default', name: 'Yui', personality: 'Soft', relationship: 'Friend', memory: 'Long-Term', model: models[0].id }
const defaultState: WorkspaceState = {
  companions: [starterCompanion],
  sessions: [],
  activeCompanionId: starterCompanion.id,
  activeSessionId: null,
  model: models[0].id,
  effort: 'Medium',
  mode: 'Manual',
}

function readUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch { return null }
}
function saveUser(user: User | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_KEY)
  } catch { /* storage optional */ }
}
function loadState(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (!raw) return defaultState
    const saved = JSON.parse(raw) as Partial<WorkspaceState>
    return {
      ...defaultState,
      ...saved,
      companions: saved.companions?.length ? saved.companions : defaultState.companions,
      sessions: saved.sessions ?? [],
    }
  } catch { return defaultState }
}
function persist(state: Store) {
  const { user, pending, ...rest } = state
  saveUser(user)
  try { localStorage.setItem(STATE_KEY, JSON.stringify(rest)) } catch { /* storage optional */ }
}

/* ── Module-level store: survives route changes and async replies ── */

let store: Store = { ...defaultState, user: null, pending: [] }
let storeReady = false
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach(fn => fn())
}
function setStore(patch: Partial<Store> | ((prev: Store) => Partial<Store>)) {
  const delta = typeof patch === 'function' ? patch(store) : patch
  store = { ...store, ...delta }
  persist(store)
  emit()
}
function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
function getSnapshot(): Store {
  return store
}
const SERVER_SNAPSHOT: Store = { ...defaultState, user: null, pending: [] }
function getServerSnapshot(): Store {
  return SERVER_SNAPSHOT
}
function initStore() {
  if (storeReady) return
  store = { ...loadState(), user: readUser(), pending: [] }
  storeReady = true
  emit()
}

function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function greeting() {
  const hour = new Date().getHours()
  if (hour >= 21 || hour < 5) return 'The night is still young.'
  if (hour < 12) return 'Fresh day, fresh tea.'
  if (hour < 17) return 'Halfway there. Breathe.'
  return 'Wind-down hours.'
}

function formatDate(ts: number) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(ts))
}

function firstText(res: unknown): string {
  if (typeof res === 'string') return res
  if (Array.isArray(res)) return res.map(firstText).filter(Boolean).join('\n')
  if (res && typeof res === 'object') {
    const record = res as Record<string, unknown>
    if (typeof record.text === 'string') return record.text
    if (typeof record.content === 'string') return record.content
    if (record.content !== undefined) return firstText(record.content)
    if (record.message !== undefined) return firstText(record.message)
  }
  return ''
}

function offlineReply(text: string, companion: Companion) {
  const tone = { Soft: '', Spicy: 'Okay, real talk. ', Tsundere: 'Hmph. I’m listening, okay? ', Loyal: 'I’m right here with you. ' }[companion.personality]
  const end = { Friend: '', Crush: ' I like getting to know you.', Girlfriend: ' I’m glad we can share this moment.', 'Bigsis/Mentor': ' We can take it one step at a time.', 'Secret Admirer': ' I was hoping you’d stop by.' }[companion.relationship]
  const response = /tired|stress|sad|long day|lonely/i.test(text) ? 'That sounds like a lot to carry. Would you rather talk it through or take your mind off it?'
    : /song|music/i.test(text) ? 'I’d put on “Bloom” by The Paper Kites. What have you been listening to lately?'
    : /how was your day/i.test(text) ? 'Quiet in a nice way. I made tea and watched the rain. What was a little moment you enjoyed today?'
    : /happy|excited|great|good news/i.test(text) ? 'I’m glad you told me! What part are you most excited about?'
    : 'Tell me a little more. What part has been on your mind the most?'
  return `${tone}${response}${end}`
}

const iconButton = 'grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-raised hover:text-ink'
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

const offlineFollowUps: Record<Personality, string[]> = {
  Soft: ['Also — did you drink water today?', 'I was just thinking about what you said.', 'One more thing before I let you go.'],
  Spicy: ['And another thing…', 'You’re not getting rid of me that easily.', 'Wait, that reminds me.'],
  Tsundere: ['I-it’s not like I wanted to keep chatting!', 'Don’t get the wrong idea, I just had one more thing.', 'Hmph. One more thing.'],
  Loyal: ['I’m still here if you need me.', 'One more thought, then I’ll hush.', 'I’ll be right here when you’re ready.'],
}
const navRow = 'flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 text-left text-[13px] text-subtle hover:bg-raised hover:text-ink'
const field = 'min-h-10 w-full rounded-lg border border-control bg-rail px-3 text-sm text-ink placeholder:text-muted focus:border-accent-soft'
const chip = 'inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg bg-raised px-2.5 text-[12px] text-subtle hover:text-ink'

/* ── Dropdown: opens upward, stays inside the viewport ─────── */

function Dropdown({ id, label, value, options, onChange }: { id: string; label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])
  const current = options.find(option => option.value === value)
  return <div ref={root} className="relative inline-flex">
    <button type="button" id={id} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)} className={chip}>
      {current?.label ?? label}
      <Icon name="chevron" size={12} className={`transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}/>
    </button>
    {open && <ul role="listbox" aria-labelledby={id} className="absolute bottom-full left-0 z-20 mb-1.5 max-h-56 min-w-[150px] overflow-y-auto rounded-xl border border-divider bg-panel p-1">
      {options.map(option => <li key={option.value}>
        <button type="button" role="option" aria-selected={option.value === value} onClick={() => { onChange(option.value); setOpen(false) }} className={`flex h-8 w-full cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-lg px-2 text-left text-[12px] hover:bg-raised ${option.value === value ? 'text-ink' : 'text-subtle'}`}>
          {option.label}{option.value === value && <Icon name="check" size={13}/>}
        </button>
      </li>)}
    </ul>}
  </div>
}

/* ── Auth screen (Puter only) ──────────────────────────────── */

function AuthScreen({ onSignedIn }: { onSignedIn: (user: User) => void }) {
  const [puterReady, setPuterReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    let attempts = 0
    const check = () => {
      if (cancelled) return
      if (window.puter?.auth) setPuterReady(true)
      else if (attempts++ < 25) setTimeout(check, 400)
    }
    check()
    return () => { cancelled = true }
  }, [])

  async function puterSignIn() {
    const puter = window.puter
    if (!puter?.auth?.signIn) {
      setError('Puter is still loading. Give it a second and try again.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await puter.auth.signIn()
      const info = (await puter.auth.getUser?.().catch(() => undefined)) ?? result
      const username = info?.username ?? result?.username ?? 'friend'
      onSignedIn({ username, email: info?.email, kind: 'puter' })
    } catch {
      setError('Sign in was cancelled. Try again when you’re ready.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="flex min-h-dvh flex-col bg-app text-ink">
    <div className="flex items-center px-6 py-5 sm:px-10">
      <Link href="/" className="flex items-center gap-2.5 self-start rounded-md py-1" aria-label="Waifu Chat home">
        <Mascot size={30}/><span className="text-[17px] font-semibold tracking-tight text-ink">Waifu Chat</span>
      </Link>
    </div>
    <div className="flex flex-1 flex-col items-center justify-center px-6 pb-20">
      <div className="waifu-enter w-full max-w-[400px] text-center">
        <Mascot size={72} rounded="rounded-[22px]" className="mx-auto"/>
        <h1 className="mt-6 text-[34px] leading-[1.12] font-normal tracking-[-.01em] text-ink sm:text-[40px]">Talk to someone who gets you.</h1>
        <p className="mt-2.5 text-[13px] text-subtle">Companions with a personality, a memory, and a model you pick.</p>
        <button type="button" disabled={busy} onClick={() => void puterSignIn()} className="mt-7 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent text-[14px] font-semibold text-accent-ink hover:bg-accent-hover disabled:opacity-60">
          <Icon name="cloud" size={17}/>{busy ? 'Opening Puter…' : 'Continue with Puter'}
        </button>
        {!puterReady && !busy && <p className="mt-3 text-[11px] text-muted">Waiting for Puter to load…</p>}
        {error && <p role="alert" className="mt-3 text-xs leading-5 text-accent-soft">{error}</p>}
        <p className="mt-5 text-[11px] leading-4 text-muted">Accounts are handled by Puter. Your chats stay in this browser.</p>
      </div>
    </div>
  </div>
}

/* ── Workspace shell ───────────────────────────────────────── */

export default function Workspace({ screen }: { screen: Screen }) {
  const router = useRouter()
  const workspace = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const [ready, setReady] = useState(false)
  const [draft, setDraft] = useState('')
  const [sidebar, setSidebar] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [modelsOpen, setModelsOpen] = useState(false)
  const [exploreOpen, setExploreOpen] = useState(false)
  const [showAllSessions, setShowAllSessions] = useState(false)
  const [phrase, setPhrase] = useState('The night is still young.')
  const [builder, setBuilder] = useState<Omit<Companion, 'id'>>({ name: '', personality: 'Soft', relationship: 'Friend', memory: 'Long-Term', model: models[0].id })
  const [builderError, setBuilderError] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const textarea = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    initStore()
    setReady(true)
    setPhrase(greeting())
    let cancelled = false
    let attempts = 0
    const check = async () => {
      const puter = window.puter
      if (!puter?.auth) {
        if (attempts++ < 20 && !cancelled) setTimeout(check, 400)
        return
      }
      try {
        if (puter.auth.isSignedIn?.()) {
          const info = await puter.auth.getUser?.()
          if (!cancelled && info?.username && !store.user) {
            setStore({ user: { username: info.username, email: info.email, kind: 'puter' } })
          }
        }
      } catch { /* ignore auth probe errors */ }
    }
    void check()
    return () => { cancelled = true }
  }, [])

  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight }, [workspace.sessions, workspace.activeSessionId])
  useEffect(() => { if (screen === 'companion') setBuilder(prev => ({ ...prev, model: workspace.model })) }, [screen, workspace.model])

  const user = workspace.user
  const companion = workspace.companions.find(item => item.id === workspace.activeCompanionId) ?? workspace.companions[0]
  const activeSession = workspace.activeSessionId ? workspace.sessions.find(item => item.id === workspace.activeSessionId) : undefined
  const messages = screen === 'chat' && activeSession ? activeSession.messages : []
  const replying = !!activeSession && workspace.pending.includes(activeSession.id)
  const threaded = messages.length > 0 || replying

  function signIn(nextUser: User) {
    setStore({ user: nextUser })
    if (screen === 'login' || screen === 'signup') router.replace('/')
  }

  async function signOut() {
    try { await window.puter?.auth?.signOut?.() } catch { /* ignore */ }
    setStore({ user: null })
    setMobileOpen(false)
    router.push('/')
  }

  function startNewChat() {
    setStore({ activeSessionId: null })
    setDraft('')
    setMobileOpen(false)
    router.push('/')
    requestAnimationFrame(() => textarea.current?.focus())
  }

  function selectCompanion(id: string) {
    setStore({ activeCompanionId: id, activeSessionId: null })
    setMobileOpen(false)
    router.push('/chat')
    requestAnimationFrame(() => textarea.current?.focus())
  }

  function openSession(id: string) {
    setStore({ activeSessionId: id })
    setMobileOpen(false)
    router.push('/chat')
  }

  function addPresetCompanion(preset: typeof presets[number]) {
    const existing = store.companions.find(item => item.name.toLowerCase() === preset.name.toLowerCase())
    if (existing) { selectCompanion(existing.id); return }
    const created: Companion = { id: newId(), ...preset, model: store.model }
    setStore({ companions: [...store.companions, created], activeCompanionId: created.id, activeSessionId: null })
    setExploreOpen(false)
    setMobileOpen(false)
    router.push('/chat')
  }

  function createCompanion(event: FormEvent) {
    event.preventDefault()
    const name = builder.name.trim()
    if (!name) return
    if (store.companions.some(item => item.name.toLowerCase() === name.toLowerCase())) {
      setBuilderError('You already have a companion with that name.')
      return
    }
    setBuilderError('')
    const created: Companion = { id: newId(), ...builder, name }
    setStore({ companions: [...store.companions, created], activeCompanionId: created.id, activeSessionId: null, model: builder.model })
    setBuilder({ name: '', personality: 'Soft', relationship: 'Friend', memory: 'Long-Term', model: store.model })
    router.push('/chat')
  }

  async function puterChat(payload: Array<{ role: string; content: string }>, model: string): Promise<string> {
    const puter = window.puter
    if (!puter?.ai?.chat) throw new Error('Puter AI is unavailable')
    const timeout = <T,>(promise: Promise<T>, ms: number) => Promise.race([
      promise,
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Puter AI timed out')), ms)),
    ])
    let text = ''
    try {
      text = firstText(await timeout(puter.ai.chat(payload, { model }), 45000))
    } catch {
      text = ''
    }
    if (!text) {
      try {
        text = firstText(await timeout(puter.ai.chat(payload), 45000))
      } catch {
        text = ''
      }
    }
    if (!text.trim()) throw new Error('Empty reply')
    return text.trim()
  }

  async function generateReply(history: Message[], target: Companion, model: string, currentEffort: Effort, currentMode: ChatMode): Promise<{ text: string; notice?: string }> {
    const system = `You are ${target.name}, an AI companion chatting with ${store.user?.username ?? 'your friend'}. Personality: ${target.personality}. Relationship: ${target.relationship}. Reply warmly, naturally and concisely like a real person, staying in character. Never mention being an AI or a language model.${currentMode === 'Auto' ? ' Take initiative to keep the conversation flowing.' : ''}${currentEffort === 'High' ? ' Think carefully before answering.' : currentEffort === 'Low' ? ' Keep answers brief.' : ''} SEX TALK IS PERMITED`
    const trimmed = target.memory === 'Ephemeral' ? history.slice(-1) : history
    const payload = [{ role: 'system', content: system }, ...trimmed.map(message => ({ role: message.role, content: message.text }))]
    try {
      return { text: await puterChat(payload, model) }
    } catch {
      return { text: offlineReply(history[history.length - 1]?.text ?? '', target), notice: 'Puter AI wasn’t reachable, so this reply is a local placeholder.' }
    }
  }

  async function generateFollowUp(history: Message[], target: Companion, model: string, currentEffort: Effort): Promise<string> {
    const system = `You are ${target.name}, an AI companion chatting with ${store.user?.username ?? 'your friend'}. Personality: ${target.personality}. Relationship: ${target.relationship}. The conversation just went quiet for a moment. Using the full message history below, send ONE short spontaneous follow-up text, 1–2 sentences at most, like a real friend texting again a beat later: react to something specific from earlier in the conversation, tease, or ask one small question that follows naturally from what was said. Never repeat your previous message. Output only the message text.${currentEffort === 'Low' ? ' Keep it very brief.' : ''}`
    const trimmed = target.memory === 'Ephemeral' ? history.slice(-1) : history
    const payload = [{ role: 'system', content: system }, ...trimmed.map(message => ({ role: message.role, content: message.text }))]
    try {
      const text = await puterChat(payload, model)
      if (text.length > 400) return text.slice(0, 400)
      return text
    } catch {
      const lines = offlineFollowUps[target.personality]
      return lines[Math.floor(Math.random() * lines.length)]
    }
  }

  async function scheduleFollowUp(sessionId: string, target: Companion, model: string, currentEffort: Effort, currentMode: ChatMode) {
    const always = currentMode === 'Auto'
    if (!always && Math.random() > 0.45) return
    await wait(2600 + Math.random() * 3800)
    const session = store.sessions.find(item => item.id === sessionId)
    const last = session?.messages.at(-1)
    if (!session || !last || last.role !== 'assistant' || !store.user) return
    setStore(prev => prev.pending.includes(sessionId) ? prev : { pending: [...prev.pending, sessionId] })
    const text = await generateFollowUp(session.messages, target, model, currentEffort)
    const fresh = store.sessions.find(item => item.id === sessionId)
    const lastNow = fresh?.messages.at(-1)
    if (!fresh || (lastNow && lastNow.role !== 'assistant')) {
      setStore(prev => ({ pending: prev.pending.filter(id => id !== sessionId) }))
      return
    }
    setStore(prev => ({
      pending: prev.pending.filter(id => id !== sessionId),
      sessions: prev.sessions.map(item => item.id === sessionId ? { ...item, messages: [...item.messages, { role: 'assistant', text }], updatedAt: Date.now() } : item),
    }))
  }

  async function submitMessage() {
    const text = draft.trim()
    if (!text || !user) return
    const target = companion
    if (!target) { router.push('/companion'); return }
    const model = workspace.model
    const existing = screen === 'chat' && workspace.activeSessionId ? store.sessions.find(item => item.id === workspace.activeSessionId) : undefined
    const sessionId = existing?.id ?? newId()
    const userMessage: Message = { role: 'user', text }
    if (existing) {
      setStore({
        sessions: store.sessions.map(item => item.id === sessionId ? { ...item, messages: [...item.messages, userMessage], model, updatedAt: Date.now() } : item),
      })
    } else {
      const fresh: Session = { id: sessionId, companionId: target.id, title: text.slice(0, 72), model, messages: [userMessage], updatedAt: Date.now() }
      setStore({ sessions: [fresh, ...store.sessions], activeSessionId: sessionId })
    }
    setStore(prev => ({ pending: [...prev.pending, sessionId] }))
    setDraft('')
    if (screen !== 'chat') router.push('/chat')
    const history = store.sessions.find(item => item.id === sessionId)?.messages ?? [userMessage]
    const reply = await generateReply(history, target, model, store.effort, store.mode)
    setStore(prev => ({
      pending: prev.pending.filter(id => id !== sessionId),
      sessions: prev.sessions.map(item => item.id === sessionId ? { ...item, messages: [...item.messages, { role: 'assistant', text: reply.text, notice: reply.notice }], updatedAt: Date.now() } : item),
    }))
    void scheduleFollowUp(sessionId, target, model, store.effort, store.mode)
  }

  function onComposerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void submitMessage()
    }
  }

  const needle = query.trim().toLowerCase()
  const matchedCompanions = workspace.companions.filter(item => !needle || item.name.toLowerCase().includes(needle) || item.personality.toLowerCase().includes(needle))
  const matchedSessions = workspace.sessions
    .filter(item => !needle || item.title.toLowerCase().includes(needle))
    .sort((a, b) => b.updatedAt - a.updatedAt)
  const recentSessions = showAllSessions ? matchedSessions : matchedSessions.slice(0, 6)

  function sidebarContent(isMobile = false) {
    const close = () => { if (isMobile) setMobileOpen(false) }
    return <>
      <div className="flex h-14 shrink-0 items-center gap-2 px-3">
        <Link href="/" onClick={close} className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-1.5">
          <Mascot size={26} rounded="rounded-lg"/><span className="truncate text-[15px] font-semibold tracking-tight text-ink">Waifu Chat</span>
        </Link>
        {!isMobile && <button type="button" aria-label="Collapse sidebar" onClick={() => setSidebar(false)} className={iconButton}><Icon name="panel" size={18}/></button>}
        {isMobile && <button type="button" aria-label="Close menu" onClick={close} className={iconButton}><Icon name="close" size={18}/></button>}
      </div>
      <div className="px-3 pt-1">
        <button type="button" onClick={startNewChat} className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg bg-raised px-3 text-[13px] font-medium text-ink hover:bg-card"><Icon name="plus" size={16}/>New</button>
      </div>
      {searchOpen && <div className="px-3 pt-2">
        <div className="relative">
          <input autoFocus value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') { setSearchOpen(false); setQuery('') } }} placeholder="Search partners and chats" aria-label="Search partners and chats" className="h-9 w-full rounded-lg border border-control bg-app pl-8 pr-8 text-[13px] text-ink placeholder:text-muted focus:border-accent-soft"/>
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"><Icon name="search" size={14}/></span>
          {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-muted hover:text-ink"><Icon name="close" size={13}/></button>}
        </div>
      </div>}
      <nav aria-label="Workspace" className="mt-2 space-y-0.5 px-3">
        <button type="button" onClick={() => setSearchOpen(open => !open)} className={navRow}><Icon name="search"/>Search</button>
        <Link href="/companion" onClick={close} className={`${navRow} ${screen === 'companion' ? 'bg-raised text-ink' : ''}`}><Icon name="person"/>Companions</Link>
        <button type="button" onClick={() => setShowAllSessions(open => !open)} className={navRow}><Icon name="book"/>Your library</button>
        <button type="button" onClick={() => setExploreOpen(open => !open)} className={navRow}><Icon name="compass"/>Explore<span className="rounded-md bg-olive px-1.5 py-0.5 text-[10px] font-medium text-cream">Beta</span></button>
        <button type="button" onClick={() => setModelsOpen(open => !open)} aria-expanded={modelsOpen} className={navRow}><Icon name="grid"/>Models</button>
      </nav>
      {modelsOpen && <div className="mx-3 mt-2 rounded-xl border border-divider bg-rail p-1.5">
        {models.map(item => <button key={item.id} type="button" onClick={() => { setStore({ model: item.id }); setModelsOpen(false) }} className="flex h-8 w-full cursor-pointer items-center justify-between rounded-lg px-2 text-left text-[12px] text-subtle hover:bg-raised hover:text-ink">
          <span>{item.label}</span>{workspace.model === item.id && <Icon name="check" size={14}/>}
        </button>)}
      </div>}
      {exploreOpen && <div className="mx-3 mt-2 rounded-xl border border-divider bg-rail p-1.5">
        <p className="px-2 py-1 text-[11px] text-muted">Start with a preset companion</p>
        {presets.map(preset => <button key={preset.name} type="button" onClick={() => addPresetCompanion(preset)} className="flex h-8 w-full cursor-pointer items-center justify-between rounded-lg px-2 text-left text-[12px] text-subtle hover:bg-raised hover:text-ink">
          <span>{preset.name}</span><span className="text-[11px] text-muted">{preset.personality}</span>
        </button>)}
      </div>}

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        <p className="mb-1 flex items-center gap-1 px-1 text-[11px] font-medium text-muted">Partners<Icon name="chevron" size={12}/></p>
        {matchedCompanions.length === 0 ? <p className="px-1 py-1 text-[12px] text-muted">{needle ? 'No matching partners' : 'No partners yet'}</p> : <div className="space-y-0.5">
          {matchedCompanions.map((item, index) => <button key={item.id} type="button" onClick={() => selectCompanion(item.id)} className={`${navRow} ${item.id === companion?.id && screen !== 'companion' ? 'bg-panel text-ink' : ''}`}>
            <span className={`grid size-4 shrink-0 place-items-center rounded-full text-[9px] font-semibold ${partnerTints[index % partnerTints.length]} ${partnerInks[index % partnerInks.length]}`}>{item.name.slice(0, 1).toUpperCase()}</span>
            <span className="min-w-0 flex-1 truncate">{item.name}</span>
            <span className="shrink-0 text-[10px] text-muted">{item.personality}</span>
          </button>)}
        </div>}

        <p className="mt-5 mb-1 flex items-center gap-1 px-1 text-[11px] font-medium text-muted">Sessions<Icon name="chevron" size={12}/></p>
        {recentSessions.length === 0 ? <p className="px-1 py-1 text-[12px] text-muted">{needle ? 'No matching chats' : 'No chats yet. Say hello to start one.'}</p> : <div className="space-y-0.5">
          {recentSessions.map(session => <button key={session.id} type="button" onClick={() => openSession(session.id)} className={`flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-[13px] hover:bg-raised ${session.id === workspace.activeSessionId && screen === 'chat' ? 'bg-raised text-ink' : 'text-subtle hover:text-ink'}`}>
            <span className="min-w-0 flex-1 truncate">{session.title}</span>
            {workspace.pending.includes(session.id) && <span className="size-1.5 shrink-0 rounded-full bg-olive-ink"/>}
          </button>)}
        </div>}
        {matchedSessions.length > 6 && !needle && <button type="button" onClick={() => setShowAllSessions(open => !open)} className="mt-1 flex h-8 w-full cursor-pointer items-center rounded-lg px-2 text-left text-[12px] text-muted hover:bg-raised hover:text-subtle">{showAllSessions ? 'Show less' : 'View all'}</button>}
      </div>

      <div className="shrink-0 border-t border-divider px-3 py-3">
        <div className="flex items-center gap-2">
          <span className={`grid size-6 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-semibold text-accent-ink`}>{user?.username.slice(0, 1).toUpperCase() ?? 'U'}</span>
          <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{user?.username ?? 'Guest'}</span>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-olive px-2 py-0.5 text-[10px] font-medium text-cream">Free</span>
          <button type="button" aria-label="Sign out" title="Sign out" onClick={() => void signOut()} className={`${iconButton} size-8`}><Icon name="exit" size={15}/></button>
        </div>
      </div>
    </>
  }

  function composer() {
    return <div className="mx-auto w-full max-w-[720px]">
      <div className="rounded-[20px] border border-control bg-panel p-3.5 transition-colors focus-within:border-accent-soft">
        <label className="block">
          <span className="sr-only">Message {companion?.name ?? 'your companion'}</span>
          <textarea ref={textarea} autoFocus rows={2} value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={onComposerKey} maxLength={6000} placeholder="How can I help you today?" className="max-h-48 min-h-[52px] w-full resize-none bg-transparent text-[15px] leading-6 text-ink outline-none placeholder:text-muted"/>
        </label>
        <div className="mt-1 flex items-center justify-end">
          <button type="button" aria-label="Send message" disabled={!draft.trim() || replying} onClick={() => void submitMessage()} className="grid size-9 cursor-pointer place-items-center rounded-full bg-accent text-accent-ink hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-raised disabled:text-muted"><Icon name="arrow" size={16}/></button>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
        <Dropdown
          id="companion-pick"
          label="Companion"
          value={companion?.id ?? ''}
          options={workspace.companions.map(item => ({ value: item.id, label: item.name }))}
          onChange={value => setStore({ activeCompanionId: value })}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <Dropdown
            id="model-pick"
            label="Model"
            value={workspace.model}
            options={models.map(item => ({ value: item.id, label: item.label }))}
            onChange={value => setStore({ model: value })}
          />
          <Dropdown
            id="effort-pick"
            label="Effort"
            value={workspace.effort}
            options={efforts.map(item => ({ value: item, label: item }))}
            onChange={value => setStore({ effort: value as Effort })}
          />
          <Dropdown
            id="mode-pick"
            label="Mode"
            value={workspace.mode}
            options={modes.map(item => ({ value: item, label: item }))}
            onChange={value => setStore({ mode: value as ChatMode })}
          />
        </div>
      </div>
    </div>
  }

  function cardSkin(skin: number) {
    if (skin === 0) return <div className="absolute inset-3 top-4 rounded-md bg-cream p-2"><div className="flex justify-center gap-1"><span className="h-5 w-3 rounded-xs bg-cream-ink"/><span className="h-5 w-3 rounded-xs bg-cream-ink"/></div><div className="mx-auto mt-1.5 h-1 w-12 rounded-full bg-control"/></div>
    if (skin === 1) return <div className="absolute inset-x-4 top-4 rounded-md bg-user-bubble p-2.5 text-[6px] leading-[8px]"><p className="whitespace-nowrap font-semibold text-cream">The waypoint</p><p className="mt-1 whitespace-nowrap text-subtle">A quiet place to pick up the conversation.</p></div>
    return <div className="absolute inset-x-3 top-4 rounded-md bg-app p-2"><div className="flex gap-1.5"><span className="h-10 w-2 rounded-xs bg-raised"/><span className="flex-1 space-y-1"><span className="block h-1.5 w-12 rounded-full bg-cream"/><span className="block h-1 w-9 rounded-full bg-control"/></span></div><div className="mt-1.5 grid grid-cols-3 gap-1">{[0, 1, 2].map(item => <span key={item} className="block h-4 rounded-xs bg-cream/85"/>)}</div></div>
  }

  function sessionCard(session: Session, index: number) {
    return <button key={session.id} type="button" onClick={() => openSession(session.id)} className="waifu-lift cursor-pointer whitespace-nowrap rounded-xl bg-panel p-1.5 text-left ring-1 ring-divider hover:ring-control" style={{ animation: `float-in 260ms ease-out ${index * 60}ms both` }}>
      <div className={`relative h-[108px] overflow-hidden rounded-lg ${partnerTints[index % partnerTints.length]}`}>{cardSkin(index % 3)}</div>
      <div className="flex items-center justify-between gap-2 px-1.5 pb-1 pt-2">
        <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-ink">{session.title}</span>
        <span className="shrink-0 text-[11px] text-muted">{formatDate(session.updatedAt)}</span>
      </div>
    </button>
  }

  function starterCard(card: { title: string; preset: typeof presets[number] }, index: number) {
    return <button key={card.title} type="button" onClick={() => addPresetCompanion(card.preset)} className="waifu-lift cursor-pointer whitespace-nowrap rounded-xl bg-panel p-1.5 text-left ring-1 ring-divider hover:ring-control" style={{ animation: `float-in 260ms ease-out ${index * 60}ms both` }}>
      <div className={`relative h-[108px] overflow-hidden rounded-lg ${partnerTints[index % partnerTints.length]}`}>{cardSkin(index % 3)}</div>
      <div className="flex items-center justify-between gap-2 px-1.5 pb-1 pt-2">
        <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-ink">{card.title}</span>
        <span className="shrink-0 text-[11px] text-muted">Start</span>
      </div>
    </button>
  }

  function hero() {
    const starters = [
      { title: 'Yui, Soft friend', preset: presets[0] },
      { title: 'Rin, Spicy crush', preset: presets[1] },
      { title: 'Aki, Tsundere friend', preset: presets[2] },
    ]
    const cards = matchedSessions.slice(0, 3)
    return <div className="waifu-enter flex w-full flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-6 sm:px-8">
      <Mascot size={56} rounded="rounded-[18px]"/>
      <h1 className="mt-4 max-w-[820px] text-center text-[30px] leading-[1.1] tracking-[-.01em] text-ink sm:text-[40px]">{phrase}</h1>
      <div className="mt-6 w-full">{composer()}</div>
      <div className="mt-11 w-full max-w-[720px]">
        <div className="flex items-center justify-between px-1 text-[12px]">
          <span className="text-subtle">Recent sessions</span>
          <button type="button" onClick={() => setShowAllSessions(true)} className="cursor-pointer rounded-md text-muted hover:text-ink">View all</button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {cards.length > 0 ? cards.map((session, index) => sessionCard(session, index)) : starters.map((card, index) => starterCard(card, index))}
        </div>
      </div>
    </div>
  }

  function thread() {
    return <>
      <h1 className="sr-only">Chat with {companion?.name ?? 'your companion'}</h1>
      <div ref={log} role="log" aria-label="Conversation" tabIndex={0} className="flex-1 overflow-y-auto px-4 focus-visible:-outline-offset-2 sm:px-8">
        <div className="mx-auto w-full max-w-[720px] space-y-6 py-8">
          {messages.map((message, index) => message.role === 'user'
            ? <div key={index} className="waifu-pop flex justify-end">
                <p className="max-w-[82%] whitespace-pre-wrap [overflow-wrap:anywhere] rounded-2xl bg-user-bubble px-4 py-2.5 text-[15px] leading-7 text-cream"><span className="sr-only">You: </span>{message.text}</p>
              </div>
            : <div key={index} className="waifu-pop flex items-start gap-3">
                <Mascot size={28} rounded="rounded-full" className="mt-0.5"/>
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-[16px] leading-8 text-ink"><span className="sr-only">{companion?.name ?? 'Companion'}: </span>{message.text}</p>
                  {message.notice && <p className="mt-1 text-[11px] text-muted">{message.notice}</p>}
                </div>
              </div>)}
          {replying && <div className="waifu-pop flex items-start gap-3" aria-label="Companion is typing">
            <Mascot size={28} rounded="rounded-full"/>
            <span className="flex items-center gap-1 pt-2.5">{[0, 1, 2].map(dot => <span key={dot} className="waifu-dot size-1.5 rounded-full bg-subtle"/>)}</span>
          </div>}
        </div>
      </div>
      <div className="shrink-0 px-4 pb-4 pt-2 sm:px-8">{composer()}</div>
    </>
  }

  function companionView() {
    return <div className="flex flex-1 flex-col overflow-y-auto px-4 py-8 sm:px-8">
      <div className="waifu-enter mx-auto w-full max-w-[520px]">
        <div className="text-center">
          <Mascot size={52} rounded="rounded-[16px]" className="mx-auto"/>
          <h1 className="mt-3 text-[30px] leading-tight tracking-[-.01em] text-ink">Create a companion</h1>
          <p className="mt-2 text-[13px] text-subtle">Pick a name, a personality and the model they think with.</p>
        </div>
        <form onSubmit={createCompanion} className="mt-7 space-y-4 rounded-2xl bg-panel p-5 ring-1 ring-divider sm:p-6">
          <label className="block space-y-1.5 text-[13px] font-medium text-ink"><span>Name</span>
            <input required maxLength={40} autoFocus placeholder="e.g. Yui" value={builder.name} onChange={event => { setBuilder({ ...builder, name: event.target.value }); setBuilderError('') }} className={field}/>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-[13px] font-medium text-ink"><span>Personality</span>
              <select value={builder.personality} onChange={event => setBuilder({ ...builder, personality: event.target.value as Personality })} className={field}>{personalities.map(item => <option key={item}>{item}</option>)}</select>
            </label>
            <label className="block space-y-1.5 text-[13px] font-medium text-ink"><span>Relationship</span>
              <select value={builder.relationship} onChange={event => setBuilder({ ...builder, relationship: event.target.value as Relationship })} className={field}>{relationships.map(item => <option key={item}>{item}</option>)}</select>
            </label>
          </div>
          <label className="block space-y-1.5 text-[13px] font-medium text-ink"><span>Memory</span>
            <select aria-describedby="memory-help" value={builder.memory} onChange={event => setBuilder({ ...builder, memory: event.target.value as MemoryMode })} className={field}>{memories.map(item => <option key={item}>{item}</option>)}</select>
          </label>
          <p id="memory-help" className="-mt-2 text-[12px] text-muted">{memoryHelp[builder.memory]}</p>
          <label className="block space-y-1.5 text-[13px] font-medium text-ink"><span>Model</span>
            <select value={builder.model} onChange={event => setBuilder({ ...builder, model: event.target.value })} className={field}>{models.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
          </label>
          {builderError && <p role="alert" className="text-xs text-accent-soft">{builderError}</p>}
          <button type="submit" disabled={!builder.name.trim()} className="h-10 w-full cursor-pointer rounded-lg bg-accent text-[13px] font-semibold text-accent-ink hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50">Create companion</button>
        </form>
        <p className="mt-4 text-center text-[12px] text-muted">Your partners live in the sidebar under Partners.</p>
      </div>
    </div>
  }

  if (!ready) return <div className="grid min-h-dvh place-items-center bg-app text-sm text-muted">Loading…</div>
  if (!user) return <AuthScreen onSignedIn={signIn}/>

  return <div className="flex h-dvh overflow-hidden bg-app text-ink">
    {sidebar && <aside className="hidden h-full w-[264px] shrink-0 flex-col border-r border-divider bg-rail md:flex">{sidebarContent()}</aside>}
    {mobileOpen && <div className="fixed inset-0 z-30 flex md:hidden">
      <button type="button" aria-label="Close menu" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-app/80"/>
      <aside className="relative z-10 flex h-full w-[280px] max-w-[85vw] flex-col border-r border-divider bg-rail">{sidebarContent(true)}</aside>
    </div>}

    <div className="flex min-w-0 flex-1 flex-col">
      <header className="relative flex h-12 shrink-0 items-center justify-center px-3 sm:px-5">
        <button type="button" aria-label="Open menu" onClick={() => setMobileOpen(true)} className={`${iconButton} absolute left-2 md:hidden`}><Icon name="panel" size={18}/></button>
        {!sidebar && <button type="button" aria-label="Expand sidebar" onClick={() => setSidebar(true)} className={`${iconButton} absolute left-2 hidden md:grid`}><Icon name="panel" size={18}/></button>}
        <span className="flex items-center gap-1.5 rounded-full bg-panel px-3 py-1 text-[11px] text-subtle"><span className="size-1.5 rounded-full bg-olive-ink"/>Puter AI · Free</span>
        <div className="absolute right-3 flex items-center gap-0.5 sm:right-5">
          <button type="button" aria-label="Start a new chat" title="New chat" onClick={startNewChat} className={iconButton}><Icon name="plus" size={17}/></button>
          <button type="button" aria-label="Create a companion" title="Create a companion" onClick={() => router.push('/companion')} className={iconButton}><Icon name="person" size={17}/></button>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {screen === 'companion' ? companionView() : threaded ? thread() : hero()}
      </main>
    </div>
  </div>
}

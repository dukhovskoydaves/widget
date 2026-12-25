import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { asset } from './assets'
import { consentGroups, goods, num, order } from './data'
import { LayerCtx, useFlow } from './flow'

export const Icon = ({ n, s = 24 }: { n: string; s?: number }) => <img src={asset(n)} alt="" width={s} height={s} draggable={false} />

// On desktop the back arrow and the buttons live inside the main card, not around it.
const HostCtx = createContext<{ back?: () => void; actions?: ReactNode } | null>(null)
export const CardActions = () => { const h = useContext(HostCtx); return h?.actions ? <div className="card-actions">{h.actions}</div> : null }
/** `main` marks the card that hosts them. */
export function Card({ children, className = '', main }: { children: ReactNode; className?: string; main?: boolean }) {
  const h = useContext(HostCtx)
  return (
    <section className={`card ${className}`}>
      {main && h?.back && <div className="card-head"><button className="icon-btn" onClick={h.back} aria-label="Назад"><BackArrow /></button></div>}
      {children}
      {main && <CardActions />}
    </section>
  )
}

// ─── Page shell ─────────────────────────────────────────────────────────────
export function Page({ children, actions, back, close, title, bare, loose, wide }: { children: ReactNode; actions?: ReactNode; back?: boolean; close?: boolean; title?: string; bare?: boolean; /** Buttons sit at the end of the page instead of being pinned. */ loose?: boolean; /** Desktop: no single card, so the back arrow and the buttons belong to the page. */ wide?: boolean }) {
  const f = useFlow()
  const inCard = f.desk && !loose && !wide && !bare
  if (inCard) { return (
    <div className="page">
      <header className="top"><span className="top-side" /><button className="logo" onClick={f.toSetup} aria-label="Ванта, к выбору сценария"><img src={asset('logo.svg')} alt="" width="96.19" height="12" /></button><span className="top-side" /></header>
      <main className="content"><HostCtx.Provider value={{ back: back || close ? f.back : undefined, actions }}>{children}</HostCtx.Provider></main>
    </div>
  ) }
  return (
    <div className="page">
      <header className={`top ${bare ? 'tall' : ''}`}>
        <span className="top-side">{back && <button className="icon-btn" onClick={f.back} aria-label="Назад"><BackArrow /></button>}</span>
        {title ? <span className="top-title">{title}</span>
          : <button className="logo" onClick={f.toSetup} aria-label="Ванта, к выбору сценария"><img src={asset('logo.svg')} alt="" width="96.19" height="12" /></button>}
        <span className="top-side">{close && <button className="icon-btn" onClick={f.back} aria-label="Закрыть"><Icon n="close.svg" /></button>}</span>
      </header>
      <main className={bare ? 'bare' : 'content'}>{children}</main>
      {actions && <footer className={`actions ${loose ? 'loose' : ''}`}>{actions}</footer>}
    </div>
  )
}
const BackArrow = () => <img src={asset('arrow-right.svg')} alt="" width="24" height="24" className="flip-dark" />

export function Button({ children, kind = 'primary', onClick, icon, loading, disabled, dim }: { children: ReactNode; kind?: 'primary' | 'secondary' | 'ghost'; onClick?: () => void; icon?: string; loading?: boolean; disabled?: boolean; dim?: boolean }) {
  return (
    <button className={`btn ${kind} ${dim && disabled ? 'dim' : ''}`} onClick={loading ? undefined : onClick} disabled={disabled} aria-busy={loading}>
      {loading ? <span className="spinner" role="status" aria-label="Загрузка" /> : <>{children}{icon && <Icon n={icon} />}</>}
    </button>
  )
}

export const Heading = ({ title, text }: { title: ReactNode; text?: ReactNode }) => (
  <div className="heading"><h1>{title}</h1>{text && <p>{text}</p>}</div>
)
export const Progress = ({ step }: { step: 1 | 2 }) => <div className={`progress s${step}`} role="img" aria-label={`Шаг ${step} из 2`}><i /></div>

// ─── Cart ───────────────────────────────────────────────────────────────────
export function Cart({ open: initial = false }: { open?: boolean }) {
  const { desk } = useFlow()
  const [open, setOpen] = useState(initial)
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    // On desktop the list floats over the page, so a click elsewhere or Esc closes it.
    if (!desk || !open) return
    const away = (e: PointerEvent) => { if (!root.current!.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); root.current!.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [desk, open])
  if (desk) return (
    <section className="cart cart-desk" ref={root}>
      <img src={asset('store.png')} alt="" width="48" height="48" />
      <div>
        <span>{order.store}</span>
        <button className="toggle" aria-expanded={open} onClick={() => setOpen(!open)}>10 товаров<Icon n="chev-down.svg" /></button>
        {open && <Goods />}
      </div>
      <strong>{num(order.total)} ₽</strong>
    </section>
  )
  return (
    <section className="cart">
      <div className="cart-top"><span className="store"><img src={asset('store.png')} alt="" width="36" height="36" />{order.store}</span><span>{num(order.total)} ₽</span></div>
      <div className="cart-items">
        <button className="toggle" aria-expanded={open} onClick={() => setOpen(!open)}>10 товаров<Icon n={open ? 'chev-up.svg' : 'chev-down.svg'} /></button>
        {open && <Goods />}
      </div>
    </section>
  )
}

/** The list scrolls on its own. The bar is drawn by hand because phones hide the native one. */
function Goods() {
  const box = useRef<HTMLUListElement>(null)
  const [bar, setBar] = useState({ h: 0, y: 0 })
  const measure = () => {
    const e = box.current!, track = e.clientHeight - 40, h = e.scrollHeight > e.clientHeight ? Math.max(40, (track * e.clientHeight) / e.scrollHeight) : 0
    setBar({ h, y: h ? ((track - h) * e.scrollTop) / (e.scrollHeight - e.clientHeight) : 0 })
  }
  useEffect(measure, [])
  return (
    <div className="goods">
      <ul ref={box} onScroll={measure} tabIndex={0} aria-label="Товары">{goods.map((g) => <li key={g.name}><b>{g.name}</b><span>{num(g.price)} ₽<i>{g.qty} шт</i></span></li>)}</ul>
      {bar.h > 0 && <i className="goods-bar" style={{ height: bar.h, transform: `translateY(${bar.y}px)` }} />}
    </div>
  )
}

// ─── Text field with floating label. Tapping an empty field fills in demo data,
// already selected, so typing replaces it.
export function Field({ label, value, onChange, error, demo, mask, mode, clear, options }: {
  label: string; value: string; onChange: (v: string) => void; error?: string; demo?: string
  mask?: (v: string) => string; mode?: 'numeric' | 'tel'; clear?: boolean; options?: string[]
}) {
  const id = useId()
  const ref = useRef<HTMLInputElement>(null)
  const cleared = useRef(false)
  const change = (raw: string) => {
    if (!mask) return onChange(raw)
    const digits = (s: string) => s.replace(/\D/g, '')
    // Deleting a bracket or a dash should delete the digit before it.
    const src = raw.length < value.length && digits(raw) === digits(value) ? digits(value).slice(0, -1) : raw
    const next = mask(src)
    onChange(next === '+7' && raw.length < value.length ? '' : next)
  }
  return (
    <div className={`field ${value ? 'filled' : ''} ${error ? 'bad' : ''}`}>
      <div className="field-box">
        <label htmlFor={id}>{label}</label>
        {options
          ? <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error}><option value="" disabled hidden></option>{options.map((o) => <option key={o}>{o}</option>)}</select>
          : <input id={id} ref={ref} value={value} inputMode={mode} autoComplete="off" aria-invalid={!!error}
              onFocus={() => { if (!value && demo && !cleared.current) { onChange(demo); requestAnimationFrame(() => ref.current?.select()) } }}
              onBlur={() => { cleared.current = false }}
              onChange={(e) => { if (!e.target.value) cleared.current = true; change(e.target.value) }} />}
        {options ? <span className="field-chev"><Icon n="chev-down.svg" /></span>
          : clear && value && <button className="field-clear" aria-label={`Очистить: ${label}`} onClick={() => { cleared.current = true; onChange(''); ref.current?.focus() }}><Icon n="close.svg" s={16} /></button>}
      </div>
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  )
}

// ─── Checkbox, sheet, consents ──────────────────────────────────────────────
export type CheckState = boolean | 'mixed'
/** `mixed` = some of the items are on. Tapping it turns everything on. */
export const Check = ({ on, onChange, bad, label }: { on: CheckState; onChange: (v: boolean) => void; bad?: boolean; label: string }) => (
  <button type="button" role="checkbox" aria-checked={on} aria-label={label} className={`check ${on ? 'on' : ''} ${bad ? 'bad' : ''}`} onClick={() => onChange(on !== true)}>
    {on === 'mixed' ? <i className="dash" /> : on && <Icon n="check.svg" s={20} />}
  </button>
)

/** Bottom sheet: 75% of the screen, or with `hug` as tall as its content (30–80%). The content scrolls, the close button and `actions` stay in place. */
export function Sheet({ children, onClose, label, head, actions, hug }: { children: ReactNode; onClose: () => void; label: string; head?: ReactNode; actions?: ReactNode; hug?: boolean }) {
  const layer = useContext(LayerCtx)
  const { desk } = useFlow()
  const [closing, setClosing] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const close = () => { if (closing) return; setClosing(true); setTimeout(onClose, 260) }
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    box.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); prev?.focus({ preventScroll: true }) }
  }, [])
  if (!layer) return null
  return createPortal(
    <div className={`overlay ${closing ? 'closing' : ''}`}>
      <div className="scrim" onClick={close} />
      <div className={`sheet ${hug ? 'hug' : ''}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={box}>
        {(desk || !head) && <div className="sheet-top"><button className="icon-btn" onClick={close} aria-label="Закрыть"><Icon n="close.svg" /></button></div>}
        {head}
        <div className="sheet-body">{children}</div>
        {actions && <div className="sheet-actions">{actions}</div>}
      </div>
    </div>, layer)
}

const checkState = (items: boolean[]): CheckState => (items.every(Boolean) ? true : items.some(Boolean) ? 'mixed' : false)

export function Consent({ bad }: { bad?: boolean }) {
  const { consentOk, patch, state } = useFlow()
  const [open, setOpen] = useState(false)
  const all = (v: boolean) => patch({ consents: state.consents.map(() => v) })
  return (
    <div className="consent">
      <div className="consent-row">
        <Check on={checkState(state.consents)} onChange={all} bad={bad && !consentOk} label="Соглашаюсь с условиями" />
        <p>Соглашаюсь с условиями. <button className="link" onClick={() => setOpen(true)}>Подробнее</button></p>
      </div>
      {bad && !consentOk && <p className="err consent-err" role="alert">К сожалению, мы не сможем вас авторизовать без согласия с обязательными пунктами</p>}
      {open && <ConsentSheet onClose={() => setOpen(false)} />}
    </div>
  )
}

function ConsentSheet({ onClose }: { onClose: () => void }) {
  const { state, patch } = useFlow()
  let i = 0
  return (
    <Sheet onClose={onClose} label="Условия">
      <h2 className="sheet-title">Условия</h2>
      <div className="consents">
        <div className="consent-row"><Check on={checkState(state.consents)} label="Согласиться со всеми пунктами" onChange={(v) => patch({ consents: state.consents.map(() => v) })} /><p>Я подтверждаю, что ознакомился и соглашаюсь со всеми нижеуказанными пунктами:</p></div>
        {consentGroups.map((g) => (
          <div className="consent-group" key={g.title}>
            <h3>{g.title}</h3>
            {g.items.map((parts) => {
              const k = i++
              const text = parts.map((p) => (typeof p === 'string' ? p : p.t)).join('')
              return (
                <div className="consent-row" key={k}>
                  <Check on={state.consents[k]} label={text} onChange={(v) => patch({ consents: state.consents.map((c, n) => (n === k ? v : c)) })} />
                  <p>{parts.map((p, n) => (typeof p === 'string' ? p : <span className="pink-u" key={n}>{p.t}</span>))}</p>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </Sheet>
  )
}

// ─── SMS code ───────────────────────────────────────────────────────────────
export function CodeInput({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div className={`code ${error ? 'bad' : ''}`}>
      <div className="code-box">
        <div className="code-digits" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className={value[i] ? '' : 'empty'}>{value[i] ?? '•'}</span>)}</div>
        <input value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="one-time-code" aria-label="Код из СМС" aria-invalid={!!error} />
      </div>
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  )
}

/** 57-second resend timer, as in the mockups. */
export function useResend() {
  const [left, setLeft] = useState(57)
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t) }, [left])
  return { left, label: left > 0 ? `Запросить повторно через 00:${String(left).padStart(2, '0')}` : 'Запросить повторно', restart: () => setLeft(57) }
}

// ─── Loader: the original «load-01» code layer from Figma ────────────────────
export const Loader = () => (
  <div className="load-01" role="status" aria-label="Загрузка">
    <svg viewBox="0 0 1000 1000" aria-hidden="true">
      <path d="M567.40 378.53 L567.40 862.21 C567.40 898.67 537.86 928.15 501.46 928.15 C483.27 928.15 466.78 920.79 454.80 908.87 C442.88 896.95 435.53 880.41 435.53 862.21 L435.53 658.06 L337.70 755.89 C286.28 807.31 202.85 807.31 151.43 755.89 L342.52 564.80 L72.25 564.80 L72.25 433.06 L342.27 433.06 L151.43 242.10 C177.17 216.35 210.90 203.48 244.63 203.48 C278.30 203.48 312.03 216.29 337.70 242.03 L435.53 339.79 L435.53 135.65 C435.53 99.19 465.07 69.71 501.46 69.71 C519.66 69.71 536.14 77.06 548.13 88.98 C560.05 100.90 567.40 117.45 567.40 135.65 Z" />
      <g transform="translate(0 498.2)">{[0, 1, 2, 3, 4].map((n) => <g key={n} className={`w w${n}`}><g className="sx"><g className="sy"><ellipse rx="60.49" ry="403.49" /></g></g></g>)}</g>
    </svg>
  </div>
)

// ─── Lender logos ───────────────────────────────────────────────────────────
const art: Record<string, { bg?: string; fill?: string; inset?: string; line?: boolean }> = {
  alfa: { bg: 'alfa-bg.svg', fill: 'alfa-p.svg', inset: '21.43% 31.22%' },
  raif: { bg: 'raif-bg.svg', fill: 'raif-p.svg', inset: '18.75% 16.34%' },
  mts: { bg: 'mts-bg.svg', fill: 'mts-p.svg', inset: '22.8% 22.78% 22.47% 22.8%' },
  mig: { bg: 'mig-sheet.svg' }, srochno: { bg: 'srochno.svg' },
  celevye: { bg: 'celevye.svg', line: true }, turbo: { bg: 'turbo.svg', line: true }, dengi: { bg: 'dengi.svg', line: true },
  fin5: { bg: 'fin5-bg.svg', fill: 'fin5-p.svg', inset: '33.65% 11.38% 32.94% 8.68%' },
  ocm: { bg: 'ocm-bg.svg', fill: 'ocm-p.svg', inset: '36.25% 7.18% 36.25% 7.19%' },
  moneyman: { bg: 'mm-bg.svg', fill: 'mm-p.svg', inset: '25.54% 22.5% 25.39% 22.5%' },
}
export function Lender({ id, size }: { id: string; size: number }) {
  const a = art[id], bank = ['alfa', 'raif', 'mts'].includes(id)
  return (
    <span className={`lender ${bank ? 'round' : ''} ${a.line ? 'line' : ''}`} style={{ width: size, height: size }}>
      <img src={asset(a.bg!)} alt="" />
      {a.fill && <span style={{ inset: a.inset }}><img src={asset(a.fill)} alt="" /></span>}
    </span>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cash, num, consentCount, consentGroups, type Scenario } from './data'
import { embedded, notifyExit, startScenario } from './embed'
import { FlowCtx, LayerCtx, type Flow, type FlowState, type ScreenName } from './flow'
import { screens } from './screens'

type Entry = { uid: number; name: ScreenName; arg?: string }
type Go = { replace?: boolean; arg?: string }

const freshState = (): FlowState => ({
  amount: num(cash.start), term: 12, customTerm: '', pack: '', phone: '', birth: '',
  consents: Array(consentCount).fill(true),
  profile: {},
  bank: 'raif', idFailed: false,
})

let uid = 1
const HISTORY = { key: 'vanta-widget' }
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Layer({ className, name, out, children }: { className: string; name?: string; out: boolean; children: ReactNode }) {
  const [el, setEl] = useState<HTMLElement | null>(null)
  return <div ref={setEl} className={className} data-screen={name} inert={out}><LayerCtx.Provider value={el}>{children}</LayerCtx.Provider></div>
}

export function App() {
  const [scenario, setScenario] = useState<Scenario>(startScenario)
  const [state, setState] = useState<FlowState>(freshState)
  const stack = useRef<Entry[]>([{ uid: 0, name: embedded ? 'calc' : 'setup' }])
  const [current, setCurrent] = useState<Entry>(stack.current[0])
  const [leaving, setLeaving] = useState<Entry | null>(null)
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd')
  const live = useRef(current)
  const device = useRef(scenario.device)

  const show = useCallback((e: Entry, d: 'fwd' | 'back') => {
    if (e.uid === live.current.uid) return
    // Entering or leaving the desktop layout changes the frame itself, so nothing slides.
    const reframed = device.current === 'desktop' && (e.name === 'setup' || live.current.name === 'setup')
    setLeaving(reduced() || reframed ? null : live.current)
    live.current = e
    setDir(d)
    setCurrent(e)
  }, [])

  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => setLeaving(null), 300)
    return () => clearTimeout(t)
  }, [leaving])

  // The phone's own Back gesture and the browser Back button walk the flow.
  useEffect(() => {
    try { history.replaceState({ ...HISTORY, i: 0 }, '') } catch { /* file preview without history */ }
    const onPop = (e: PopStateEvent) => {
      const i = Math.min(e.state?.i ?? 0, stack.current.length - 1)
      const back = stack.current.indexOf(live.current) >= i
      show(stack.current[i], back ? 'back' : 'fwd')
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [show])

  const go = useCallback((from: number, name: ScreenName, o: Go = {}) => {
    if (from !== live.current.uid) return // a timer from a screen that is already gone
    const entry: Entry = { uid: uid++, name, arg: o.arg }
    const at = stack.current.indexOf(live.current)
    stack.current = [...stack.current.slice(0, o.replace ? at : at + 1), entry]
    const st = { ...HISTORY, i: stack.current.length - 1 }
    try { o.replace ? history.replaceState(st, '') : history.pushState(st, '') } catch { /* ignore */ }
    show(entry, 'fwd')
    if (name === 'exit') notifyExit(o.arg ?? '')
  }, [show])

  const back = useCallback(() => {
    const at = stack.current.indexOf(live.current)
    if (at > 0) history.back()
  }, [])

  const toSetup = useCallback(() => {
    const at = stack.current.indexOf(live.current)
    if (at > 0) history.go(-at)
    if (embedded) setState(freshState()) // no setup screen here: start over from the calculator
  }, [])

  const start = useCallback((from: number, s: Scenario) => {
    device.current = s.device
    setScenario(s)
    setState(freshState())
    go(from, 'calc')
  }, [go])

  const patch = useCallback((p: Partial<FlowState>) => setState((s) => ({ ...s, ...p })), [])

  const base = useMemo(() => {
    let i = 0
    const consentOk = consentGroups.every((g) => g.items.every(() => { const v = state.consents[i++]; return g.optional || v }))
    return { desk: scenario.device === 'desktop', scenario, state, patch, back, toSetup, consentOk }
  }, [scenario, state, patch, back, toSetup])

  const desk = scenario.device === 'desktop' && current.name !== 'setup'
  useEffect(() => {
    // On a real phone, zoom out far enough for the desktop layout to fit.
    const small = Math.min(screen.width, screen.height) < 700
    document.querySelector('meta[name=viewport]')?.setAttribute('content', desk && small ? 'width=820' : 'width=device-width, initial-scale=1, viewport-fit=cover')
  }, [desk])

  const layer = (e: Entry, role: 'in' | 'out') => {
    const Screen = screens[e.name]
    const flow: Flow = { ...base, arg: e.arg, go: (n, o) => go(e.uid, n, o), start: (s) => start(e.uid, s) }
    return (
      <Layer key={e.uid} className={`layer ${leaving ? `${role}-${dir}` : ''}`} name={role === 'in' ? e.name : undefined} out={role === 'out'}>
        <FlowCtx.Provider value={flow}><Screen /></FlowCtx.Provider>
      </Layer>
    )
  }

  return (
    <div className={`stage ${desk ? 'desk' : ''} ${embedded ? 'embedded' : ''}`}>
      <div className="phone">{leaving && layer(leaving, 'out')}{layer(current, 'in')}</div>
      {!embedded && current.name !== 'setup' && (
        <nav className="stage-nav" aria-label="Управление прототипом">
          <button onClick={back}>Назад</button>
          <button onClick={toSetup}>Сменить сценарий</button>
        </nav>
      )}
    </div>
  )
}

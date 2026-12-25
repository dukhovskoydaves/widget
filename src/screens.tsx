import { useEffect, useRef, useState, type ComponentType, type PointerEvent as PE, type ReactNode } from 'react'
import { asset } from './assets'
import {
  banks, birthError, defaultScenario, jobs, maskDate, maskMoney, maskPhone, maskNumber, mfos, mfoMax, months, num, order, outcomes, packs, cash, workFields,
  phoneError, plural, profileFields, serviceText, terms, type Bank, type Mfo, type Pack, type Scenario,
} from './data'
import { embedded } from './embed'
import { useFlow, useLoan, type ScreenName } from './flow'
import { Button, Card, CardActions, Cart, CodeInput, Consent, Field, Heading, Icon, Lender, Loader, Page, Progress, Sheet, useResend } from './ui'

const useAfter = (ms: number, fn: () => void) => { useEffect(() => { const t = setTimeout(fn, ms); return () => clearTimeout(t) }, []) }

// ═══ Setup ══════════════════════════════════════════════════════════════════
function Setup() {
  const { start, scenario } = useFlow()
  const [s, set] = useState<Scenario>(scenario ?? defaultScenario)
  const up = (p: Partial<Scenario>) => set({ ...s, ...p })
  const isNew = s.client === 'new'
  const radio = (on: boolean, title: string, pick: () => void, note?: string) => (
    <button key={title} role="radio" aria-checked={on} className={`opt ${on ? 'on' : ''}`} onClick={pick}><i className="dot" /><span>{title}{note && <small>{note}</small>}</span></button>
  )
  const toggle = (on: boolean, title: string, note: string, flip: () => void, off?: boolean) => (
    <button role="switch" aria-checked={on} className="opt" onClick={flip} disabled={off}><span>{title}<small>{note}</small></span><i className="switch" /></button>
  )
  return (
    <div className="page">
      <header className="top"><span className="top-side" /><span className="logo"><img src={asset('logo.svg')} alt="Ванта" width="96.19" height="12" /></span><span className="top-side" /></header>
      <main className="content setup">
        <div className="setup-head"><h1>Прототип виджета</h1><p>Выберите сценарий. Вернуться сюда можно с любого экрана, нажав на логотип.</p></div>
        <Card className="setup-card"><h2>Устройство</h2><div role="radiogroup" aria-label="Устройство">
          {radio(s.device === 'mobile', 'Телефон', () => up({ device: 'mobile' }), 'Мобильная версия')}
          {radio(s.device === 'desktop', 'Компьютер', () => up({ device: 'desktop' }), 'Десктопная версия на всё окно')}
        </div></Card>
        <Card className="setup-card"><h2>Продукт</h2><div role="radiogroup" aria-label="Продукт">
          {radio(s.product === 'goods', 'Товарный кредит', () => up({ product: 'goods' }), 'На покупку в магазине партнёра')}
          {radio(s.product === 'cash', 'Кредит наличными', () => up({ product: 'cash' }), 'Клиент сам выбирает сумму')}
        </div></Card>
        <Card className="setup-card"><h2>Клиент</h2><div role="radiogroup" aria-label="Клиент">
          {radio(isNew, 'Новый', () => up({ client: 'new' }), 'Подтверждает личность')}
          {radio(!isNew, 'Повторный', () => up({ client: 'returning', ebsId: false, outcome: s.outcome === 'idError' ? 'approved' : s.outcome }), 'Без идентификации и анкеты, сразу к предложениям')}
        </div></Card>
        <Card className="setup-card"><h2>Чем закончится</h2><div role="radiogroup" aria-label="Чем закончится">
          {outcomes.filter((o) => isNew || !o.newOnly).map((o) => radio(s.outcome === o.id, o.title, () => up({ outcome: o.id })))}
        </div></Card>
        <Card className="setup-card"><h2>Дополнительно</h2><div>
          {toggle(s.mfo, 'МФО', 'Займы МФО в списке предложений', () => up({ mfo: !s.mfo }))}
          {toggle(s.services, 'Дополнительные услуги', 'Выбор пакета в калькуляторе', () => up({ services: !s.services }))}
          {toggle(s.ebsId, 'ЕБС при идентификации', isNew ? 'Ещё один способ подтвердить личность' : 'Только для нового клиента', () => up({ ebsId: !s.ebsId }), !isNew)}
          {toggle(s.ebsSign, 'ЕБС при подписании', 'Проверка перед кодом из СМС', () => up({ ebsSign: !s.ebsSign }))}
        </div></Card>
        <p className="setup-tip">Пустые поля заполняются по нажатию. Подойдёт любой код из СМС, а 0000 покажет ошибку.</p>
      </main>
      <footer className="actions"><Button onClick={() => start(s)}>Начать</Button></footer>
    </div>
  )
}

// ═══ Calculator ═════════════════════════════════════════════════════════════
const STEP = 128
function TermPicker({ term, onPick }: { term: number; onPick: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const nearest = terms.reduce((a, b) => (Math.abs(b - term) < Math.abs(a - term) ? b : a))
  const [at, setAt] = useState(terms.indexOf(nearest))
  const byUser = useRef(false)
  const timer = useRef(0)
  const dragged = useRef(false) // a drag also ends in a click, which must not count as a tap
  const settle = useRef(0)
  useEffect(() => { ref.current!.scrollLeft = terms.indexOf(nearest) * STEP }, [])
  useEffect(() => { if (!byUser.current) ref.current!.scrollTo({ left: terms.indexOf(nearest) * STEP, behavior: 'smooth' }) }, [nearest])
  const pick = (i: number) => { byUser.current = true; ref.current!.scrollTo({ left: i * STEP, behavior: 'smooth' }) }
  const onScroll = () => {
    const i = Math.max(0, Math.min(terms.length - 1, Math.round(ref.current!.scrollLeft / STEP)))
    setAt(i)
    clearTimeout(settle.current)
    settle.current = window.setTimeout(() => { if (byUser.current && !drag.current) { onPick(terms[i]); byUser.current = false } }, 120)
  }
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(settle.current) }, [])
  const down = (e: PE) => { byUser.current = true; dragged.current = false; if (e.pointerType === 'mouse') { drag.current = { x: e.clientX, left: ref.current!.scrollLeft, moved: false }; ref.current!.classList.add('dragging') } }
  useEffect(() => {
    const move = (e: PointerEvent) => { const d = drag.current; if (!d) return; if (Math.abs(e.clientX - d.x) > 4) d.moved = true; ref.current!.scrollLeft = d.left - (e.clientX - d.x) }
    const up = () => {
      const d = drag.current; if (!d) return
      drag.current = null
      if (d.moved) { dragged.current = true; pick(Math.max(0, Math.min(terms.length - 1, Math.round(ref.current!.scrollLeft / STEP)))) }
      timer.current = window.setTimeout(() => ref.current?.classList.remove('dragging'), 350)
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  }, [])
  return (
    <div className="picker" role="slider" tabIndex={0} aria-label="Срок кредита" aria-valuemin={0} aria-valuemax={terms.length - 1} aria-valuenow={at} aria-valuetext={months(terms[at])}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') pick(Math.min(at + 1, terms.length - 1)); if (e.key === 'ArrowLeft') pick(Math.max(at - 1, 0)) }}>
      <div className="picker-scroll" ref={ref} onScroll={onScroll} onPointerDown={down}>
        <div className="picker-track" style={{ width: `calc(100% + ${(terms.length - 1) * STEP}px)` }}>
          {terms.map((t, i) => <span key={t} className={i === at ? 'on' : ''} style={{ left: `calc(var(--half) + ${i * STEP}px)` }} onClick={() => { if (!dragged.current) pick(i) }}>{t === nearest ? term : t} мес</span>)}
          <i className="ticks" />
        </div>
      </div>
    </div>
  )
}

const Legal = () => <p className="legal">Сервис предоставляет <span>АО «Ванта».</span><br />Продолжая, вы соглашаетесь с <span>правилами платформы</span> и обработкой ваших <span>персональных данных</span></p>

/** Cash loan amount: free input plus quick picks. */
function Amount({ error, onTouch }: { error: string; onTouch: () => void }) {
  const { state, patch } = useFlow()
  const row = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    // Bring the chosen chip into view, but leave the row alone if it is already visible.
    const box = row.current!, on = box.querySelector<HTMLElement>('.on')
    if (on && (on.offsetLeft < box.scrollLeft || on.offsetLeft + on.offsetWidth > box.scrollLeft + box.clientWidth)) box.scrollTo({ left: on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' })
  }, [state.amount])
  const change = (e: { target: HTMLInputElement }) => {
    // Keep the caret after the same digit once the spaces move.
    const el = e.target, digits = el.value.slice(0, el.selectionStart ?? 99).replace(/\D/g, '').length, next = maskNumber(el.value)
    patch({ amount: next })
    requestAnimationFrame(() => { let i = 0, n = 0; while (i < next.length && n < digits) if (/\d/.test(next[i++])) n++; el.setSelectionRange(i, i) })
  }
  return (
    <section className={`amount ${error ? 'bad' : ''}`}>
      <label htmlFor="amount">Сумма</label>
      <div className="amount-row"><input id="amount" ref={input} value={state.amount} onChange={change} onBlur={onTouch} onKeyDown={(e) => e.key === 'Enter' && input.current!.blur()} inputMode="numeric" enterKeyHint="done" autoComplete="off" aria-invalid={!!error} /><b>₽</b></div>
      {error && <p role="alert">{error}</p>}
      <div className="chips" ref={row}>{cash.quick.map((n) => { const v = num(n); return <button key={n} aria-pressed={v === state.amount} className={v === state.amount ? 'on' : ''} onClick={() => patch({ amount: v })}>{v}</button> })}</div>
    </section>
  )
}

/** Desktop: terms as segments, with the custom term as the last one. */
function TermSegments({ bad }: { bad: boolean }) {
  const { state, patch } = useFlow()
  const own = state.customTerm !== ''
  return (
    <section className="segments">
      <div>
        {terms.filter((t) => t >= 6).map((t) => <button key={t} aria-pressed={!own && state.term === t} className={!own && state.term === t ? 'on' : ''} onClick={() => patch({ term: t, customTerm: '' })}>{t} мес</button>)}
        <input className={own ? (bad ? 'wrong' : 'on') : ''} value={state.customTerm} placeholder="Свой срок" aria-label="Свой срок" aria-invalid={bad} inputMode="numeric" autoComplete="off"
          onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 2), n = Number(v); patch(n >= 4 && n <= 36 ? { customTerm: v, term: n } : { customTerm: v }) }} />
      </div>
      {bad && <p className="err" role="alert">От 4 до 36 месяцев</p>}
    </section>
  )
}

function Calc() {
  const { state, patch, go, scenario, desk } = useFlow()
  const custom = Number(state.customTerm)
  const bad = state.customTerm !== '' && (custom < 4 || custom > 36)
  const sv = scenario.services
  const packsRef = useRef<HTMLElement>(null)
  const [hint, setHint] = useState(false)
  const { isCash, amount, pay } = useLoan()
  const [touched, setTouched] = useState(false)
  const amountBad = isCash && (amount < cash.min || amount > cash.max)
  const from = Math.floor(Math.min(...banks.map(pay)) / 100) * 100
  const next = () => {
    if (amountBad) { setTouched(true); document.getElementById('amount')?.focus(); return }
    if (!sv || state.pack) return go('register')
    // Nothing chosen yet: bring the packages into view. If they already are, say what is missing.
    const page = packsRef.current!.closest('.page')!, top = packsRef.current!.getBoundingClientRect().top - page.getBoundingClientRect().top
    if (top < page.clientHeight / 3) setHint(true)
    packsRef.current!.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }
  const { mfo } = scenario
  const amountField = isCash ? <Amount error={touched && amountBad ? `Введите сумму от ${num(cash.min)} до ${num(cash.max)} ₽` : ''} onTouch={() => setTouched(true)} /> : <Cart />
  const packList = sv && (
    <section className="card packs" ref={packsRef}>
      <h2>Выберите дополнительные услуги</h2><p>Стоимость пакета за месяц</p>
      <div role="radiogroup" aria-label="Дополнительные услуги">
        {[...packs, { id: 'none', name: 'Без услуг', price: 0 }].map((p) => (
          <button key={p.id} role="radio" aria-checked={state.pack === p.id} className={`pack-row ${state.pack === p.id ? 'on' : ''}`} onClick={() => patch({ pack: p.id })}>
            <i className="dot" /><span>{p.name}</span><span>{p.price ? `от ${num(p.price)} ₽` : '0 ₽'}</span>
          </button>
        ))}
      </div>
      {hint && !state.pack && <p className="err" role="alert">Выберите пакет или вариант «Без услуг»</p>}
      <button className="btn small secondary" onClick={() => go('services')}>Что входит?</button>
    </section>
  )
  const offerCard = (
    <div className="offer-card">
      <div className="offer-sum">
        {mfo && desk ? <img src={asset('partners.png')} alt="" height="35" /> : <span className="stack"><img src={asset(mfo ? 'loko-round.svg' : 'alfa-round.svg')} alt="" /><img src={asset(mfo ? 'otp-round.svg' : 'tbank.png')} alt="" /><b>+2</b></span>}
        <strong>{mfo ? 'Банки и МФО' : amountBad ? 'Банки' : `От ${num(from)} ₽/мес`}</strong>
      </div>
      <button className="offer-go" disabled={bad} onClick={next}>Узнать предложения<Icon n="arrow-right.svg" /></button>
    </div>
  )
  const leave = <Button kind="ghost" onClick={() => go('exit', { arg: 'partner' })}>Назад на сайт партнёра</Button>
  if (desk) return (
    <div className={`page calc ${isCash ? 'cash' : ''}`}>
      <Header />
      <main className="content">
        <div className="calc-box">{amountField}<TermSegments bad={bad} /></div>
        {packList}
        <div className="calc-end">{offerCard}<Legal />{leave}</div>
      </main>
    </div>
  )
  return (
    <div className={`page calc ${isCash ? 'cash' : ''}`}>
      <Header />
      <main className="content">
        {amountField}
        <section className="card term">
          <h2>Период</h2>
          <TermPicker term={state.term} onPick={(t) => patch({ term: t, customTerm: '' })} />
          <div className="term-own">
            <Field label="Свой срок" value={state.customTerm} mode="numeric" mask={(v) => v.replace(/\D/g, '').slice(0, 2)} error={bad ? 'От 4 до 36 месяцев' : ''}
              onChange={(v) => { const n = Number(v); patch(n >= 4 && n <= 36 ? { customTerm: v, term: n } : { customTerm: v }) }} />
          </div>
        </section>
        {packList}
        {leave}
      </main>
      <footer className="offer-foot">
        {offerCard}
        <Legal />
      </footer>
    </div>
  )
}
const Header = () => {
  const f = useFlow()
  return <header className="top"><span className="top-side" /><button className="logo" onClick={f.toSetup} aria-label="Ванта, к выбору сценария"><img src={asset('logo.svg')} alt="" width="96.19" height="12" /></button><span className="top-side" /></header>
}

function Services() {
  const { back } = useFlow()
  const [open, setOpen] = useState<Pack | null>(null)
  return (
    <Page back wide>
      <div className="services-head"><h1>Дополнительные услуги</h1><p>Стоимость пакета за месяц</p></div>
      {packs.map((p) => (
        <section className="service" key={p.id}>
          <div><h2>{p.name}</h2><span>от {num(p.price)} ₽</span></div>
          <ul>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
          <button onClick={() => setOpen(p)}>Подробнее о пакете</button>
        </section>
      ))}
      <div className="service none"><div><h2>Без пакета</h2><span>0 ₽</span></div></div>
      {open && (
        <Sheet onClose={() => setOpen(null)} label={open.name}
          head={<div className="pack-head"><div><h2>{open.name}</h2><small>Подробнее о пакете</small></div><div><b>от {num(open.price)} ₽</b><small>за месяц*</small></div></div>}
          actions={<Button onClick={() => { setOpen(null); back() }}>Понятно</Button>}>
          {open.items.map((i) => <div className="pack-info" key={i}><h3>{i}</h3><small>Описание</small><p>{serviceText}</p><small>Поставщик</small><p>ПАО Сбербанк</p></div>)}
          <p className="note">*расчет цены предварительный и цена может меняться после принятия решения банком</p>
        </Sheet>
      )}
    </Page>
  )
}

// ═══ Registration ═══════════════════════════════════════════════════════════
function Register() {
  const { state, patch, go, consentOk } = useFlow()
  const [tried, setTried] = useState(false)
  const pe = phoneError(state.phone), be = birthError(state.birth)
  return (
    <Page back actions={<Button onClick={() => (pe || be || !consentOk ? setTried(true) : go('sms'))}>Подтвердить</Button>}>
      <Card main className="center">
        <Progress step={1} />
        <Heading title={<>Введите <br />ваши данные</>} text="Введите номер телефона и дату рождения, по ним мы авторизуем вас быстро" />
        <div className="fields">
          <Field label="Номер телефона" value={state.phone} onChange={(v) => patch({ phone: v })} mask={maskPhone} mode="tel" demo="+7 (905) 334-54-54" error={tried ? pe : ''} />
          <Field label="Дата рождения" value={state.birth} onChange={(v) => patch({ birth: v })} mask={maskDate} mode="numeric" demo="05.05.2005" error={tried ? be : ''} />
        </div>
        <Consent bad={tried} />
      </Card>
    </Page>
  )
}

function CodeStep({ title, text, progress, onDone }: { title: ReactNode; text: string; progress?: boolean; onDone: () => void }) {
  const { desk } = useFlow()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const resend = useResend()
  useEffect(() => {
    if (!busy) return
    const t = setTimeout(() => { if (code === '0000') { setBusy(false); setError('Неверный код. Запросите код повторно или проверьте ваш номер') } else onDone() }, 1100)
    return () => clearTimeout(t)
  }, [busy])
  return (
    <Page back={!desk || progress} actions={<>
      <Button kind="secondary" dim={code.length < 4} disabled={resend.left > 0} onClick={() => { resend.restart(); setCode(''); setError('') }}>{resend.label}</Button>
      {code.length === 4 && <Button loading={busy} onClick={() => setBusy(true)}>Подтвердить</Button>}
    </>}>
      <Card main className="center">
        {progress && <Progress step={2} />}
        <Heading title={title} text={text} />
        <CodeInput value={code} onChange={(v) => { if (!busy) { setCode(v); setError('') } }} error={error} />
      </Card>
    </Page>
  )
}
function Sms() {
  const { state, scenario, go } = useFlow()
  return <CodeStep progress title={<>Введите <br />код из СМС</>} text={`Мы отправили его на ${state.phone.replace(/ /g, '\u00a0').replace(/-/g, '\u2011')}`} onDone={() => go(scenario.client === 'new' ? 'identity' : 'phoneOk')} />
}

// ═══ Waiting screens ════════════════════════════════════════════════════════
function Waiting({ title, text, note, ms, to }: { title: string; text: ReactNode; note?: string; ms: number; to: () => void }) {
  useAfter(ms, to)
  return <Page><Card main className="center wait"><Heading title={title} text={text} /><Loader />{note && <p className="wait-note">{note}</p>}</Card></Page>
}
/** Returning client: no identification and no questionnaire, straight to the offers. */
const PhoneOk = () => { const { go } = useFlow(); return <Waiting title="Номер подтверждён" text="Пожалуйста, не закрывайте страницу пока мы готовим следующий шаг" ms={2600} to={() => go('offers', { replace: true })} /> }
const Delayed = () => {
  const { go, scenario, state, patch } = useFlow()
  return <Waiting title="Ещё чуть-чуть..." text={<>Немного задерживаемся<br />Пожалуйста, не закрывайте страницу</>} ms={2600} to={() => {
    const fail = scenario.outcome === 'idError' && !state.idFailed
    if (fail) patch({ idFailed: true })
    go(fail ? 'idError' : 'verified', { replace: true })
  }} />
}
const EbsLoading = () => { const { go, arg } = useFlow(); return <Waiting title="Переход к сервису ЕБС" text="для подтверждения личности" ms={2200} to={() => go('demoService', { replace: true, arg })} /> }
const Checking = () => { const { go, arg } = useFlow(); return <Waiting title="Сверяем данные" text="Пожалуйста, не закрывайте страницу" ms={2600} to={() => go(arg === 'ebs-sign' ? 'signCode' : 'verified', { replace: true })} /> }
const Signing = () => { const { go } = useFlow(); return <Waiting title="Подписываем договор" text="Пожалуйста, не закрывайте страницу пока идет проверка договора" note="Обычно это занимает не более 2 минут" ms={3000} to={() => go('result', { replace: true })} /> }

/** 01:40 → 00:40 from the mockups, sped up. */
function Fetching() {
  const { go } = useFlow()
  const [left, setLeft] = useState(100)
  useEffect(() => {
    if (left <= 40) { const t = setTimeout(() => go('delayed', { replace: true }), 500); return () => clearTimeout(t) }
    const t = setTimeout(() => setLeft(left - 1), left === 100 ? 700 : 45); return () => clearTimeout(t)
  }, [left])
  const m = Math.floor(left / 60)
  return <Page><Card main className="center wait timer-card"><Heading title="Получаем данные" text="Обычно это занимает не больше двух минут, пожалуйста, не закрывайте страницу" />
    <div className="timer"><span className={m ? '' : 'off'}>0{m}</span>:<span>{String(left % 60).padStart(2, '0')}</span></div></Card></Page>
}

// ═══ Identification ═════════════════════════════════════════════════════════
type Method = 'gu' | 'alfa' | 'ebs'
const methods: Record<Method, { icon: string; name: string; note?: string; steps: string[]; title: string }> = {
  gu: { icon: 'gu.png', name: 'Госуслуги', title: 'Госуслуги', steps: ['Войдите в свой аккаунт Госуслуг', 'Предоставьте доступ Ванта к своим персональным данным', 'Дождитесь возвращения на сайт Ванта и продолжайте оформление кредита'] },
  alfa: { icon: 'alfaid.png', name: 'Alfa ID', note: 'Для клиентов банка', title: 'Alfa ID', steps: ['Войдите в свой аккаунт Альфа Банка', 'Предоставьте доступ Ванта к своим персональным данным', 'Дождитесь возвращения на сайт Ванта и продолжайте оформление кредита'] },
  ebs: { icon: 'ebs.svg', name: 'Единая биометрическая система', note: 'Необходима регистрация', title: 'ЕБС', steps: ['Нажмите «Продолжить», и откроется сервис ЕБС', 'Подтвердите личность по биометрии', 'Дождитесь возвращения на сайт Ванта и продолжите оформление'] },
}
const benefits = [
  ['cbr.png', 'Всё надёжно', <>Ванта внесён в <span>реестр Центрального Банка России</span></>],
  ['shield.png', 'Безопасно', 'Защищаем данные на каждом этапе оформления финансовых продуктов'],
  ['doc.png', 'Прозрачно', 'Без навязанных платных сервисов и услуг'],
] as const

function Identity() {
  const { go, scenario, consentOk, desk } = useFlow()
  const [m, setM] = useState<Method>('gu')
  const [more, setMore] = useState(scenario.ebsId)
  const alt = m !== 'gu' // an alternative is chosen: the list stays open so that the choice is always visible
  const [info, setInfo] = useState<Method | null>(null)
  const [tried, setTried] = useState(false)
  const next = (x: Method) => { if (!consentOk) return setTried(true); x === 'ebs' ? go('ebsLoading', { arg: 'ebs-id' }) : go('demoService', { arg: x }) }
  const row = (x: Method) => (
    <div className={`method ${m === x ? 'on' : ''}`} key={x}>
      <button role="radio" aria-checked={m === x} onClick={() => setM(x)}><img className={x === 'alfa' ? '' : 'edge'} src={asset(methods[x].icon)} alt="" /><span>{methods[x].name}{methods[x].note && <small>{methods[x].note}</small>}</span></button>
      <button className="method-info" onClick={() => { setM(x); setInfo(x) }} aria-label={`Как пройти идентификацию: ${methods[x].name}`}><Icon n="info20.svg" s={16} /></button>
    </div>
  )
  return (
    <Page actions={<><Consent bad={tried} /><Button onClick={() => next(m)}>Далее</Button></>}>
      <Card className="methods-card">
        <Heading title="Выберите способ подтверждения личности" text="Экономия времени — никаких личных походов в банк и курьеров — всё онлайн" />
        <div className="methods" role="radiogroup" aria-label="Способ подтверждения">
          {row('gu')}
          <button className={`more ${alt ? 'picked' : ''}`} aria-expanded={more} aria-disabled={alt} onClick={() => { if (!alt) setMore(!more) }}>Другие способы подтверждения<i /><Icon n={more ? 'chev-up.svg' : 'chev-down.svg'} /></button>
          {more && row('alfa')}
          {more && scenario.ebsId && row('ebs')}
        </div>
      </Card>
      <section className="card benefits">{benefits.map(([i, t, d]) => <div className="benefit" key={t}><img src={asset(i)} alt="" /><p><b>{t}</b>{desk && t === 'Безопасно' ? 'Данные только для финансовых операций' : d}</p></div>)}<CardActions /></section>
      {info && (
        <Sheet onClose={() => setInfo(null)} label="Как пройти идентификацию"
          actions={<Button onClick={() => { const x = info; setInfo(null); next(x) }}>Продолжить</Button>}>
          <div className="how">
            <img className={info === 'alfa' ? '' : 'edge'} src={asset(methods[info].icon)} alt="" />
            <h2>Как пройти идентификацию <br />через {methods[info].title}?</h2>
            {desk && info === 'alfa' && <p className="blue">Для подтверждения личности через приложение Альфа-банка, обновите его до актуальной версии</p>}
            {info === 'ebs' && <p className="blue">Требуется регистрация в ЕБС</p>}
            <ol>{methods[info].steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
        </Sheet>
      )}
    </Page>
  )
}

/** Stands in for third-party pages (Госуслуги, Alfa ID, ЕБС). Deliberately does not imitate them. */
function DemoService() {
  const { go, arg } = useFlow()
  const ebs = arg?.startsWith('ebs')
  const name = ebs ? 'ЕБС' : arg === 'alfa' ? 'Alfa ID' : 'Госуслуги'
  return (
    <Page back actions={<Button onClick={() => (ebs ? go('checking', { replace: true, arg }) : go('fetching', { replace: true }))}>Продолжить</Button>}>
      <Card main className="center demo"><em>Демо-шаг</em>
        <Heading title={`Здесь откроется ${ebs ? 'сервис\u00a0ЕБС' : name}`} text={ebs ? 'Клиент подтверждает личность по биометрии и возвращается в Ванту. В прототипе этот шаг пропущен.' : 'Клиент входит в свой аккаунт, разрешает доступ к данным и возвращается в Ванту. В прототипе этот шаг пропущен.'} />
      </Card>
    </Page>
  )
}

const Verified = () => { const { go } = useFlow(); return <Page actions={<Button onClick={() => go('profile')}>Продолжить</Button>}><Card main className="center status"><img src={asset('ok.png')} alt="" /><Heading title="Аккаунт подтверждён" text="Осталось проверить анкету" /></Card></Page> }
const IdError = () => {
  const { go } = useFlow()
  return <Page actions={<Button onClick={() => go('demoService', { replace: true, arg: 'gu' })}>Перейти в Госуслуги</Button>}><Card main className="center status"><img src={asset('warn.png')} alt="" />
    <div className="heading"><h1>Не удалось вас идентифицировать</h1><div className="reasons">Возможные причины:<ul>
      <li>Вы не выдали запрошенные разрешения, необходимо вернуться на Госуслуги и разрешить доступ,</li><li>Ваша учетная запись на Госуслугах не подтверждена, необходимо подтвердить учетную запись на Госуслугах,</li>
      <li>В вашей учетной записи отсутствуют ФИО, ИНН или паспортные данные, их необходимо заполнить на Госуслугах,</li><li>Произошла другая ошибка, необходимо попробовать пройти идентификацию еще раз.</li></ul></div></div></Card></Page>
}

// ═══ Questionnaire ══════════════════════════════════════════════════════════
function Profile() {
  const { state, patch, go, desk } = useFlow()
  const [tried, setTried] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const fields = profileFields.filter((f) => state.profile.job !== 'Пенсионер' || !workFields.includes(f.id))
  const err = (id: string, kind?: string) => { const v = state.profile[id] ?? ''; return kind === 'phone' ? phoneError(v) : v.trim() ? '' : 'Обязательное поле' }
  const submit = () => {
    if (fields.every((f) => !err(f.id, f.kind))) return go('offers')
    setTried(true)
    setTimeout(() => box.current?.querySelector('.bad')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
  }
  return (
    <Page actions={<><Button onClick={submit}>Все верно</Button><Button kind="ghost" onClick={() => { const i = box.current?.querySelector('input'); i?.scrollIntoView({ block: 'center', behavior: 'smooth' }); i?.focus({ preventScroll: true }) }}>Нет, есть ошибки</Button></>}>
      <Card main className="center profile">
        <div className="who"><h1>Иванов Иван Иванович{!desk && ','}</h1><p>Паспорт 1234 123456 от 01.01.2012</p></div>
        <p className="blue two"><b>Нам нужно еще немного данных</b>чтобы вы могли получить лучшие условия от банка</p>
        <div className="fields" ref={box}>
          {fields.map((f) => <Field key={f.id} label={f.label} value={state.profile[f.id] ?? ''} demo={f.demo} clear options={f.kind === 'select' ? jobs : undefined}
            mask={f.kind === 'phone' ? maskPhone : f.kind === 'money' ? maskMoney : undefined} mode={f.kind === 'phone' ? 'tel' : f.kind === 'money' ? 'numeric' : undefined}
            error={tried ? err(f.id, f.kind) : ''} onChange={(v) => patch({ profile: { ...state.profile, [f.id]: v } })} />)}
        </div>
      </Card>
    </Page>
  )
}

// ═══ Offers ═════════════════════════════════════════════════════════════════
const Rows = ({ rows }: { rows: [string, string][] }) => <dl className="rows">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

function Offers() {
  const { scenario, state, patch, go, arg, desk } = useFlow()
  const { isCash, amount, pay } = useLoan()
  const none = scenario.outcome === 'noOffers'
  const [ready, setReady] = useState(arg === 'ready' ? 3 : 0)
  const [bank, setBank] = useState<Bank | null>(null)
  const [mfo, setMfo] = useState<Mfo | null>(null)
  useEffect(() => { if (ready >= 3) return; const t = setTimeout(() => setReady(ready + 1), ready ? 1100 : 1500); return () => clearTimeout(t) }, [ready])
  const pick = (b: Bank) => { patch({ bank: b.id }); go('offer') }
  const done = ready >= 3
  const { mfo: withMfo } = scenario
  const total = banks.length + (withMfo ? mfos.length : 0)
  return (
    <Page loose actions={<Button kind="ghost" onClick={() => go('exit', { arg: 'partner' })}>Назад на сайт партнёра</Button>}>
      {none && done
        ? <Card className="center status fade"><img src={asset('warn.png')} alt="" /><Heading title="Мы не смогли подобрать для Вас подходящее предложение" text={withMfo ? 'Рекомендуем ознакомиться с предложениями наших партнёров' : undefined} /></Card>
        : <section className="offers"><h2 aria-live="polite">{done ? `${total} ${plural(total, 'предложение', 'предложения', 'предложений')}` : 'Ждём предложения'}</h2>
          {banks.map((b, i) => (none || i >= ready
            ? <div className="card offer skeleton" key={b.id} aria-hidden="true"><div><i className="sk-logo" /><i className="sk-name" /><i className="sk-dot" /></div><div><i className="sk-sum" /><i className="sk-btn" /></div></div>
            : <div className="card offer bank fade" key={b.id} onClick={desk ? () => pick(b) : undefined}>
              <div><Lender id={b.id} size={40} /><h3>{b.name}</h3><button className="icon-btn" onClick={(e) => { e.stopPropagation(); setBank(b) }} aria-label={`Подробнее: ${b.name}`}><Icon n="info.svg" /></button></div>
              <div><p>{num(pay(b))} <span>₽/мес</span></p>{desk ? <button className="icon-btn go" aria-label={`Выбрать: ${b.name}`}><Icon n="chev-down.svg" /></button> : <button className="mini" onClick={() => pick(b)}>Выбрать</button>}</div>
            </div>))}
        </section>}
      {withMfo && <section className="offers"><h2>Что ещё можно оформить<small>Займы МФО — оформление на сайте партнёра</small></h2>
        {mfos.map((x) => (
          <div className="card offer" key={x.id}>
            <div><Lender id={x.id} size={desk ? 40 : 48} /><h3>{x.name}</h3><button className="icon-btn" onClick={() => setMfo(x)} aria-label={`Подробнее: ${x.name}`}><Icon n="info.svg" /></button></div>
            <div><p><span>до</span> {mfoMax(x)}</p><button className="mini" onClick={() => setMfo(x)}>Перейти<Icon n="arrow-ur.svg" s={20} /></button></div>
          </div>))}
      </section>}
      {bank && <Sheet hug onClose={() => setBank(null)} label={bank.short} actions={<Button onClick={() => pick(bank)}>Продолжить</Button>}><div className="lender-head"><Lender id={bank.id} size={48} /><h2>{bank.short}</h2></div>
        <Rows rows={[['Платеж', `${num(pay(bank))} ₽/мес`], ['Сумма', `${num(amount)} ₽`], ...(isCash ? [] : [['Взнос', `${num(order.down)} ₽`] as [string, string]]), ['Срок', `${state.term} мес`], ['Ставка', bank.rate]]} /></Sheet>}
      {mfo && <Sheet hug onClose={() => setMfo(null)} label={mfo.name} actions={<>
        <Button icon="arrow-ur.svg" onClick={() => go('exit', { arg: mfo.name })}>Перейти на сайт партнёра</Button>
        <p className="mfo-legal">{mfo.legal.map((l) => <span key={l}>{l}</span>)}</p></>}><div className="lender-head"><Lender id={mfo.id} size={48} /><h2>{mfo.title ?? mfo.name}</h2></div>
        <Rows rows={[['Сумма', mfo.sum], ['Срок', mfo.term], ['Ставка', mfo.rate]]} />
        <p className="mfo-text">Займ оформляется на сайте партнёра. Решение{' '}<span className="nb">и условия — от МФО</span></p></Sheet>}
    </Page>
  )
}

function OfferCard() {
  const { state, scenario } = useFlow()
  const [open, setOpen] = useState(false)
  const b = banks.find((x) => x.id === state.bank)!
  const loan = useLoan()
  const pay = num(loan.pay(b)), rest = state.term - 1
  const pack = packs.find((p) => p.id === state.pack)
  const items = scenario.services ? pack?.items ?? ['Без услуг'] : ['Страхование жизни']
  const price = scenario.services ? pack?.price ?? 0 : 500
  return (
    <Card main className="center offer-view">
      <h1>Предложение<br />от {b.name.replace('Банк', 'Банка')}</h1>
      <dl className="terms">
        <div><dt>Банк</dt><dd>{b.short}<Lender id={b.id} size={16} /></dd></div>
        <div><dt>Сумма</dt><dd>{num(loan.amount)} ₽</dd></div>
        <div><dt>Срок</dt><dd>{months(state.term)}</dd></div>
        <div><dt>Платёж</dt><dd>{pay} ₽/мес</dd></div>
        <div><dt><button aria-expanded={open} onClick={() => setOpen(!open)}>Доп. услуги<img className={open ? 'up' : ''} src={asset('chev-down.svg')} alt="" width="20" height="20" /></button></dt><dd>{num(price)} ₽/мес</dd></div>
        {open && <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>}
      </dl>
      <div className="plan"><p>График платежей:</p><div><div><i /><span>{order.downDate}</span><b>{loan.isCash ? pay : num(order.down)} ₽</b></div><div><i /><span>{rest} {plural(rest, 'платёж', 'платежа', 'платежей')}</span><span>по {pay} ₽</span></div></div></div>
    </Card>
  )
}
function Offer() {
  const { go } = useFlow()
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (!busy) return; const t = setTimeout(() => go('sign', { replace: true }), 900); return () => clearTimeout(t) }, [busy])
  return <Page close actions={<Button loading={busy} onClick={() => setBusy(true)}>Выбрать</Button>}><OfferCard /></Page>
}
function Sign() {
  const { go, scenario } = useFlow()
  return <Page close actions={<><Button kind="secondary" icon="download.svg" onClick={() => go('agreement')}>Кредитный договор</Button><Button onClick={() => go(scenario.ebsSign ? 'ebsSign' : 'signCode')}>Подписать договор</Button></>}><OfferCard /></Page>
}
function Agreement() {
  const { state } = useFlow()
  const b = banks.find((x) => x.id === state.bank)!
  return <Page title="Кредитный договор" close bare>{b.id === 'raif'
    ? <img className="doc" src={asset('agreement.jpg')} alt="Преддоговорное информирование о предоставлении потребительского кредита, Райффайзенбанк" />
    : <div className="doc-blank"><div><Lender id={b.id} size={24} /><h2>Образец договора, {b.name}</h2>{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ width: `${[100, 94, 98, 62][i % 4]}%` }} />)}</div></div>}</Page>
}
function EbsSign() {
  const { go } = useFlow()
  return <Page back actions={<Button onClick={() => go('ebsLoading', { arg: 'ebs-sign' })}>Подтвердить личность</Button>}><Card main className="center status ebs-sign"><img className="edge" src={asset('ebs.svg')} alt="" /><Heading title="Подтвердите личность" text="Чтобы продолжить оформление, пройдите проверку через Единую биометрическую систему" /></Card></Page>
}
function SignCode() {
  const { state, go } = useFlow()
  const b = banks.find((x) => x.id === state.bank)!
  return <CodeStep title={<>Получение кредита <br />от {b.name.replace('Банк', 'Банка')}</>} text={`Мы отправили СМС с кодом для подписания кредитного договора на ${state.phone.replace(/ /g, '\u00a0').replace(/-/g, '\u2011')}`} onDone={() => go('signing')} />
}

// ═══ Results ════════════════════════════════════════════════════════════════
function Result() {
  const { scenario, state, go, desk } = useFlow()
  const b = banks.find((x) => x.id === state.bank)!
  const loan = useLoan()
  const kind = scenario.outcome === 'declined' || scenario.outcome === 'cooling' ? scenario.outcome : 'approved'
  const sum = <div className="res-sum"><p>Кредит на {desk && loan.isCash ? `${num(loan.amount)} ₽ на ` : ''}{months(state.term)}</p><strong>{num(loan.pay(b))} <span>₽/мес</span></strong>{kind === 'declined' && <p>К сожалению, банк пока не может оформить этот кредит для вас</p>}</div>
  const exit = (arg: string) => () => go('exit', { arg })
  return (
    <Page wide actions={<><Button onClick={exit('cabinet')}>В личный кабинет</Button><Button kind="ghost" onClick={exit('partner')}>Назад на сайт партнёра</Button></>}>
      <div className="result">
        <img src={asset({ approved: 'ok.png', declined: 'declined.png', cooling: 'clock.png' }[kind])} alt="" />
        <h1>{{ approved: <>Кредит успешно <br />оформлен</>, declined: 'Кредит не оформлен', cooling: 'Договор подписан' }[kind]}</h1>
        {kind === 'cooling' ? <><p className="res-wait">Ждем подтверждения от банка</p><div className="res-cool"><p>До конца периода охлаждения договора осталось:</p><strong>04 ч 44 м</strong></div></> : sum}
        {kind !== 'declined' && loan.isCash && <div className="res-cart res-bank"><span><Lender id={b.id} size={36} />{b.name}</span><span>+{num(loan.amount)} ₽</span></div>}
        {kind !== 'declined' && !loan.isCash && <div className="res-cart"><Cart /><p>Вы можете узнать информацию о вашем заказе в личном кабинете или вернуться на сайт магазина</p></div>}
        <div className="res-partner">
          <p className="res-lead">{kind === 'declined' ? 'Такое случается, если кредитный рейтинг низкий. Однако, его можно улучшить' : 'Поздравляем с покупкой! Можете узнать, как покупка повлияла на ваш кредитный рейтинг'}</p>
          <Button kind="secondary" onClick={exit('rating')}>{kind === 'declined' ? 'Почему так произошло?*' : 'Подробнее о рейтинге*'}</Button>
          <p>Через 10 секунд мы перенаправим вас<br />на <button className="link" onClick={exit('partner')}>сайт партнера</button> — это произойдет автоматически</p>
          <p className="res-foot">*Вы перейдете на сервис партнера. Сервис реализован ООО "Космовизаком" ИНН 1659197569</p>
        </div>
      </div>
    </Page>
  )
}

/** Every way out of the widget ends here instead of opening a real site. */
function Exit() {
  const { arg = '', back, toSetup } = useFlow()
  const title = { partner: 'Здесь откроется сайт партнёра', cabinet: 'Здесь откроется личный кабинет', rating: 'Здесь откроется сервис о кредитном рейтинге' }[arg] ?? `Здесь откроется сайт ${arg}`
  return <Page back actions={<><Button onClick={toSetup}>{embedded ? 'Начать сначала' : 'Выбрать другой сценарий'}</Button><Button kind="ghost" onClick={back}>Вернуться в виджет</Button></>}><Card main className="center demo"><em>Демо-шаг</em><Heading title={title} text="Клиент выходит из виджета. В прототипе переход отключён." /></Card></Page>
}

export const screens: Record<ScreenName, ComponentType> = {
  setup: Setup, calc: Calc, services: Services, register: Register, sms: Sms, phoneOk: PhoneOk, identity: Identity, demoService: DemoService,
  fetching: Fetching, delayed: Delayed, verified: Verified, idError: IdError, profile: Profile, offers: Offers, offer: Offer, sign: Sign,
  agreement: Agreement, ebsSign: EbsSign, ebsLoading: EbsLoading, checking: Checking, signCode: SignCode, signing: Signing, result: Result, exit: Exit,
}

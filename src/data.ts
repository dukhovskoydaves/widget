// ─── Scenario (setup screen) ────────────────────────────────────────────────
export type Client = 'new' | 'returning'
export type Outcome = 'approved' | 'cooling' | 'declined' | 'noOffers' | 'idError'
export type Product = 'goods' | 'cash'
export type Device = 'mobile' | 'desktop'
export type Scenario = { device: Device; product: Product; client: Client; outcome: Outcome; mfo: boolean; services: boolean; ebsId: boolean; ebsSign: boolean }
export const defaultScenario: Scenario = { device: 'mobile', product: 'goods', client: 'new', outcome: 'approved', mfo: true, services: false, ebsId: false, ebsSign: false }

export const outcomes: { id: Outcome; title: string; newOnly?: boolean }[] = [
  { id: 'approved', title: 'Кредит оформлен' },
  { id: 'cooling', title: 'Период охлаждения' },
  { id: 'declined', title: 'Банк отказал после подписания' },
  { id: 'noOffers', title: 'Нет предложений от банков' },
  { id: 'idError', title: 'Не удалось идентифицировать', newOnly: true },
]

// ─── Order ──────────────────────────────────────────────────────────────────
export const order = { store: 'Золотое яблоко', total: 61333, down: 10000, downDate: '12 декабря' }
export const goods = [
  { name: 'PAYOT rituel douceur roll-on', price: 932, qty: 1 },
  { name: 'SHU double agent', price: 662, qty: 1 },
  { name: 'DORCO pace 6', price: 2400, qty: 5 },
  // Not in the mockup: added so that the list scrolls and adds up to 10 items and 61 333 ₽.
  { name: 'DYSON Supersonic Origin', price: 39990, qty: 1 },
  { name: 'ESTÉE LAUDER Advanced Night Repair', price: 10350, qty: 1 },
  { name: 'JO MALONE Wood Sage & Sea Salt', price: 6999, qty: 1 },
]
// ─── Cash loan ──────────────────────────────────────────────────────────────
export const cash = { min: 10000, max: 1000000, start: 100000, quick: [10000, 30000, 50000, 100000, 150000, 200000, 300000, 400000, 500000, 750000, 1000000] }
export const terms = [4, 6, 9, 12, 18, 24, 36]

// ─── Banks. `pay` is the monthly payment for 12 months, as in the mockups ────
export type Bank = { id: string; name: string; short: string; pay: number; rate: string }
export const banks: Bank[] = [
  { id: 'alfa', name: 'Альфа Банк', short: 'Альфа Банк', pay: 5724, rate: '34,26%' }, // rate: placeholder
  { id: 'raif', name: 'Райффайзен Банк', short: 'Райффайзен', pay: 5724, rate: '34,26%' },
  { id: 'mts', name: 'МТС Банк', short: 'МТС Банк', pay: 6724, rate: '39,9%' }, // rate: placeholder
]

const annuity = (n: number, rate = 34.26) => { const r = rate / 1200; return r / (1 - Math.pow(1 + r, -n)) }
/** Scales the 12-month payment from the mockups to another term. */
export const payment = (bank: Bank, term: number) => Math.round((bank.pay * annuity(term)) / annuity(12))
/** Cash loan: an ordinary annuity on the chosen amount at the bank's own rate. */
export const cashPayment = (bank: Bank, term: number, amount: number) => Math.round(amount * annuity(term, parseFloat(bank.rate.replace(',', '.'))))

// ─── МФО ────────────────────────────────────────────────────────────────────
export type Mfo = { id: string; name: string; title?: string; sum: string; term: string; rate: string; legal: string[] }
export const mfos: Mfo[] = [
  { id: 'mig', name: 'Миг Кредит', title: 'МигКредит', sum: '3 000 – 100 000 ₽', term: '5 дней – 40 недель', rate: 'от 0% в день', legal: ['ООО МФК «МигКредит»', 'ОГРН 1107746671207', 'Рег. № 2110177000037 в госреестре МФО'] },
  { id: 'srochno', name: 'Срочно деньги', sum: '2 000 – 100 000 ₽', term: '1 – 180 дней', rate: '0,8% в день', legal: ['ООО МКК «Срочноденьги»', 'ОГРН 1105260001857', 'Рег. № 2110552000304 в госреестре МФО'] },
  { id: 'celevye', name: 'Целевые финансы', sum: '5 000 – 100 000 ₽', term: '7 дней – 24 недели', rate: 'от 0,5% в день', legal: ['ООО МКК «Алистар»', 'ОГРН 1247700596659', 'Рег. № 24-030-45-010104 в госреестре МФО'] },
  { id: 'turbo', name: 'Турбозайм', sum: '3 000 – 100 000 ₽', term: '7 – 168 дней', rate: '0 – 0,8% в день', legal: ['ООО МКК «Турбозайм»', 'ОГРН 1137746702367', 'Рег. № 651303045003951 в госреестре МФО'] },
  { id: 'fin5', name: 'Fin5', sum: '3 000 – 30 000 ₽', term: '7 – 30 дней', rate: '0,8% в день', legal: ['ООО МКК «Старлинк»', 'ОГРН 1256300018919', 'Рег. № 2503336010195 в госреестре МФО'] },
  { id: 'ocm', name: 'OneClickMoney', sum: '500 – 200 000 ₽', term: '15 – 735 дней', rate: '0,21 – 0,8% в день', legal: ['АО «МКК УФ»', 'ОГРН 1236100023433', 'Рег. № 001503760007126 в госреестре МФО'] },
  { id: 'dengi', name: 'Деньги сразу', sum: '500 – 100 000 ₽', term: '1 – 395 дней', rate: '0,21 – 0,8% в день', legal: ['ООО «МКК НФ»', 'ОГРН 1166196099057', 'Рег. № 1603760008057 в госреестре МФО'] },
  { id: 'moneyman', name: 'Moneyman', sum: '3 000 – 100 000 ₽', term: '5 дней – 6 месяцев', rate: '0 – 0,8% в день', legal: ['ООО МФК «Мани Мен»', 'ОГРН 1117746442670', 'Рег. № 2110177000478 в госреестре МФО'] },
]

/** «до …» on the offer card: the upper limit from the terms. */
export const mfoMax = (m: Mfo) => m.sum.split('–')[1].trim()

// ─── Optional service packages ──────────────────────────────────────────────
export type Pack = { id: string; name: string; price: number; items: string[] }
export const packs: Pack[] = [
  { id: 'popular', name: 'Популярный', price: 1200, items: ['Страхование жизни'] },
  { id: 'optimum', name: 'Оптимум', price: 2400, items: ['Сервис-пакет 1', 'Сервис-пакет 2'] },
  { id: 'all', name: 'Всё включено', price: 4800, items: ['Сервис-пакет «Финансовая защита Оптима»', 'Защита здоровья. Взрослые (Программа 4)', 'ПО для ЭВМ «Система рассылок СМС уведомлений»'] },
]
// Text from the mockup; the same for every service until real copy exists.
export const serviceText = 'В случае возникновения трудных жизненных ситуаций, связанных со здоровьем, страховая компания окажет финансовую поддержку при погашении кредита. Более подробную информацию вы сможете найти в кредитном договоре.'

// ─── Consents ───────────────────────────────────────────────────────────────
export const consentGroups: { title: string; optional?: boolean; items: (string | { t: string; link?: 1 })[][] }[] = [
  { title: 'Пункты обязательные для авторизации', items: [
    ['С присоединением к ', { t: 'Правилам Финансовой платформы Ванта', link: 1 }],
    ['Даю ', { t: 'согласие', link: 1 }, ' на ', { t: 'обработку своих персональных данных', link: 1 }, ' в том числе биометрических'],
    ['Даю согласие на ', { t: 'использование простой электронной подписи', link: 1 }],
  ] },
  { title: 'Пункты обязательные для получения кредитного предложения', items: [
    ['Даю согласие Финансовым организациям и Партнерам на получение и обработку моих персональных данных'],
    ['Даю согласие Финансовым организациям на запрос моей кредитной истории'],
    ['Даю согласие Финансовым организациям на запрос сведений в СФР'],
  ] },
  { title: 'Дополнительные согласия', optional: true, items: [
    ['Даю согласие на получение моих персональных данных от Партнеров и Финансовых организаций'],
    ['Даю согласие на получение информационных сообщений и информации о маркетинговых мероприятиях'],
  ] },
  { title: 'Опрос', optional: true, items: [
    ['Подтверждаю, что действую в собственных интересах и к собственной выгоде, не под контролем третьих лиц, являюсь в отношении себя бенефициарным владельцем'],
    ['Подтверждаю, что не являюсь российским, иностранным публичным должностным лицом или должностным лицом публичной международной организации, а также его супругом или родственником и не имею близких деловых отношений с ним'],
    ['Подтверждаю что не являюсь налоговым резидентом США (место рождения не США, не являюсь гражданином и не проживаю в США)'],
    ['Подтверждаю, что не являюсь налоговым резидентом иного (кроме США) иностранного государства'],
  ] },
]
export const consentCount = consentGroups.reduce((n, g) => n + g.items.length, 0)

// ─── Questionnaire. `demo` fills in when an empty field is tapped ────────────
export type FieldDef = { id: string; label: string; demo: string; kind?: 'phone' | 'money' | 'select' }
export const profileFields: FieldDef[] = [
  { id: 'contactPhone', label: 'Номер телефона контактного лица', demo: '+7 (905) 334-54-54', kind: 'phone' },
  { id: 'regAddress', label: 'Адрес регистрации', demo: 'Россия, г. Магнитогорск, Солнечная ул., д. 5' },
  { id: 'liveAddress', label: 'Фактический адрес проживания', demo: 'Россия, г. Южно-Сахалинск, Комсомольская ул., д. 12' },
  { id: 'job', label: 'Тип занятости', demo: 'Сотрудник организации', kind: 'select' },
  { id: 'employer', label: 'Место работы', demo: 'ОАО "Виртус"' },
  { id: 'income', label: 'Среднемесячный доход', demo: '213 500 ₽', kind: 'money' },
  { id: 'workAddress', label: 'Адрес организации', demo: 'Россия, г. Артем, Озерная ул., д. 3' },
  { id: 'workPhone', label: 'Рабочий телефон', demo: '+7 (999) 777-22-44', kind: 'phone' },
]
export const jobs = ['Сотрудник организации', 'Пенсионер']
/** Workplace questions are hidden for a pensioner. */
export const workFields = ['employer', 'workAddress', 'workPhone']

// ─── Formatting ─────────────────────────────────────────────────────────────
export const num = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')
export const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 100, b = n % 10
  return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many
}
export const months = (n: number) => `${n} ${plural(n, 'месяц', 'месяца', 'месяцев')}`
export const maskPhone = (raw: string) => {
  let d = raw.replace(/\D/g, '')
  if (!d) return ''
  if (d[0] === '7' || d[0] === '8') d = d.slice(1)
  d = d.slice(0, 10)
  let s = '+7'
  if (d.length) s += ` (${d.slice(0, 3)}`
  if (d.length > 3) s += `) ${d.slice(3, 6)}`
  if (d.length > 6) s += `-${d.slice(6, 8)}`
  if (d.length > 8) s += `-${d.slice(8, 10)}`
  return s
}
export const maskDate = (raw: string) => {
  const d = raw.replace(/\D/g, '').slice(0, 8)
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('.')
}
export const maskMoney = (raw: string) => { const d = raw.replace(/\D/g, '').slice(0, 8); return d ? `${num(Number(d))} ₽` : '' }
export const maskNumber = (raw: string) => { const d = raw.replace(/\D/g, '').replace(/^0+/, '').slice(0, 7); return d ? num(Number(d)) : '' }
export const phoneError = (v: string) => (!v ? 'Обязательное поле' : v.replace(/\D/g, '').length < 11 ? 'Введите номер полностью' : '')
export const birthError = (v: string) => {
  if (!v) return 'Обязательное поле'
  const [d, m, y] = v.split('.').map(Number), t = new Date(y, m - 1, d), now = new Date()
  const ok = v.length === 10 && t.getDate() === d && t.getMonth() === m - 1 && t.getFullYear() === y && y > 1900 && t < now
  if (!ok) return 'Проверьте дату рождения'
  return new Date(y + 18, m - 1, d) > now ? 'Оформить кредит можно с 18 лет' : ''
}

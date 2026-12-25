import { defaultScenario, outcomes, type Scenario } from './data'

/**
 * Embedded mode: `?embed=1` opens the calculator straight away and fills the whole frame.
 * Other parameters choose the scenario: device, product, client, outcome, mfo, services, ebsId, ebsSign.
 * Unknown values are ignored. See README.
 */
const q = new URLSearchParams(location.search)
export const embedded = q.get('embed') === '1'

const one = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => allowed.find((v) => v === q.get(key)) ?? fallback
const flag = (key: string, fallback: boolean) => (q.has(key) ? q.get(key) === '1' : fallback)

function fromUrl(): Scenario {
  const d = defaultScenario
  const client = one('client', ['new', 'returning'] as const, d.client)
  const outcome = one('outcome', outcomes.filter((o) => client === 'new' || !o.newOnly).map((o) => o.id), d.outcome)
  return {
    device: one('device', ['mobile', 'desktop'] as const, window.innerWidth >= 720 ? 'desktop' : 'mobile'),
    product: one('product', ['goods', 'cash'] as const, d.product),
    client, outcome,
    mfo: flag('mfo', d.mfo), services: flag('services', d.services),
    ebsId: client === 'new' && flag('ebsId', d.ebsId), ebsSign: flag('ebsSign', d.ebsSign),
  }
}
export const startScenario = embedded ? fromUrl() : defaultScenario

/** Tells the host page that the client left the widget, so it can close the frame. */
export const notifyExit = (to: string) => { if (embedded && window.parent !== window) window.parent.postMessage({ type: 'vanta-widget:exit', to }, '*') }

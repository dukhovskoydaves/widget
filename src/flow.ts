import { createContext, useContext } from 'react'
import { cashPayment, order, payment, type Bank, type Scenario } from './data'

export type ScreenName =
  | 'setup' | 'calc' | 'services' | 'register' | 'sms' | 'phoneOk'
  | 'identity' | 'demoService' | 'fetching' | 'delayed' | 'verified' | 'idError' | 'profile'
  | 'offers' | 'offer' | 'sign' | 'agreement' | 'ebsSign' | 'ebsLoading' | 'checking'
  | 'signCode' | 'signing' | 'result' | 'exit'

export type FlowState = {
  amount: string; term: number; customTerm: string; pack: string; phone: string; birth: string
  consents: boolean[]; profile: Record<string, string>; bank: string; idFailed: boolean
}
export type Flow = {
  /** Desktop layout: full window, buttons inside the cards, modals instead of bottom sheets. */
  desk: boolean
  scenario: Scenario; state: FlowState; consentOk: boolean; arg?: string
  patch: (p: Partial<FlowState>) => void
  go: (name: ScreenName, o?: { replace?: boolean; arg?: string }) => void
  start: (s: Scenario) => void; back: () => void; toSetup: () => void
}
export const FlowCtx = createContext<Flow>(null!)
/** The full-screen element of the current screen. Bottom sheets render into it, so nothing on the page can clip them. */
export const LayerCtx = createContext<HTMLElement | null>(null)
export const useFlow = () => useContext(FlowCtx)

/** Amount and monthly payment for the chosen product. */
export function useLoan() {
  const { scenario, state } = useFlow()
  const isCash = scenario.product === 'cash'
  const amount = isCash ? Number(state.amount.replace(/\D/g, '')) : order.total
  const pay = (b: Bank) => (isCash ? cashPayment(b, state.term, amount) : payment(b, state.term))
  return { isCash, amount, pay }
}

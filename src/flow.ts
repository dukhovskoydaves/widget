import { createContext, useContext } from 'react'
import type { Scenario } from './data'

export type ScreenName =
  | 'setup' | 'calc' | 'services' | 'register' | 'sms' | 'phoneOk'
  | 'identity' | 'demoService' | 'fetching' | 'delayed' | 'verified' | 'idError' | 'profile'
  | 'offers' | 'offer' | 'sign' | 'agreement' | 'ebsSign' | 'ebsLoading' | 'checking'
  | 'signCode' | 'signing' | 'result' | 'exit'

export type FlowState = {
  term: number; customTerm: string; pack: string; phone: string; birth: string
  consents: boolean[]; profile: Record<string, string>; bank: string; idFailed: boolean
}
export type Flow = {
  scenario: Scenario; state: FlowState; consentOk: boolean; arg?: string
  patch: (p: Partial<FlowState>) => void
  go: (name: ScreenName, o?: { replace?: boolean; arg?: string }) => void
  start: (s: Scenario) => void; back: () => void; toSetup: () => void
}
export const FlowCtx = createContext<Flow>(null!)
/** The full-screen element of the current screen. Bottom sheets render into it, so nothing on the page can clip them. */
export const LayerCtx = createContext<HTMLElement | null>(null)
export const useFlow = () => useContext(FlowCtx)

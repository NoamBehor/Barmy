import { createInitialDemoState } from '@/lib/data/demoSeed';
import type { DemoState, HeartTapBroadcast } from '@/lib/data/types';

const STORAGE_KEY = 'miamor_demo_state_v1';
const CHANNEL_NAME = 'miamor-demo-sync';

export type DemoBroadcastMessage =
  | { type: 'state_updated'; senderTabId: string }
  | { type: 'heart_tap'; senderTabId: string; payload: HeartTapBroadcast };

export function loadDemoState(): DemoState {
  if (typeof window === 'undefined') {
    return createInitialDemoState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialDemoState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as DemoState;
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state: DemoState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota issues in restricted browsers
  }
}

export function resetDemoState(): DemoState {
  const fresh = createInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}

export function openDemoChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) {
    return null;
  }
  return new BroadcastChannel(CHANNEL_NAME);
}

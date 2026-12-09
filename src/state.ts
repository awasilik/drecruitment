export type TabId = 'sound' | 'hearing-aids' | 'more';

export interface Program {
  id: string;
  name: string;
  subtitle: string;
  icon: 'general' | 'speech' | 'music' | 'comfort';
}

export interface HearingAid {
  side: 'L' | 'R';
  label: string;
  model: string;
  battery: number;
  connected: boolean;
}

export interface AppState {
  activeTab: TabId;
  activeProgramId: string;
  volumeLeft: number;
  volumeRight: number;
  splitVolume: boolean;
  muted: boolean;
  speechFocus: boolean;
  hearingAids: [HearingAid, HearingAid];
}

export const VOLUME_MIN = -6;
export const VOLUME_MAX = 6;

export const PROGRAMS: Program[] = [
  { id: 'general', name: 'General', subtitle: 'Everyday listening', icon: 'general' },
  { id: 'speech', name: 'Speech in Noise', subtitle: 'Focus on voices', icon: 'speech' },
  { id: 'music', name: 'Music', subtitle: 'Richer dynamic range', icon: 'music' },
  { id: 'comfort', name: 'Comfort', subtitle: 'Softer background', icon: 'comfort' },
];

type Listener = (state: AppState) => void;

const state: AppState = {
  activeTab: 'sound',
  activeProgramId: 'general',
  volumeLeft: 0,
  volumeRight: 0,
  splitVolume: false,
  muted: false,
  speechFocus: false,
  hearingAids: [
    { side: 'L', label: 'Left', model: 'Aurio Pro 2', battery: 85, connected: true },
    { side: 'R', label: 'Right', model: 'Aurio Pro 2', battery: 80, connected: true },
  ],
};

const listeners = new Set<Listener>();

function clampVolume(value: number): number {
  return Math.max(VOLUME_MIN, Math.min(VOLUME_MAX, Math.round(value)));
}

function notify(): void {
  for (const listener of listeners) {
    listener(state);
  }
}

export function getState(): AppState {
  return state;
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setTab(tab: TabId): void {
  if (state.activeTab === tab) return;
  state.activeTab = tab;
  notify();
}

export function setProgram(programId: string): void {
  if (state.activeProgramId === programId) return;
  state.activeProgramId = programId;
  notify();
}

export function setCombinedVolume(value: number, emit = true): void {
  const next = clampVolume(value);
  state.volumeLeft = next;
  state.volumeRight = next;
  if (state.muted) state.muted = false;
  if (emit) notify();
}

export function setSideVolume(side: 'L' | 'R', value: number, emit = true): void {
  const next = clampVolume(value);
  if (side === 'L') {
    state.volumeLeft = next;
  } else {
    state.volumeRight = next;
  }
  if (state.muted) state.muted = false;
  if (emit) notify();
}

export function setVolumes(left: number, right: number, emit = true): void {
  if (state.splitVolume) {
    state.volumeLeft = clampVolume(left);
    state.volumeRight = clampVolume(right);
  } else {
    const avg = clampVolume((left + right) / 2);
    state.volumeLeft = avg;
    state.volumeRight = avg;
  }
  if (emit) notify();
}

export function toggleSplitVolume(): void {
  state.splitVolume = !state.splitVolume;
  if (!state.splitVolume) {
    const avg = clampVolume((state.volumeLeft + state.volumeRight) / 2);
    state.volumeLeft = avg;
    state.volumeRight = avg;
  }
  notify();
}

export function toggleMute(): void {
  state.muted = !state.muted;
  notify();
}

export function toggleSpeechFocus(): void {
  state.speechFocus = !state.speechFocus;
  notify();
}

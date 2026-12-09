import { getState } from './state';

export type Side = 'L' | 'R';

export interface BatteryStatus {
  level: number;
  connected: boolean;
}

export const LOW_BATTERY_THRESHOLD = 20;

const POLL_INTERVAL_MS = 10_000;
const DRAIN_PER_POLL = 1;
const CHARGE_PER_POLL = 5;
const SIDES: Side[] = ['L', 'R'];

const status = {} as Record<Side, BatteryStatus>;
const changeListeners = new Set<() => void>();
const reconnectListeners = new Set<(side: Side) => void>();
let timer: ReturnType<typeof setInterval> | undefined;

for (const aid of getState().hearingAids) {
  status[aid.side] = { level: aid.battery, connected: aid.connected };
}

export function getBatteryStatus(side: Side): BatteryStatus {
  return status[side];
}

export function isBatteryLow(side: Side): boolean {
  const { level, connected } = status[side];
  return connected && level <= LOW_BATTERY_THRESHOLD;
}

export function onBatteryChange(listener: () => void): () => void {
  changeListeners.add(listener);
  return () => changeListeners.delete(listener);
}

export function onReconnect(listener: (side: Side) => void): () => void {
  reconnectListeners.add(listener);
  return () => reconnectListeners.delete(listener);
}

export function startBatteryPolling(): void {
  if (timer) return;
  timer = setInterval(poll, POLL_INTERVAL_MS);
}

export function stopBatteryPolling(): void {
  clearInterval(timer);
  timer = undefined;
}

function poll(): void {
  let changed = false;

  for (const side of SIDES) {
    const aid = status[side];
    const wasLow = isBatteryLow(side);
    const wasConnected = aid.connected;

    if (aid.connected) {
      aid.level = Math.max(0, aid.level - DRAIN_PER_POLL);
      aid.connected = aid.level > 0;
    } else {
      aid.level = Math.min(100, aid.level + CHARGE_PER_POLL);
      aid.connected = aid.level === 100;
    }

    if (isBatteryLow(side) !== wasLow || aid.connected !== wasConnected) {
      changed = true;
    }
    if (aid.connected && !wasConnected) {
      reconnectListeners.forEach((listener) => listener(side));
    }
  }

  if (changed) {
    changeListeners.forEach((listener) => listener());
  }
}

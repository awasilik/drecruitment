import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./state', () => ({
  getState: () => ({
    hearingAids: [
      { side: 'L', battery: 22, connected: true },
      { side: 'R', battery: 80, connected: true },
    ],
  }),
}));

type BatteryService = typeof import('./batteryService');

const POLL_MS = 10_000;
let service: BatteryService;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  service = await import('./batteryService');
});

afterEach(() => {
  service.stopBatteryPolling();
  vi.useRealTimers();
});

describe('batteryService', () => {
  it('starts from the levels reported by the hearing aids', () => {
    expect(service.getBatteryStatus('L')).toEqual({ level: 22, connected: true });
    expect(service.getBatteryStatus('R')).toEqual({ level: 80, connected: true });
  });

  it('drains battery on every poll', () => {
    service.startBatteryPolling();
    vi.advanceTimersByTime(POLL_MS * 2);
    expect(service.getBatteryStatus('L').level).toBe(20);
    expect(service.getBatteryStatus('R').level).toBe(78);
  });

  it('flags low battery at the threshold', () => {
    service.startBatteryPolling();
    vi.advanceTimersByTime(POLL_MS);
    expect(service.isBatteryLow('L')).toBe(false);
    vi.advanceTimersByTime(POLL_MS);
    expect(service.isBatteryLow('L')).toBe(true);
    expect(service.isBatteryLow('R')).toBe(false);
  });

  it('notifies listeners only when low-battery state changes', () => {
    const listener = vi.fn();
    service.onBatteryChange(listener);
    service.startBatteryPolling();
    vi.advanceTimersByTime(POLL_MS * 5);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('disconnects at 0% and reconnects once fully charged', () => {
    const onReconnect = vi.fn();
    service.onReconnect(onReconnect);
    service.startBatteryPolling();

    vi.advanceTimersByTime(POLL_MS * 22);
    expect(service.getBatteryStatus('L')).toEqual({ level: 0, connected: false });
    expect(service.isBatteryLow('L')).toBe(false);

    vi.advanceTimersByTime(POLL_MS * 20);
    expect(service.getBatteryStatus('L')).toEqual({ level: 100, connected: true });
    expect(onReconnect).toHaveBeenCalledWith('L');
  });

  it('stops polling', () => {
    service.startBatteryPolling();
    service.stopBatteryPolling();
    vi.advanceTimersByTime(POLL_MS * 3);
    expect(service.getBatteryStatus('L').level).toBe(22);
  });
});

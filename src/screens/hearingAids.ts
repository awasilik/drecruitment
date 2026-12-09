import { isBatteryLow } from '../batteryService';
import { icons } from '../icons';
import { AppState } from '../state';

const STATIC_ITEMS = [
  { title: 'Find my hearing aids', subtitle: 'Last seen nearby · just now' },
  { title: 'Hearing aid details', subtitle: 'Model, firmware & serial info' },
  { title: 'Firmware & updates', subtitle: 'Up to date (v2.4.1)' },
  { title: 'Battery & care tips', subtitle: 'Charging and daily maintenance' },
  { title: 'Bluetooth pairing guide', subtitle: 'How to reconnect your devices' },
];

export function renderHearingAidsScreen(state: AppState): HTMLElement {
  const container = document.createElement('section');
  container.className = 'screen';

  container.innerHTML = `
    <header class="screen-header">
      <h1>Hearing aids</h1>
      <div class="status-pill">
        <span class="status-dot"></span>
        <span>Both devices connected</span>
      </div>
    </header>

    <div class="aid-grid">
      ${state.hearingAids
        .map(
          (aid) => `
          <div class="card aid-card">
            <div class="aid-top">
              <span class="aid-badge">${aid.side}</span>
              <span class="aid-state">${aid.connected ? 'Connected' : 'Offline'}</span>
            </div>
            <div class="aid-name">${aid.label}</div>
            <div class="aid-model">${aid.model}</div>
            <div class="battery-block">
              <div class="battery-bar">
                <div class="battery-fill" style="width: ${aid.battery}%"></div>
              </div>
              <span class="battery-text">${aid.battery}%</span>
            </div>
            ${isBatteryLow(aid.side) ? '<div class="aid-low-battery">Low battery</div>' : ''}
          </div>
        `
        )
        .join('')}
    </div>

    <div class="card list-card">
      ${STATIC_ITEMS.map(
        (item) => `
          <div class="list-row is-static" aria-disabled="true">
            <div>
              <div class="row-title">${item.title}</div>
              <div class="row-subtitle">${item.subtitle}</div>
            </div>
            <span class="chevron">${icons.chevron}</span>
          </div>
        `
      ).join('')}
    </div>
  `;

  return container;
}

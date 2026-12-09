import './styles.css';
import { onBatteryChange, onReconnect, startBatteryPolling } from './batteryService';
import { icons } from './icons';
import { renderHearingAidsScreen } from './screens/hearingAids';
import { renderMoreScreen } from './screens/more';
import { renderSoundScreen, restoreProgramVolume } from './screens/sound';
import { AppState, TabId, getState, setTab, subscribe } from './state';

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'sound', label: 'Sound', icon: icons.sound },
  { id: 'hearing-aids', label: 'Hearing aids', icon: icons.hearingAids },
  { id: 'more', label: 'More', icon: icons.more },
];

function renderApp(root: HTMLElement, state: AppState): void {
  const prevScroll = root.querySelector('.phone-content')?.scrollTop ?? 0;

  root.innerHTML = `
    <div class="viewport-stage">
      <div class="phone-shell">
        <main class="phone-content" id="screen-mount"></main>
        <nav class="bottom-nav" aria-label="Main navigation">
          ${TABS.map((tab) => {
            const active = tab.id === state.activeTab;
            return `
              <button
                type="button"
                class="nav-item ${active ? 'is-active' : ''}"
                data-tab="${tab.id}"
                aria-current="${active ? 'page' : 'false'}"
              >
                <span class="nav-icon">${tab.icon}</span>
                <span class="nav-label">${tab.label}</span>
              </button>
            `;
          }).join('')}
        </nav>
      </div>
    </div>
  `;

  const mount = root.querySelector<HTMLElement>('#screen-mount');
  if (mount) {
    if (state.activeTab === 'sound') {
      mount.appendChild(renderSoundScreen(state));
    } else if (state.activeTab === 'hearing-aids') {
      mount.appendChild(renderHearingAidsScreen(state));
    } else {
      mount.appendChild(renderMoreScreen());
    }
    mount.scrollTop = prevScroll;
  }

  root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab as TabId | undefined;
      if (tab) setTab(tab);
    });
  });
}

const appRoot = document.querySelector<HTMLElement>('#app');
restoreProgramVolume(getState().activeProgramId, false);
if (appRoot) {
  renderApp(appRoot, getState());
  subscribe((nextState) => renderApp(appRoot, nextState));
  onBatteryChange(() => renderApp(appRoot, getState()));
}

onReconnect(() => restoreProgramVolume(getState().activeProgramId));
startBatteryPolling();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration is optional during local dev
    });
  });
}

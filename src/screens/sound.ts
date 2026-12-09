import { isBatteryLow } from '../batteryService';
import { icons } from '../icons';
import {
  AppState,
  PROGRAMS,
  VOLUME_MAX,
  VOLUME_MIN,
  getState,
  setCombinedVolume,
  setProgram,
  setSideVolume,
  setVolumes,
  toggleMute,
  toggleSpeechFocus,
  toggleSplitVolume,
} from '../state';

const PROGRAM_VOLUMES_KEY = 'aurio.programVolumes';

type ProgramVolumes = Record<string, { left: number; right: number }>;

function loadProgramVolumes(): ProgramVolumes {
  try {
    return JSON.parse(localStorage.getItem(PROGRAM_VOLUMES_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function rememberCurrentVolume(): void {
  const { activeProgramId, volumeLeft, volumeRight } = getState();
  const volumes = loadProgramVolumes();
  volumes[activeProgramId] = { left: volumeLeft, right: volumeRight };
  localStorage.setItem(PROGRAM_VOLUMES_KEY, JSON.stringify(volumes));
}

export function restoreProgramVolume(programId: string, emit = true): void {
  const saved = loadProgramVolumes()[programId] ?? { left: 0, right: 0 };
  setVolumes(saved.left, saved.right, emit);
}

function renderLowBatteryBanner(state: AppState): string {
  const lowAids = state.hearingAids.filter((aid) => isBatteryLow(aid.side));
  if (lowAids.length === 0) return '';
  const names = lowAids.map((aid) => aid.label).join(' and ');
  const subject = lowAids.length > 1 ? 'hearing aids need' : 'hearing aid needs';
  return `
    <div class="battery-warning" role="status">
      <strong>Low battery</strong>
      <span>${names} ${subject} charging soon</span>
    </div>
  `;
}

function formatDb(value: number): string {
  if (value > 0) return `+${value}`;
  return `${value}`;
}

function renderSliderRow(
  label: string,
  value: number,
  muted: boolean,
  dataAttr: string
): string {
  const displayValue = muted ? 'Muted' : formatDb(value);
  return `
    <div class="volume-row ${muted ? 'is-muted' : ''}">
      <div class="volume-row-header">
        <span class="volume-label">${label}</span>
        <span class="volume-value">${displayValue}</span>
      </div>
      <div class="slider-controls">
        <button
          type="button"
          class="step-btn"
          data-step="${dataAttr}:-1"
          aria-label="Decrease ${label} volume"
        >−</button>
        <input
          type="range"
          class="volume-slider"
          min="${VOLUME_MIN}"
          max="${VOLUME_MAX}"
          step="1"
          value="${value}"
          data-slider="${dataAttr}"
          aria-label="${label} volume"
        />
        <button
          type="button"
          class="step-btn"
          data-step="${dataAttr}:1"
          aria-label="Increase ${label} volume"
        >+</button>
      </div>
    </div>
  `;
}

export function renderSoundScreen(state: AppState): HTMLElement {
  const container = document.createElement('section');
  container.className = 'screen';

  const [leftAid, rightAid] = state.hearingAids;

  container.innerHTML = `
    <header class="screen-header">
      <h1>Sound</h1>
      <div class="status-pill" aria-label="Hearing aids connected">
        <span class="status-dot"></span>
        <span>Connected · L ${leftAid.battery}% · R ${rightAid.battery}%</span>
      </div>
    </header>

    ${renderLowBatteryBanner(state)}

    <div class="section-block">
      <div class="section-label">Programs</div>
      <div class="program-grid" role="radiogroup" aria-label="Listening programs">
        ${PROGRAMS.map((program) => {
          const active = program.id === state.activeProgramId;
          return `
            <button
              type="button"
              class="program-card ${active ? 'is-active' : ''}"
              data-program="${program.id}"
              role="radio"
              aria-checked="${active}"
            >
              <span class="program-icon">${icons[program.icon]}</span>
              <span class="program-name">${program.name}</span>
              <span class="program-subtitle">${program.subtitle}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card volume-card">
      <div class="card-header">
        <span class="card-title">Volume</span>
        <div class="card-actions">
          <button
            type="button"
            class="chip-btn ${state.splitVolume ? 'is-active' : ''}"
            data-action="toggle-split"
            aria-pressed="${state.splitVolume}"
          >
            <span class="chip-icon">${icons.split}</span>
            <span>Split L/R</span>
          </button>
          <button
            type="button"
            class="chip-btn ${state.muted ? 'is-danger' : ''}"
            data-action="toggle-mute"
            aria-pressed="${state.muted}"
          >
            <span class="chip-icon">${state.muted ? icons.volumeOff : icons.volumeOn}</span>
            <span>${state.muted ? 'Muted' : 'Mute'}</span>
          </button>
        </div>
      </div>

      ${
        state.splitVolume
          ? renderSliderRow('Left', state.volumeLeft, state.muted, 'L') +
            renderSliderRow('Right', state.volumeRight, state.muted, 'R')
          : renderSliderRow('Left & Right', state.volumeLeft, state.muted, 'both')
      }
    </div>

    <div class="card">
      <div class="toggle-row">
        <div>
          <div class="row-title">Speech Focus</div>
          <div class="row-subtitle">Boost nearby voices in busy places</div>
        </div>
        <button
          type="button"
          class="switch ${state.speechFocus ? 'is-on' : ''}"
          role="switch"
          aria-checked="${state.speechFocus}"
          aria-label="Toggle Speech Focus"
          data-action="toggle-speech-focus"
        >
          <span class="switch-thumb"></span>
        </button>
      </div>
    </div>

    <div class="card list-card">
      <div class="list-row is-static" aria-disabled="true">
        <div>
          <div class="row-title">Sound Equalizer</div>
          <div class="row-subtitle">Bass, mid & treble fine-tuning</div>
        </div>
        <span class="chevron">${icons.chevron}</span>
      </div>
      <div class="list-row is-static" aria-disabled="true">
        <div>
          <div class="row-title">Streaming Audio</div>
          <div class="row-subtitle">No active audio stream</div>
        </div>
        <span class="chevron">${icons.chevron}</span>
      </div>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-program]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.program;
      if (!id || id === state.activeProgramId) return;
      restoreProgramVolume(id, false);
      setProgram(id);
    });
  });

  container.querySelectorAll<HTMLInputElement>('[data-slider]').forEach((input) => {
    input.addEventListener('input', () => {
      const target = input.dataset.slider;
      const val = Number(input.value);
      if (target === 'both') setCombinedVolume(val, false);
      else if (target === 'L' || target === 'R') setSideVolume(target, val, false);

      const row = input.closest('.volume-row');
      row?.classList.remove('is-muted');
      const valueEl = row?.querySelector('.volume-value');
      if (valueEl) valueEl.textContent = formatDb(val);
    });

    input.addEventListener('change', () => {
      const target = input.dataset.slider;
      const val = Number(input.value);
      if (target === 'both') setCombinedVolume(val, true);
      else if (target === 'L' || target === 'R') setSideVolume(target, val, true);
      rememberCurrentVolume();
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [target, deltaStr] = (btn.dataset.step ?? '').split(':');
      const delta = Number(deltaStr);
      if (target === 'both') setCombinedVolume(state.volumeLeft + delta);
      else if (target === 'L') setSideVolume('L', state.volumeLeft + delta);
      else if (target === 'R') setSideVolume('R', state.volumeRight + delta);
      rememberCurrentVolume();
    });
  });

  container
    .querySelector('[data-action="toggle-split"]')
    ?.addEventListener('click', () => {
      toggleSplitVolume();
      if (!getState().splitVolume) rememberCurrentVolume();
    });

  container
    .querySelector('[data-action="toggle-mute"]')
    ?.addEventListener('click', toggleMute);

  container
    .querySelector('[data-action="toggle-speech-focus"]')
    ?.addEventListener('click', toggleSpeechFocus);

  return container;
}

export type SoundName =
  | 'click'
  | 'drag'
  | 'place'
  | 'wrong'
  | 'timeup'
  | 'hint'
  | 'reset';

let audioContext: AudioContext | null = null;
let clicksInstalled = false;

function context(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume();
  }
  return audioContext;
}

function tone(
  ctx: AudioContext,
  when: number,
  {
    frequency,
    endFrequency,
    duration,
    type = 'sine',
    peak = 0.08,
    attack = 0.008,
  }: {
    frequency: number;
    endFrequency?: number;
    duration: number;
    type?: OscillatorType;
    peak?: number;
    attack?: number;
  }
) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, when);
  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(40, endFrequency),
      when + duration
    );
  }
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(when);
  oscillator.stop(when + duration + 0.02);
}

/** Soft interface sounds for taps, drags, placements, and game events. */
export function playSound(name: SoundName) {
  const ctx = context();
  const now = ctx.currentTime;

  switch (name) {
    case 'click':
      tone(ctx, now, { frequency: 920, duration: 0.045, peak: 0.05, attack: 0.004 });
      break;
    case 'drag':
      tone(ctx, now, {
        frequency: 340,
        endFrequency: 680,
        duration: 0.09,
        type: 'triangle',
        peak: 0.045,
        attack: 0.01,
      });
      break;
    case 'place':
      tone(ctx, now, { frequency: 523.25, duration: 0.11, peak: 0.07 });
      tone(ctx, now + 0.045, { frequency: 783.99, duration: 0.14, peak: 0.06 });
      break;
    case 'wrong':
      tone(ctx, now, {
        frequency: 311,
        endFrequency: 196,
        duration: 0.2,
        type: 'triangle',
        peak: 0.06,
        attack: 0.005,
      });
      tone(ctx, now, {
        frequency: 370,
        endFrequency: 233,
        duration: 0.2,
        type: 'sine',
        peak: 0.04,
        attack: 0.005,
      });
      break;
    case 'timeup':
      tone(ctx, now, { frequency: 494, duration: 0.16, peak: 0.06 });
      tone(ctx, now + 0.15, { frequency: 392, duration: 0.16, peak: 0.055 });
      tone(ctx, now + 0.3, { frequency: 311, duration: 0.28, peak: 0.05 });
      break;
    case 'hint':
      tone(ctx, now, { frequency: 880, duration: 0.08, peak: 0.045 });
      tone(ctx, now + 0.06, { frequency: 1174, duration: 0.1, peak: 0.05 });
      tone(ctx, now + 0.12, { frequency: 1568, duration: 0.16, peak: 0.04 });
      break;
    case 'reset':
      tone(ctx, now, {
        frequency: 620,
        endFrequency: 220,
        duration: 0.18,
        type: 'triangle',
        peak: 0.05,
        attack: 0.008,
      });
      break;
    default:
      break;
  }
}

/** Plays a click for ordinary buttons. Hint and reset buttons opt out. */
export function installUiClickSounds() {
  if (clicksInstalled || typeof document === 'undefined') return;
  clicksInstalled = true;

  document.addEventListener(
    'pointerdown',
    () => {
      if (audioContext?.state === 'suspended') {
        void audioContext.resume();
      }
    },
    { passive: true }
  );

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest('button');
    if (!button || button.hasAttribute('disabled')) return;
    if (button.dataset.sound === 'silent') return;
    playSound('click');
  });
}

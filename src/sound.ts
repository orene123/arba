import { storageKey } from './draftPreview.ts';
const MUTE_KEY = storageKey('arba.muted.v1');
const GROUP_NOTES = [523.25, 659.25, 783.99, 1046.5];

let audioCtx: AudioContext | null = null;

export function isSoundMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function toggleSoundMuted(): boolean {
  const next = !isSoundMuted();
  try {
    window.localStorage.setItem(MUTE_KEY, next ? '1' : '0');
  } catch {
    // Ignore storage errors.
  }
  if (!next) playSoftTap();
  return next;
}

export function playSoftTap(): void {
  if (isSoundMuted()) return;
  const ctx = getContext();
  if (!ctx) return;
  playBell(ctx, 440, ctx.currentTime, 0.08, 0.045);
}

export function playGroupSolved(solvedCount: number): void {
  if (isSoundMuted()) return;
  const ctx = getContext();
  if (!ctx) return;
  const base = GROUP_NOTES[Math.max(0, Math.min(GROUP_NOTES.length - 1, solvedCount - 1))] ?? 523.25;
  playBell(ctx, base, ctx.currentTime, 0.28, 0.12);
  playBell(ctx, base * 1.25, ctx.currentTime + 0.06, 0.3, 0.09);
}

export function playWrongTone(): void {
  if (isSoundMuted()) return;
  const ctx = getContext();
  if (!ctx) return;
  playBell(ctx, 280, ctx.currentTime, 0.14, 0.075, 'triangle');
  playBell(ctx, 235, ctx.currentTime + 0.08, 0.18, 0.065, 'triangle');
}

export function playVictoryChord(): void {
  if (isSoundMuted()) return;
  const ctx = getContext();
  if (!ctx) return;
  [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((freq, idx) => {
    playBell(ctx, freq, ctx.currentTime + idx * 0.07, 0.55, 0.1);
  });
}

function playBell(
  ctx: AudioContext,
  frequency: number,
  startTime: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
): void {
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  } catch {
    // Ignore audio scheduling errors.
  }
}

function getContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

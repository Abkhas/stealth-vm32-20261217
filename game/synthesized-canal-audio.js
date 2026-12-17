// Sound is synthesized in the browser, no audio files: splashing
// boots tell you where Bram is before you see him, the flood bell
// counts the lane down, and dry stone answers with a soft hush.
// Every cue also prints on screen, so silent play loses nothing.

let context = null;

function tone(frequency, seconds, type, gainValue, slideTo) {
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  if (slideTo) {
    oscillator.frequency.exponentialRampToValueAtTime(
      slideTo, context.currentTime + seconds);
  }
  gain.gain.setValueAtTime(gainValue, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + seconds);
}

export function unlockAudio() {
  if (!context && typeof AudioContext !== 'undefined') {
    context = new AudioContext();
  }
  if (context && context.state === 'suspended') context.resume();
}

export const CUES = {
  bootSplash: () => tone(220, 0.16, 'sine', 0.12, 90),
  dryHush: () => tone(520, 0.2, 'triangle', 0.05, 380),
  floodBell: () => tone(880, 0.5, 'sine', 0.1, 860),
  nearMiss: () => tone(1180, 0.28, 'square', 0.05, 940),
  pearlLift: () => tone(1320, 0.34, 'triangle', 0.09, 1760),
  sluiceRoar: () => tone(140, 0.7, 'sawtooth', 0.07, 70),
};

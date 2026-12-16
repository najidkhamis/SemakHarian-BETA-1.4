let sharedAudioCtx: AudioContext | null = null;
let listenersAttached = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function unlockAlarmAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {
      // Ignore browser autoplay restrictions until next user gesture
    });
  }
}

export function attachAudioUnlockListeners(): () => void {
  if (typeof window === 'undefined' || listenersAttached) {
    return () => {};
  }
  listenersAttached = true;
  const handleGesture = () => {
    unlockAlarmAudio();
  };
  window.addEventListener('pointerdown', handleGesture, { passive: true });
  window.addEventListener('keydown', handleGesture, { passive: true });
  return () => {
    listenersAttached = false;
    window.removeEventListener('pointerdown', handleGesture);
    window.removeEventListener('keydown', handleGesture);
  };
}

export function playAlarmPulse(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (ctx.state !== 'running') return;

    const now = ctx.currentTime;

    // Two-beep alert cadence that repeats until child completes AND parent approves
    const beeps = [
      { offset: 0, freq: 784 },
      { offset: 0.18, freq: 987.77 },
    ];

    for (const beep of beeps) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(beep.freq, now + beep.offset);
      gain.gain.setValueAtTime(0.001, now + beep.offset);
      gain.gain.exponentialRampToValueAtTime(0.12, now + beep.offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + beep.offset + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + beep.offset);
      osc.stop(now + beep.offset + 0.16);
    }
  } catch {
    // Ignore audio errors gracefully
  }
}

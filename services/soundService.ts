let isMuted = false;
let isHapticsEnabled = true;

export const soundService = {
  setMuted: (muted: boolean) => {
    isMuted = muted;
  },
  
  setHapticsEnabled: (enabled: boolean) => {
    isHapticsEnabled = enabled;
  },

  playScoreSound: () => {
    if (isMuted) return;
    try {
      // Simple Oscillator Beep
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContext) {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.1);
        
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      }
    } catch (e) {
      console.error("Audio playback failed", e);
    }
  },

  vibrate: (pattern: number | number[] = 50) => {
    if (!isHapticsEnabled) return;
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  }
};
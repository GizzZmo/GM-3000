let audioCtx: AudioContext | null = null;

export const playSound = (type: 'move' | 'capture' | 'check' | 'gameover') => {
  const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtxClass) return;

  if (!audioCtx) {
    audioCtx = new AudioCtxClass();
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();

  let freq = 380;
  let duration = 0.25;

  switch (type) {
    case 'capture':
      freq = 440;
      break;
    case 'check':
      freq = 520;
      break;
    case 'gameover':
      freq = 200;
      duration = 0.6;
      break;
    default:
      freq = 380;
      break;
  }

  o.frequency.value = freq;
  o.type = 'sine';
  
  // Envelope
  g.gain.setValueAtTime(0.06, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

  o.connect(g);
  g.connect(audioCtx.destination);
  
  o.start();
  o.stop(audioCtx.currentTime + duration);
};
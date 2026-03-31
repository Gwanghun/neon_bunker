// Inline jsfxr-style 8-bit sound synthesis using Web Audio API
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('AudioContext not available, sounds disabled');
      return null;
    }
  }
  return audioCtx;
}

// Ensure AudioContext is resumed on user interaction
function ensureAudioResumed() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume();
  }
}

// Register one-time listeners to resume audio
let audioListenersAdded = false;
function setupAudioListeners() {
  if (audioListenersAdded) return;
  audioListenersAdded = true;
  const resume = () => ensureAudioResumed();
  window.addEventListener('click', resume, { once: false });
  window.addEventListener('keydown', resume, { once: false });
}

function generateSound(params) {
  const ctx = getAudioContext();
  if (!ctx) return null;

  const {
    type = 'square',
    frequency = 440,
    duration = 0.1,
    volume = 0.3,
    decay = 0.1,
    slide = 0,
    modFreq = 0,
    modAmount = 0,
    noise = false,
    attack = 0.005,
  } = params;

  const sampleRate = ctx.sampleRate;
  const samples = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, samples, sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < samples; i++) {
    const t = i / sampleRate;
    const progress = i / samples;

    // Frequency with slide
    const freq = frequency + slide * t;

    // Modulation
    const mod = modFreq > 0 ? Math.sin(2 * Math.PI * modFreq * t) * modAmount : 0;
    const phase = 2 * Math.PI * (freq + mod) * t;

    let sample;
    if (noise) {
      sample = Math.random() * 2 - 1;
    } else {
      switch (type) {
        case 'sine':
          sample = Math.sin(phase);
          break;
        case 'square':
          sample = Math.sin(phase) > 0 ? 1 : -1;
          break;
        case 'sawtooth':
          sample = 2 * ((freq * t) % 1) - 1;
          break;
        case 'triangle':
          sample = Math.abs(4 * ((freq * t) % 1) - 2) - 1;
          break;
        default:
          sample = Math.sin(phase);
      }
    }

    // Envelope: attack + decay
    let envelope;
    const attackSamples = attack * sampleRate;
    if (i < attackSamples) {
      envelope = i / attackSamples;
    } else {
      envelope = Math.exp(-decay * (t - attack));
    }

    data[i] = sample * volume * envelope;
  }

  return buffer;
}

function playBuffer(buffer) {
  const ctx = getAudioContext();
  if (!ctx || !buffer) return;

  if (ctx.state === 'suspended') {
    ctx.resume();
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start(0);
}

// Pre-generated sound buffers
const soundBuffers = {};

function initSound(name, params) {
  try {
    soundBuffers[name] = generateSound(params);
  } catch (e) {
    console.warn(`Failed to generate sound: ${name}`, e);
  }
}

export function initSounds() {
  setupAudioListeners();

  // Player shoot - short laser zap
  initSound('shoot', {
    type: 'square',
    frequency: 600,
    duration: 0.08,
    volume: 0.15,
    decay: 15,
    slide: 800,
  });

  // Enemy hit
  initSound('hit', {
    type: 'square',
    frequency: 200,
    duration: 0.1,
    volume: 0.15,
    decay: 10,
    slide: -100,
  });

  // Enemy death - short explosion
  initSound('death', {
    type: 'sawtooth',
    frequency: 150,
    duration: 0.2,
    volume: 0.2,
    decay: 5,
    slide: -200,
    noise: false,
  });

  // Explosion noise component
  initSound('explosion', {
    noise: true,
    duration: 0.15,
    volume: 0.15,
    decay: 8,
  });

  // Power-up pickup - ascending tone
  initSound('powerup', {
    type: 'sine',
    frequency: 400,
    duration: 0.3,
    volume: 0.2,
    decay: 3,
    slide: 600,
  });

  // Player hurt
  initSound('hurt', {
    type: 'sawtooth',
    frequency: 100,
    duration: 0.2,
    volume: 0.2,
    decay: 5,
    slide: -50,
  });

  // Wave start - fanfare
  initSound('waveStart', {
    type: 'square',
    frequency: 300,
    duration: 0.4,
    volume: 0.15,
    decay: 2,
    slide: 400,
    modFreq: 8,
    modAmount: 20,
  });

  // Game over - descending sad tone
  initSound('gameOver', {
    type: 'triangle',
    frequency: 500,
    duration: 0.8,
    volume: 0.2,
    decay: 1.5,
    slide: -400,
  });

  // Menu select
  initSound('select', {
    type: 'square',
    frequency: 500,
    duration: 0.05,
    volume: 0.1,
    decay: 20,
    slide: 200,
  });

  // Shield hit
  initSound('shieldHit', {
    type: 'sine',
    frequency: 800,
    duration: 0.15,
    volume: 0.15,
    decay: 8,
    slide: -200,
  });

  // Enemy shoot
  initSound('enemyShoot', {
    type: 'square',
    frequency: 300,
    duration: 0.06,
    volume: 0.08,
    decay: 18,
    slide: -200,
  });

  // Level up — ascending arpeggio
  initSound('levelUp', {
    type: 'square',
    frequency: 400,
    duration: 0.5,
    volume: 0.2,
    decay: 2,
    slide: 800,
    modFreq: 12,
    modAmount: 30,
  });

  // XP pickup — short tick
  initSound('xpPickup', {
    type: 'sine',
    frequency: 800,
    duration: 0.04,
    volume: 0.08,
    decay: 30,
    slide: 400,
  });

  // Card select — confirmation chime
  initSound('cardSelect', {
    type: 'sine',
    frequency: 600,
    duration: 0.15,
    volume: 0.15,
    decay: 5,
    slide: 300,
  });

  // Arc zap — electric discharge
  initSound('arcZap', {
    type: 'sawtooth',
    frequency: 200,
    duration: 0.12,
    volume: 0.12,
    decay: 12,
    slide: 500,
    modFreq: 40,
    modAmount: 100,
  });

  // Drone shot — small laser
  initSound('droneShot', {
    type: 'square',
    frequency: 800,
    duration: 0.05,
    volume: 0.08,
    decay: 20,
    slide: 400,
  });

  // Blade hit — impact sound
  initSound('bladeHit', {
    type: 'square',
    frequency: 150,
    duration: 0.06,
    volume: 0.1,
    decay: 15,
    slide: -100,
  });

  // Run complete — victory fanfare
  initSound('runComplete', {
    type: 'square',
    frequency: 300,
    duration: 0.8,
    volume: 0.2,
    decay: 1.5,
    slide: 500,
    modFreq: 6,
    modAmount: 15,
  });
}

export function playSound(name) {
  try {
    if (soundBuffers[name]) {
      playBuffer(soundBuffers[name]);
    }
  } catch (e) {
    // Silently fail - don't interrupt gameplay
  }
}

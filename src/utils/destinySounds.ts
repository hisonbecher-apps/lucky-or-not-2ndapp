// Dedicated multi-layered Web Audio + SFX engine for Destiny Wheel 3D's 10 slices.
// Zero extra bundle bloat, respects Settings soundVolume, and stops cleanly on demand.

let activeCtx: AudioContext | null = null;
let activeMaster: GainNode | null = null;
let activeAudioEls: HTMLMediaElement[] = [];
let activeTimers: ReturnType<typeof setTimeout>[] = [];

function getCtx(): AudioContext | null {
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!activeCtx || activeCtx.state === 'closed') {
    activeCtx = new AudioCtx();
  }
  if (activeCtx.state === 'suspended') {
    activeCtx.resume().catch(() => {});
  }
  return activeCtx;
}

export function stopDestinySliceSound() {
  activeTimers.forEach(t => clearTimeout(t));
  activeTimers = [];

  activeAudioEls.forEach(a => {
    try {
      a.pause();
      a.currentTime = 0;
    } catch {}
  });
  activeAudioEls = [];

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }

  if (activeMaster && activeCtx) {
    try {
      const now = activeCtx.currentTime;
      activeMaster.gain.cancelScheduledValues(now);
      activeMaster.gain.setValueAtTime(activeMaster.gain.value, now);
      activeMaster.gain.linearRampToValueAtTime(0.0001, now + 0.08);
      const oldMaster = activeMaster;
      setTimeout(() => {
        try {
          oldMaster.disconnect();
        } catch {}
      }, 120);
    } catch {}
    activeMaster = null;
  }
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playDestinySliceSound(sliceId: string, volume: number = 0.8) {
  stopDestinySliceSound();
  if (volume <= 0.01) return;

  const ctx = getCtx();
  if (!ctx) return;

  const master = ctx.createGain();
  master.gain.setValueAtTime(Math.min(1, Math.max(0.05, volume)), ctx.currentTime);
  master.connect(ctx.destination);
  activeMaster = master;

  const now = ctx.currentTime;

  switch (sliceId) {
    // 1. THIEF — Real user-provided thief/police alert sound (/sounds/destiny/thief.wav)
    case 'thief': {
      try {
        const audio = new Audio('/sounds/destiny/thief.wav');
        audio.volume = Math.min(1, volume);
        activeAudioEls.push(audio);
        audio.play().catch(() => {});
      } catch {}
      break;
    }

    // 2. PROPOSAL — Real user-provided proposal celebration sound (/sounds/destiny/proposal.wav)
    case 'proposal': {
      try {
        const audio = new Audio('/sounds/destiny/proposal.wav');
        audio.volume = Math.min(1, volume);
        activeAudioEls.push(audio);
        audio.play().catch(() => {});
      } catch {}
      break;
    }

    // 3. FLOWERPOT — Ceramic smash + cartoon dizzy wobble
    case 'flowerpot': {
      // Ceramic shatter burst
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 0.45);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1600, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.45, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(master);
      noise.start(now);

      // Ceramic shard tinkles
      [2400, 3150, 1950, 2850, 3600].forEach((freq, i) => {
        const t = now + 0.04 + i * 0.055;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.14);
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + 0.18);
      });

      // Cartoon dizzy wobble ("vuuu-vuuu")
      const dizzy = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const dg = ctx.createGain();
      dizzy.type = 'sine';
      dizzy.frequency.setValueAtTime(480, now + 0.3);
      dizzy.frequency.linearRampToValueAtTime(340, now + 2.0);
      lfo.frequency.setValueAtTime(6.5, now + 0.3);
      lfoGain.gain.setValueAtTime(85, now + 0.3);
      lfo.connect(lfoGain);
      lfoGain.connect(dizzy.frequency);

      dg.gain.setValueAtTime(0.001, now + 0.3);
      dg.gain.linearRampToValueAtTime(0.24, now + 0.45);
      dg.gain.exponentialRampToValueAtTime(0.001, now + 2.1);

      dizzy.connect(dg);
      dg.connect(master);
      dizzy.start(now + 0.3);
      lfo.start(now + 0.3);
      dizzy.stop(now + 2.15);
      lfo.stop(now + 2.15);
      break;
    }

    // 4. SPORTS CAR — V8 Engine Rev ("VROOOM!") + Victory Horn ("Beep-Beep!")
    case 'car': {
      const eng1 = ctx.createOscillator();
      const eng2 = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const eg = ctx.createGain();
      eng1.type = 'sawtooth';
      eng2.type = 'sawtooth';
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(360, now);
      lp.frequency.linearRampToValueAtTime(1400, now + 0.7);
      lp.frequency.linearRampToValueAtTime(520, now + 1.0);
      lp.frequency.linearRampToValueAtTime(1900, now + 1.65);

      // Two aggressive V8 revs
      eng1.frequency.setValueAtTime(65, now);
      eng1.frequency.exponentialRampToValueAtTime(195, now + 0.7);
      eng1.frequency.exponentialRampToValueAtTime(90, now + 1.0);
      eng1.frequency.exponentialRampToValueAtTime(260, now + 1.65);
      eng1.frequency.exponentialRampToValueAtTime(110, now + 2.0);

      eng2.frequency.setValueAtTime(98, now);
      eng2.frequency.exponentialRampToValueAtTime(292, now + 0.7);
      eng2.frequency.exponentialRampToValueAtTime(135, now + 1.0);
      eng2.frequency.exponentialRampToValueAtTime(390, now + 1.65);
      eng2.frequency.exponentialRampToValueAtTime(165, now + 2.0);

      eg.gain.setValueAtTime(0.01, now);
      eg.gain.linearRampToValueAtTime(0.32, now + 0.15);
      eg.gain.setValueAtTime(0.3, now + 1.75);
      eg.gain.exponentialRampToValueAtTime(0.001, now + 2.05);

      eng1.connect(lp);
      eng2.connect(lp);
      lp.connect(eg);
      eg.connect(master);
      eng1.start(now);
      eng2.start(now);
      eng1.stop(now + 2.1);
      eng2.stop(now + 2.1);

      // Dual-tone victory horn "Beep-Beep!"
      [2.05, 2.28].forEach(offset => {
        [440, 554.37].forEach(freq => {
          const h = ctx.createOscillator();
          const hg = ctx.createGain();
          h.type = 'sawtooth';
          h.frequency.setValueAtTime(freq, now + offset);
          hg.gain.setValueAtTime(0.14, now + offset);
          hg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
          h.connect(hg);
          hg.connect(master);
          h.start(now + offset);
          h.stop(now + offset + 0.18);
        });
      });
      break;
    }

    // 5. JACKPOT — Real Gold Coin Pouring Audio from Profile Treasure Chest (/videos/year.mp4)
    case 'jackpot': {
      try {
        const coinMedia = document.createElement('video');
        coinMedia.src = '/videos/year.mp4';
        coinMedia.playsInline = true;
        coinMedia.loop = true;
        coinMedia.muted = false;
        coinMedia.volume = Math.min(1, volume);
        activeAudioEls.push(coinMedia);
        coinMedia.play().catch(() => {});
      } catch {}
      break;
    }

    // 6. OPEN MANHOLE — Falling whistle + scream.wav + metallic manhole clang
    case 'manhole': {
      // Falling whistle
      const wh = ctx.createOscillator();
      const wg = ctx.createGain();
      wh.type = 'sine';
      wh.frequency.setValueAtTime(1450, now);
      wh.frequency.exponentialRampToValueAtTime(220, now + 0.95);
      wg.gain.setValueAtTime(0.22, now);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
      wh.connect(wg);
      wg.connect(master);
      wh.start(now);
      wh.stop(now + 1.02);

      // Scream audio file
      try {
        const scream = new Audio('/sounds/scream.wav');
        scream.volume = Math.min(1, volume);
        activeAudioEls.push(scream);
        scream.play().catch(() => {});
      } catch {}

      // Metallic manhole cover clang at t = 0.92s
      const clangT = now + 0.92;
      [185, 312, 498, 760].forEach(freq => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(freq, clangT);
        g.gain.setValueAtTime(0.14, clangT);
        g.gain.exponentialRampToValueAtTime(0.001, clangT + 0.65);
        o.connect(g);
        g.connect(master);
        o.start(clangT);
        o.stop(clangT + 0.7);
      });
      break;
    }

    // 7. STORM — Heavy pouring rain + sharp lightning crack + deep rolling thunder (NO sad lose sound)
    case 'storm': {
      // Continuous heavy rain noise (3.6s)
      const rain = ctx.createBufferSource();
      rain.buffer = createNoiseBuffer(ctx, 3.6);
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.setValueAtTime(1850, now);
      rainFilter.Q.setValueAtTime(0.6, now);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.01, now);
      rg.gain.linearRampToValueAtTime(0.28, now + 0.3);
      rg.gain.setValueAtTime(0.26, now + 2.8);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 3.55);
      rain.connect(rainFilter);
      rainFilter.connect(rg);
      rg.connect(master);
      rain.start(now);

      // Sharp lightning crack + deep rolling thunder rumble (2 claps)
      [0.08, 1.35].forEach((offset, idx) => {
        const t = now + offset;
        const crack = ctx.createBufferSource();
        crack.buffer = createNoiseBuffer(ctx, 1.6);
        const thunderFilter = ctx.createBiquadFilter();
        thunderFilter.type = 'lowpass';
        thunderFilter.frequency.setValueAtTime(idx === 0 ? 1200 : 700, t);
        thunderFilter.frequency.exponentialRampToValueAtTime(85, t + 1.45);
        const tg = ctx.createGain();
        tg.gain.setValueAtTime(idx === 0 ? 0.75 : 0.55, t);
        tg.gain.exponentialRampToValueAtTime(0.001, t + 1.55);
        crack.connect(thunderFilter);
        thunderFilter.connect(tg);
        tg.connect(master);
        crack.start(t);
      });
      break;
    }

    // 8. UFO — Sci-fi theremin wobble + alien tractor beam hum
    case 'ufo': {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.linearRampToValueAtTime(920, now + 1.1);
      osc.frequency.linearRampToValueAtTime(540, now + 2.4);

      lfo.frequency.setValueAtTime(8.5, now);
      lfoGain.gain.setValueAtTime(110, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.26, now + 0.15);
      g.gain.setValueAtTime(0.24, now + 2.0);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.45);

      osc.connect(g);
      g.connect(master);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 2.5);
      lfo.stop(now + 2.5);

      // Deep tractor beam hum
      const hum = ctx.createOscillator();
      const hg = ctx.createGain();
      hum.type = 'triangle';
      hum.frequency.setValueAtTime(130, now);
      hg.gain.setValueAtTime(0.16, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
      hum.connect(hg);
      hg.connect(master);
      hum.start(now);
      hum.stop(now + 2.45);
      break;
    }

    // 9. LOVE — Realistic double-beat heartbeat ("güm-güm...") + warm romantic shimmer
    case 'love': {
      [0, 0.85, 1.7].forEach(cycle => {
        // Lub
        const b1 = ctx.createOscillator();
        const g1 = ctx.createGain();
        b1.type = 'sine';
        b1.frequency.setValueAtTime(88, now + cycle);
        b1.frequency.exponentialRampToValueAtTime(42, now + cycle + 0.16);
        g1.gain.setValueAtTime(0.55, now + cycle);
        g1.gain.exponentialRampToValueAtTime(0.001, now + cycle + 0.2);
        b1.connect(g1);
        g1.connect(master);
        b1.start(now + cycle);
        b1.stop(now + cycle + 0.22);

        // Dub
        const b2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        b2.type = 'sine';
        b2.frequency.setValueAtTime(74, now + cycle + 0.22);
        b2.frequency.exponentialRampToValueAtTime(36, now + cycle + 0.38);
        g2.gain.setValueAtTime(0.42, now + cycle + 0.22);
        g2.gain.exponentialRampToValueAtTime(0.001, now + cycle + 0.42);
        b2.connect(g2);
        g2.connect(master);
        b2.start(now + cycle + 0.22);
        b2.stop(now + cycle + 0.44);
      });

      // Warm romantic pad chord
      [392, 493.88, 587.33, 783.99].forEach(freq => {
        const pad = ctx.createOscillator();
        const pg = ctx.createGain();
        pad.type = 'sine';
        pad.frequency.setValueAtTime(freq, now);
        pg.gain.setValueAtTime(0.001, now);
        pg.gain.linearRampToValueAtTime(0.07, now + 0.4);
        pg.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
        pad.connect(pg);
        pg.connect(master);
        pad.start(now);
        pad.stop(now + 2.55);
      });
      break;
    }

    // 10. GENIE — Oriental magical Phrygian scale + swirling smoke shimmer + wish bell
    case 'genie': {
      // Arabian / Phrygian dominant scale (C5, Db5, E5, F5, G5, Ab5, B5, C6)
      const scale = [523.25, 554.37, 659.25, 698.46, 783.99, 830.61, 987.77, 1046.5];
      scale.forEach((freq, i) => {
        const t = now + i * 0.11;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
        osc.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + 0.7);
      });

      // Mystical smoke whoosh
      const smoke = ctx.createBufferSource();
      smoke.buffer = createNoiseBuffer(ctx, 1.8);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(600, now);
      bp.frequency.exponentialRampToValueAtTime(2800, now + 1.4);
      bp.Q.setValueAtTime(3.0, now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.18, now + 0.4);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 1.75);
      smoke.connect(bp);
      bp.connect(sg);
      sg.connect(master);
      smoke.start(now);
      break;
    }
  }
}

// 16-Bit SNES / Mega Drive FM-Synth Web Audio Engine (BGM + SFX)
window.RetroSurvivor = window.RetroSurvivor || {};

(function (RS) {
  class RetroAudio16Bit {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.bgmGain = null;
      this.sfxGain = null;
      this.reverbSend = null;
      this.muted = false;
      this.bgmVolume = 0.30;
      this.sfxVolume = 0.48;
      this.bgmPlaying = false;
      this.bgmMode = 'field'; // 'field' | 'boss'
      this.bgmTimer = null;
      this.step = 0;
      this.noiseBuffer = null;
      this.lastSfxTime = {};
      this.gemPitchCombo = 0;
      this.lastGemTime = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      // 16-bit SNES-style stereo echo / delay bus for lush depth
      const delayL = this.ctx.createDelay();
      const delayR = this.ctx.createDelay();
      delayL.delayTime.value = 0.18;
      delayR.delayTime.value = 0.27;
      const fbL = this.ctx.createGain();
      const fbR = this.ctx.createGain();
      fbL.gain.value = 0.26;
      fbR.gain.value = 0.22;
      const echoFilter = this.ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 2200;
      const echoWet = this.ctx.createGain();
      echoWet.gain.value = 0.24;

      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 1.0;
      this.reverbSend.connect(echoFilter);
      echoFilter.connect(delayL);
      echoFilter.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(delayR);
      delayR.connect(fbR);
      fbR.connect(delayL);
      delayL.connect(echoWet);
      delayR.connect(echoWet);
      echoWet.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmVolume;
      this.bgmGain.connect(this.masterGain);
      this.bgmGain.connect(this.reverbSend);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      // Smooth 16-bit sampled-style noise buffer
      const sampleRate = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, sampleRate, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < sampleRate; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.02);
      }
      return this.muted;
    }

    noteToFreq(note) {
      if (!note) return 0;
      const map = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
      const match = /^([A-G])(#|b)?(\d)$/.exec(note);
      if (!match) return 0;
      let semitone = map[match[1]];
      if (match[2] === '#') semitone += 1;
      if (match[2] === 'b') semitone -= 1;
      const octave = parseInt(match[3], 10);
      const midi = (octave + 1) * 12 + semitone;
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    // 16-bit FM Synth Voice (Mega Drive YM2612 style: Carrier + Modulator + Lowpass)
    playFM(freq, duration, opts = {}) {
      if (!this.ctx || this.muted || freq <= 0) return;
      const {
        carrierType = 'sawtooth',
        modType = 'sine',
        modRatio = 2,
        modIndex = 120,
        volume = 0.18,
        dest = 'sfx',
        startOffset = 0,
        attack = 0.01,
        endFreq = null,
        filterFreq = 3600,
        detune = 0,
      } = opts;

      const now = this.ctx.currentTime + startOffset;
      const carrier = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      carrier.type = carrierType;
      carrier.frequency.setValueAtTime(freq, now);
      if (detune) carrier.detune.setValueAtTime(detune, now);
      if (endFreq && endFreq > 0) {
        carrier.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }

      mod.type = modType;
      mod.frequency.setValueAtTime(freq * modRatio, now);
      modGain.gain.setValueAtTime(modIndex, now);
      modGain.gain.exponentialRampToValueAtTime(Math.max(1, modIndex * 0.15), now + duration);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(300, filterFreq * 0.35), now + duration);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(volume, now + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(filter);
      filter.connect(env);
      env.connect(dest === 'bgm' ? this.bgmGain : this.sfxGain);

      carrier.start(now);
      mod.start(now);
      carrier.stop(now + duration + 0.03);
      mod.stop(now + duration + 0.03);
    }

    // Lush 16-bit SNES Strings / Pad chord voice (detuned dual oscillator)
    playPad(notes, duration, volume = 0.075, dest = 'bgm', startOffset = 0) {
      if (!this.ctx || this.muted) return;
      notes.forEach((n) => {
        const f = this.noteToFreq(n);
        if (!f) return;
        this.playFM(f, duration, {
          carrierType: 'sawtooth',
          modRatio: 1,
          modIndex: 8,
          volume: volume * 0.55,
          dest,
          startOffset,
          attack: 0.04,
          filterFreq: 1650,
          detune: -6,
        });
        this.playFM(f, duration, {
          carrierType: 'triangle',
          modRatio: 2,
          modIndex: 5,
          volume: volume * 0.55,
          dest,
          startOffset,
          attack: 0.04,
          filterFreq: 1850,
          detune: 6,
        });
      });
    }

    playNoise(duration, volume = 0.25, dest = 'sfx', startOffset = 0, filterFreq = 1600, filterType = 'bandpass') {
      if (!this.ctx || this.muted || !this.noiseBuffer) return;
      const now = this.ctx.currentTime + startOffset;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest === 'bgm' ? this.bgmGain : this.sfxGain);

      src.start(now);
      src.stop(now + duration + 0.02);
    }

    canPlaySfx(key, cooldownMs) {
      const now = performance.now();
      if (this.lastSfxTime[key] && now - this.lastSfxTime[key] < cooldownMs) {
        return false;
      }
      this.lastSfxTime[key] = now;
      return true;
    }

    // --- 16-BIT SOUND EFFECTS ---
    playClick() {
      this.init();
      this.playFM(740, 0.07, { carrierType: 'triangle', modRatio: 3, modIndex: 90, volume: 0.22, filterFreq: 4200 });
      this.playFM(1110, 0.09, { carrierType: 'triangle', modRatio: 2, modIndex: 60, volume: 0.18, startOffset: 0.035, filterFreq: 4600 });
    }

    playSword() {
      if (!this.canPlaySfx('sword', 65)) return;
      this.playNoise(0.11, 0.24, 'sfx', 0, 2800, 'highpass');
      this.playFM(520, 0.11, { carrierType: 'sawtooth', modRatio: 1.5, modIndex: 180, volume: 0.16, endFreq: 130, filterFreq: 3200 });
    }

    playFireball() {
      if (!this.canPlaySfx('fireball', 85)) return;
      this.playFM(280, 0.18, { carrierType: 'sawtooth', modRatio: 1.4, modIndex: 240, volume: 0.2, endFreq: 68, filterFreq: 1400 });
      this.playNoise(0.16, 0.22, 'sfx', 0.01, 650, 'lowpass');
    }

    playBow() {
      if (!this.canPlaySfx('bow', 60)) return;
      this.playFM(880, 0.08, { carrierType: 'triangle', modRatio: 2.5, modIndex: 110, volume: 0.2, endFreq: 260, filterFreq: 4000 });
      this.playNoise(0.05, 0.12, 'sfx', 0, 3600, 'highpass');
    }

    playThunder() {
      if (!this.canPlaySfx('thunder', 110)) return;
      this.playNoise(0.32, 0.36, 'sfx', 0, 1200, 'bandpass');
      this.playFM(1200, 0.22, { carrierType: 'sawtooth', modRatio: 3.1, modIndex: 420, volume: 0.18, endFreq: 85, filterFreq: 4800 });
    }

    playAxe() {
      if (!this.canPlaySfx('axe', 85)) return;
      this.playFM(240, 0.12, { carrierType: 'sawtooth', modRatio: 2, modIndex: 150, volume: 0.16, endFreq: 540, filterFreq: 2400 });
    }

    playHit() {
      if (!this.canPlaySfx('hit', 42)) return;
      this.playFM(210, 0.06, { carrierType: 'triangle', modRatio: 2.2, modIndex: 140, volume: 0.16, endFreq: 80, filterFreq: 1800 });
    }

    playCrit() {
      if (!this.canPlaySfx('crit', 55)) return;
      this.playFM(640, 0.08, { carrierType: 'sawtooth', modRatio: 3, modIndex: 220, volume: 0.2, endFreq: 1180, filterFreq: 5000 });
      this.playNoise(0.06, 0.18, 'sfx', 0, 3200, 'bandpass');
    }

    playEnemyDie() {
      if (!this.canPlaySfx('die', 50)) return;
      this.playFM(300, 0.09, { carrierType: 'sawtooth', modRatio: 1.8, modIndex: 160, volume: 0.15, endFreq: 62, filterFreq: 1600 });
    }

    playPlayerHurt() {
      if (!this.canPlaySfx('hurt', 160)) return;
      this.playFM(165, 0.18, { carrierType: 'sawtooth', modRatio: 1.3, modIndex: 260, volume: 0.3, endFreq: 55, filterFreq: 1100 });
      this.playNoise(0.14, 0.28, 'sfx', 0, 500, 'lowpass');
    }

    playGem() {
      if (!this.canPlaySfx('gem', 35)) return;
      const now = performance.now();
      if (now - this.lastGemTime < 440) {
        this.gemPitchCombo = Math.min(this.gemPitchCombo + 1, 12);
      } else {
        this.gemPitchCombo = 0;
      }
      this.lastGemTime = now;
      const base = 700 * Math.pow(1.055, this.gemPitchCombo);
      // 16-bit crystal bell chime
      this.playFM(base, 0.09, { carrierType: 'sine', modRatio: 3.5, modIndex: 140, volume: 0.16, filterFreq: 5200 });
      this.playFM(base * 1.5, 0.11, { carrierType: 'triangle', modRatio: 2, modIndex: 80, volume: 0.12, startOffset: 0.025, filterFreq: 5200 });
    }

    playCoin() {
      if (!this.canPlaySfx('coin', 50)) return;
      this.playFM(988, 0.08, { carrierType: 'sine', modRatio: 4, modIndex: 180, volume: 0.2, filterFreq: 5500 });
      this.playFM(1319, 0.18, { carrierType: 'sine', modRatio: 3, modIndex: 150, volume: 0.2, startOffset: 0.055, filterFreq: 5500 });
    }

    // Diablo-style Loot Drop Chime!
    playLootDrop(rarity) {
      this.init();
      if (rarity === 'mythic') {
        // Grand Mythic celestial arpeggio!
        const notes = ['C5', 'E5', 'G5', 'B5', 'D6', 'F#6', 'G6', 'C7'];
        notes.forEach((n, i) => {
          this.playFM(this.noteToFreq(n), 0.7, {
            carrierType: 'sawtooth',
            modRatio: 3.5,
            modIndex: 260,
            volume: 0.25,
            startOffset: i * 0.05,
            filterFreq: 6500,
          });
        });
      } else if (rarity === 'legendary') {
        // Iconic radiant orchestral bell chord!
        const notes = ['C5', 'G5', 'B5', 'D6', 'G6'];
        notes.forEach((n, i) => {
          this.playFM(this.noteToFreq(n), 0.55, {
            carrierType: 'sine',
            modRatio: 3.5,
            modIndex: 220,
            volume: 0.24,
            startOffset: i * 0.055,
            filterFreq: 6000,
          });
        });
      } else if (rarity === 'rare') {
        const notes = ['E5', 'B5', 'E6'];
        notes.forEach((n, i) => {
          this.playFM(this.noteToFreq(n), 0.3, {
            carrierType: 'triangle',
            modRatio: 3,
            modIndex: 150,
            volume: 0.2,
            startOffset: i * 0.06,
            filterFreq: 5200,
          });
        });
      } else {
        this.playFM(620, 0.14, { carrierType: 'triangle', modRatio: 2.5, modIndex: 110, volume: 0.18, filterFreq: 3800 });
      }
    }

    playEquip() {
      this.init();
      this.playNoise(0.05, 0.18, 'sfx', 0, 2600, 'bandpass');
      this.playFM(440, 0.09, { carrierType: 'triangle', modRatio: 2, modIndex: 120, volume: 0.22, endFreq: 660, filterFreq: 3600 });
    }

    playHeal() {
      const notes = ['C5', 'E5', 'G5', 'B5', 'C6'];
      notes.forEach((n, i) => {
        this.playFM(this.noteToFreq(n), 0.16, {
          carrierType: 'sine', modRatio: 2, modIndex: 80, volume: 0.22, startOffset: i * 0.055, filterFreq: 4500,
        });
      });
    }

    playMagnet() {
      for (let i = 0; i < 6; i++) {
        this.playFM(340 + i * 130, 0.1, { carrierType: 'sawtooth', modRatio: 2, modIndex: 110, volume: 0.15, startOffset: i * 0.04, filterFreq: 4000 });
      }
    }

    playBomb() {
      this.playNoise(0.55, 0.48, 'sfx', 0, 420, 'lowpass');
      this.playFM(135, 0.5, { carrierType: 'sawtooth', modRatio: 1.2, modIndex: 320, volume: 0.34, endFreq: 28, filterFreq: 900 });
    }

    playLevelUp() {
      const melody = [['C5', 0.09, 0.0], ['E5', 0.09, 0.075], ['G5', 0.09, 0.15], ['B5', 0.09, 0.225], ['C6', 0.35, 0.3]];
      melody.forEach(([n, d, t]) => {
        this.playFM(this.noteToFreq(n), d, { carrierType: 'sawtooth', modRatio: 2, modIndex: 140, volume: 0.22, startOffset: t, filterFreq: 4200 });
      });
    }

    playChestFanfare() {
      const notes = [
        ['G4', 0.12, 0.0], ['C5', 0.12, 0.1], ['E5', 0.12, 0.2], ['G5', 0.2, 0.3],
        ['E5', 0.11, 0.5], ['G5', 0.11, 0.6], ['A5', 0.11, 0.7], ['B5', 0.11, 0.8], ['C6', 0.6, 0.9],
      ];
      notes.forEach(([n, d, t]) => {
        const f = this.noteToFreq(n);
        this.playFM(f, d, { carrierType: 'sawtooth', modRatio: 2, modIndex: 160, volume: 0.22, startOffset: t, filterFreq: 4400 });
        this.playFM(f * 0.5, d, { carrierType: 'triangle', modRatio: 1, modIndex: 50, volume: 0.2, startOffset: t, filterFreq: 2000 });
      });
    }

    playEvolution() {
      const notes = ['C5', 'D5', 'E5', 'G5', 'A5', 'B5', 'C6', 'E6', 'G6'];
      notes.forEach((n, i) => {
        this.playFM(this.noteToFreq(n), 0.2, { carrierType: 'sine', modRatio: 3, modIndex: 180, volume: 0.22, startOffset: i * 0.065, filterFreq: 5600 });
      });
    }

    playGameOver() {
      const notes = [['E4', 0.24, 0.0], ['D#4', 0.24, 0.22], ['D4', 0.24, 0.44], ['C#4', 0.65, 0.66]];
      notes.forEach(([n, d, t]) => {
        this.playFM(this.noteToFreq(n), d, { carrierType: 'sawtooth', modRatio: 1.5, modIndex: 90, volume: 0.22, startOffset: t, filterFreq: 1800 });
      });
    }

    playVictory() {
      const notes = [
        ['C5', 0.12, 0.0], ['C5', 0.12, 0.12], ['C5', 0.12, 0.24],
        ['G5', 0.26, 0.36], ['E5', 0.15, 0.62], ['G5', 0.15, 0.78], ['C6', 0.65, 0.94]
      ];
      notes.forEach(([n, d, t]) => {
        const f = this.noteToFreq(n);
        this.playFM(f, d, { carrierType: 'sawtooth', modRatio: 2, modIndex: 160, volume: 0.24, startOffset: t, filterFreq: 4600 });
        this.playFM(f * 0.5, d, { carrierType: 'triangle', modRatio: 1, modIndex: 40, volume: 0.2, startOffset: t, filterFreq: 2000 });
      });
    }

    // --- 16-BIT SNES / MEGA DRIVE BGM SEQUENCER ---
    startBgm(mode = 'field') {
      this.init();
      if (this.bgmPlaying && this.bgmMode === mode) return;
      this.stopBgm();
      this.bgmMode = mode;
      this.bgmPlaying = true;
      this.step = 0;

      // Heroic 16-bit JRPG Adventure Theme (Lead Brass + Arp Bell + Strings Pad + FM Bass + Drums)
      const fieldLead = [
        'E5', null, 'G5', 'A5', 'B5', null, 'A5', 'G5',
        'E5', 'D5', 'E5', 'G5', 'A5', null, null, null,
        'D5', null, 'F#5', 'G5', 'A5', null, 'G5', 'F#5',
        'E5', 'G5', 'B5', 'A5', 'G5', null, 'E5', null,
        'C5', null, 'E5', 'G5', 'C6', null, 'B5', 'A5',
        'B5', null, 'G5', 'E5', 'D5', null, 'B4', null,
        'A4', 'C5', 'E5', 'A5', 'G5', 'F#5', 'E5', 'D5',
        'E5', null, 'G5', 'B5', 'E6', null, null, null,
      ];
      const fieldBass = [
        'E2', 'E3', 'E2', 'E3', 'G2', 'G3', 'G2', 'G3',
        'A2', 'A3', 'A2', 'A3', 'B2', 'A2', 'G2', 'F#2',
        'D2', 'D3', 'D2', 'D3', 'F#2', 'F#3', 'F#2', 'F#3',
        'E2', 'E3', 'G2', 'G3', 'B2', 'B3', 'E2', 'E3',
        'C2', 'C3', 'C2', 'C3', 'G2', 'G3', 'G2', 'G3',
        'E2', 'E3', 'E2', 'E3', 'B1', 'B2', 'B1', 'B2',
        'A1', 'A2', 'C2', 'C3', 'D2', 'D3', 'F#2', 'F#3',
        'E2', 'E3', 'G2', 'G3', 'B2', 'B3', 'E2', null,
      ];
      const fieldChords = {
        0: ['E4', 'G4', 'B4'],
        8: ['A4', 'C5', 'E5'],
        16: ['D4', 'F#4', 'A4'],
        24: ['E4', 'G4', 'B4'],
        32: ['C4', 'E4', 'G4'],
        40: ['E4', 'G4', 'B4'],
        48: ['A4', 'C5', 'E5'],
        56: ['E4', 'G4', 'B4'],
      };

      // Intense 16-bit Boss Battle Theme
      const bossLead = [
        'E5', 'E5', 'F5', 'E5', 'D#5', 'E5', 'G5', 'F5',
        'E5', 'D5', 'C5', 'B4', 'C5', 'D5', 'E5', null,
        'A5', 'A5', 'A#5', 'A5', 'G#5', 'A5', 'C6', 'B5',
        'A5', 'G5', 'F5', 'E5', 'D#5', 'E5', 'B5', null,
      ];
      const bossBass = [
        'E2', 'E3', 'E2', 'E3', 'F2', 'F3', 'E2', 'D#2',
        'E2', 'E3', 'G2', 'G3', 'A2', 'G2', 'F2', 'E2',
        'A1', 'A2', 'A1', 'A2', 'A#1', 'A#2', 'A1', 'G1',
        'F1', 'F2', 'E1', 'E2', 'B1', 'B2', 'B1', 'B2',
      ];
      const bossChords = {
        0: ['E4', 'G4', 'B4'],
        8: ['C4', 'E4', 'A4'],
        16: ['A4', 'C5', 'E5'],
        24: ['F4', 'A4', 'B4'],
      };

      const tempoMs = mode === 'boss' ? 122 : 140;

      this.bgmTimer = setInterval(() => {
        if (!this.bgmPlaying || this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const lead = mode === 'boss' ? bossLead : fieldLead;
        const bass = mode === 'boss' ? bossBass : fieldBass;
        const chords = mode === 'boss' ? bossChords : fieldChords;
        const idx = this.step % lead.length;
        const stepSec = tempoMs / 1000;

        // 1. FM Brass/Synth Lead
        if (lead[idx]) {
          this.playFM(this.noteToFreq(lead[idx]), stepSec * 1.15, {
            carrierType: 'sawtooth',
            modRatio: 2,
            modIndex: mode === 'boss' ? 190 : 120,
            volume: 0.13,
            dest: 'bgm',
            filterFreq: 3400,
          });
        }

        // 2. Punchy FM Slap Bass
        if (bass[idx]) {
          this.playFM(this.noteToFreq(bass[idx]), stepSec * 0.9, {
            carrierType: 'triangle',
            modRatio: 1,
            modIndex: 85,
            volume: 0.24,
            dest: 'bgm',
            filterFreq: 950,
          });
        }

        // 3. SNES Warm Strings Pad on bar boundaries
        if (chords[idx]) {
          this.playPad(chords[idx], stepSec * 7.6, 0.065, 'bgm');
        }

        // 4. Shimmering 16-bit Harp/Bell Arpeggio on off-beats
        if (idx % 2 === 1) {
          const barStart = Math.floor(idx / 8) * 8;
          const chord = chords[barStart];
          if (chord) {
            const arpNote = chord[Math.floor(idx / 2) % chord.length];
            this.playFM(this.noteToFreq(arpNote) * 2, stepSec * 0.85, {
              carrierType: 'sine',
              modRatio: 3,
              modIndex: 60,
              volume: 0.045,
              dest: 'bgm',
              filterFreq: 4200,
            });
          }
        }

        // 5. 16-bit Punchy Drums
        if (idx % 4 === 0) {
          this.playFM(135, 0.08, { carrierType: 'sine', modRatio: 1, modIndex: 30, volume: 0.3, dest: 'bgm', endFreq: 38, filterFreq: 600 });
        } else if (idx % 4 === 2) {
          this.playNoise(0.08, 0.16, 'bgm', 0, 2100, 'bandpass');
          this.playFM(210, 0.05, { carrierType: 'triangle', modRatio: 1, modIndex: 20, volume: 0.12, dest: 'bgm', endFreq: 110, filterFreq: 1200 });
        } else {
          this.playNoise(0.03, 0.055, 'bgm', 0, 6200, 'highpass');
        }

        this.step++;
      }, tempoMs);
    }

    stopBgm() {
      this.bgmPlaying = false;
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
  }

  RS.audio = new RetroAudio16Bit();
})(window.RetroSurvivor);

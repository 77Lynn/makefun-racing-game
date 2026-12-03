// Procedural WebAudio: engine, tyre noise, signals and short jingles. No assets.

export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.engineOscillator = null;
    this.engineGain = null;
    this.skidGain = null;
    this.muted = false;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.34;
      this.master.connect(this.context.destination);

      this.engineOscillator = this.context.createOscillator();
      this.engineOscillator.type = 'sawtooth';
      this.engineOscillator.frequency.value = 52;
      const engineFilter = this.context.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      this.engineGain = this.context.createGain();
      this.engineGain.gain.value = 0.025;
      this.engineOscillator.connect(engineFilter).connect(this.engineGain).connect(this.master);
      this.engineOscillator.start();

      const buffer = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const noiseFilter = this.context.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 880;
      noiseFilter.Q.value = 0.8;
      this.skidGain = this.context.createGain();
      this.skidGain.gain.value = 0;
      noise.connect(noiseFilter).connect(this.skidGain).connect(this.master);
      noise.start();
    } catch {
      this.context = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : 0.34, this.context.currentTime, 0.03);
  }

  update(speedPercent, drifting, offRoad, racing) {
    if (!this.context || !this.engineOscillator) return;
    const now = this.context.currentTime;
    const frequency = 48 + speedPercent * 148;
    this.engineOscillator.frequency.setTargetAtTime(frequency, now, 0.06);
    this.engineGain.gain.setTargetAtTime(racing ? 0.018 + speedPercent * 0.045 : 0.008, now, 0.08);
    const skid = racing && (drifting || offRoad) ? 0.055 + speedPercent * 0.05 : 0;
    this.skidGain.gain.setTargetAtTime(skid, now, 0.05);
  }

  beep(frequency = 440, duration = 0.12, type = 'square', volume = 0.14, delay = 0) {
    if (!this.context || !this.master) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  jingle(kind) {
    if (kind === 'count') this.beep(392, 0.13, 'square', 0.16);
    if (kind === 'go') this.beep(784, 0.34, 'square', 0.18);
    if (kind === 'lap') {
      this.beep(523, 0.10, 'triangle', 0.15);
      this.beep(659, 0.12, 'triangle', 0.15, 0.09);
    }
    if (kind === 'bonus') this.beep(988, 0.10, 'sine', 0.16);
    if (kind === 'finish') {
      [523, 659, 784, 1047].forEach((note, i) => this.beep(note, 0.22, 'triangle', 0.16, i * 0.12));
    }
  }
}

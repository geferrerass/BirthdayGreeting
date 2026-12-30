/* Local-only breath detection. No microphone audio leaves the browser. */
(function (root) {
  'use strict';
  class BreathDetector {
    constructor() {
      this.calibration = 0;
      this.samples = [];
      this.noise = 0.003;
      this.charge = 0;
      this.ready = false;
    }
    step(rms, airRatio, elapsedMs) {
      const dt = Math.max(0, Math.min(60, elapsedMs));
      if (!this.ready) {
        this.samples.push(rms);
        this.calibration += dt;
        if (this.calibration >= 700) {
          const sorted = this.samples.slice().sort((a,b)=>a-b);
          this.noise = Math.max(.001, sorted[Math.floor(sorted.length * .5)] || 0);
          this.ready = true;
        }
        return { ready: this.ready, level: 0, blowing: false, extinguish: false };
      }
      const threshold = Math.max(.013, this.noise * 2.5 + .007);
      // Air turbulence is normally broadband. Strong wind can also be low-frequency.
      const blowing = rms > threshold && (airRatio > .14 || rms > threshold * 1.75);
      if (blowing) this.charge += dt;
      else {
        this.charge = Math.max(0, this.charge - dt * 1.6);
        if (rms < threshold * .65) this.noise = Math.max(.001, this.noise * .985 + rms * .015);
      }
      const level = Math.min(1, Math.max(0, (rms - threshold * .55) / (threshold * 2.8)));
      const extinguish = this.charge >= 185;
      if (extinguish) this.charge = 0;
      return {ready:true, level, blowing, extinguish};
    }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = BreathDetector;
  else root.BreathDetector = BreathDetector;
})(typeof window !== 'undefined' ? window : globalThis);

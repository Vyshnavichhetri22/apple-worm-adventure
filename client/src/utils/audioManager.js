/**
 * Procedural WebAudio Sound System for Apple Worm Adventure.
 * 
 * Generates all game sound effects and ambient procedural background music
 * using oscillators, noise buffers, gain envelopes, and biquad filters.
 * Zero external audio file dependencies.
 * Complies with browser autoplay policies by lazy-initializing the AudioContext
 * on the first user interaction.
 */

class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.hasUserInteracted = false;
    this.lastStepTime = 0;

    // Background Music State
    this.currentTrack = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.activeNodes = new Set();

    // Load persisted mute preference from localStorage
    try {
      const saved = localStorage.getItem('apple_worm_sfx_muted');
      if (saved !== null) {
        this.muted = saved === 'true';
      }
    } catch {
      this.muted = false;
    }

    // Mobile & tab lifecycle safety: resume suspended context on focus / visibility
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.handleVisibilityResume();
        }
      });
      window.addEventListener('focus', () => {
        this.handleVisibilityResume();
      });
    }
  }

  /**
   * Initializes or resumes the AudioContext on user gesture.
   */
  initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        /* Browser autoplay or background policy restriction */
      });
    }
    this.hasUserInteracted = true;
  }

  /**
   * Safe mobile/tab visibility resumption handler.
   */
  handleVisibilityResume() {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended' && this.hasUserInteracted) {
      this.ctx.resume().catch(() => {
        /* Background tab policy */
      });
    }
  }

  isMuted() {
    return this.muted;
  }

  setMuted(value) {
    this.muted = Boolean(value);
    try {
      localStorage.setItem('apple_worm_sfx_muted', String(this.muted));
    } catch {
      /* LocalStorage may be unavailable in private browsing */
    }

    if (this.muted) {
      this.stopMusic(false); // Silence music but retain currentTrack for resume
    } else if (this.currentTrack && this.hasUserInteracted) {
      this.resumeMusic();
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /**
   * Tracks an active node to ensure proper cleanup on stop or unmount.
   */
  _registerNode(node) {
    if (!node) return;
    this.activeNodes.add(node);
  }

  /**
   * Safely disconnects and unregisters an active audio node.
   */
  _unregisterNode(node) {
    if (!node) return;
    try {
      node.disconnect();
    } catch {
      /* Node may already be disconnected */
    }
    this.activeNodes.delete(node);
  }

  /**
   * Safe helper to execute an audio synthesis routine.
   * Catches any browser environment errors silently.
   */
  _play(fn) {
    if (this.muted) return;
    try {
      this.initContext();
      if (!this.ctx || this.ctx.state !== 'running') return;
      fn(this.ctx, this.ctx.currentTime);
    } catch {
      // Graceful fallback: audio failure never interrupts gameplay
    }
  }

  /**
   * Procedural Apple Collection Chime:
   * Unique synthesized pitch and harmonic tone for each collectible apple type.
   */
  playAppleCollect(appleType = 'normal') {
    this._play((ctx, t) => {
      switch (appleType) {
        case 'golden': {
          // Bright dual bell with golden sparkle shimmer
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(880, t); // A5
          osc1.frequency.exponentialRampToValueAtTime(1320, t + 0.12);

          osc2.type = 'triangle';
          osc2.frequency.setValueAtTime(1760, t + 0.04);
          osc2.frequency.exponentialRampToValueAtTime(2640, t + 0.22);

          gain.gain.setValueAtTime(0.2, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);

          this._registerNode(osc1);
          this._registerNode(osc2);
          this._registerNode(gain);

          osc1.onended = () => {
            this._unregisterNode(osc1);
            this._unregisterNode(osc2);
            this._unregisterNode(gain);
          };

          osc1.start(t);
          osc2.start(t + 0.04);
          osc1.stop(t + 0.35);
          osc2.stop(t + 0.35);
          break;
        }

        case 'mega': {
          // Rich, resonant power chord for +2 mega growth
          [330, 440, 660].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.2);

            gain.gain.setValueAtTime(0.12, t + idx * 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

            osc.connect(gain);
            gain.connect(ctx.destination);

            this._registerNode(osc);
            this._registerNode(gain);

            osc.onended = () => {
              this._unregisterNode(osc);
              this._unregisterNode(gain);
            };

            osc.start(t + idx * 0.03);
            osc.stop(t + 0.32);
          });
          break;
        }

        case 'time': {
          // Crisp, high-frequency crystal ping (clock pulse)
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1046, t); // C6
          osc.frequency.setValueAtTime(1568, t + 0.08); // G6

          gain.gain.setValueAtTime(0.18, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

          osc.connect(gain);
          gain.connect(ctx.destination);

          this._registerNode(osc);
          this._registerNode(gain);

          osc.onended = () => {
            this._unregisterNode(osc);
            this._unregisterNode(gain);
          };

          osc.start(t);
          osc.stop(t + 0.25);
          break;
        }

        case 'mystery': {
          // Cosmic vibrato frequency modulation sweep
          const osc = ctx.createOscillator();
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          const gain = ctx.createGain();

          lfo.frequency.setValueAtTime(24, t);
          lfoGain.gain.setValueAtTime(60, t);
          lfo.connect(osc.frequency);

          osc.type = 'sine';
          osc.frequency.setValueAtTime(523, t);
          osc.frequency.exponentialRampToValueAtTime(1046, t + 0.28);

          gain.gain.setValueAtTime(0.18, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

          osc.connect(gain);
          gain.connect(ctx.destination);

          this._registerNode(osc);
          this._registerNode(lfo);
          this._registerNode(lfoGain);
          this._registerNode(gain);

          osc.onended = () => {
            this._unregisterNode(osc);
            this._unregisterNode(lfo);
            this._unregisterNode(lfoGain);
            this._unregisterNode(gain);
          };

          lfo.start(t);
          osc.start(t);
          lfo.stop(t + 0.32);
          osc.stop(t + 0.32);
          break;
        }

        case 'normal':
        default: {
          // Clean cheerful pop chime (F#5 -> A5)
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(587, t);
          osc.frequency.exponentialRampToValueAtTime(880, t + 0.1);

          gain.gain.setValueAtTime(0.18, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

          osc.connect(gain);
          gain.connect(ctx.destination);

          this._registerNode(osc);
          this._registerNode(gain);

          osc.onended = () => {
            this._unregisterNode(osc);
            this._unregisterNode(gain);
          };

          osc.start(t);
          osc.stop(t + 0.18);
          break;
        }
      }
    });
  }

  /**
   * Procedural Key Collection:
   * Bright, metallic ascending two-tone bell chime.
   */
  playKeyCollect() {
    this._play((ctx, t) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(1046.5, t); // C6
      osc1.frequency.exponentialRampToValueAtTime(1318.5, t + 0.1); // E6

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(2093, t + 0.08); // C7
      osc2.frequency.exponentialRampToValueAtTime(2637, t + 0.22); // E7

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      this._registerNode(osc1);
      this._registerNode(osc2);
      this._registerNode(gain);

      osc1.onended = () => {
        this._unregisterNode(osc1);
        this._unregisterNode(osc2);
        this._unregisterNode(gain);
      };

      osc1.start(t);
      osc2.start(t + 0.08);
      osc1.stop(t + 0.35);
      osc2.stop(t + 0.35);
    });
  }

  /**
   * Procedural Gate Unlocking:
   * Heavy stone sliding and mechanical latch opening.
   */
  playGateUnlock() {
    this._play((ctx, t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(440, t + 0.18);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, t);
      filter.frequency.exponentialRampToValueAtTime(1800, t + 0.18);

      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      this._registerNode(osc);
      this._registerNode(filter);
      this._registerNode(gain);

      osc.onended = () => {
        this._unregisterNode(osc);
        this._unregisterNode(filter);
        this._unregisterNode(gain);
      };

      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /**
   * Procedural Stone Push:
   * Earthy gravel scrape and low rumble.
   */
  playStonePush() {
    this._play((ctx, t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.12);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, t);

      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      this._registerNode(osc);
      this._registerNode(filter);
      this._registerNode(gain);

      osc.onended = () => {
        this._unregisterNode(osc);
        this._unregisterNode(filter);
        this._unregisterNode(gain);
      };

      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  /**
   * Procedural Pit Bridging / Stone Drop:
   * Deep hollow thud as the boulder fills the pit.
   */
  playPitFill() {
    this._play((ctx, t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(50, t + 0.25);

      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      this._registerNode(osc);
      this._registerNode(gain);

      osc.onended = () => {
        this._unregisterNode(osc);
        this._unregisterNode(gain);
      };

      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  /**
   * Procedural Subtle Worm Movement Step:
   * Ultra-soft, low amplitude tap throttled to ~75ms to prevent machine-gun clipping.
   */
  playStep() {
    const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    if (now - this.lastStepTime < 75) return;
    this.lastStepTime = now;

    this._play((ctx, t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.035);

      gain.gain.setValueAtTime(0.04, t); // Very quiet
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);

      osc.connect(gain);
      gain.connect(ctx.destination);

      this._registerNode(osc);
      this._registerNode(gain);

      osc.onended = () => {
        this._unregisterNode(osc);
        this._unregisterNode(gain);
      };

      osc.start(t);
      osc.stop(t + 0.035);
    });
  }

  /**
   * Procedural Undo Sound:
   * Soft upward rewind effect with mechanical tape flutter.
   */
  playUndo() {
    this._play((ctx, t) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(240, t);
      osc1.frequency.exponentialRampToValueAtTime(520, t + 0.12);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(360, t);
      osc2.frequency.exponentialRampToValueAtTime(780, t + 0.12);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      this._registerNode(osc1);
      this._registerNode(osc2);
      this._registerNode(gain);

      osc1.onended = () => {
        this._unregisterNode(osc1);
        this._unregisterNode(osc2);
        this._unregisterNode(gain);
      };

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.14);
      osc2.stop(t + 0.14);
    });
  }

  /**
   * Procedural Hint Sound:
   * Gentle discovery chime evoking a spark of insight.
   */
  playHint() {
    this._play((ctx, t) => {
      const notes = [659.25, 987.77, 1318.5]; // E5, B5, E6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t + idx * 0.07;

        osc.type = idx === 2 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        this._registerNode(osc);
        this._registerNode(gain);

        osc.onended = () => {
          this._unregisterNode(osc);
          this._unregisterNode(gain);
        };

        osc.start(start);
        osc.stop(start + 0.35);
      });
    });
  }

  /**
   * Procedural Booster Sound:
   * Energetic rising 5-note power-up pulse with dynamic filter sweep.
   */
  playBooster() {
    this._play((ctx, t) => {
      const freqs = [220, 330, 440, 660, 880];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(600, t);
      filter.frequency.exponentialRampToValueAtTime(2800, t + 0.28);

      this._registerNode(filter);

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t + idx * 0.045;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.15, start + 0.15);

        gain.gain.setValueAtTime(0.15, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        this._registerNode(osc);
        this._registerNode(gain);

        osc.onended = () => {
          this._unregisterNode(osc);
          this._unregisterNode(gain);
          if (idx === freqs.length - 1) {
            this._unregisterNode(filter);
          }
        };

        osc.start(start);
        osc.stop(start + 0.22);
      });
    });
  }

  /**
   * Procedural Portal Entry Sound:
   * Magical swirling vortex transition played right before the victory fanfare.
   */
  playPortalEnter() {
    this._play((ctx, t) => {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      // LFO tremolo creates a swirling vortex feel
      lfo.frequency.setValueAtTime(12, t);
      lfoGain.gain.setValueAtTime(80, t);
      lfo.connect(osc.frequency);

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.38);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, t);
      filter.frequency.exponentialRampToValueAtTime(300, t + 0.38);

      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      // High crystal sheen shimmer
      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(1046, t);
      shimmer.frequency.exponentialRampToValueAtTime(2093, t + 0.3);
      shimmerGain.gain.setValueAtTime(0.08, t);
      shimmerGain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      shimmer.connect(shimmerGain);
      shimmerGain.connect(ctx.destination);

      this._registerNode(osc);
      this._registerNode(lfo);
      this._registerNode(lfoGain);
      this._registerNode(filter);
      this._registerNode(gain);
      this._registerNode(shimmer);
      this._registerNode(shimmerGain);

      osc.onended = () => {
        this._unregisterNode(osc);
        this._unregisterNode(lfo);
        this._unregisterNode(lfoGain);
        this._unregisterNode(filter);
        this._unregisterNode(gain);
        this._unregisterNode(shimmer);
        this._unregisterNode(shimmerGain);
      };

      lfo.start(t);
      osc.start(t);
      shimmer.start(t);

      lfo.stop(t + 0.42);
      osc.stop(t + 0.42);
      shimmer.stop(t + 0.35);
    });
  }

  /**
   * Procedural Hazard Collision / Failure Thud:
   * Punchy impact followed by descending chromatic bass drop.
   */
  playHazardCollision(reason = 'HIT_SPIKE') {
    this._play((ctx, t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = reason === 'HIT_SPIKE' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.35);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, t);
      filter.frequency.exponentialRampToValueAtTime(120, t + 0.35);

      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      this._registerNode(osc);
      this._registerNode(filter);
      this._registerNode(gain);

      osc.onended = () => {
        this._unregisterNode(osc);
        this._unregisterNode(filter);
        this._unregisterNode(gain);
      };

      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /**
   * Procedural Victory Fanfare:
   * Joyful 4-note ascending chord arpeggio with sparkling harmonic release.
   */
  playVictory() {
    this._play((ctx, t) => {
      // Arpeggio notes: C5, E5, G5, C6
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t + i * 0.1;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.18, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);

        osc.connect(gain);
        gain.connect(ctx.destination);

        this._registerNode(osc);
        this._registerNode(gain);

        osc.onended = () => {
          this._unregisterNode(osc);
          this._unregisterNode(gain);
        };

        osc.start(start);
        osc.stop(start + 0.45);
      });

      // Shimmer chord release on C6
      const chord = [1046.5, 1318.5, 1568.0];
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t + 0.42;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.12, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.7);

        osc.connect(gain);
        gain.connect(ctx.destination);

        this._registerNode(osc);
        this._registerNode(gain);

        osc.onended = () => {
          this._unregisterNode(osc);
          this._unregisterNode(gain);
        };

        osc.start(start);
        osc.stop(start + 0.7);
      });
    });
  }

  /* =========================================================================
   * PROCEDURAL BACKGROUND MUSIC SYSTEM
   * Original, ambient, lightweight, non-repetitive synthesizer loops.
   * ========================================================================= */

  /**
   * Starts an ambient procedural music track.
   * Complies with autoplay policies: does not start until the first user interaction.
   */
  startMusic(trackName = 'adventure_map') {
    this.currentTrack = trackName;
    if (this.muted) return;

    this.initContext();
    if (!this.ctx || this.ctx.state !== 'running') {
      // Autoplay blocked or context suspended; will automatically start on user interaction
      return;
    }

    // Clean up any existing music timer or notes before starting new loop
    this.stopMusic(false);
    this.currentTrack = trackName;
    this.musicStep = 0;

    this._scheduleNextMusicNote();
  }

  /**
   * Pauses / stops background music cleanly.
   * If resetTrack is false, keeps currentTrack state so unmuting can resume it.
   */
  stopMusic(resetTrack = true) {
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    if (resetTrack) {
      this.currentTrack = null;
    }
  }

  /**
   * Resumes previously configured music track if not muted.
   */
  resumeMusic() {
    if (this.currentTrack && !this.muted) {
      this.startMusic(this.currentTrack);
    }
  }

  /**
   * Schedules the next ambient procedural note sequence.
   */
  _scheduleNextMusicNote() {
    if (this.muted || !this.currentTrack) return;

    try {
      if (!this.ctx || this.ctx.state !== 'running') {
        this.initContext();
        if (!this.ctx || this.ctx.state !== 'running') {
          // Retry later when context is resumed
          this.musicTimer = setTimeout(() => this._scheduleNextMusicNote(), 500);
          return;
        }
      }

      const t = this.ctx.currentTime;

      if (this.currentTrack === 'adventure_map') {
        // Peaceful, tranquil pentatonic kalimba/chime sequence
        // Notes: C4, E4, G4, A4, C5, D5, E5, G5
        const melody = [
          261.63, 0, 329.63, 392.00,
          0, 440.00, 523.25, 0,
          659.25, 523.25, 392.00, 0,
          329.63, 0, 392.00, 261.63,
          0, 0, 329.63, 440.00,
          523.25, 0, 659.25, 783.99,
          0, 659.25, 523.25, 0,
          440.00, 392.00, 0, 0
        ];

        const noteIndex = this.musicStep % melody.length;
        const freq = melody[noteIndex];
        this.musicStep++;

        if (freq > 0) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const filter = this.ctx.createBiquadFilter();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1400, t);

          // Very soft ambient volume: 0.025 master level
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(0.025, t + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.ctx.destination);

          this._registerNode(osc);
          this._registerNode(gain);

          osc.onended = () => {
            this._unregisterNode(osc);
            this._unregisterNode(filter);
            this._unregisterNode(gain);
          };

          osc.start(t);
          osc.stop(t + 0.65);
        }

        // Each step runs every 460ms for a gentle, relaxing cadence
        this.musicTimer = setTimeout(() => {
          this._scheduleNextMusicNote();
        }, 460);
      } else if (this.currentTrack === 'victory') {
        // Warm, cozy celebratory chord arpeggios
        // Chords: Cmaj (C-E-G), Fmaj (F-A-C), Gmaj (G-B-D), Cmaj (C-E-G-C)
        const victoryPhrases = [
          [261.63, 329.63, 392.00],       // C4, E4, G4
          [349.23, 440.00, 523.25],       // F4, A4, C5
          [392.00, 493.88, 587.33],       // G4, B4, D5
          [523.25, 659.25, 783.99, 1046.5] // C5, E5, G5, C6
        ];

        const phraseIndex = this.musicStep % victoryPhrases.length;
        const chord = victoryPhrases[phraseIndex];
        this.musicStep++;

        chord.forEach((freq, i) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const start = t + i * 0.12;

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, start);

          gain.gain.setValueAtTime(0.001, start);
          gain.gain.linearRampToValueAtTime(0.03, start + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.85);

          osc.connect(gain);
          gain.connect(this.ctx.destination);

          this._registerNode(osc);
          this._registerNode(gain);

          osc.onended = () => {
            this._unregisterNode(osc);
            this._unregisterNode(gain);
          };

          osc.start(start);
          osc.stop(start + 0.85);
        });

        // Loop phrase every 1200ms
        this.musicTimer = setTimeout(() => {
          this._scheduleNextMusicNote();
        }, 1200);
      }
    } catch {
      // Graceful fallback: audio failure never interrupts gameplay
    }
  }

  /**
   * Stops all active sounds and music. Useful on unmount or level restart.
   */
  stopAll() {
    this.stopMusic(true);
    this.activeNodes.forEach((node) => {
      try {
        if (typeof node.stop === 'function') node.stop();
        node.disconnect();
      } catch {
        /* Ignore already stopped/disconnected nodes */
      }
    });
    this.activeNodes.clear();
  }
}

export const audioManager = new AudioManager();
export default audioManager;

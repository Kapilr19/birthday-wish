/* ==========================================================================
   WISHING WELL & BIRTHDAY SURPRISE ENGINE
   ========================================================================== */

// Global Configuration
const CONFIG = {
  BPM: 105,
  NOTES: {
    'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'Bb4': 466.16, 'C5': 523.25,
    'Db5': 554.37, 'D5': 587.33, 'Eb5': 622.25, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99, 'A5': 880.00
  },
  MELODY: [
    { note: 'C4', dur: 0.75 }, { note: 'C4', dur: 0.25 }, { note: 'D4', dur: 1 }, { note: 'C4', dur: 1 }, { note: 'F4', dur: 1 }, { note: 'E4', dur: 2 },
    { note: 'C4', dur: 0.75 }, { note: 'C4', dur: 0.25 }, { note: 'D4', dur: 1 }, { note: 'C4', dur: 1 }, { note: 'G4', dur: 1 }, { note: 'F4', dur: 2 },
    { note: 'C4', dur: 0.75 }, { note: 'C4', dur: 0.25 }, { note: 'C5', dur: 1 }, { note: 'A4', dur: 1 }, { note: 'F4', dur: 1 }, { note: 'E4', dur: 1 }, { note: 'D4', dur: 2 },
    { note: 'Bb4', dur: 0.75 }, { note: 'Bb4', dur: 0.25 }, { note: 'A4', dur: 1 }, { note: 'F4', dur: 1 }, { note: 'G4', dur: 1 }, { note: 'F4', dur: 2 }
  ],
  MESSAGE: [
    "Wishing you a year filled with sweet surprises, magical moments, and endless joy! ✨",
    "You are someone truly special, and you deserve a day as wonderful as you are. 🌸",
    "May all your wishes and dreams take flight, just like these lanterns floating into the starry cosmos. 🌌",
    "Have a fantastic and magical day! 💖"
  ]
};

// State Manager
const STATE = {
  activeStage: 1,
  soundPlaying: false,
  soundInitialized: false,
  microphoneActive: false,
  candlesBlownCount: 0,
  isLetterTypingStarted: false
};

/* ==========================================================================
   1. AUDIO MANAGER (Web Audio Synth & Music Box)
   ========================================================================== */
class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.feedbackNode = null;
    this.isPlayingMelody = false;
    this.melodyTimeout = null;
  }

  init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime); // Start quiet

    // Create custom delay (echo) for music box atmosphere
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.value = 0.38; // Echo timing
    
    this.feedbackNode = this.ctx.createGain();
    this.feedbackNode.gain.value = 0.35; // 35% echo volume feedback

    // Connect delay feedback loop
    this.delayNode.connect(this.feedbackNode);
    this.feedbackNode.connect(this.delayNode);

    // Route audio output
    this.masterGain.connect(this.ctx.destination);
    this.delayNode.connect(this.masterGain);

    STATE.soundInitialized = true;
  }

  toggleSound() {
    this.init();
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const soundBtn = document.getElementById('sound-toggle');
    if (STATE.soundPlaying) {
      // Fade out
      this.masterGain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
      soundBtn.innerHTML = '<i class="fas fa-volume-mute"></i>';
      soundBtn.classList.remove('playing');
      STATE.soundPlaying = false;
    } else {
      // Fade in
      this.masterGain.gain.linearRampToValueAtTime(0.55, this.ctx.currentTime + 0.3);
      soundBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
      soundBtn.classList.add('playing');
      STATE.soundPlaying = true;
      
      // Start loop
      if (!this.isPlayingMelody) {
        this.startMelodyLoop();
      }
    }
  }

  playChime(frequency, startTime, duration) {
    if (!this.ctx) return;

    // Core warm body
    const oscTriangle = this.ctx.createOscillator();
    oscTriangle.type = 'triangle';
    oscTriangle.frequency.setValueAtTime(frequency, startTime);
    
    // Clear chime layer
    const oscSine = this.ctx.createOscillator();
    oscSine.type = 'sine';
    oscSine.frequency.setValueAtTime(frequency * 1.002, startTime); // Slight detune for width

    // High metal-mallet strike "ting" (Music Box effect)
    const oscTing = this.ctx.createOscillator();
    oscTing.type = 'sine';
    oscTing.frequency.setValueAtTime(frequency * 4, startTime); // 2 octaves up

    // Volume envelopes
    const gainCore = this.ctx.createGain();
    const gainTing = this.ctx.createGain();

    // ADSR for main chime
    gainCore.gain.setValueAtTime(0, startTime);
    gainCore.gain.linearRampToValueAtTime(0.22, startTime + 0.04); // Instant attack
    gainCore.gain.exponentialRampToValueAtTime(0.12, startTime + 0.25); // Decay
    gainCore.gain.exponentialRampToValueAtTime(0.0001, startTime + duration); // Release

    // ADSR for hammer strike (very sharp decay)
    gainTing.gain.setValueAtTime(0.18, startTime);
    gainTing.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.08);

    // Hook nodes
    oscTriangle.connect(gainCore);
    oscSine.connect(gainCore);
    oscTing.connect(gainTing);

    // Connect core to both dry output and delay line
    gainCore.connect(this.masterGain);
    gainCore.connect(this.delayNode);

    // Connect strike to dry out
    gainTing.connect(this.masterGain);

    // Fire oscillators
    oscTriangle.start(startTime);
    oscSine.start(startTime);
    oscTing.start(startTime);

    oscTriangle.stop(startTime + duration + 0.2);
    oscSine.stop(startTime + duration + 0.2);
    oscTing.stop(startTime + 0.15);
  }

  // Play a quick magical rising sweep (on box open or wish release)
  playMagicChime() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]; // Pentatonic arpeggio
    
    scale.forEach((freq, idx) => {
      const time = now + (idx * 0.08);
      this.playChime(freq, time, 0.4);
    });
  }

  // Play a soft wind blow sound (used as synth effect on blowing candle)
  playBlowWindEffect() {
    if (!this.ctx || this.ctx.state === 'suspended') return;
    
    const bufferSize = this.ctx.sampleRate * 0.45; // 450ms
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Create white noise
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    // Filter to make noise sound like breath "whoosh"
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.45);
    filter.Q.value = 1.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start();
  }

  startMelodyLoop() {
    this.isPlayingMelody = true;
    const beatSec = 60 / CONFIG.BPM;
    const now = this.ctx.currentTime;
    let accumTime = now + 0.2;

    CONFIG.MELODY.forEach((noteData) => {
      const freq = CONFIG.NOTES[noteData.note];
      const dur = noteData.dur * beatSec;
      
      this.playChime(freq, accumTime, dur * 0.95);
      accumTime += dur;
    });

    const melodyTotalDurationMs = (accumTime - now) * 1000;
    
    // Loop
    this.melodyTimeout = setTimeout(() => {
      if (STATE.soundPlaying && this.isPlayingMelody) {
        this.startMelodyLoop();
      } else {
        this.isPlayingMelody = false;
      }
    }, melodyTotalDurationMs);
  }

  stopMelody() {
    this.isPlayingMelody = false;
    clearTimeout(this.melodyTimeout);
  }
}

const audio = new AudioManager();
document.getElementById('sound-toggle').addEventListener('click', () => audio.toggleSound());

/* ==========================================================================
   2. CANVAS ENGINE (Sparkles, Confetti, Sky Lanterns)
   ========================================================================== */
class CanvasManager {
  constructor() {
    this.canvas = document.getElementById('canvas-bg');
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.lanterns = [];
    this.width = 0;
    this.height = 0;
    
    this.init();
    this.bindEvents();
    this.animate();
  }

  init() {
    this.resize();
    // Populate background stars
    for (let i = 0; i < 40; i++) {
      this.spawnSparkle(true);
    }
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());
  }

  spawnSparkle(randomY = false) {
    this.particles.push({
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : this.height + 10,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -(Math.random() * 0.5 + 0.2),
      radius: Math.random() * 2 + 1,
      color: `hsla(${Math.random() * 60 + 35}, 100%, 75%, ${Math.random() * 0.4 + 0.4})`,
      alpha: Math.random(),
      fadeSpeed: Math.random() * 0.02 + 0.005,
      type: 'sparkle',
      glow: Math.random() > 0.6
    });
  }

  spawnConfetti(x, y) {
    const colors = ['#ffd700', '#ff477e', '#8a2be2', '#00f2fe', '#4facfe', '#00e676'];
    for (let i = 0; i < 85; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 4;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 10,
        width: Math.random() * 8 + 6,
        height: Math.random() * 12 + 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        gravity: 0.24,
        drag: 0.97,
        alpha: 1,
        type: 'confetti'
      });
    }
  }

  spawnCandleSmoke(x, y) {
    for (let i = 0; i < 12; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 4,
        y: y,
        vx: (Math.random() - 0.5) * 0.6,
        vy: -(Math.random() * 1.5 + 0.8),
        radius: Math.random() * 3 + 2,
        color: `rgba(220, 220, 235, ${Math.random() * 0.4 + 0.2})`,
        alpha: 1,
        decay: Math.random() * 0.025 + 0.015,
        type: 'smoke'
      });
    }
  }

  spawnLantern(wishText) {
    const width = Math.min(this.width * 0.35, 160);
    this.lanterns.push({
      x: Math.random() * (this.width - 200) + 100,
      y: this.height + 40,
      vy: -(Math.random() * 0.6 + 0.5),
      swingSpeed: Math.random() * 0.015 + 0.008,
      swingAmp: Math.random() * 15 + 10,
      phase: Math.random() * Math.PI * 2,
      baseWidth: Math.random() * 15 + 30,
      baseHeight: Math.random() * 20 + 40,
      color: `rgba(255, ${Math.floor(Math.random() * 45 + 180)}, 90, 0.85)`,
      wishText: wishText,
      alpha: 1,
      glowRadius: Math.random() * 20 + 20
    });
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Clear Canvas
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Spawners
    if (this.particles.filter(p => p.type === 'sparkle').length < 60) {
      this.spawnSparkle();
    }

    // 1. Draw and Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      if (p.type === 'sparkle') {
        p.y += p.vy;
        p.x += p.vx;
        p.alpha += p.fadeSpeed;
        if (p.alpha > 1 || p.alpha < 0) {
          p.fadeSpeed = -p.fadeSpeed;
        }

        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = p.color;
        
        // Glow layer
        if (p.glow) {
          this.ctx.shadowBlur = 10;
          this.ctx.shadowColor = '#ffd700';
        }
        this.ctx.fill();
        this.ctx.shadowBlur = 0; // reset

        // Remove out-of-bounds or dead
        if (p.y < -10 || p.alpha < 0) {
          this.particles.splice(i, 1);
        }
      } 
      else if (p.type === 'confetti') {
        p.vy += p.gravity;
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotSpeed;
        p.alpha -= 0.008;

        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rotation * Math.PI / 180);
        
        this.ctx.fillStyle = p.color;
        this.ctx.globalAlpha = p.alpha;
        this.ctx.fillRect(-p.width/2, -p.height/2, p.width, p.height);
        
        this.ctx.restore();

        if (p.alpha <= 0 || p.y > this.height + 10) {
          this.particles.splice(i, 1);
        }
      }
      else if (p.type === 'smoke') {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        p.radius += 0.08; // disperse

        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = p.color;
        this.ctx.globalAlpha = p.alpha;
        this.ctx.fill();
        this.ctx.globalAlpha = 1.0;

        if (p.alpha <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }

    // 2. Draw and Update Lanterns
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      
      l.y += l.vy;
      l.phase += l.swingSpeed;
      const swingX = Math.sin(l.phase) * l.swingAmp;
      const curX = l.x + swingX;

      // Draw Lantern Body Glow
      const glowGrad = this.ctx.createRadialGradient(curX, l.y + l.baseHeight/2, 5, curX, l.y + l.baseHeight/2, l.glowRadius);
      glowGrad.addColorStop(0, 'rgba(255, 190, 80, 0.9)');
      glowGrad.addColorStop(0.3, 'rgba(255, 120, 50, 0.45)');
      glowGrad.addColorStop(1, 'rgba(255, 50, 20, 0)');
      
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(curX, l.y + l.baseHeight/2, l.glowRadius, 0, Math.PI * 2);
      this.ctx.fillStyle = glowGrad;
      this.ctx.fill();
      this.ctx.restore();

      // Draw paper structure (trapezoid lantern shape)
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.moveTo(curX - l.baseWidth * 0.8, l.y);
      this.ctx.lineTo(curX + l.baseWidth * 0.8, l.y);
      this.ctx.lineTo(curX + l.baseWidth * 1.1, l.y + l.baseHeight);
      this.ctx.lineTo(curX - l.baseWidth * 1.1, l.y + l.baseHeight);
      this.ctx.closePath();
      
      // Warm gradient fill
      const bodyGrad = this.ctx.createLinearGradient(curX - l.baseWidth, l.y, curX + l.baseWidth, l.y + l.baseHeight);
      bodyGrad.addColorStop(0, 'rgba(255, 230, 160, 0.95)');
      bodyGrad.addColorStop(0.5, 'rgba(255, 170, 70, 0.95)');
      bodyGrad.addColorStop(1, 'rgba(230, 80, 30, 0.9)');
      
      this.ctx.fillStyle = bodyGrad;
      this.ctx.strokeStyle = 'rgba(218, 165, 32, 0.35)';
      this.ctx.lineWidth = 1;
      this.ctx.shadowBlur = 15;
      this.ctx.shadowColor = 'rgba(255, 140, 0, 0.6)';
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.restore();

      // Ember sparks underneath
      if (Math.random() > 0.8) {
        this.particles.push({
          x: curX + (Math.random() - 0.5) * l.baseWidth,
          y: l.y + l.baseHeight + 5,
          vx: (Math.random() - 0.5) * 0.5,
          vy: Math.random() * 0.5 + 0.3, // slow sink, then float
          radius: Math.random() * 1.5 + 0.5,
          color: 'rgba(255, 170, 0, 0.9)',
          alpha: 1,
          fadeSpeed: Math.random() * 0.02 + 0.015,
          type: 'sparkle',
          glow: false
        });
      }

      // Draw wish text next to the lantern
      if (l.wishText) {
        this.ctx.save();
        this.ctx.font = '500 13px Outfit';
        this.ctx.fillStyle = `rgba(255, 255, 255, ${l.alpha})`;
        this.ctx.shadowBlur = 6;
        this.ctx.shadowColor = '#000000';
        this.ctx.textAlign = 'center';
        
        // Draw wish text inside a small glass bubble or centered above
        this.ctx.fillText(`"${l.wishText}"`, curX, l.y - 12);
        this.ctx.restore();
      }

      // Fade out near the top of the screen
      if (l.y < 250) {
        l.alpha = Math.max(0, l.y / 250);
      }

      // Remove when off-screen
      if (l.y < -60) {
        this.lanterns.splice(i, 1);
      }
    }
  }
}

const canvasBg = new CanvasManager();

/* ==========================================================================
   3. MICROPHONE BLOW MONITOR (Web Audio Analyzer)
   ========================================================================== */
class MicManager {
  constructor() {
    this.stream = null;
    this.audioContext = null;
    this.analyser = null;
    this.dataArray = null;
    this.source = null;
    this.checkInterval = null;
    this.blowCooldown = false;
  }

  async startListening() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioContextClass();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      
      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);
      
      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.source.connect(this.analyser);
      
      STATE.microphoneActive = true;
      
      const micBtn = document.getElementById('mic-btn');
      micBtn.classList.add('active');
      document.getElementById('mic-status').innerText = "Mic Active: Blow now!";
      
      this.monitorBlow();
    } catch (err) {
      console.warn("Microphone access declined or unavailable. Click fallback enabled.", err);
      document.getElementById('mic-status').innerText = "Mic denied. Click candles to blow!";
      STATE.microphoneActive = false;
    }
  }

  monitorBlow() {
    const check = () => {
      if (!STATE.microphoneActive) return;
      this.analyser.getByteFrequencyData(this.dataArray);
      
      // Calculate high frequency band energy (typical of blowing breath)
      let sum = 0;
      // Index 15-40 captures hiss and breath sounds well on a 256 fft
      for (let i = 15; i < this.dataArray.length; i++) {
        sum += this.dataArray[i];
      }
      const averageVolume = sum / (this.dataArray.length - 15);
      
      // Threshold check for blowing
      if (averageVolume > 38 && !this.blowCooldown && STATE.activeStage === 2) {
        this.triggerCandleBlow();
      }

      this.checkInterval = requestAnimationFrame(check);
    };
    this.checkInterval = requestAnimationFrame(check);
  }

  triggerCandleBlow() {
    this.blowCooldown = true;
    
    // Extinguish next candle
    extinguishNextCandle();

    // Sound effect
    audio.playBlowWindEffect();

    // Cooldown prevents all candles blowing at the exact same split-second
    setTimeout(() => {
      this.blowCooldown = false;
    }, 450);
  }

  stopListening() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }
    if (this.checkInterval) {
      cancelAnimationFrame(this.checkInterval);
    }
    const micBtn = document.getElementById('mic-btn');
    if (micBtn) micBtn.classList.remove('active');
    STATE.microphoneActive = false;
  }
}

const mic = new MicManager();

// Bind Mic Button Click
document.getElementById('mic-btn').addEventListener('click', () => {
  if (STATE.microphoneActive) {
    mic.stopListening();
    document.getElementById('mic-status').innerText = "Mic disabled. Click candles to blow!";
  } else {
    mic.startListening();
  }
});

/* ==========================================================================
   4. APP STATE CONTROLLER & FLOW
   ========================================================================== */

// Stage switcher
function transitionToStage(stageNum) {
  const previousSection = document.querySelector('.stage-section.active');
  if (previousSection) {
    previousSection.classList.remove('active');
  }

  STATE.activeStage = stageNum;
  const stageClassMap = {
    1: 'stage-1',
    2: 'stage-2',
    3: 'stage-3',
    4: 'stage-4'
  };

  const app = document.getElementById('app');
  app.className = stageClassMap[stageNum];

  // Enable active screen class after CSS transition delays
  setTimeout(() => {
    let targetSectionId = '';
    if (stageNum === 1) targetSectionId = 'section-gift';
    else if (stageNum === 2) targetSectionId = 'section-cake';
    else if (stageNum === 3) targetSectionId = 'section-letter';
    else if (stageNum === 4) targetSectionId = 'section-sky';

    const targetSection = document.getElementById(targetSectionId);
    if (targetSection) targetSection.classList.add('active');

    // Action triggers on load of certain stages
    if (stageNum === 3) {
      startTypewriterMessage();
    }
    if (stageNum === 4) {
      mic.stopListening(); // release mic in stage 4
    }
  }, 100);
}

// Stage 1: UNWRAP THE GIFT BOX
const giftBox = document.getElementById('gift-box');
giftBox.addEventListener('click', () => {
  if (giftBox.classList.contains('unwrapped')) return;

  // Visual open
  giftBox.classList.add('unwrapped');
  
  // Sound
  audio.init();
  if (audio.ctx.state === 'suspended') {
    audio.ctx.resume();
  }
  audio.playMagicChime();
  
  // Trigger music toggle (automatic play on unwrap)
  if (!STATE.soundPlaying) {
    audio.toggleSound();
  }

  // Trigger high intensity confetti burst on screen center
  const boxRect = giftBox.getBoundingClientRect();
  canvasBg.spawnConfetti(boxRect.left + boxRect.width/2, boxRect.top + boxRect.height/2);

  // Transition to cake scene after a brief delay
  setTimeout(() => {
    transitionToStage(2);
  }, 1500);
});

// Stage 2: EXTINGUISH CANDLES
function extinguishNextCandle() {
  const candles = [
    document.getElementById('candle-1'),
    document.getElementById('candle-2'),
    document.getElementById('candle-3')
  ];

  // Find first unextinguished candle
  const activeCandles = candles.filter(c => !c.classList.contains('extinguished'));
  
  if (activeCandles.length > 0) {
    const target = activeCandles[0];
    target.classList.add('extinguished');
    
    // Smoke particles from flame tip
    const rect = target.getBoundingClientRect();
    canvasBg.spawnCandleSmoke(rect.left + rect.width/2, rect.top);
    
    STATE.candlesBlownCount++;

    // Check if all blown out
    if (STATE.candlesBlownCount === 3) {
      handleAllCandlesBlown();
    }
  }
}

// Click to blow candle fallback
document.querySelectorAll('.candle').forEach(c => {
  c.addEventListener('click', (e) => {
    if (!c.classList.contains('extinguished') && STATE.activeStage === 2) {
      c.classList.add('extinguished');
      const rect = c.getBoundingClientRect();
      canvasBg.spawnCandleSmoke(rect.left + rect.width/2, rect.top);
      audio.playBlowWindEffect();
      
      STATE.candlesBlownCount++;
      if (STATE.candlesBlownCount === 3) {
        handleAllCandlesBlown();
      }
    }
  });
});

function handleAllCandlesBlown() {
  document.getElementById('section-cake').classList.add('candles-blown-out');
  
  // Dim lights & celebrate with massive confetti shower
  setTimeout(() => {
    audio.playMagicChime();
    canvasBg.spawnConfetti(window.innerWidth / 2, window.innerHeight * 0.35);
  }, 350);

  setTimeout(() => {
    canvasBg.spawnConfetti(window.innerWidth * 0.3, window.innerHeight * 0.4);
    canvasBg.spawnConfetti(window.innerWidth * 0.7, window.innerHeight * 0.4);
  }, 850);

  // Transition to Letter Stage
  setTimeout(() => {
    transitionToStage(3);
  }, 2200);
}

// Stage 3: WRITING LETTER & TYPEWRITER
function startTypewriterMessage() {
  if (STATE.isLetterTypingStarted) return;
  STATE.isLetterTypingStarted = true;

  const typewriterDiv = document.getElementById('typewriter-text');
  typewriterDiv.innerHTML = '';
  
  let pIdx = 0;
  let charIdx = 0;
  
  // Create paragraph containers
  CONFIG.MESSAGE.forEach(() => {
    const p = document.createElement('p');
    typewriterDiv.appendChild(p);
  });

  const paragraphs = typewriterDiv.querySelectorAll('p');

  function typeChar() {
    if (pIdx < CONFIG.MESSAGE.length) {
      const currentParaText = CONFIG.MESSAGE[pIdx];
      if (charIdx < currentParaText.length) {
        paragraphs[pIdx].textContent += currentParaText.charAt(charIdx);
        charIdx++;
        
        // Random typing speed variation
        const typingSpeed = Math.random() * 25 + 30; // 30ms - 55ms
        setTimeout(typeChar, typingSpeed);
      } else {
        // Next paragraph
        pIdx++;
        charIdx = 0;
        setTimeout(typeChar, 350); // delay before next paragraph
      }
    }
  }

  typeChar();
}

// Next from Letter to Wishes
document.getElementById('next-to-wishes').addEventListener('click', () => {
  transitionToStage(4);
});

// Stage 4: WISH RELEASE SYSTEM
const wishInput = document.getElementById('wish-input');
const releaseBtn = document.getElementById('release-btn');

releaseBtn.addEventListener('click', () => {
  const wishText = wishInput.value.trim();
  if (wishText.length === 0) {
    wishInput.focus();
    wishInput.classList.add('error');
    setTimeout(() => wishInput.classList.remove('error'), 500);
    return;
  }

  // Clear Input
  wishInput.value = '';

  // Trigger floating sky lantern
  canvasBg.spawnLantern(wishText);

  // Magic sound sweep
  audio.playMagicChime();

  // Mini confetti pop around input
  const btnRect = releaseBtn.getBoundingClientRect();
  for(let i=0; i<15; i++) {
    canvasBg.particles.push({
      x: btnRect.left + btnRect.width/2,
      y: btnRect.top,
      vx: (Math.random() - 0.5) * 5,
      vy: -(Math.random() * 4 + 2),
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 8,
      width: Math.random() * 5 + 4,
      height: Math.random() * 7 + 5,
      color: `hsl(${Math.random() * 360}, 90%, 65%)`,
      gravity: 0.2,
      drag: 0.96,
      alpha: 1,
      type: 'confetti'
    });
  }
});

// Input enter key triggers release
wishInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    releaseBtn.click();
  }
});

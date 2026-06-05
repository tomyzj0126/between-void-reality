export class AudioManager {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null; // actually musicGain!
  realMasterGain: GainNode | null = null;
  musicGain: GainNode | null = null;
  sfxGain: GainNode | null = null;

  hasInit = false;
  menuMusicOscs: any[] = [];
  combatMusicOscs: any[] = [];
  currentTrack: 'menu' | 'combat' | 'boss' | 'none' = 'none';
  activeTheme: string = 'PURPLE';
  
  setTheme(theme: string) {
      this.activeTheme = theme;
  }
  
  init() {
    if (this.ctx && this.hasInit) return;
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      this.realMasterGain = this.ctx.createGain();
      this.realMasterGain.gain.value = 0.29; // Boosted master by ~15%
      this.realMasterGain.connect(this.ctx.destination);
      
      // We overwrite masterGain to actually be musicGain so all legacy connect(masterGain) route to music!
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 1.15; // Boosted music
      this.musicGain.connect(this.realMasterGain);
      this.masterGain = this.musicGain; 
      
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 1.20; // Boosted sfx
      this.sfxGain.connect(this.realMasterGain);

      this.hasInit = true;
    } catch (e) {
      console.warn("AudioContext not supported", e);
    }
  }

  playUIHover() {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(1200, t + 0.05);
    
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  playUIClick() {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(50, t + 0.1);
    
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(t);
    osc.stop(t + 0.1);
  }
  
  stopAllMusic() {
     this.menuMusicOscs.forEach(o => { try{ o.stop(); }catch(e){} });
     this.menuMusicOscs = [];
     this.combatMusicOscs.forEach(o => { try{ o.stop(); }catch(e){} });
     this.combatMusicOscs = [];
     this.currentTrack = 'none';
  }

  startVictoryMusic() {
    if (!this.ctx || !this.masterGain || this.currentTrack === 'menu') return; // We'll just borrow menu track id for now to avoid logic issues
    this.stopAllMusic();
    this.currentTrack = 'menu'; // Re-use menu state so it gets stopped properly

    const t = this.ctx.currentTime;
    const baseFreq = 220; // A3

    // Uplifting Synth Arpeggio
    const arpOsc = this.ctx.createOscillator();
    arpOsc.type = 'sine';
    const arpGain = this.ctx.createGain();
    
    // Soothing pad
    const padOsc = this.ctx.createOscillator();
    padOsc.type = 'triangle';
    const padGain = this.ctx.createGain();
    padGain.gain.setValueAtTime(0, t);
    padGain.gain.linearRampToValueAtTime(0.15, t + 2); // slow fade in
    padOsc.frequency.value = baseFreq / 2;
    padOsc.connect(padGain);
    padGain.connect(this.masterGain);
    padOsc.start(t);
    this.menuMusicOscs.push(padOsc);

    // Major Pentatonic for Hopeful, rewarding feel
    const pentatonic = [0, 2, 4, 7, 9, 12, 14, 16]; 
    let timeOffset = 0;
    
    for (let i = 0; i < 32; i++) {
       const o = this.ctx.createOscillator();
       const g = this.ctx.createGain();
       o.type = 'sine';
       
       const note = pentatonic[i % pentatonic.length];
       const octave = i % 2 === 0 ? 1 : 2;
       o.frequency.value = baseFreq * octave * Math.pow(2, note / 12);
       
       g.gain.setValueAtTime(0, t + timeOffset);
       g.gain.linearRampToValueAtTime(0.1, t + timeOffset + 0.05);
       g.gain.exponentialRampToValueAtTime(0.001, t + timeOffset + 0.5);
       
       o.connect(g);
       g.connect(this.masterGain);
       o.start(t + timeOffset);
       o.stop(t + timeOffset + 0.6);
       
       this.menuMusicOscs.push(o);
       timeOffset += 0.3; // slightly faster arpeggio
    }

    // Schedule loop
    setTimeout(() => {
        if (this.currentTrack === 'menu') {
            this.currentTrack = 'none'; // reset to allow trigger
            this.startVictoryMusic();
        }
    }, timeOffset * 1000);
  }

  startMenuMusic() {
    if (!this.ctx || !this.masterGain || this.currentTrack === 'menu') return;
    this.stopAllMusic();
    this.currentTrack = 'menu';
    
    const t = this.ctx.currentTime;
    
    // Low frequency Bass Drone
    const drone = this.ctx.createOscillator();
    drone.type = 'sawtooth';
    drone.frequency.value = 43.65; // F1
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(150, t);
    
    // Slow breathing filter
    setInterval(() => {
        if (!this.ctx || this.currentTrack !== 'menu') return;
        droneFilter.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 4);
        droneFilter.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + 8);
    }, 8000);
    
    const droneGain = this.ctx.createGain();
    droneGain.gain.setValueAtTime(0, t);
    droneGain.gain.linearRampToValueAtTime(0.08, t + 4);
    
    drone.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.masterGain);
    drone.start(t);
    this.menuMusicOscs.push(drone);

    // Slow rhythmic beat
    const playMenuBeat = () => {
        if (!this.ctx || !this.masterGain || this.currentTrack !== 'menu') return;
        const cTime = this.ctx.currentTime;
        
        // Minimal kick
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.setValueAtTime(100, cTime);
        osc.frequency.exponentialRampToValueAtTime(0.01, cTime + 0.3);
        
        gain.gain.setValueAtTime(0.3, cTime);
        gain.gain.exponentialRampToValueAtTime(0.01, cTime + 0.3);
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(cTime);
        osc.stop(cTime + 0.3);

        // Occasional hi-hat
        if (Math.random() > 0.5) {
            const noise = this.ctx.createBufferSource();
            const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.1, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for(let i=0; i<data.length; i++) data[i] = Math.random() * 2 - 1;
            noise.buffer = buffer;
            const hFilter = this.ctx.createBiquadFilter();
            hFilter.type = 'highpass';
            hFilter.frequency.value = 5000;
            const hGain = this.ctx.createGain();
            hGain.gain.setValueAtTime(0.05, cTime);
            hGain.gain.exponentialRampToValueAtTime(0.01, cTime + 0.1);
            noise.connect(hFilter);
            hFilter.connect(hGain);
            hGain.connect(this.masterGain);
            noise.start(cTime);
        }
        
        setTimeout(playMenuBeat, 1500); 
    };
    playMenuBeat();
  }

  startCombatMusic() {
    if (!this.ctx || !this.masterGain || this.currentTrack === 'combat') return;
    this.stopAllMusic();
    this.currentTrack = 'combat';
    
    // Ghostrunner / Katana ZERO style synthwave / cyberpunk combat loop
    const t = this.ctx.currentTime;
    
    // Driving Bassline (16th notes feel)
    const baseFreq = 55; // A1
    
    let noteIdx = 0;
    const bassPattern = [0, 0, 12, 0, 3, 0, 5, 0, 0, -5, 0, 3, 0, 0, 5, 7];
    const beatMs = 150; // Fast
    
    const bassOsc = this.ctx.createOscillator();
    bassOsc.type = 'square';
    
    const bassFilter = this.ctx.createBiquadFilter();
    bassFilter.type = 'lowpass';
    bassFilter.frequency.value = 800;
    
    const bassGain = this.ctx.createGain();
    bassGain.gain.value = 0.1;
    
    bassOsc.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(this.masterGain);
    bassOsc.start(t);
    this.combatMusicOscs.push(bassOsc);
    
    const playCombatBeat = () => {
        if (!this.ctx || !this.masterGain || this.currentTrack !== 'combat') return;
        
        const cTime = this.ctx.currentTime;
        const theme = this.activeTheme;
        
        // Theme variables
        let beatMs = 150;
        let arpType: OscillatorType = 'sawtooth';
        let useSnare = true;
        let snareGainVal = 0.2;
        let kickGainVal = 0.4;
        let kickDecay = 0.2;
        
        if (theme === 'RED') {
            beatMs = 130;
            arpType = 'square';
            kickGainVal = 0.7; // heavy bass
            snareGainVal = 0.4; // industrial drums
            kickDecay = 0.4;
        } else if (theme === 'CYAN') {
            beatMs = 120;
            arpType = 'square'; // synthwave
        } else if (theme === 'YELLOW') {
            beatMs = 180;
            arpType = 'sine'; // choir / magical
            useSnare = false;
            kickGainVal = 0.2; // soft
        } else {
            beatMs = 160;
            arpType = 'triangle'; // dark ambient / glitch
            snareGainVal = 0.1;
        }
        
        // Bass Note
        const semitone = bassPattern[noteIdx % bassPattern.length];
        bassOsc.frequency.setValueAtTime(baseFreq * Math.pow(2, semitone/12), cTime);
        bassFilter.frequency.setValueAtTime(800, cTime);
        bassFilter.frequency.exponentialRampToValueAtTime(100, cTime + 0.1);
        
        // Kick Drum Every 4 notes (Quarter note)
        if (noteIdx % 4 === 0) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.frequency.setValueAtTime(120, cTime);
            osc.frequency.exponentialRampToValueAtTime(0.01, cTime + kickDecay);
            gain.gain.setValueAtTime(kickGainVal, cTime);
            gain.gain.exponentialRampToValueAtTime(0.01, cTime + kickDecay);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(cTime);
            osc.stop(cTime + kickDecay);
        }
        
        // Snare every 8 notes on the off-beat
        if (useSnare && (noteIdx + 4) % 8 === 0) {
             const noise = this.ctx.createBufferSource();
             const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.2, this.ctx.sampleRate);
             const data = buffer.getChannelData(0);
             for(let k=0; k<data.length; k++) data[k] = (Math.random() * 2 - 1) * Math.exp(-k/(this.ctx.sampleRate*0.1));
             noise.buffer = buffer;
             const gain = this.ctx.createGain();
             gain.gain.value = snareGainVal;
             
             if (theme === 'PURPLE') {
                 // glitch sound
                 noise.playbackRate.value = Math.random() > 0.5 ? 2.0 : 0.5;
             }
             
             noise.connect(gain);
             gain.connect(this.masterGain);
             noise.start(cTime);
        }

        // Arpeggiator synth line 
        if (noteIdx % 2 === 0 && Math.random() > (theme === 'CYAN' ? 0.1 : 0.4)) {
            const arpOsc = this.ctx.createOscillator();
            arpOsc.type = arpType;
            const arpGain = this.ctx.createGain();
            let arpNotes = [0, 3, 5, 7, 10, 12, 15]; // PURPLE/Default penta
            
            if (theme === 'YELLOW') arpNotes = [0, 2, 4, 7, 9, 12, 14]; // Major penta
            if (theme === 'RED') arpNotes = [0, 1, 6, 7, 12, 13, 18]; // Aggressive/metal
            
            const arpNote = arpNotes[Math.floor(Math.random() * arpNotes.length)];
            const octaveMod = theme === 'YELLOW' ? 2 : 4;
            arpOsc.frequency.value = baseFreq * octaveMod * Math.pow(2, arpNote/12);
            
            arpGain.gain.setValueAtTime(theme === 'YELLOW' ? 0.1 : 0.05, cTime);
            arpGain.gain.exponentialRampToValueAtTime(0.01, cTime + 0.1);
            
            arpOsc.connect(arpGain);
            arpGain.connect(this.masterGain);
            arpOsc.start(cTime);
            arpOsc.stop(cTime + 0.1);
        }

        noteIdx++;
        setTimeout(playCombatBeat, beatMs);
    };
    playCombatBeat();
  }

  startBossMusic() {
    if (!this.ctx || !this.masterGain || this.currentTrack === 'boss') return;
    this.stopAllMusic();
    this.currentTrack = 'boss';
    
    // Heavy Industrial Cyberpunk
    const t = this.ctx.currentTime;
    
    // Deep Sub Bass transitioning in
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(32.7, t); // C1
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(100, t);
    filter.frequency.exponentialRampToValueAtTime(800, t + 4);
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 4);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    
    osc.start(t);
    this.combatMusicOscs.push(osc);
    
    // Heavy Industrial Beat
    let beatCount = 0;
    const playBeat = () => {
        if (!this.ctx || !this.masterGain || this.currentTrack !== 'boss') return;
        const pt = this.ctx.currentTime;
        
        // Massive Kick
        if (beatCount % 4 === 0 || beatCount % 4 === 3) {
           const kickOsc = this.ctx.createOscillator();
           kickOsc.type = 'sine';
           kickOsc.frequency.setValueAtTime(200, pt);
           kickOsc.frequency.exponentialRampToValueAtTime(40, pt + 0.1);
           const kickGain = this.ctx.createGain();
           kickGain.gain.setValueAtTime(1.2, pt);
           kickGain.gain.exponentialRampToValueAtTime(0.01, pt + 0.3);
           
           // Industrial distortion
           const dist = this.ctx.createWaveShaper();
           const curve = new Float32Array(400);
           for(let i=0; i<400; i++) {
               const x = i * 2 / 400 - 1;
               curve[i] = ( 3 + 20 ) * x * 20 * ( Math.PI / 180 ) / ( Math.PI + 20 * Math.abs(x) );
           }
           dist.curve = curve;
           dist.oversample = '4x';
           
           kickOsc.connect(kickGain);
           kickGain.connect(dist);
           dist.connect(this.masterGain);
           kickOsc.start(pt);
           kickOsc.stop(pt + 0.3);
        }
        
        // Metallic Snare / Clang
        if (beatCount % 4 === 2) {
           const snareOsc = this.ctx.createBufferSource();
           const bufferSize = this.ctx.sampleRate * 0.2;
           const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
           const data = buffer.getChannelData(0);
           for(let i=0; i<bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i/(this.ctx.sampleRate * 0.05));
           snareOsc.buffer = buffer;
           const snareFilter = this.ctx.createBiquadFilter();
           snareFilter.type = 'bandpass';
           snareFilter.frequency.value = 1000;
           const snareGain = this.ctx.createGain();
           snareGain.gain.setValueAtTime(0.3, pt);
           snareGain.gain.exponentialRampToValueAtTime(0.001, pt + 0.2);
           snareOsc.connect(snareFilter);
           snareFilter.connect(snareGain);
           snareGain.connect(this.masterGain);
           snareOsc.start(pt);
        }
        
        beatCount++;
        setTimeout(playBeat, 200); // Heavy, slow tempo
    };
    
    // Delay beat start for cinematic drop
    setTimeout(playBeat, 4000);
    
    // Choir
    const choir = this.ctx.createOscillator();
    choir.type = 'sine';
    choir.frequency.setValueAtTime(261.63, t + 4); // C4
    const choirGain = this.ctx.createGain();
    choirGain.gain.setValueAtTime(0, t);
    choirGain.gain.setValueAtTime(0, t + 4);
    choirGain.gain.linearRampToValueAtTime(0.05, t + 8);
    choir.connect(choirGain);
    choirGain.connect(this.masterGain);
    choir.start(t);
    this.combatMusicOscs.push(choir);
  }

  playDoubleJump() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    // Quick energy swoop up
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(800, t + 0.15);
    
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    
    osc.connect(gain);
    gain.connect(this.sfxGain);
    
    osc.start(t);
    osc.stop(t + 0.15);
  }

  playImpact(colorType?: string) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    
    // Low frequency dip to master background
    if (colorType === 'RED') {
        this.masterGain.gain.setValueAtTime(0.05, t);
        this.masterGain.gain.exponentialRampToValueAtTime(0.3, t + 0.6);
    } else {
        this.masterGain.gain.setValueAtTime(0.1, t);
        this.masterGain.gain.linearRampToValueAtTime(0.3, t + 0.3);
    }
    
    // Sharp Hollow Knight style slash impact
    const slash = this.ctx.createOscillator();
    const slashGain = this.ctx.createGain();
    
    slash.type = 'sawtooth';
    slash.frequency.setValueAtTime(800, t);
    slash.frequency.exponentialRampToValueAtTime(100, t + 0.1);
    
    slashGain.gain.setValueAtTime(1.0, t);
    slashGain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    
    slash.connect(slashGain);
    slashGain.connect(this.sfxGain!);
    
    slash.start(t);
    slash.stop(t + 0.15);

    // Deep Sub-Bass Thud
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    
    sub.type = 'sine';
    sub.frequency.setValueAtTime(120, t);
    sub.frequency.exponentialRampToValueAtTime(20, t + 0.3);
    
    subGain.gain.setValueAtTime(0.8, t);
    subGain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
    
    sub.connect(subGain);
    subGain.connect(this.sfxGain!);
    
    sub.start(t);
    sub.stop(t + 0.4);
    
    // Noise crack
    const noise = this.ctx.createBufferSource();
    const bufferSize = this.ctx.sampleRate * 0.1;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.02));
    }
    noise.buffer = buffer;
    
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 3000;
    
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.6, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
    
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.sfxGain!);
    
    noise.start(t);
  }

  playKill(colorType: string) {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    
    // Background ducking
    this.masterGain.gain.setValueAtTime(0.01, t);
    this.masterGain.gain.exponentialRampToValueAtTime(0.3, t + 1.0);

    // Massive cinematic shatter
    const shatter = this.ctx.createBufferSource();
    const sBuffer = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, sBuffer, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sBuffer; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.15));
    }
    shatter.buffer = buffer;
    
    const sFilter = this.ctx.createBiquadFilter();
    sFilter.type = 'bandpass';
    sFilter.frequency.setValueAtTime(800, t);
    sFilter.frequency.exponentialRampToValueAtTime(300, t + 0.4);
    sFilter.Q.value = 2;

    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(1.5, t);
    sGain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
    
    shatter.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(this.sfxGain!);
    shatter.start(t);

    // Deep death pulse
    const pulse = this.ctx.createOscillator();
    const pGain = this.ctx.createGain();
    pulse.type = 'square';
    pulse.frequency.setValueAtTime(60, t);
    pulse.frequency.exponentialRampToValueAtTime(10, t + 0.6);
    
    const pDist = this.ctx.createBiquadFilter();
    pDist.type = 'lowpass';
    pDist.frequency.setValueAtTime(2000, t);
    pDist.frequency.exponentialRampToValueAtTime(100, t + 0.6);

    pGain.gain.setValueAtTime(1.2, t);
    pGain.gain.exponentialRampToValueAtTime(0.01, t + 0.8);
    
    pulse.connect(pDist);
    pDist.connect(pGain);
    pGain.connect(this.sfxGain!);
    pulse.start(t);
    pulse.stop(t + 0.8);
  }

  playExecution() {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    
    // Massive bass drop
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, t);
    osc.frequency.exponentialRampToValueAtTime(5, t + 2.0);
    
    gain.gain.setValueAtTime(1.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 2.0);
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, t);
    filter.frequency.exponentialRampToValueAtTime(50, t + 2.0);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    
    osc.start(t);
    osc.stop(t + 2.0);

    // Reversed sweeping noise tear
    const noise = this.ctx.createBufferSource();
    const bufferSize = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noise.buffer = buffer;
    
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.01, t);
    noiseGain.gain.exponentialRampToValueAtTime(1.2, t + 1.0);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 1.2);
    
    // Slow down the sound overall for execution
    
    noise.connect(noiseGain);
    noiseGain.connect(this.sfxGain!);
    noise.start(t);
  }
}

export const audioManager = new AudioManager();

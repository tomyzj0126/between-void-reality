import { Player } from './Player';
import { Platform } from './Platform';
import { Enemy } from './Enemy';
import { Particle } from './Particle';
import { Projectile } from './Projectile';
import { rectIntersect, randomRange } from './math';
import { audioManager } from './Audio';
import { t, GlobalSettings } from './Settings';

export class World {
  player: Player;
  platforms: Platform[] = [];
  enemies: Enemy[] = [];
  particles: Particle[] = [];
  
  bgElements: {x: number, y: number, w: number, h: number, speed: number, type: string}[] = [];
  fgDebris: {x: number, y: number, r: number, angle: number, speed: number}[] = [];
  
  currentColorTheme: string = 'PURPLE';
  prevColorTheme: string | null = null;
  themeTransition: number = 0;
  
  camera: { x: number, y: number } = { x: 0, y: 0 };
  
  input: any = {
    left: false,
    right: false,
    jump: false,
    dash: false,
    attack: false,
    jumpHeld: false,
    color1: false,
    color2: false,
    color3: false,
    color4: false,
    ultimate: false
  };

  deadEnemies: {x: number, y: number, time: number, type: string, w: number, h: number, colorHex: string}[] = [];

  gameOver: boolean = false;
  enemiesKilled: number = 0;
  realityBreaches: number = 0;
  damageTaken: number = 0;
  
  timeAlive: number = 0;
  bossMode: boolean = false;
  bossEventTimer: number = 0; // Negative means transitioning, positive means active boss
  boss: any = null;

  lastGenX: number = 0;
  lastGenX_Left: number = 0;
  hitStop: number = 0;
  
  projectiles: Projectile[] = [];
  
  onGameOver: ((stats: any) => void) | null = null;

  constructor() {
    this.player = new Player(100, 100);
    
    // Init far/ultra distant atmospheric BG
    for (let i = 0; i < 20; i++) {
        this.bgElements.push({
            x: randomRange(-2000, 8000),
            y: randomRange(-2500, -500),
            w: randomRange(1000, 3500),
            h: randomRange(1500, 4000),
            speed: randomRange(0.005, 0.02),
            type: ['mountain', 'eclipse', 'moon', 'dead_god', 'broken_moon'][Math.floor(Math.random() * 5)]
        });
    }

    // Init Midground elements
    for(let i=0; i<40; i++) {
        this.bgElements.push({
            x: randomRange(-2000, 8000),
            y: randomRange(-1200, 400),
            w: randomRange(200, 800),
            h: randomRange(500, 1500),
            speed: randomRange(0.05, 0.15),
            type: ['sword', 'statue', 'satellite', 'ruin', 'divine_tree', 'warship'][Math.floor(Math.random() * 6)]
        });
    }
    
    // Init FG elements (Chains, large silhouettes, ink waterfalls)
    for(let i=0; i<30; i++) {
        this.bgElements.push({
            x: randomRange(-2000, 8000),
            y: randomRange(-1000, -200),
            w: randomRange(50, 150),
            h: randomRange(1000, 3000),
            speed: randomRange(1.2, 2.0), // foreground parallax
            type: Math.random() > 0.6 ? 'inkfall' : 'chain'
        });
    }
    
    // Init FG debris
    for(let i=0; i<80; i++) {
        this.fgDebris.push({
            x: randomRange(-2000, 5000),
            y: randomRange(-1000, 1500),
            r: randomRange(2, 12),
            angle: randomRange(0, Math.PI*2),
            speed: randomRange(20, 80)
        });
    }

    this.loadLevel();
  }

  loadLevel() {
    this.platforms = [
      new Platform(-1000, 400, 2500, 100), // Starting Ground
    ];
    this.lastGenX = 1500;
    this.lastGenX_Left = -1000;
    this.generateChunk(1);
    this.generateChunk(-1);
  }

  generateChunk(dir: 1 | -1 = 1) {
    let currentX = dir === 1 ? this.lastGenX : this.lastGenX_Left;
    // Map generation needs to mirror or adjust if going left.
    // However, blocks are generated starting from currentX and adding positive width, so if we go left, we should subtract the width of the chunk.
    const chunkType = Math.random();
    let chunkWidth = 0;
    
    // We will generate the chunk forward as normal, but if dir == -1, we shift everything we just made by -chunkWidth.
    const startIdx = this.platforms.length;
    const startEIdx = this.enemies.length;
    const startBgIdx = this.bgElements.length;

    if (chunkType < 0.2) {
       // Cyber Rail & Red Barrier Chunk
       this.platforms.push(new Platform(currentX, 400, 500, 100));
       // Destructible wall
       this.platforms.push(new Platform(currentX + 500, 100, 50, 400, false, false, false, true));
       // Cyber Rail boosting over a gap
       this.platforms.push(new Platform(currentX + 550, 400, 800, 20, false, false, true, false));
       this.platforms.push(new Platform(currentX + 1350, 400, 500, 100));
       
       this.enemies.push(new Enemy(currentX + 300, 350));
       this.enemies.push(new Enemy(currentX + 700, 350));
       this.enemies.push(new Enemy(currentX + 1500, 350));
       chunkWidth = 1900;
       
    } else if (chunkType < 0.4) {
       // Classical Void & Hidden
       const groundWidth = 1200;
       this.platforms.push(new Platform(currentX, 500, groundWidth, 100));
       
       this.platforms.push(new Platform(currentX + 200, 350, 150, 20)); 
       this.platforms.push(new Platform(currentX + 500, 200, 50, 350, true, false)); // Void wall
       this.platforms.push(new Platform(currentX + 600, 50, 150, 20, false, true)); // Hidden platform
       this.platforms.push(new Platform(currentX + 900, 300, 150, 20)); 
       
       this.enemies.push(new Enemy(currentX + 250, 300));
       this.enemies.push(new Enemy(currentX + 650, 0));
       this.enemies.push(new Enemy(currentX + 950, 250));
       
       chunkWidth = groundWidth + 300;
       
    } else if (chunkType < 0.6) {
       // Red floor barrier + Cyber Door
       this.platforms.push(new Platform(currentX, 400, 400, 100));
       this.platforms.push(new Platform(currentX + 450, 400, 800, 100)); 
       
       // Cyber Door blocking upper path
       this.platforms.push(new Platform(currentX + 700, 150, 40, 250, false, false, true, false));
       this.platforms.push(new Platform(currentX + 550, 250, 150, 20)); 
       this.platforms.push(new Platform(currentX + 750, 250, 150, 20)); 
       
       this.platforms.push(new Platform(currentX + 1300, 400, 400, 100));
       this.platforms.push(new Platform(currentX + 1300, 100, 50, 300, false, false, false, true)); // Destructible wall
       
       this.enemies.push(new Enemy(currentX + 500, 350));
       this.enemies.push(new Enemy(currentX + 600, 200));
       this.enemies.push(new Enemy(currentX + 900, 350));
       
       chunkWidth = 1900;
       
    } else if (chunkType < 0.8) {
       // Multi-colored puzzle tower
       this.platforms.push(new Platform(currentX, 500, 300, 100));
       this.platforms.push(new Platform(currentX + 400, 500, 300, 100, true, false)); // Void floor
       this.platforms.push(new Platform(currentX + 800, 500, 300, 100, false, true)); // Hidden floor
       this.platforms.push(new Platform(currentX + 1200, 500, 300, 100, false, false, true, false)); // Cyber rail
       this.platforms.push(new Platform(currentX + 1600, 500, 500, 100));
       
       this.enemies.push(new Enemy(currentX + 150, 450));
       this.enemies.push(new Enemy(currentX + 1750, 450));
       chunkWidth = 2200;
       
    } else {
       // Solid ruins
       this.platforms.push(new Platform(currentX, 300, 300, 100));
       this.platforms.push(new Platform(currentX + 500, 450, 300, 100));
       this.platforms.push(new Platform(currentX + 1000, 550, 500, 100));
       
       // Destructible block covering treasure/enemy
       this.platforms.push(new Platform(currentX + 1100, 350, 150, 200, false, false, false, true));
       
       this.enemies.push(new Enemy(currentX + 1200, 500));
       chunkWidth = 1700;
    }

    // Extend BG
    for(let i=0; i<3; i++) {
        this.bgElements.push({
            x: randomRange(currentX, currentX + chunkWidth),
            y: randomRange(-2500, -500),
            w: randomRange(1000, 3500),
            h: randomRange(1500, 4000),
            speed: randomRange(0.005, 0.02),
            type: ['mountain', 'eclipse', 'moon', 'dead_god', 'broken_moon'][Math.floor(Math.random() * 5)]
        });
    }
    for(let i=0; i<10; i++) {
        this.bgElements.push({
            x: randomRange(currentX, currentX + chunkWidth),
            y: randomRange(-1200, 400),
            w: randomRange(200, 800),
            h: randomRange(500, 1500),
            speed: randomRange(0.05, 0.15),
            type: ['sword', 'statue', 'satellite', 'ruin', 'divine_tree', 'warship'][Math.floor(Math.random() * 6)]
        });
    }
    for(let i=0; i<8; i++) {
        this.bgElements.push({
            x: randomRange(currentX, currentX + chunkWidth),
            y: randomRange(-1000, -200),
            w: randomRange(50, 150),
            h: randomRange(1000, 3000),
            speed: randomRange(1.2, 2.0),
            type: Math.random() > 0.6 ? 'inkfall' : 'chain'
        });
    }
    
    // Shift left if going backwards
    if (dir === -1) {
       for(let i = startIdx; i < this.platforms.length; i++) {
           this.platforms[i].rect.x -= chunkWidth;
       }
       for(let i = startEIdx; i < this.enemies.length; i++) {
           this.enemies[i].rect.x -= chunkWidth;
       }
       for(let i = startBgIdx; i < this.bgElements.length; i++) {
           this.bgElements[i].x -= chunkWidth;
       }
       this.lastGenX_Left -= chunkWidth;
    } else {
       this.lastGenX += chunkWidth;
    }
  }

  update(dt: number) {
    if (this.gameOver) return;

    if (this.player.activeColor !== this.currentColorTheme) {
        this.prevColorTheme = this.currentColorTheme;
        this.currentColorTheme = this.player.activeColor;
        this.themeTransition = 1.0;
        audioManager.setTheme(this.currentColorTheme);
        audioManager.playUIHover(); // Feedback transition sound
    }
    if (this.themeTransition > 0) {
        this.themeTransition -= dt * 2.0; // 0.5s transition
        if (this.themeTransition < 0) this.themeTransition = 0;
    }

    this.timeAlive += dt;
    
    // Trigger Boss at 60 seconds
    if (this.timeAlive > 60 && !this.bossMode) {
        this.bossMode = true;
        this.bossEventTimer = -4.0; // 4 seconds of transition
        audioManager.startBossMusic();
        
        // Spawn boss ahead of camera
        this.boss = {
            rect: { x: this.camera.x + 1600, y: 100, w: 200, h: 300 },
            hp: 300,
            maxHp: 300,
            phase: 1,
            vel: { x: 0, y: 0 },
            colorHex: '#fff',
            hitCD: 0,
            state: 'IDLE', // IDLE, ULTIMATE, DYING
            deathTimer: 0,
            ultimateCooldown: 6, // first ult after 6 seconds
            ultimateTimer: 0,
            ultimateType: 'NONE', // 'DIMENSIONAL_COLLAPSE', 'RED_ENERGY_SWEEP', 'FALLING_VOID_SPEARS'
            ultimateFlags: {}
        };
        // Clear normal enemies
        this.enemies = [];
    }
    
    if (this.bossMode && this.bossEventTimer < 0) {
        this.bossEventTimer += dt;
        if (this.bossEventTimer >= 0) {
            this.bossEventTimer = 0.01;
        }
    }

    if (this.hitStop > 0) {
        this.hitStop -= dt;
        // Keep screen shaking during hitStop, greatly reduced
        const shakeStrength = this.hitStop > 1.0 ? 15 : 3;
        this.camera.x += randomRange(-shakeStrength, shakeStrength);
        this.camera.y += randomRange(-shakeStrength, shakeStrength);
        return; // Skip logic updates
    }

    // Limit dt
    if (dt > 0.1) dt = 0.1;

    // Fall death / reality collapse trigger
    if (this.player.syncRate <= 0) {
       this.triggerGameOver();
       return;
    }

    // Reality fracture ultimate / Color Ultimate
    if (this.input.ultimate && this.player.syncRate >= 50) {
        this.input.ultimate = false;
        this.player.syncRate -= 40; // High cost
        this.hitStop = 1.5; // Massive hitstop / freeze time
        this.camera.x += randomRange(-30, 30);
        this.camera.y += randomRange(-30, 30);
        
        audioManager.playExecution();
        
        // Spawn special ultimate projectile or effect based on color
        if (this.player.activeColor === 'RED') {
            // Apocalypse Beam
            const beamX = this.player.facingRight ? this.player.pos.x + 80 : this.player.pos.x - 20;
            this.projectiles.push(new Projectile(beamX, this.player.pos.y - 150, this.player.facingRight? 20 : -20, 0, this.player.currentColorHex, 'RED_APOCALYPSE_BEAM'));
        } else if (this.player.activeColor === 'YELLOW') {
            // Divine Domain
            this.projectiles.push(new Projectile(this.player.pos.x - 400, this.player.pos.y - 800, 0, 800, this.player.currentColorHex, 'YELLOW_SPEAR'));
            this.projectiles.push(new Projectile(this.player.pos.x + 400, this.player.pos.y - 800, 0, 800, this.player.currentColorHex, 'YELLOW_SPEAR'));
        }
        
        // Kill all nearby enemies on screen (Abstracted as the ultimate hitting them)
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            if (e.rect.x > this.camera.x - 400 && e.rect.x < this.camera.x + 1200) {
                // Execute them
                this.deadEnemies.push({
                   x: e.rect.x, y: e.rect.y, w: e.rect.w, h: e.rect.h,
                   time: 2.0, type: e.type, colorHex: e.colorHex
                });
                for(let j=0; j<80; j++) {
                    this.particles.push(new Particle(e.rect.x + 15, e.rect.y + 20, Math.random() > 0.5 ? '#fff' : '#111', false, 'splash'));
                }
                const txt = new Particle(e.rect.x + 15, e.rect.y - 30, '#fff', false, 'text');
                txt.text = this.player.activeColor === 'PURPLE' ? t('EXECUTED') : t('ANNIHILATED');
                this.particles.push(txt);
                
                this.enemies.splice(i, 1);
                this.enemiesKilled++;
            }
        }
        
        // Direct damage to boss from Ultimates
        if (this.boss && this.boss.state !== 'DYING' && this.boss.rect.x > this.camera.x - 400 && this.boss.rect.x < this.camera.x + 1200) {
            let ultDamage = 15;
            if (this.player.activeColor === 'RED') ultDamage = 35;        // +60% equivalent base burst
            if (this.player.activeColor === 'YELLOW') ultDamage = 25;    // +40%
            if (this.player.activeColor === 'PURPLE') ultDamage = 20;
            if (this.player.activeColor === 'CYAN') ultDamage = 18;
            
            this.boss.hp -= ultDamage;
            this.boss.hitCD = 0.5; // Short iframe
            for(let j=0; j<40; j++) {
                this.particles.push(new Particle(this.boss.rect.x + this.boss.rect.w/2 + randomRange(-40, 40), this.boss.rect.y + this.boss.rect.h/2 + randomRange(-40, 40), this.player.currentColorHex, true, 'splash'));
            }
        }
        
        // Massive dimensional crack / ultimate flash
        for(let i=0; i<80; i++) {
           this.particles.push(new Particle(this.player.pos.x, this.player.pos.y, this.player.currentColorHex, false, 'trail'));
           this.particles.push(new Particle(this.player.pos.x, this.player.pos.y, '#ffffff', true, 'splash'));
        }
    } else {
        this.input.ultimate = false; // consume
    }

    // Update Player
    this.player.update(dt, this.input, this.platforms, this.particles, this.projectiles);

    // Update FG Debris
    this.fgDebris.forEach(d => {
       d.x -= d.speed * dt;
       d.angle += dt;
       if (d.x < this.camera.x - 1000) d.x = this.camera.x + 1500;
    });

    // Garbage collection & Map Generation
    if (this.player.pos.x > this.lastGenX - 1500) {
      this.generateChunk(1);
    } else if (this.player.pos.x < this.lastGenX_Left + 1500) {
      this.generateChunk(-1);
    }

    if (Math.random() < 0.05) { // Run GC occasionally to save performance
       this.platforms = this.platforms.filter(p => Math.abs(p.rect.x - this.player.pos.x) < 4000);
       this.enemies = this.enemies.filter(e => Math.abs(e.rect.x - this.player.pos.x) < 4000);
       this.bgElements = this.bgElements.filter(b => Math.abs(b.x - this.player.pos.x) < 6000);
    }
    
    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.update(dt, this.particles);
        
        let hitDestructible = false;
        if (p.type === 'RED_BASIC_BEAM' || p.type === 'RED_APOCALYPSE_BEAM') {
            for (let j = this.platforms.length - 1; j >= 0; j--) {
                const plat = this.platforms[j];
                if (plat.isDestructible && rectIntersect(p.rect, plat.rect)) {
                    audioManager.playEnemyDeath(); // explosion sound
                    for(let k=0; k<20; k++) {
                        this.particles.push(new Particle(plat.rect.x + Math.random()*plat.rect.w, plat.rect.y + Math.random()*plat.rect.h, '#ef4444', true));
                    }
                    this.platforms.splice(j, 1);
                    hitDestructible = true;
                }
            }
        }
        
        if (p.life <= 0 || (hitDestructible && p.type === 'RED_BASIC_BEAM')) {
            if (p.type === 'YELLOW_MAGIC_ORB') {
                this.projectiles.push(new Projectile(p.x - 80, p.y - 80, 0, 0, p.colorHex, 'YELLOW_MAGIC_CIRCLE'));
            }
            this.projectiles.splice(i, 1);
        }
    }

    // Update dead enemies
    for (let i = this.deadEnemies.length - 1; i >= 0; i--) {
       this.deadEnemies[i].time -= dt;
       if (this.deadEnemies[i].time <= 0) this.deadEnemies.splice(i, 1);
    }

    // Handle falling into abyss (Take damage, warp up)
    if (this.player.pos.y > 1000) {
      this.player.vel.y = 0;
      this.player.syncRate -= 20; // Falling causes a large reality breach
      this.realityBreaches++;
      this.damageTaken += 20;
      
      // Find nearest valid platform safely
      let bestPlatform = this.platforms[0];
      let minDistance = Infinity;
      for(let p of this.platforms) {
         if(!p.isVoid && !p.isHidden && p.rect.y > 100) {
            const dist = Math.abs(p.rect.x + p.rect.w/2 - this.player.pos.x);
            if (dist < minDistance) {
                minDistance = dist;
                bestPlatform = p;
            }
         }
      }
      this.player.pos.x = bestPlatform.rect.x + bestPlatform.rect.w / 2;
      this.player.pos.y = bestPlatform.rect.y - this.player.height - 20;
    }

    // Update Enemies & Combat
    // Soft Pushback (separation)
    for (let i = 0; i < this.enemies.length; i++) {
        for (let j = i + 1; j < this.enemies.length; j++) {
            const e1 = this.enemies[i];
            const e2 = this.enemies[j];
            if (rectIntersect(e1.rect, e2.rect)) {
                if (e1.rect.x < e2.rect.x) {
                    e1.rect.x -= 30 * dt;
                    e2.rect.x += 30 * dt;
                } else {
                    e1.rect.x += 30 * dt;
                    e2.rect.x -= 30 * dt;
                }
            }
        }
    }

    // Red destructible boxes (Melee)
    if (this.player.isAttacking && this.player.attackHitbox && this.player.activeColor === 'RED') {
        for (let i = this.platforms.length - 1; i >= 0; i--) {
            const p = this.platforms[i];
            if (p.isDestructible && rectIntersect(this.player.attackHitbox, p.rect)) {
                audioManager.playEnemyDeath();
                for(let j=0; j<20; j++) {
                    this.particles.push(new Particle(p.rect.x + Math.random()*p.rect.w, p.rect.y + Math.random()*p.rect.h, '#ef4444', true));
                }
                this.platforms.splice(i, 1);
                this.hitStop = Math.max(this.hitStop, 0.2); 
            }
        }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.update(dt, this.particles);
      
      // Dynamic Attack Magnetism
      if (this.player.isAttacking && this.player.attackHitbox) {
         const dx = (e.rect.x + e.rect.w/2) - (this.player.pos.x + this.player.width/2);
         const dy = (e.rect.y + e.rect.h/2) - (this.player.pos.y + this.player.height/2);
         if (Math.abs(dx) < 300 && Math.abs(dy) < 150) {
             if ((this.player.facingRight && dx > 0) || (!this.player.facingRight && dx < 0)) {
                 // Pull enemy lightly into attack arc
                 e.rect.x -= Math.sign(dx) * 400 * dt;
             }
         }
      }

      // Hit detection (Melee Attack)
      if (this.player.isAttacking && this.player.attackHitbox) {
        if (e.hitCD <= 0 && rectIntersect(this.player.attackHitbox, e.rect)) {
          let isCrit = false;
          if (this.player.activeColor === 'PURPLE') {
              this.player.purpleComboCount += 1;
              if (this.player.purpleComboCount >= 3) {
                  isCrit = true;
                  this.player.purpleComboCount = 0;
              }
          }

          const killed = e.takeDamage(this.particles, this.player.activeColor, isCrit);
          
          this.hitStop = isCrit ? 0.35 : (this.player.activeColor === 'RED' ? 0.25 : 0.15); // heavier hitstop
          
          if (killed && isCrit) {
              // Burst speed boost & dash refresh on critical kill
              this.player.currentDashCooldown = Math.max(0, this.player.currentDashCooldown - 0.2);
              this.player.vel.x += this.player.facingRight ? 400 : -400; // dash pulse
          }

          // Camera shake on hit
          if (GlobalSettings.screenShake) {
              const hitShake = this.player.activeColor === 'RED' ? 12 : 6;
              this.camera.x += randomRange(-hitShake, hitShake);
              this.camera.y += randomRange(-hitShake, hitShake);
          }
          
          // Directional knockback
          e.vel.x = this.player.facingRight ? 800 : -800; // slightly reduced scale to match slower speed
          
          // Recoil for player to feel the hit weight
          this.player.vel.x = this.player.facingRight ? -150 : 150;
          
          // Update combo
          this.player.combo++;
          this.player.comboTimer = 3.0; // 3 seconds to chain
          
          if (this.player.combo % 5 === 0) {
             const comboTxt = new Particle(e.rect.x + 15, e.rect.y - 50, this.player.currentColorHex, false, 'text');
             comboTxt.text = t('RESONANCE');
             this.particles.push(comboTxt);
          }

          if (killed) {
            this.deadEnemies.push({
               x: e.rect.x, y: e.rect.y, w: e.rect.w, h: e.rect.h,
               time: 1.0, type: e.type, colorHex: e.colorHex
            });
            this.enemies.splice(i, 1);
            this.enemiesKilled++;
            this.player.syncRate = Math.min(100, this.player.syncRate + 5); 
            // execution burst
            audioManager.playKill(this.player.activeColor);
            
            for(let j=0; j<40; j++) {
              this.particles.push(new Particle(e.rect.x + 15, e.rect.y + 20, Math.random() > 0.5 ? '#ffffff' : '#050505', false, 'splash'));
              this.particles.push(new Particle(e.rect.x + 15, e.rect.y + 20, Math.random() > 0.5 ? '#fcfcfc' : '#111111', true, 'splash'));
            }
            const txt = new Particle(e.rect.x + 15, e.rect.y - 30, '#fff', false, 'text');
            txt.text = 'EXECUTED';
            this.particles.push(txt);
          } else {
            audioManager.playImpact(this.player.activeColor);
          }
        }
      }
      
      // Hit detection (Projectiles)
      for (let pIdx = this.projectiles.length - 1; pIdx >= 0; pIdx--) {
          const proj = this.projectiles[pIdx];
          
          if ((proj.type === 'RED_BASIC_BEAM' || proj.type === 'RED_APOCALYPSE_BEAM') &&
             (e.rect.x < this.camera.x - 200 || e.rect.x > this.camera.x + window.innerWidth + 200)) {
              continue;
          }

          if (e.hitCD <= 0 && rectIntersect(proj.rect, e.rect)) {
              if (proj.type === 'CYAN_BULLET') {
                  this.projectiles.splice(pIdx, 1);
              } else if (proj.type === 'YELLOW_MAGIC_ORB') {
                  this.projectiles.push(new Projectile(proj.x - 80, proj.y - 80, 0, 0, proj.colorHex, 'YELLOW_MAGIC_CIRCLE'));
                  this.projectiles.splice(pIdx, 1);
              }
              
              const killed = e.takeDamage(this.particles, this.player.activeColor);
              if (proj.type !== 'RED_BASIC_BEAM' && proj.type !== 'RED_APOCALYPSE_BEAM') {
                  this.hitStop = Math.max(this.hitStop, proj.type === 'YELLOW_MAGIC_CIRCLE' ? 0.05 : 0.1);
              }
              
              // Directional pushback from projectile direction, OR recoil if it's the apocalypse beam
              if (proj.type === 'RED_BASIC_BEAM' || proj.type === 'RED_APOCALYPSE_BEAM') {
                   e.vel.x = proj.vx > 0 ? 300 : (proj.vx < 0 ? -300 : 0); 
              } else {
                   e.vel.x = proj.vx > 0 ? 500 : (proj.vx < 0 ? -500 : 0);
              }
              
              if (killed) {
                this.deadEnemies.push({ x: e.rect.x, y: e.rect.y, w: e.rect.w, h: e.rect.h, time: 1.0, type: e.type, colorHex: e.colorHex });
                this.enemies.splice(i, 1);
                this.enemiesKilled++;
                this.player.syncRate = Math.min(100, this.player.syncRate + 5); 
                audioManager.playKill(this.player.activeColor);
                for(let j=0; j<40; j++) this.particles.push(new Particle(e.rect.x + 15, e.rect.y + 20, Math.random() > 0.5 ? '#fff' : '#050505', false, 'splash'));
              } else {
                audioManager.playImpact(this.player.activeColor);
              }
              break; // Prevent multiple hits from same bullet processing incorrectly
          }
      }
      
      // Hit detection (Player taking damage)
      // Check invulnerability
      const isInvulnerable = this.player.invulnerableTimer > 0 || (this.player.activeColor === 'PURPLE' && this.player.dashTime > 0);
      
      if (!isInvulnerable && this.player.dashTime <= 0 && rectIntersect(this.player.rect, e.rect)) {
         // Player takes hit
         audioManager.playImpact();
         this.player.invulnerableTimer = 1.0; // 1 second i-frames
         this.player.vel.y = -400; // emergency burst upwards
         this.player.vel.x = this.player.pos.x < e.rect.x ? -600 : 600; // pushback
         
         // Dash cooldown reset to give escape opportunity
         this.player.dashCooldown = 0; 
         
         this.player.syncRate -= 15;
         this.damageTaken += 15;
         // Reset combo
         this.player.combo = 0;
         this.player.comboTimer = 0;
         
         for(let j=0; j<25; j++) {
            this.particles.push(new Particle(this.player.pos.x + 10, this.player.pos.y + 20, '#ef4444', false, 'splash')); 
            this.particles.push(new Particle(this.player.pos.x + 10, this.player.pos.y + 20, '#ffffff', true, 'splash')); 
         }
         
         const textP = new Particle(this.player.pos.x + 10, this.player.pos.y - 20, '#ef4444', false, 'text');
         textP.text = 'BREACHED';
         this.particles.push(textP);

         this.camera.x += randomRange(-15, 15); // reduced shake
         this.camera.y += randomRange(-15, 15);
         this.hitStop = 0.25; // heavy hitstop for player damage
      }
    }
    
    // Boss Logic
    if (this.boss && this.bossEventTimer >= 0) {
        const b = this.boss;
        
        if (b.hitCD > 0) b.hitCD -= dt;
        
        if (b.state === 'IDLE' || b.state === undefined) {
            b.ultimateCooldown -= dt;
            if (b.ultimateCooldown <= 0 && b.hp > 0) {
                 b.state = 'ULTIMATE';
                 b.ultimateTimer = 0;
                 b.ultimateCooldown = b.hp < b.maxHp * 0.3 ? (Math.random() * 3 + 3) : (b.hp < b.maxHp * 0.6 ? (Math.random() * 4 + 4) : (Math.random() * 5 + 6));
                 const ults = ['DIMENSIONAL_COLLAPSE', 'RED_ENERGY_SWEEP', 'FALLING_VOID_SPEARS'];
                 b.ultimateType = ults[Math.floor(Math.random() * ults.length)];
                 b.ultimateFlags = {};
                 audioManager.playImpact('PURPLE'); // Telegraph sound
            } else {
                // Simple Boss AI (hover and dash)
                const targetX = this.player.pos.x;
                const targetY = this.player.pos.y - 150;
                
                b.vel.x += (targetX > b.rect.x ? 450 : -450) * dt; // Lowered from 600
                b.vel.y += (targetY > b.rect.y ? 450 : -450) * dt; // Lowered from 600
                
                // friction
                b.vel.x *= 0.93; // Slightly more friction to lower max speed
                b.vel.y *= 0.93;
                
                b.rect.x += b.vel.x * dt;
                b.rect.y += b.vel.y * dt;
            }
        }
        
        if (b.state === 'ULTIMATE') {
            b.ultimateTimer += dt;
            b.vel.x *= 0.8;
            b.vel.y *= 0.8;
            b.rect.x += b.vel.x * dt;
            b.rect.y += b.vel.y * dt;
            
            this.camera.x += randomRange(-2, 2);
            this.camera.y += randomRange(-2, 2);

            if (b.ultimateType === 'DIMENSIONAL_COLLAPSE') {
                if (b.ultimateTimer < 1.0) {
                    // pre-cast, save target target
                    if (!b.ultimateFlags.targetSet) {
                         b.ultimateFlags.targetX = this.player.pos.x - 200;
                         b.ultimateFlags.targetW = 600;
                         b.ultimateFlags.targetSet = true;
                    }
                    if (Math.random() > 0.5) this.particles.push(new Particle(b.ultimateFlags.targetX + Math.random()*b.ultimateFlags.targetW, this.player.pos.y + 40, '#a855f7', true, 'splash'));
                } else if (b.ultimateTimer < 1.5) {
                    if (!b.ultimateFlags.exploded) {
                        b.ultimateFlags.exploded = true;
                        audioManager.playKill('PURPLE');
                        for(let i=0; i<50; i++) this.particles.push(new Particle(b.ultimateFlags.targetX + Math.random()*b.ultimateFlags.targetW, this.player.pos.y + 40, '#a855f7', true, 'splash'));
                    }
                    const hitRect = { x: b.ultimateFlags.targetX, y: this.player.pos.y - 300, w: b.ultimateFlags.targetW, h: 500 };
                    if (rectIntersect(this.player.rect, hitRect) && this.player.invulnerableTimer <= 0 && this.player.dashTime <= 0) {
                         this.player.syncRate -= 35;
                         this.damageTaken += 35;
                         this.player.invulnerableTimer = 1.0;
                         this.hitStop = 0.3;
                    }
                } else {
                    b.state = 'IDLE';
                }
            } else if (b.ultimateType === 'RED_ENERGY_SWEEP') {
                if (!b.ultimateFlags.sweeper) {
                     b.ultimateFlags.sweeper = {
                         x: b.rect.x > this.player.pos.x ? this.camera.x + 2000 : this.camera.x - 500,
                         y: 0, w: 200, h: 1000,
                         vx: b.rect.x > this.player.pos.x ? -2000 : 2000
                     };
                }
                const sweep = b.ultimateFlags.sweeper;
                if (b.ultimateTimer > 1.0) {
                    sweep.x += sweep.vx * dt;
                    if (rectIntersect(this.player.rect, sweep) && this.player.invulnerableTimer <= 0 && this.player.dashTime <= 0) {
                         this.player.syncRate -= 40;
                         this.damageTaken += 40;
                         this.player.invulnerableTimer = 1.0;
                         this.hitStop = 0.3;
                         audioManager.playImpact('RED');
                    }
                    if (Math.random() > 0.2) this.particles.push(new Particle(sweep.x + randomRange(0, sweep.w), this.player.pos.y + randomRange(-300, 300), '#ef4444', false, 'trail'));
                }
                if (b.ultimateTimer > 2.5) b.state = 'IDLE';
            } else if (b.ultimateType === 'FALLING_VOID_SPEARS') {
                if (!b.ultimateFlags.spears) {
                    b.ultimateFlags.spears = Array.from({length: 6}).map(() => ({
                        x: this.camera.x + randomRange(-300, 1500),
                        y: this.camera.y - 800,
                         w: 40, h: 200,
                        landed: false
                    }));
                }
                if (b.ultimateTimer > 0.8) {
                    for (const s of b.ultimateFlags.spears) {
                        if (!s.landed) {
                            s.y += 3000 * dt;
                            if (s.y > 400) {
                                s.y = 400; // ground approx
                                s.landed = true;
                                audioManager.playImpact('PURPLE');
                                for(let i=0; i<15; i++) this.particles.push(new Particle(s.x + 20, s.y + 200, '#a855f7', true, 'splash'));
                            }
                            if (rectIntersect(this.player.rect, s) && this.player.invulnerableTimer <= 0 && this.player.dashTime <= 0) {
                                 this.player.syncRate -= 25;
                                 this.damageTaken += 25;
                                 this.player.invulnerableTimer = 1.0;
                                 this.hitStop = 0.3;
                            }
                        }
                    }
                }
                if (b.ultimateTimer > 3.0) b.state = 'IDLE';
            }
        }
        
        // Boss Damage from Player Melee
        if (this.player.isAttacking && this.player.attackHitbox && b.hitCD <= 0) {
            if (rectIntersect(this.player.attackHitbox, b.rect)) {
                b.hp -= this.player.activeColor === 'RED' ? 6 : 5;
                b.hitCD = 0.2;
                this.hitStop = this.player.activeColor === 'RED' ? 0.25 : 0.15;
                if (GlobalSettings.screenShake) {
                    const hitShake = this.player.activeColor === 'RED' ? 12 : 3;
                    this.camera.x += randomRange(-hitShake, hitShake);
                    this.camera.y += randomRange(-hitShake, hitShake);
                }
                this.player.combo++;
                this.player.comboTimer = 3.0;
                audioManager.playImpact(this.player.activeColor);
                
                for(let j=0; j<20; j++) this.particles.push(new Particle(b.rect.x + b.rect.w/2, b.rect.y + b.rect.h/2, '#fff', false, 'splash'));
            }
        }
        
        // Boss Damage from Player Projectiles
        for (let pIdx = this.projectiles.length - 1; pIdx >= 0; pIdx--) {
            const proj = this.projectiles[pIdx];
            if (b.hitCD <= 0 && rectIntersect(proj.rect, b.rect)) {
                if (proj.type === 'CYAN_BULLET') {
                    this.projectiles.splice(pIdx, 1);
                }
                b.hp -= proj.damage;
                b.hitCD = 0.2;
                if (proj.type !== 'RED_BASIC_BEAM' && proj.type !== 'RED_APOCALYPSE_BEAM') {
                    this.hitStop = Math.max(this.hitStop, proj.type === 'YELLOW_MAGIC_CIRCLE' ? 0.05 : 0.1);
                }
                audioManager.playImpact(this.player.activeColor);
                for(let j=0; j<10; j++) this.particles.push(new Particle(b.rect.x + b.rect.w/2, b.rect.y + b.rect.h/2, '#fff', true, 'splash'));
                break;
            }
        }
        
        if (b.hp <= 0 && b.state !== 'DYING') {
            // Boss Defeated Start
            b.state = 'DYING';
            b.deathTimer = 0;
            this.hitStop = 0.5; // slight execution pause
            audioManager.playKill('PURPLE');
            this.player.syncRate = 100; // Restore
            this.player.invulnerableTimer = 10;
            if (audioManager.musicGain && audioManager.ctx) {
                audioManager.musicGain.gain.exponentialRampToValueAtTime(0.01, audioManager.ctx.currentTime + 2.0);
            }
        }
        
        if (b.state === 'DYING') {
            b.deathTimer += dt;
            
            // Limit boss movement when dying
            b.vel.x *= 0.8;
            b.vel.y *= 0.8;
            b.hitCD = 100; // invincible
            
            // Screen shake builds up
            const shake = b.deathTimer * 5;
            this.camera.x += randomRange(-shake, shake);
            this.camera.y += randomRange(-shake, shake);

            // Particles flying out (cracks, core explosion)
            for(let j=0; j<8; j++) this.particles.push(new Particle(b.rect.x + b.rect.w/2 + randomRange(-100, 100), b.rect.y + b.rect.h/2 + randomRange(-150, 150), Math.random()>0.5 ? '#fff' : '#050505', true, 'splash'));
            
            if (b.deathTimer > 2.0) {
                this.bossMode = false;
                this.triggerGameOver(true);
            }
        } else {
            // Boss Hitting Player
            const isInvulnerable = this.player.invulnerableTimer > 0 || (this.player.activeColor === 'PURPLE' && this.player.dashTime > 0);
            if (!isInvulnerable && this.player.dashTime <= 0 && rectIntersect(this.player.rect, b.rect)) {
                 audioManager.playImpact();
                 this.player.invulnerableTimer = 1.0;
                 this.player.vel.y = -600;
                 this.player.vel.x = this.player.pos.x < b.rect.x ? -800 : 800;
                 this.player.syncRate -= 30; // heavy damage
                 this.damageTaken += 30;
                 this.player.combo = 0;
                 this.hitStop = 0.3;
                 for(let j=0; j<25; j++) this.particles.push(new Particle(this.player.pos.x + 10, this.player.pos.y + 20, '#ef4444', true, 'splash'));
                 this.camera.x += randomRange(-20, 20);
                 this.camera.y += randomRange(-20, 20);
            }
        }
    }

    // Passively remove particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update(dt);
      if (this.particles[i].life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Ambient floating particles match current active color
    if (Math.random() < 0.2) {
       const colors = ['rgba(255,255,255,0.2)', this.player.currentColorHex, '#050505'];
       const c = colors[Math.floor(Math.random()*colors.length)];
       this.particles.push(new Particle(this.camera.x + randomRange(-400, 1000), this.camera.y - 400, c, true));
    }

    // Camera Follow (Add noise if low sync)
    // Low sync makes camera drift erratically
    const syncJitterX = this.player.syncRate < 30 ? (Math.random()-0.5)*10 : 0;
    const syncJitterY = this.player.syncRate < 30 ? (Math.random()-0.5)*10 : 0;
    
    let lookAheadX = 0;
    if (Math.abs(this.player.vel.x) > 50) {
       lookAheadX = Math.sign(this.player.vel.x) * 150;
    }
    
    if (this.player.dashTime > 0) {
        lookAheadX += Math.sign(this.player.vel.x) * 100; // Dash拉伸
    }

    const targetCamX = this.player.pos.x - 400 + lookAheadX + this.player.width / 2 + syncJitterX;
    const targetCamY = this.player.pos.y - 300 + this.player.height / 2 + syncJitterY;
    
    const camSpeedX = 10.0; 
    const camSpeedY = 4.0; // Y轴不要跟太快
    
    this.camera.x += (targetCamX - this.camera.x) * camSpeedX * dt;
    this.camera.y += (targetCamY - this.camera.y) * camSpeedY * dt;
  }
  
  triggerGameOver(isWin = false) {
      this.gameOver = true;
      if (this.onGameOver) {
          this.onGameOver({
              enemiesKilled: this.enemiesKilled,
              realityBreaches: this.realityBreaches,
              finalX: Math.floor(this.player.pos.x),
              isWin: isWin,
              time: Math.floor(this.timeAlive),
              damageTaken: this.damageTaken,
              rank: this.calculateRank(isWin)
          });
      }
  }

  calculateRank(isWin: boolean) {
      if (!isWin) return 'F';
      
      let score = 0;
      if (this.timeAlive < 60) score += 300;
      else if (this.timeAlive < 120) score += 200;
      
      if (this.damageTaken === 0) score += 500;
      else if (this.damageTaken <= 50) score += 250;
      
      score += this.enemiesKilled * 10;
      
      if (score >= 600) return 'S';
      if (score >= 400) return 'A';
      if (score >= 200) return 'B';
      return 'C';
  }

  drawThemeBackground(ctx: CanvasRenderingContext2D, width: number, height: number, cx: number, cy: number, theme: string, alpha: number) {
      if (alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const tDate = Date.now();

      if (theme === 'PURPLE') {
          // DIMENSIONAL VOID
          ctx.fillStyle = '#050308';
          ctx.fillRect(0, 0, width, height);
          
          // Floating dimensional cracks
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const px = (-this.camera.x * 0.05 + cx) % (width*2);
          const px2 = px > width ? px - width*2 : px;
          
          ctx.moveTo(px2 + 200, -100);
          ctx.lineTo(px2 + 300, height/3);
          ctx.lineTo(px2 + 250, height/2);
          ctx.lineTo(px2 + 400, height + 100);
          
          if (Math.random() > 0.95) ctx.shadowColor = '#a855f7';
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Black floating cubes
          ctx.fillStyle = '#010101';
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.2)';
          for(let i=0; i<15; i++) {
               let ix = ((i * 300 - this.camera.x * 0.1) % (width + 400));
               if (ix < -200) ix += width + 400;
               let iy = ((i * 200 + Math.sin(tDate/1000 + i) * 100 - this.camera.y * 0.1) % (height + 400));
               if (iy < -200) iy += height + 400;
               const size = 30 + (i % 3) * 20;
               ctx.save();
               ctx.translate(ix, iy);
               ctx.rotate(tDate * 0.0005 * (i%2?1:-1));
               ctx.fillRect(-size/2, -size/2, size, size);
               ctx.strokeRect(-size/2, -size/2, size, size);
               ctx.restore();
          }

      } else if (theme === 'CYAN') {
          // CYBER FLOW
          ctx.fillStyle = '#020610';
          ctx.fillRect(0, 0, width, height);
          
          // Data stream vertical lines
          ctx.fillStyle = 'rgba(34, 211, 238, 0.1)';
          for(let i=0; i<30; i++) {
              let lx = ((i * 80 - this.camera.x * 0.2) % (width + 100));
              if (lx < -50) lx += width + 100;
              let yOffset = (tDate / (10 + (i%5))) % height;
              ctx.fillRect(lx, yOffset, 2, Math.random() * 150 + 50);
          }
          
          // Horizon Grid
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.15)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          const gridY = height * 0.6 - this.camera.y * 0.05;
          ctx.moveTo(0, gridY);
          ctx.lineTo(width, gridY);
          const vanishingPointX = width/2 - this.camera.x * 0.02;
          for(let i=-20; i<=20; i++) {
              ctx.moveTo(vanishingPointX, gridY);
              ctx.lineTo(vanishingPointX + i * 200, height);
          }
          ctx.stroke();

      } else if (theme === 'YELLOW') {
          // DIVINE MAGIC
          ctx.fillStyle = '#100e05';
          ctx.fillRect(0, 0, width, height);
          
          // Giant magic circles
          ctx.strokeStyle = 'rgba(234, 179, 8, 0.1)';
          ctx.lineWidth = 2;
          for(let i=0; i<3; i++) {
              let cx_circ = ((width/2 + i*800 - this.camera.x * 0.08) % (width*2));
              if (cx_circ < -800) cx_circ += width*2;
              let cy_circ = height/2 - this.camera.y * 0.08;
              ctx.save();
              ctx.translate(cx_circ, cy_circ);
              ctx.rotate(tDate * 0.0002 * (i%2?1:-1));
              ctx.beginPath();
              ctx.arc(0, 0, 300, 0, Math.PI*2);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(0, -250);
              ctx.lineTo(216, 125);
              ctx.lineTo(-216, 125);
              ctx.closePath();
              ctx.stroke();
              ctx.restore();
          }
          
          // Floating light particles
          ctx.fillStyle = 'rgba(234, 179, 8, 0.3)';
          for(let i=0; i<25; i++) {
              let px = ((i*120 - this.camera.x * 0.15) % (width + 50));
              if (px < -25) px += width + 50;
              let py = ((i*100 - tDate*0.05) % (height + 50));
              if (py < -25) py += height + 50;
              ctx.beginPath();
              ctx.arc(px, py + Math.sin(tDate/500+i)*20, i%3+1, 0, Math.PI*2);
              ctx.fill();
          }

      } else if (theme === 'RED') {
          // APOCALYPSE
          ctx.fillStyle = '#120202';
          ctx.fillRect(0, 0, width, height);
          
          // Falling embers
          ctx.fillStyle = '#ef4444';
          for(let i=0; i<40; i++) {
              let ex = ((i * 70 - this.camera.x * 0.2 + tDate*0.05) % (width + 50));
              if (ex < -25) ex += width + 50;
              let ey = ((i * 50 + tDate*0.15) % (height + 50));
              if (ey < -25) ey += height + 50;
              
              ctx.globalAlpha = alpha * ((Math.sin(tDate/200 + i) + 1)/2 * 0.8 + 0.2);
              ctx.fillRect(ex, ey, i%2+1, i%2+2);
          }
          ctx.globalAlpha = alpha;
          
          // Jagged destroyed pillars
          ctx.fillStyle = '#080101';
          for(let i=0; i<6; i++) {
              let px = ((i * 400 - this.camera.x * 0.05) % (width + 300));
              if (px < -150) px += width + 300;
              ctx.beginPath();
              ctx.moveTo(px, height);
              ctx.lineTo(px + 40, height - 250 - (i%3)*100);
              ctx.lineTo(px + 80, height - 200 - (i%2)*50);
              ctx.lineTo(px + 120, height);
              ctx.fill();
          }
      }

      ctx.restore();
  }

  draw(ctx: CanvasRenderingContext2D, width: number, height: number) {
    if (this.gameOver) return;

    ctx.save();
    
    // Boss cinematic zoom out
    let zoomLevel = 1.0;
    if (this.bossMode && this.bossEventTimer < 0) {
       zoomLevel = 1.0 - (1 - (this.bossEventTimer / -4.0)) * 0.2; // zooms out from 1.0 to 0.8
    } else if (this.bossMode) {
       zoomLevel = 0.8;
    }
    
    if (zoomLevel !== 1.0) {
       ctx.translate(width/2, height/2);
       ctx.scale(zoomLevel, zoomLevel);
       ctx.translate(-width/2, -height/2);
    }
    
    // Apply Camera for backgrounds
    const cx = width/2 - 400; // Center offset based on 800x600 virtual res roughly
    const cy = height/2 - 300;
    
    // Draw Background Themes
    if (this.themeTransition > 0 && this.prevColorTheme) {
        this.drawThemeBackground(ctx, width, height, cx, cy, this.prevColorTheme, 1.0);
        this.drawThemeBackground(ctx, width, height, cx, cy, this.currentColorTheme, 1.0 - this.themeTransition);
    } else {
        this.drawThemeBackground(ctx, width, height, cx, cy, this.currentColorTheme, 1.0);
    }

    if (this.bossMode) {
        const alpha = this.bossEventTimer < 0 ? (1 - (this.bossEventTimer / -4.0)) : 1.0;
        
        ctx.save();
        ctx.globalAlpha = alpha;
        
        if (this.currentColorTheme === 'PURPLE') {
            ctx.fillStyle = `rgba(168, 85, 247, 0.4)`;
            ctx.fillRect(0, 0, width, height);
            ctx.globalCompositeOperation = 'overlay';
            ctx.fillStyle = `rgba(0, 0, 0, 0.8)`;
            ctx.fillRect(0, 0, width, height);
        } else if (this.currentColorTheme === 'CYAN') {
            ctx.fillStyle = `rgba(34, 211, 238, 0.2)`;
            ctx.fillRect(0, 0, width, height);
            // Glitch overlay lines
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            for(let i=0; i<10; i++) {
                ctx.fillRect(0, Math.random()*height, width, Math.random()*20);
            }
        } else if (this.currentColorTheme === 'YELLOW') {
            ctx.fillStyle = `rgba(234, 179, 8, 0.2)`;
            ctx.fillRect(0, 0, width, height);
            ctx.strokeStyle = `rgba(0, 0, 0, 0.8)`;
            ctx.lineWidth = 100;
            ctx.beginPath();
            ctx.arc(width/2, height/2, width/1.5, 0, Math.PI*2);
            ctx.stroke();
        } else {
            ctx.fillStyle = `rgba(239, 68, 68, 0.4)`;
            ctx.fillRect(0, 0, width, height);
            ctx.globalCompositeOperation = 'multiply';
            ctx.fillStyle = `rgba(50, 0, 0, 0.9)`;
            ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
    }
    
    // Background atmospheric lines (slow vertical drift)
    ctx.strokeStyle = `rgba(255,255,255, ${this.player.syncRate < 20 ? 0.05 : 0.015})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const glitchOffset = this.player.syncRate < 40 ? randomRange(-10, 10) : 0;
    for(let i=0; i<20; i++) {
        ctx.moveTo(0, (Date.now() / 20 + i * 50) % height);
        ctx.lineTo(width, ((Date.now() / 20 + i * 50) + 100 + glitchOffset) % height);
    }
    ctx.stroke();

    // Translate for foreground / gameplay elements
    ctx.translate(-this.camera.x + cx, -this.camera.y + cy);

    // Draw Platforms
    for (const p of this.platforms) p.draw(ctx, this.player.activeColor);

    // Draw Enemies
    for (const e of this.enemies) e.draw(ctx);
    
    // Draw Boss
    if (this.boss) {
        ctx.save();
        
        // Boss appearance
        if (this.bossEventTimer < 0) {
            // Shadowy figure appearing
            ctx.fillStyle = `rgba(0,0,0, ${1 + this.bossEventTimer/4.0})`; // fades in
            ctx.fillRect(this.boss.rect.x, this.boss.rect.y, this.boss.rect.w, this.boss.rect.h);
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            if (Math.random() > 0.8) ctx.strokeRect(this.boss.rect.x + randomRange(-10, 10), this.boss.rect.y + randomRange(-10, 10), this.boss.rect.w, this.boss.rect.h);
        } else {
            // Boss active
            const isDying = this.boss.state === 'DYING';
            let bx = this.boss.rect.x;
            let by = this.boss.rect.y;
            
            if (isDying) {
                const shake = this.boss.deathTimer * 8;
                bx += randomRange(-shake, shake);
                by += randomRange(-shake, shake);
            }
            
            const bDepthX = -20;
            const bDepthY = 20;

            // Boss Depth shadow
            ctx.fillStyle = '#010101';
            ctx.beginPath();
            ctx.moveTo(bx, by + this.boss.rect.h);
            ctx.lineTo(bx + bDepthX, by + this.boss.rect.h + bDepthY);
            ctx.lineTo(bx + this.boss.rect.w + bDepthX, by + this.boss.rect.h + bDepthY);
            ctx.lineTo(bx + this.boss.rect.w, by + this.boss.rect.h);
            ctx.closePath();
            ctx.fill();
            
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + bDepthX, by + bDepthY);
            ctx.lineTo(bx + bDepthX, by + this.boss.rect.h + bDepthY);
            ctx.lineTo(bx, by + this.boss.rect.h);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = this.boss.hitCD > 0 ? '#fff' : (isDying ? (Math.random()>0.5 ? '#222' : '#0a0a0a') : '#0a0a0a');
            ctx.fillRect(bx, by, this.boss.rect.w, this.boss.rect.h);
            
            ctx.strokeStyle = this.boss.colorHex;
            ctx.lineWidth = 4;
            ctx.strokeRect(bx, by, this.boss.rect.w, this.boss.rect.h);
            
            // Glitch core
            ctx.fillStyle = this.boss.colorHex;
            if (isDying) {
                ctx.fillRect(bx + this.boss.rect.w/2 - 20 + randomRange(-10,10), by + this.boss.rect.h/2 - 20 + randomRange(-10,10), 40, 40);
                
                // Draw cracks
                ctx.strokeStyle = '#010101';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(bx + this.boss.rect.w/2, by + this.boss.rect.h/2);
                ctx.lineTo(bx + this.boss.rect.w, by + 20);
                ctx.moveTo(bx + this.boss.rect.w/2, by + this.boss.rect.h/2);
                ctx.lineTo(bx + 10, by + this.boss.rect.h - 20);
                ctx.stroke();
            } else {
                ctx.fillRect(bx + this.boss.rect.w/2 - 20, by + this.boss.rect.h/2 - 20, 40, 40);
            }
        }
        ctx.restore();
        
        // Draw Ultimates
        if (this.boss.state === 'ULTIMATE') {
            ctx.save();
            const bt = this.boss.ultimateTimer;
            const flags = this.boss.ultimateFlags;
            if (this.boss.ultimateType === 'DIMENSIONAL_COLLAPSE' && flags.targetSet) {
                if (bt < 1.0) {
                    ctx.fillStyle = `rgba(168, 85, 247, ${bt * 0.3})`;
                    ctx.fillRect(flags.targetX, this.player.pos.y - 300, flags.targetW, 500);
                    ctx.strokeStyle = '#a855f7';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(flags.targetX + Math.random()*10, this.player.pos.y - 300 + Math.random()*10, flags.targetW, 500);
                } else if (bt < 1.5) {
                    ctx.fillStyle = '#a855f7';
                    ctx.fillRect(flags.targetX + randomRange(-20,20), this.player.pos.y - 300 + randomRange(-20,20), flags.targetW, 500);
                }
            } else if (this.boss.ultimateType === 'RED_ENERGY_SWEEP' && flags.sweeper) {
                if (bt < 1.0) { // Telegraph line
                    ctx.fillStyle = `rgba(239, 68, 68, ${bt * 0.5})`; // red
                    ctx.fillRect(0, this.camera.y - 500, 4000, 1000);
                } else if (bt < 2.5) {
                    ctx.fillStyle = '#ef4444';
                    ctx.fillRect(flags.sweeper.x, flags.sweeper.y, flags.sweeper.w, flags.sweeper.h);
                }
            } else if (this.boss.ultimateType === 'FALLING_VOID_SPEARS' && flags.spears) {
                for (const s of flags.spears) {
                    if (s.landed) {
                        ctx.fillStyle = '#050505';
                        ctx.fillRect(s.x, s.y, s.w, s.h);
                        ctx.strokeStyle = '#a855f7';
                        ctx.lineWidth = 2;
                        ctx.strokeRect(s.x, s.y, s.w, s.h);
                    } else {
                        // indicator
                        ctx.fillStyle = 'rgba(168, 85, 247, 0.4)';
                        ctx.fillRect(s.x, 400, s.w, 10);
                        // falling spear
                        ctx.fillStyle = '#111';
                        ctx.fillRect(s.x, s.y, s.w, s.h);
                        ctx.shadowColor = '#a855f7';
                        ctx.shadowBlur = 10;
                        ctx.strokeRect(s.x, s.y, s.w, s.h);
                        ctx.shadowBlur = 0;
                    }
                }
            }
            ctx.restore();
        }
    }

    // Draw Dead Enemies (Cinematic ink splatters & execution freeze style)
    for (const de of this.deadEnemies) {
        ctx.save();
        const maxTime = 2.0; // Assume roughly 2 seconds
        const p = de.time; 
        ctx.globalAlpha = Math.min(1.0, Math.max(0, p * 1.5));
        
        const spread = (2.0 - p) * 100;
        
        ctx.fillStyle = p > 1.8 ? '#fff' : '#020202'; // Initial impact flash, then thick ink
        
        // Massive jagged ink shape
        ctx.beginPath();
        const cx = de.x + de.w/2;
        const cy = de.y + de.h/2;
        ctx.moveTo(cx, cy - 20 - spread * 0.2);
        for(let j=0; j<12; j++) {
            const angle = (Math.PI * 2 / 12) * j + (Math.random()*0.5);
            const dist = 40 + spread * Math.random();
            ctx.lineTo(cx + Math.cos(angle)*dist, cy + Math.sin(angle)*dist);
        }
        ctx.closePath();
        ctx.fill();
        
        // Fast kinetic slash lines slicing through reality
        ctx.strokeStyle = p > 1.5 ? '#fff' : '#050505';
        ctx.lineWidth = Math.max(1, p * 4);
        ctx.beginPath();
        ctx.moveTo(cx - spread*1.5, cy - spread*0.2 + randomRange(-20, 20));
        ctx.lineTo(cx + spread*1.5, cy + spread*0.2 + randomRange(-20, 20));
        ctx.stroke();
        
        ctx.restore();
    }

    for (const p of this.projectiles) p.draw(ctx);

    // Draw Player
    this.player.draw(ctx);

    // Draw Particles
    for (const p of this.particles) p.draw(ctx);

    ctx.restore();
    
    // Foreground Dust/Paper Debris (Unaffected by main camera translate, but parallaxed)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    this.fgDebris.forEach(d => {
       const px = (d.x - this.camera.x * 1.5) % width;
       const py = (d.y - this.camera.y * 1.5) % height;
       // Handle negative modulo wrap
       const fx = px < 0 ? px + width : px;
       const fy = py < 0 ? py + height : py;
       
       ctx.save();
       ctx.translate(fx, fy);
       ctx.rotate(d.angle);
       ctx.fillRect(-d.r/2, -d.r/2, d.r, d.r * (Math.random()>0.5?1:2));
       ctx.restore();
    });
    
    // Reality instability overlay (if low sync or using purple)
    if (this.player.activeColor === 'PURPLE') {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.03)';
        ctx.fillRect(0, 0, width, height);
        
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.05)';
        ctx.beginPath();
        for(let i=0; i<10; i++) {
           const y = randomRange(0, height);
           ctx.moveTo(0, y);
           ctx.lineTo(width, y + randomRange(-10, 10));
        }
        ctx.stroke();
    }
    
    if (this.player.syncRate < 40) {
        ctx.fillStyle = `rgba(239, 68, 68, ${0.1 * (1 - this.player.syncRate/40)})`; // Red bleed at borders
        ctx.fillRect(0, 0, width, height);
    }

    // UI Overlay / Vignette
    const gradient = ctx.createRadialGradient(width/2, height/2, height*0.3, width/2, height/2, height*1.2);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Noise/grain
    ctx.fillStyle = 'rgba(255,255,255,0.015)';
    for(let i=0; i<width; i+=4) {
      for(let j=0; j<height; j+=4) {
        if(Math.random() > 0.6) ctx.fillRect(i, j, 1, Math.random()>0.5?2:1);
      }
    }
    
    // Boss Death White Fade (2 seconds)
    if (this.boss && this.boss.state === 'DYING') {
        const p = Math.min(1.0, this.boss.deathTimer / 2.0);
        ctx.fillStyle = `rgba(255, 255, 255, ${p})`;
        ctx.fillRect(0, 0, width, height);
    }
    
    // Hitstop / Distortion flash
    if (this.hitStop > 0) {
        if (this.hitStop > 1.0) {
            // Cinematic Monochrome Freeze (Execution / Ultimate)
            ctx.fillStyle = `rgba(5, 5, 5, 0.95)`;
            ctx.fillRect(0, 0, width, height);
            
            // Screen ink fracture (Massive single-frame slash effect)
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = randomRange(10, 50);
            ctx.beginPath();
            ctx.moveTo(randomRange(-200, 200), randomRange(-200, 200));
            ctx.lineTo(width + randomRange(-200, 200), height + randomRange(-200, 200));
            ctx.stroke();
            
            // Perpendicular slash
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = randomRange(2, 10);
            ctx.beginPath();
            ctx.moveTo(width, 0);
            ctx.lineTo(0, height);
            ctx.stroke();
            
            // Pure white film-flash damage
            ctx.fillStyle = Math.random() > 0.8 ? '#fff' : 'rgba(255, 255, 255, 0.05)';
            ctx.fillRect(0, 0, width, height);
        } else {
            // Standard hitstop impact flash (tight and punchy)
            ctx.fillStyle = `rgba(5, 5, 5, 0.4)`;
            ctx.fillRect(0, 0, width, height);
            
            ctx.fillStyle = this.player.currentColorHex;
            ctx.globalAlpha = 0.5;
            for(let i=0; i<3; i++) {
               ctx.fillRect(0, randomRange(0, height), width, randomRange(1, 5));
            }
            ctx.globalAlpha = 1.0;
        }
    }
    
    // Boss UI (Cinematic HP Bar)
    if (this.bossMode && this.bossEventTimer > -2.0) {
        // Fade in boss bar during transition
        const uiAlpha = Math.min(1.0, 2.0 + this.bossEventTimer);
        ctx.globalAlpha = uiAlpha;
        
        const barWidth = width * 0.6;
        const barHeight = 6;
        const barX = (width - barWidth) / 2;
        const barY = 80;
        
        ctx.fillStyle = '#050505';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        
        // Glitchy red fill
        if (this.boss) {
           const hpRatio = Math.max(0, this.boss.hp / this.boss.maxHp);
           ctx.fillStyle = '#ef4444';
           ctx.shadowColor = '#ef4444';
           ctx.shadowBlur = 15;
           ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);
           ctx.shadowBlur = 0;
           
           // Glitch trailing rects
           if (Math.random() > 0.7) {
               ctx.fillStyle = '#fff';
               ctx.fillRect(barX + barWidth * hpRatio - randomRange(0, 50), barY + randomRange(-4, 4), randomRange(5, 30), randomRange(1, 4));
           }
        }
        
        // Name
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.letterSpacing = '10px';
        ctx.fillText('ANOMALY_CORE_01', width/2, barY - 20);
        
        // Frame decorations
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(barX - 20, barY + barHeight/2);
        ctx.lineTo(barX, barY + barHeight/2);
        ctx.moveTo(barX + barWidth, barY + barHeight/2);
        ctx.lineTo(barX + barWidth + 20, barY + barHeight/2);
        ctx.stroke();
        
        ctx.globalAlpha = 1.0;
    }
  }
}

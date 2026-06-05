import { Vector2, Rect } from '../types';
import { rectIntersect, randomRange } from './math';
import { Particle } from './Particle';
import { Platform } from './Platform';
import { Projectile } from './Projectile';

export type InkColor = 'PURPLE' | 'CYAN' | 'RED' | 'YELLOW';

export const COLOR_VALUES = {
  PURPLE: '#a855f7',
  CYAN: '#22d3ee',
  RED: '#ef4444',
  YELLOW: '#facc15'
};

export class Player {
  pos: Vector2;
  vel: Vector2;
  width = 16;
  height = 32;
  
  jumpForce = -520;
  purpleComboCount = 0;
  
  isGrounded = false;
  
  dashCooldown = 0;
  dashTime = 0;
  dashDuration = 0.15;
  
  coyoteTime = 0.12;
  coyoteCounter = 0;
  
  jumpBufferTime = 0.12;
  jumpBufferCounter = 0;
  
  isAttacking = false;
  attackTime = 0;
  attackDuration = 0.2;
  attackHitbox: Rect | null = null;
  
  facingRight = true;
  trailParams: { pos: Vector2, time: number, color: string }[] = [];
  
  hasDoubleJumped = false;

  activeColor: InkColor = 'PURPLE';
  syncRate: number = 100;
  
  invulnerableTimer: number = 0;
  combo: number = 0;
  comboTimer: number = 0;
  
  capeNodes: Vector2[] = [];

  constructor(x: number, y: number) {
    this.pos = { x, y };
    this.vel = { x: 0, y: 0 };
    for (let i=0; i<6; i++) this.capeNodes.push({x, y});
  }

  get rect(): Rect {
    return { x: this.pos.x, y: this.pos.y, w: this.width, h: this.height };
  }
  
  get currentColorHex() {
    return COLOR_VALUES[this.activeColor];
  }

  moveTowards(current: number, target: number, maxDelta: number): number {
      if (Math.abs(target - current) <= maxDelta) {
          return target;
      }
      return current + Math.sign(target - current) * maxDelta;
  }

  update(dt: number, input: any, platforms: Platform[], particles: Particle[], projectiles: Projectile[]) {
    // Timers
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 0; // reset combo
    }
    
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    
    // Color Switching
    if (input.color1) this.activeColor = 'PURPLE';
    if (input.color2) this.activeColor = 'CYAN';
    if (input.color3) this.activeColor = 'RED';
    if (input.color4) this.activeColor = 'YELLOW';

    // Base Physics Parameters
    let maxMoveSpeed = 340; 
    let acceleration = 2400;
    let deceleration = 3200;
    let airAcceleration = 2400; 
    let airDeceleration = 600; 
    
    let dashSpeed = 850;
    this.dashDuration = 0.15;
    let currentDashCooldown = 0.4;
    
    this.jumpForce = -600; 
    let fallMultiplier = 1.30; 
    let currentGravity = 900; 

    if (this.activeColor === 'PURPLE') {
      maxMoveSpeed = 350;
      dashSpeed = 800; 
      this.dashDuration = 0.12;
      currentDashCooldown = 0.35;
      this.attackDuration = 0.2;
    } else if (this.activeColor === 'CYAN') {
      maxMoveSpeed = 380;
      airAcceleration = 3000;
      airDeceleration = 500;
      dashSpeed = 850;
      this.dashDuration = 0.15;
      currentDashCooldown = 0.3;
      this.attackDuration = 0.12; 
    } else if (this.activeColor === 'YELLOW') {
      maxMoveSpeed = 320;
      this.jumpForce = -660; 
      fallMultiplier = 1.05;
      airAcceleration = 2200;
      airDeceleration = 400;
      dashSpeed = 750;
      this.dashDuration = 0.18;
      currentDashCooldown = 0.45;
      this.attackDuration = 0.2; // Reduced for less delay
    } else if (this.activeColor === 'RED') {
      maxMoveSpeed = 300;
      acceleration = 3000;
      deceleration = 4000; 
      airAcceleration = 1800;
      airDeceleration = 1000;
      dashSpeed = 750;
      this.dashDuration = 0.15;
      currentDashCooldown = 0.5;
      this.attackDuration = 0.2; // Reduced for less delay
      fallMultiplier = 1.5;
    }
    
    if (this.dashTime > 0) {
        this.dashTime -= dt;
        if (this.dashTime <= 0) {
            // Clean clamp on dash ending to prevent sliding
            this.vel.x = Math.max(-maxMoveSpeed, Math.min(maxMoveSpeed, this.vel.x));
        }
    }
    
    if (this.attackTime > 0) {
      this.attackTime -= dt;
      if (this.attackTime <= 0) {
        this.isAttacking = false;
        this.attackHitbox = null;
      }
    }

    // Coyote & Jump Buffer
    if (this.isGrounded) {
      this.coyoteCounter = this.coyoteTime;
    } else {
      this.coyoteCounter -= dt;
    }

    if (input.jump) {
      this.jumpBufferCounter = this.jumpBufferTime;
      input.jump = false; // consume
    } else {
      this.jumpBufferCounter -= dt;
    }

    if (this.isOnCyberRail) {
        maxMoveSpeed *= 1.8;
        acceleration *= 2.0;
        if (Math.random() > 0.5 && Math.abs(this.vel.x) > 100) {
            const spark = new Particle(this.pos.x + this.width/2, this.pos.y + this.height, '#22d3ee', true);
            spark.vy = -randomRange(50, 150);
            particles.push(spark);
        }
    }

    // Input Movement
    if (this.dashTime <= 0) {
      let inputX = 0;
      if (input.left && !input.right) {
        inputX = -1;
        this.facingRight = false;
      } else if (input.right && !input.left) {
        inputX = 1;
        this.facingRight = true;
      }
      
      let targetSpeedX = inputX * maxMoveSpeed;
      
      let activeAcc = this.isGrounded ? acceleration : airAcceleration;
      let activeDec = this.isGrounded ? deceleration : airDeceleration;
      
      if (inputX !== 0) {
          if (Math.sign(this.vel.x) !== inputX && this.vel.x !== 0) {
              this.vel.x = this.moveTowards(this.vel.x, targetSpeedX, activeDec * dt);
          } else {
              if (Math.abs(this.vel.x) > maxMoveSpeed && Math.sign(this.vel.x) === inputX) {
                 this.vel.x = this.moveTowards(this.vel.x, targetSpeedX, activeDec * dt);
              } else {
                 this.vel.x = this.moveTowards(this.vel.x, targetSpeedX, activeAcc * dt);
              }
          }
      } else {
          this.vel.x = this.moveTowards(this.vel.x, 0, activeDec * dt);
      }
      
      // Gravity
      let activeGravity = currentGravity;
      if (this.vel.y > 0) {
          activeGravity *= fallMultiplier;
      } else if (this.vel.y < 0 && !input.jumpHeld) {
          activeGravity *= 2.5; // Short hop mechanic
      }
      this.vel.y += activeGravity * dt;
    } else {
      this.vel.y = 0; // Float while dashing
    }

    // Jump
    if (this.jumpBufferCounter > 0 && this.dashTime <= 0) {
      if (this.coyoteCounter > 0) {
          // Ground Jump
          this.vel.y = this.jumpForce;
          this.jumpBufferCounter = 0;
          this.coyoteCounter = 0;
          
          // Energy burst and dust effect
          for (let i = 0; i < 15; i++) {
            const p = new Particle(this.pos.x + this.width/2, this.pos.y + this.height, '#fff', true, 'splash');
            p.vel.x = randomRange(-50, 50);
            p.vel.y = randomRange(-20, 10);
            particles.push(p);
          }
          
          // Directional motion lines pushing down
          for (let i = 0; i < 5; i++) {
            const line = new Particle(this.pos.x + this.width/2 + randomRange(-15, 15), this.pos.y + this.height, this.currentColorHex, false, 'trail');
            line.vel.y = randomRange(50, 150);
            line.vel.x = randomRange(-10, 10);
            particles.push(line);
          }
          
          if (this.activeColor === 'CYAN') {
              for (let i = 0; i < 5; i++) {
                  particles.push(new Particle(this.pos.x + this.width/2, this.pos.y + this.height, this.currentColorHex, false, 'trail'));
              }
          }
      } else if (!this.hasDoubleJumped) {
          // Double Jump
          this.vel.y = this.jumpForce * 0.85;
          this.jumpBufferCounter = 0;
          this.hasDoubleJumped = true;
          
          // Double jump effect
          for (let i = 0; i < 12; i++) {
            const p = new Particle(this.pos.x + this.width/2 + randomRange(-8, 8), this.pos.y + this.height, this.currentColorHex, true, 'splash');
            p.vel.x = randomRange(-60, 60);
            p.vel.y = randomRange(-10, 15);
            particles.push(p);
          }
          
          const ring = new Particle(this.pos.x + this.width/2, this.pos.y + this.height, this.currentColorHex, false, 'text');
          ring.text = 'O'; // Represents circular shockwave
          ring.life = 0.3;
          particles.push(ring);
          
          // Create ghost trail for a moment
          this.trailParams.push({ pos: { x: this.pos.x, y: this.pos.y }, time: 0.3, color: this.currentColorHex });
          this.trailParams.push({ pos: { x: this.pos.x, y: this.pos.y + 10 }, time: 0.2, color: '#ffffff' });
          
          if (window.audioManager) {
              window.audioManager.playDoubleJump();
          }
      }
    }
    
    // Dash
    if (input.dash && this.dashCooldown <= 0 && this.dashTime <= 0) {
      this.dashTime = this.dashDuration;
      this.dashCooldown = currentDashCooldown;
      this.vel.x = this.facingRight ? dashSpeed : -dashSpeed;
      this.vel.y = 0;
      input.dash = false;
      
      for (let i = 0; i < 30; i++) {
        particles.push(new Particle(this.pos.x + this.width/2, this.pos.y + this.height/2, Math.random() > 0.5 ? this.currentColorHex : '#050505', false, 'trail'));
        particles.push(new Particle(this.pos.x + this.width/2, this.pos.y + this.height/2, '#ffffff', true, 'splash'));
      }
      
      const dashTxt = new Particle(this.pos.x + this.width/2, this.pos.y + this.height/2, this.currentColorHex, false, 'text');
      dashTxt.text = 'PHASE_SHIFT';
      particles.push(dashTxt);
    }
    
    // Attack
    if (input.attack && !this.isAttacking) {
      this.isAttacking = true;
      this.attackTime = this.attackDuration;
      input.attack = false;
      
      let reach = 100;
      let ah = 80;
      
      if (this.activeColor === 'RED') { 
          // RED LASER
          const beamX = this.facingRight ? this.pos.x + 80 : this.pos.x - 20; // Offset start
          const beamVx = this.facingRight ? 1 : -1;
          projectiles.push(new Projectile(beamX, this.pos.y - 60, beamVx, 0, this.currentColorHex, 'RED_BASIC_BEAM'));
          // Removed recoil
      }
      else if (this.activeColor === 'CYAN') { 
          const bulletSpeed = this.facingRight ? 1600 : -1600;
          projectiles.push(new Projectile(this.pos.x + this.width/2, this.pos.y + 10, bulletSpeed, 0, this.currentColorHex, 'CYAN_BULLET'));
      }
      else if (this.activeColor === 'PURPLE') { 
          reach = 220; ah = 100; 
          
          this.attackHitbox = {
            x: this.facingRight ? this.pos.x + this.width/2 : this.pos.x + this.width/2 - reach,
            y: this.pos.y + this.height/2 - ah/2,
            w: reach,
            h: ah
          };
          for (let i = 0; i < 20; i++) particles.push(new Particle(this.attackHitbox.x + Math.random()*reach, this.attackHitbox.y + Math.random()*ah, this.currentColorHex, false, 'text'));
      }
      else if (this.activeColor === 'YELLOW') { 
          const orbSpeed = this.facingRight ? 700 : -700;
          projectiles.push(new Projectile(this.pos.x + this.width/2, this.pos.y - 10, orbSpeed, 0, this.currentColorHex, 'YELLOW_MAGIC_ORB'));
          // Removed recoil
      }
    }

    // Movement & Collision
    this.pos.x += this.vel.x * dt;
    this.handleXCollisions(platforms);

    this.pos.y += this.vel.y * dt;
    const wasGrounded = this.isGrounded;
    this.isGrounded = false;
    this.handleYCollisions(platforms);
    
    // Landing visual feedback
    if (!wasGrounded && this.isGrounded) {
        this.hasDoubleJumped = false;
        for(let i=0; i<8; i++) {
            const p = new Particle(this.pos.x + this.width/2, this.pos.y + this.height, '#fff', true, 'splash');
            p.vel.x = randomRange(-40, 40);
            p.vel.y = randomRange(-15, 0);
            p.size = randomRange(2, 4);
            particles.push(p);
        }
    }
    
    // Update attack hitbox pos
    if (this.isAttacking && this.attackHitbox) {
      const reach = this.attackHitbox.w;
      const ah = this.attackHitbox.h;
      this.attackHitbox.x = this.facingRight ? this.pos.x + this.width/2 : this.pos.x + this.width/2 - reach;
      this.attackHitbox.y = this.pos.y + this.height/2 - ah/2;
    }

    // Trails
    if (Math.abs(this.vel.x) > 100 || Math.abs(this.vel.y) > 100) {
      this.trailParams.push({ pos: { x: this.pos.x, y: this.pos.y }, time: this.activeColor === 'CYAN' ? 0.4 : 0.2, color: this.currentColorHex });
    }
    this.trailParams = this.trailParams.filter(t => {
      t.time -= dt;
      return t.time > 0;
    });
    
    // Cape physics update (Smooth cloth simulation)
    const capeAnchor = { x: this.pos.x + (this.facingRight ? 4 : 12), y: this.pos.y + 10 };
    this.capeNodes[0] = { ...capeAnchor };
    for (let i = 1; i < this.capeNodes.length; i++) {
        const prev = this.capeNodes[i - 1];
        const curr = this.capeNodes[i];
        
        let dx = prev.x - curr.x;
        let dy = prev.y - curr.y;
        
        const dist = Math.sqrt(dx*dx + dy*dy);
        const restingDist = 8; // Tighter links
        
        // Spring-like pull instead of rigid clamp
        if (dist > restingDist) {
            const pull = (dist - restingDist) * 0.5; // Smooth interpolation
            curr.x += (dx / dist) * pull;
            curr.y += (dy / dist) * pull;
        }
        
        // Gravity on cape
        curr.y += 15 * dt; 
        
        // Wind + momentum
        const inertia = 0.15 - (i * 0.015); // Progressive drag
        curr.x += -this.vel.x * inertia * dt; 
        curr.y += -this.vel.y * inertia * dt;
        
        // Flowing wind waves
        curr.x += Math.sin(Date.now()/400 - i * 0.8) * 0.6;
        curr.y += Math.cos(Date.now()/600 - i * 0.5) * 0.3;
    }
  }

  isOnCyberRail = false;

  handleXCollisions(platforms: Platform[]) {
    const r = this.rect;
    for (const p of platforms) {
      // Phase through void platforms if PURPLE
      if (p.isVoid && this.activeColor === 'PURPLE') continue;
      // Phase through hidden platforms if NOT YELLOW
      if (p.isHidden && this.activeColor !== 'YELLOW') continue;
      // Phase through cyber doors if CYAN (Cyber door is taller than wide)
      if (p.isCyber && this.activeColor === 'CYAN' && p.rect.h > p.rect.w) continue;
      
      if (rectIntersect(r, p.rect)) {
        if (this.vel.x > 0) {
          this.pos.x = p.rect.x - this.width;
        } else if (this.vel.x < 0) {
          this.pos.x = p.rect.x + p.rect.w;
        }
        this.vel.x = 0;
        r.x = this.pos.x; // update for next 
      }
    }
  }

  handleYCollisions(platforms: Platform[]) {
    const r = this.rect;
    this.isOnCyberRail = false;
    for (const p of platforms) {
      if (p.isVoid && this.activeColor === 'PURPLE') continue;
      if (p.isHidden && this.activeColor !== 'YELLOW') continue;
      if (p.isCyber && this.activeColor === 'CYAN' && p.rect.h > p.rect.w) continue;

      if (rectIntersect(r, p.rect)) {
        if (this.vel.y > 0) {
          this.pos.y = p.rect.y - this.height;
          this.isGrounded = true;
          if (p.isCyber && this.activeColor === 'CYAN' && p.rect.w >= p.rect.h) {
              this.isOnCyberRail = true;
          }
        } else if (this.vel.y < 0) {
          this.pos.y = p.rect.y + p.rect.h;
        }
        this.vel.y = 0;
        r.y = this.pos.y;
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const glitch = this.syncRate < 30 ? randomRange(-2, 2) : 0;
    const px = this.pos.x + glitch;
    const py = this.pos.y + glitch;

    // Draw trails
    for (let i = 0; i < this.trailParams.length; i++) {
        const t = this.trailParams[i];
        ctx.globalAlpha = t.time * (this.activeColor === 'CYAN' ? 1.0 : 1.5);
        ctx.fillStyle = t.color;
        
        ctx.fillRect(t.pos.x, t.pos.y, this.width, this.height);
        
        // Sketch lines in trail
        if (Math.random() > 0.5) {
            ctx.strokeStyle = t.color;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(t.pos.x, t.pos.y + Math.random()*this.height);
            ctx.lineTo(t.pos.x + this.width, t.pos.y + Math.random()*this.height);
            ctx.stroke();
        }
    }
    ctx.globalAlpha = 1.0;

    // Sync degradation effects (flickering body)
    if (this.syncRate < 50 && Math.random() > this.syncRate / 50) {
       ctx.globalAlpha = 0.5;
    }
    
    // Invulnerability flicker
    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer * 20) % 2 === 0) {
        ctx.globalAlpha = 0.2;
    }

    // Real state: Tactical black with heavy pencil line and glowing Color accents
    
    // Chromatic aberration when dashing or fast
    if (this.dashTime > 0 || Math.abs(this.vel.x) > 400 || Math.abs(this.vel.y) > 600) {
        ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
        ctx.fillRect(px - 4, py, this.width, this.height);
        
        ctx.fillStyle = 'rgba(0, 255, 255, 0.5)';
        ctx.fillRect(px + 4, py, this.width, this.height);
    }

    // Draw Form-Specific Auras/Particles Underneath
    if (this.activeColor === 'PURPLE') {
        // Void Purple: Glitch fragmentation aura
        ctx.fillStyle = 'rgba(168, 85, 247, 0.4)';
        for(let i=0; i<3; i++) {
            ctx.fillRect(px + randomRange(-15, 30), py + randomRange(0, 40), randomRange(2, 8), randomRange(2, 8));
        }
        if (Math.random() > 0.8) {
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + randomRange(-10, 20), py + randomRange(-5, 45), 20, 20);
        }
    } else if (this.activeColor === 'CYAN') {
        // Flow Cyan: Smooth movement glow & neon trails
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 15;
        ctx.fillStyle = 'rgba(6, 182, 212, 0.1)';
        ctx.fillRect(px - 10, py - 10, this.width + 20, this.height + 20);
        ctx.shadowBlur = 0;
        
        // Speed lines
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for(let i=0; i<3; i++) {
            const h = py + randomRange(0, 40);
            ctx.moveTo(px + (this.facingRight ? -20 : 40), h);
            ctx.lineTo(px + (this.facingRight ? 10 : 10) + randomRange(-10, 10), h);
        }
        ctx.stroke();
    } else if (this.activeColor === 'YELLOW') {
        // Light Gold: Divine energy runes
        ctx.fillStyle = 'rgba(234, 179, 8, 0.6)';
        ctx.font = 'bold 8px monospace';
        for(let i=0; i<2; i++) {
            const runes = ['✧', '✦', '▲', '▼', '◆'];
            const rune = runes[Math.floor(Math.random() * runes.length)];
            ctx.fillText(rune, px + randomRange(-15, 35), py + randomRange(-10, 50));
        }
        // Zenith ring
        ctx.beginPath();
        ctx.arc(px + this.width/2, py + this.height/2, 25, 0, Math.PI*2);
        ctx.strokeStyle = 'rgba(234, 179, 8, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
    } else if (this.activeColor === 'RED') {
        // Rage Red: Burning aura, veins
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 10;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
        ctx.beginPath();
        ctx.moveTo(px, py + this.height);
        ctx.lineTo(px + this.width/2, py - 10);
        ctx.lineTo(px + this.width, py + this.height);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px + this.width/2, py + this.height);
        ctx.lineTo(px + this.width/2 + randomRange(-5, 5), py + this.height/2);
        ctx.lineTo(px + this.width/2 + randomRange(-10, 10), py + this.height/4);
        ctx.stroke();
    }

    // Geometric Body
    const headBob = this.isGrounded ? Math.sin(Date.now()/200)*1.5 : 0;
    
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(px + 2, py + 14 + headBob, 12, 14);
    
    // Core accent 
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 1, py + 13 + headBob, 14, 16);

    // Floating Body shadow underneath
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    if (this.isGrounded) {
       ctx.fillRect(px, py + 30, this.width, 4);
    } else {
       ctx.fillRect(px + 4, py + 30 + Math.min(this.vel.y/50, 6) , this.width - 8, 4);
    }
    
    // Energy hover field effect underneath body
    ctx.shadowColor = this.currentColorHex;
    ctx.shadowBlur = 10;
    ctx.fillStyle = this.currentColorHex;
    ctx.globalAlpha = 0.5 + Math.sin(Date.now()/100) * 0.2;
    ctx.fillRect(px + 6, py + 30, this.width - 12, 2);
    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = 0;

    // Floating Square Head
    ctx.fillStyle = '#fff';
    ctx.fillRect(px - 1, py - 6 + headBob, 18, 18);
    
    // Minimal Visor Line
    ctx.fillStyle = this.currentColorHex;
    ctx.shadowColor = this.currentColorHex;
    ctx.shadowBlur = 10;
    if (this.facingRight) {
        ctx.fillRect(px + 10, py + headBob + 2, 6, 2);
    } else {
        ctx.fillRect(px, py + headBob + 2, 6, 2);
    }
    ctx.shadowBlur = 0;

    // Glowing Energy Core
    const coreX = px + this.width/2;
    const coreY = py + 20 + headBob;
    ctx.fillStyle = this.currentColorHex;
    ctx.shadowColor = this.currentColorHex;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(coreX, coreY - 3);
    ctx.lineTo(coreX + 3, coreY);
    ctx.lineTo(coreX, coreY + 3);
    ctx.lineTo(coreX - 3, coreY);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Smooth Glowing Scarf (Cape)
    // Dynamic thickness based on speed / form
    const capeThickness = this.activeColor === 'RED' ? 5 : (this.activeColor === 'CYAN' ? 2 : 4);
    ctx.strokeStyle = this.currentColorHex;
    ctx.lineWidth = capeThickness;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(this.capeNodes[0].x, this.capeNodes[0].y);
    for(let i=1; i<this.capeNodes.length; i++) {
        ctx.lineTo(this.capeNodes[i].x, this.capeNodes[i].y);
    }
    ctx.stroke();
    
    // Secondary Cloth Layer (Dark monochrome)
    ctx.strokeStyle = '#050505';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.capeNodes[0].x, this.capeNodes[0].y + 4);
    for(let i=1; i<this.capeNodes.length; i++) {
        ctx.lineTo(this.capeNodes[i].x, this.capeNodes[i].y + 4 + Math.sin(i)*2);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.lineCap = 'butt';
    
    // Oversized Tactical Weapon (Sheathed / Trailing)
    if (!this.isAttacking) {
        ctx.fillStyle = '#0a0a0a';
        ctx.strokeStyle = this.currentColorHex;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const wdx = this.facingRight ? -15 : 15;
        const wdy = -10 + Math.sin(Date.now()/150) * 5;
        // Cyberkatane sheathe outline
        ctx.moveTo(px + this.width/2 + wdx, py + this.height/2 + wdy);
        ctx.lineTo(px + this.width/2 + wdx * 3, py + wdy - 35);
        ctx.lineTo(px + this.width/2 + wdx * 2.5, py + wdy - 40);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1.0;

    // Draw Attack Hitboxes (Red and Purple)
    if (this.isAttacking && this.attackHitbox) {
        ctx.save();
        
        const reach = this.attackHitbox.w;
        const ax = this.attackHitbox.x;
        const ay = this.attackHitbox.y;
        const ah = this.attackHitbox.h;
        
        ctx.beginPath();
        if (this.activeColor === 'PURPLE') {
            // High-quality Dimensional Cut
            // The hit is instantaneous but leaves a tearing space trail

            // Dark tear background
            ctx.fillStyle = 'rgba(10, 10, 10, 0.4)';
            ctx.fillRect(ax, ay + ah/2 - 20, reach, 40);

            // Razor sharp core cut
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px, py + this.height/2);
            ctx.lineTo(this.facingRight ? ax + reach : ax, ay + ah/2);
            ctx.stroke();

            // Glitching offset cuts
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = randomRange(1, 4);
            ctx.beginPath();
            ctx.moveTo(px, py + this.height/2 + randomRange(-10, 10));
            ctx.lineTo(this.facingRight ? ax + reach + 50 : ax - 50, ay + ah/2 + randomRange(-20, 20));
            ctx.stroke();
            
            // Unstable sketch tearing
            ctx.strokeStyle = '#050505';
            ctx.lineWidth = 6;
            ctx.beginPath();
            for(let i=0; i<6; i++) {
                const tx = ax + Math.random() * reach;
                const ty = ay + ah/2 + randomRange(-30, 30);
                ctx.moveTo(tx, ty);
                ctx.lineTo(tx + randomRange(-40, 40), ty + randomRange(-20, 20));
            }
            ctx.stroke();

            // Spliced after-images
            ctx.fillStyle = 'rgba(168, 85, 247, 0.8)';
            for (let i = 0; i < 5; i++) {
                const ix = ax + Math.random() * reach * 0.9;
                const iy = ay + ah/2 + randomRange(-40, 40);
                ctx.fillRect(ix, iy, randomRange(50, 150), randomRange(1, 3));
            }
        }
        
        ctx.restore();
    }
  }
}


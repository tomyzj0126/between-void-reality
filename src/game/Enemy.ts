import { Rect } from '../types';
import { Particle } from './Particle';
import { rectIntersect, drawSketchyRect, drawCrossHatch, randomRange } from './math';

export class Enemy {
  rect: Rect;
  startPos: number;
  moveRange: number;
  speed: number;
  facingRight: boolean;
  hp: number = 3;
  type: string;
  colorHex: string;
  vel: {x: number, y: number} = {x: 0, y: 0};
  hitCD: number = 0;
  
  constructor(x: number, y: number) {
    this.rect = { x, y, w: 30, h: 40 };
    this.startPos = x;
    this.moveRange = 100 + randomRange(-20, 50);
    this.speed = 40 + randomRange(-10, 20); // slower cinematic pacing
    this.facingRight = Math.random() > 0.5;
    
    // Pick an enemy type based on color alignment
    const types = [
      { name: 'VOID', hex: '#a855f7' },
      { name: 'FLOW', hex: '#22d3ee' },
      { name: 'RAGE', hex: '#ef4444' },
      { name: 'LIGHT', hex: '#facc15' }
    ];
    const t = types[Math.floor(Math.random() * types.length)];
    this.type = t.name;
    this.colorHex = t.hex;
  }

  update(dt: number, particles: Particle[]) {
    if (this.hitCD > 0) this.hitCD -= dt;
    // Recoil recovery
    this.vel.x -= this.vel.x * 5 * dt;
    this.rect.x += this.vel.x * dt;
    
    // Patrol logic (slower)
    if (Math.abs(this.vel.x) < 50) {
        if (this.facingRight) {
          this.rect.x += this.speed * dt;
          if (this.rect.x > this.startPos + this.moveRange) this.facingRight = false;
        } else {
          this.rect.x -= this.speed * dt;
          if (this.rect.x < this.startPos - this.moveRange) this.facingRight = true;
        }
    }
    
    // drip effect / corrupted ink
    if (Math.random() < 0.1) {
      particles.push(new Particle(this.rect.x + Math.random()*this.rect.w, this.rect.y + this.rect.h, '#050505', true));
      if (Math.random() > 0.5) {
         particles.push(new Particle(this.rect.x + Math.random()*this.rect.w, this.rect.y + this.rect.h, this.colorHex, true));
      }
    }
  }

  takeDamage(particles: Particle[], playerColor: string, isCrit: boolean = false) {
    if (this.hitCD > 0) return false;
    this.hitCD = 0.2; // Invulnerable for 0.2s after getting hit

    let damage = 1;
    // weakness/resistance logic could go here based on playerColor and this.type
    if (playerColor === 'RED') damage = 2; // red hits harder
    if (isCrit) damage = 3.0; // 3x damage for Purple Crit
    
    this.hp -= damage;
    
    // Hit fx (Sharp ink cuts)
    for (let i=0; i< (isCrit ? 15 : 5); i++) {
        const p = new Particle(this.rect.x + 15, this.rect.y + 20, '#ffffff', false, 'text'); // Sharp slash trails
        p.life = 0.2;
        p.vx *= (isCrit ? 2.5 : 1); p.vy *= (isCrit ? 2.5 : 1);
        particles.push(p);
        
        if (Math.random() > 0.5) {
            const cp = new Particle(this.rect.x + 15, this.rect.y + 20, this.colorHex, false, 'text'); 
            cp.life = 0.15;
            cp.vx *= (isCrit ? 2.5 : 1); cp.vy *= (isCrit ? 2.5 : 1);
            particles.push(cp);
        }
    }
    
    // Impact text
    if (isCrit || Math.random() > 0.5) {
       const textP = new Particle(this.rect.x + 15, this.rect.y - 20, isCrit ? '#a855f7' : (playerColor === 'RED' ? '#ef4444' : '#fff'), false, 'text');
       textP.text = isCrit ? 'DIMENSIONAL FRACTURE' : (playerColor === 'RED' ? 'VIOLENCE' : 'IMPACT');
       particles.push(textP);
    }
    
    return this.hp <= 0;
  }

  draw(ctx: CanvasRenderingContext2D) {
    // Enemy is an unstable corrupted sketch
    let rx = this.rect.x;
    let ry = this.rect.y;
    let rw = this.rect.w;
    let rh = this.rect.h;
    
    ctx.save();
    if (this.hitCD > 0) {
        rx += randomRange(-4, 4);
        ry += randomRange(-4, 4);
        rw *= 1.3;
        rh *= 0.7; // Squish
        ry += this.rect.h * 0.3; // Push down
        ctx.filter = 'brightness(250%)'; // Impact flash
    }
    
    // Glitching position
    const gx = rx + (Math.random() > 0.8 ? randomRange(-3, 3) : 0);
    const gy = ry + (Math.random() > 0.8 ? randomRange(-3, 3) : 0);

    // Floating disconnected limbs / corrupted geometry
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 1.5;
    
    const depthX = -10;
    const depthY = 10;
    
    // Draw 2.5D Depth volume behind the main body
    ctx.fillStyle = '#010101';
    ctx.beginPath();
    ctx.moveTo(gx + depthX, gy + depthY);
    ctx.lineTo(gx + rw * 0.8 + randomRange(-5, 5) + depthX, gy - 10 + depthY);
    ctx.lineTo(gx + rw + randomRange(-5, 5) + depthX, gy + rh * 0.7 + depthY);
    ctx.lineTo(gx + rw * 0.2 + depthX, gy + rh + randomRange(0, 10) + depthY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main distorted body block
    ctx.fillStyle = '#050505';
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + rw * 0.8 + randomRange(-5, 5), gy - 10);
    ctx.lineTo(gx + rw + randomRange(-5, 5), gy + rh * 0.7);
    ctx.lineTo(gx + rw * 0.2, gy + rh + randomRange(0, 10));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Floating fragments
    ctx.fillStyle = 'rgba(10, 10, 10, 0.9)';
    ctx.fillRect(gx - 10, gy + rh * 0.2, 8, 15);
    ctx.strokeRect(gx - 10, gy + rh * 0.2, 8, 15);
    
    ctx.fillRect(gx + rw + 5, gy + rh * 0.5, 6, 12);
    ctx.strokeRect(gx + rw + 5, gy + rh * 0.5, 6, 12);

    // Rough edges and crosshatch shading inside the body
    drawSketchyRect(ctx, {x: gx, y: gy, w: rw, h: rh}, 'rgba(255,255,255,0.2)', 1);
    drawCrossHatch(ctx, {x: gx, y: gy, w: rw, h: rh}, 12, 'rgba(255,255,255,0.1)');
    
    // Glowing corrupted mythological core (eye/halo)
    ctx.fillStyle = this.colorHex;
    ctx.shadowColor = this.colorHex;
    ctx.shadowBlur = 25 + Math.sin(Date.now() / 50) * 10; // Aggressive pulsing
    
    // Drawing a glowing unnatural eye
    ctx.beginPath();
    ctx.ellipse(gx + rw/2, gy + rh * 0.3, 8, 4, this.facingRight ? 0.2 : -0.2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowBlur = 0;
    
    // Unstable sketchy energy leaking
    ctx.strokeStyle = this.colorHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx + rw/2, gy + rh * 0.3);
    ctx.lineTo(gx + rw/2 + randomRange(-20, 20), gy - 30 + randomRange(-10, 10));
    ctx.stroke();
    
    // Random ink splatters/leakage
    ctx.fillStyle = '#050505';
    for (let i=0; i<4; i++) {
        ctx.fillRect(gx + randomRange(-10, rw+10), gy + randomRange(-10, rh+20), randomRange(2,5), randomRange(2,5));
    }
    
    // Label type occasionally flashes in glitch text
    if (Math.random() > 0.8) {
        ctx.fillStyle = this.colorHex;
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`!ERR_${this.type}`, gx - 10, gy - 15);
    }
    
    ctx.restore();
  }
}

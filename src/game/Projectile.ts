import { Rect } from '../types';
import { Particle } from './Particle';
import { Enemy } from './Enemy';
import { rectIntersect, randomRange } from './math';

export class Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  colorHex: string;
  type: string;
  facingRight: boolean;
  life: number = 2.0;
  w: number = 10;
  h: number = 10;
  damage: number = 1;

  constructor(x: number, y: number, vx: number, vy: number, colorHex: string, type: string) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.colorHex = colorHex;
    this.type = type;
    this.facingRight = vx >= 0;
    
    if (type === 'CYAN_BULLET') {
        this.w = 40;
        this.h = 4;
        this.damage = 1;
    } else if (type === 'YELLOW_SPEAR') {
        this.w = 40;
        this.h = 800;
        this.damage = 3;
        this.life = 0.5;
    } else if (type === 'YELLOW_MAGIC_ORB') {
        this.w = 40;
        this.h = 40;
        this.damage = 3.75; // +25%
        this.life = 1.0;
    } else if (type === 'YELLOW_MAGIC_CIRCLE') {
        this.w = 200;
        this.h = 200;
        this.damage = 2.4; // +20%
        this.life = 0.5;
        this.vx = 0;
        this.vy = 0;
    } else if (type === 'RED_BASIC_BEAM') {
        this.w = 1400; // Reduced range
        this.h = 160;  // Reduced height/width
        this.damage = 4.2; // +20%
        this.life = 0.7; // Faster decay
        this.vx = 0;
        this.vy = 0;
    } else if (type === 'RED_APOCALYPSE_BEAM') {
        this.w = 2500;
        this.h = 400;
        this.damage = 7.8; // +30%
        this.life = 1.0;
        this.vx = 0; // Don't move
        this.vy = 0;
    }
  }

  get rect(): Rect {
    if (this.facingRight) {
        return { x: this.x, y: this.y, w: this.w, h: this.h };
    } else {
        if (this.type === 'RED_BASIC_BEAM' || this.type === 'RED_APOCALYPSE_BEAM') {
             // Hitbox to the left
             return { x: this.x - this.w, y: this.y, w: this.w, h: this.h };
        }
        return { x: this.x, y: this.y, w: this.w, h: this.h };
    }
  }

  update(dt: number, particles: Particle[]) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    
    if (this.type === 'CYAN_BULLET') {
        particles.push(new Particle(this.x, this.y, this.colorHex, false, 'trail'));
    } else if (this.type === 'YELLOW_SPEAR') {
        if (Math.random() > 0.5) {
            particles.push(new Particle(this.x + Math.random()*this.w, this.y + Math.random()*this.h, '#fff', false, 'trail'));
        }
    } else if (this.type === 'YELLOW_MAGIC_ORB') {
        particles.push(new Particle(this.x + this.w/2, this.y + this.h/2, '#fff', true, 'splash'));
        if (Math.random() > 0.5) particles.push(new Particle(this.x + this.w/2, this.y + this.h/2, this.colorHex, false, 'text'));
    } else if (this.type === 'RED_BASIC_BEAM') {
        if (Math.random() > 0.7) { // Reduced clutter
            particles.push(new Particle(this.x + Math.random()*this.w, this.y + this.h/2 + randomRange(-30, 30), '#ef4444', true, 'splash'));
        }
    } else if (this.type === 'RED_APOCALYPSE_BEAM') {
        if (Math.random() > 0.5) {
            particles.push(new Particle(this.x + Math.random()*this.w, this.y + Math.random()*this.h, '#ef4444', true, 'splash'));
        }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
      ctx.save();
      
      const isLeftBeam = (this.type === 'RED_BASIC_BEAM' || this.type === 'RED_APOCALYPSE_BEAM') && !this.facingRight;
      
      if (isLeftBeam) {
          ctx.translate(this.x, 0);
          ctx.scale(-1, 1);
          ctx.translate(-this.x, 0);
      }
      
      ctx.fillStyle = this.colorHex;
      ctx.shadowColor = this.colorHex;
      ctx.shadowBlur = 10; // Reduced blur for cleaner look
      
      if (this.type === 'CYAN_BULLET') {
          // Sharp neon brush slash
          ctx.beginPath();
          const headX = this.vx > 0 ? this.x + this.w : this.x;
          const tailX = this.vx > 0 ? this.x - this.w*0.5 : this.x + this.w * 1.5;
          ctx.moveTo(headX, this.y + this.h/2);
          ctx.ellipse(this.x + this.w/2, this.y + this.h/2, this.w/2, this.h, 0, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tailX, this.y + this.h/2);
          ctx.lineTo(headX + (this.vx > 0 ? 10 : -10), this.y + this.h/2);
          ctx.stroke();
          
          if (Math.random() > 0.3) {
              ctx.strokeStyle = this.colorHex;
              ctx.lineWidth = 2;
              ctx.beginPath();
              const rx = this.x + Math.random() * this.w;
              ctx.moveTo(rx - 20, this.y + this.h/2 + randomRange(-4, 4));
              ctx.lineTo(rx + 20, this.y + this.h/2 + randomRange(-4, 4));
              ctx.stroke();
          }
      } else if (this.type === 'YELLOW_SPEAR') {
          // Clean solid geometric light beam
          ctx.fillStyle = `rgba(250, 204, 21, ${this.life * 2})`;
          ctx.beginPath();
          ctx.moveTo(this.x + this.w/2, this.y + this.h);
          ctx.lineTo(this.x, this.y);
          ctx.lineTo(this.x + this.w, this.y);
          ctx.fill();
          
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2; // Sleeker
          ctx.stroke();
      } else if (this.type === 'YELLOW_MAGIC_ORB') {
          // Explosive divine sphere
          const coreX = this.x + this.w/2;
          const coreY = this.y + this.h/2;
          
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(coreX, coreY, this.w/3, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.strokeStyle = this.colorHex;
          ctx.lineWidth = 4;
          ctx.shadowBlur = 20;
          ctx.beginPath();
          ctx.arc(coreX, coreY, this.w/2 + Math.random()*5, 0, Math.PI * 2);
          ctx.stroke();
          
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1;
          ctx.strokeRect(coreX - this.w*0.8, coreY - this.h*0.8, this.w*1.6, this.h*1.6);
      } else if (this.type === 'YELLOW_MAGIC_CIRCLE') {
          // Sharp geometric rings
          ctx.strokeStyle = this.colorHex;
          ctx.lineWidth = 2; // Thinner, elegant
          ctx.beginPath();
          ctx.arc(this.x + this.w/2, this.y + this.h/2, this.w/2 * (1 - this.life/0.5), 0, Math.PI * 2);
          ctx.stroke();
          
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(this.x + this.w/2, this.y + this.h/2, this.w/2 * (1 - this.life/0.5) * 0.9, 0, Math.PI * 2);
          ctx.stroke();
      } else if (this.type === 'RED_BASIC_BEAM' || this.type === 'RED_APOCALYPSE_BEAM') {
          // Giant Cinematic Painted Slash Arc / Ink Eruption
          const isBasic = this.type === 'RED_BASIC_BEAM';
          const maxLife = isBasic ? 0.7 : 1.0;
          const progress = this.life / maxLife; 
          
          let bx = this.x;
          let bw = isBasic ? Math.min(this.w, window.innerWidth + 400) : this.w;
          
          if (isBasic) {
             if (this.life > 0.6) {
                 // Charge: Thin sharp black ink line drawing quickly
                 const chargeP = (0.7 - this.life) / 0.1;
                 ctx.fillStyle = '#050505';
                 ctx.fillRect(bx, this.y + this.h/2 - (4 * chargeP), bw, 8 * chargeP);
                 
                 // Red core flash
                 ctx.fillStyle = '#ef4444';
                 ctx.fillRect(bx + bw/2 - (100 * chargeP), this.y + this.h/2 - (2 * chargeP), 200 * chargeP, 4 * chargeP);
             } else {
                 // Blast: Massive jagged ink brushstroke
                 const fireP = this.life / 0.6;
                 
                 // Chaotic Ink smears
                 ctx.fillStyle = `rgba(5, 5, 5, ${fireP * 0.9})`;
                 ctx.beginPath();
                 ctx.moveTo(bx, this.y + this.h/2);
                 for (let i = 0; i < 10; i++) {
                     ctx.lineTo(bx + (bw / 10) * i, this.y + this.h/2 + (Math.random() - 0.5) * 150 * fireP);
                 }
                 ctx.lineTo(bx + bw, this.y + this.h/2);
                 for (let i = 9; i >= 0; i--) {
                     ctx.lineTo(bx + (bw / 10) * i, this.y + this.h/2 + (Math.random() - 0.5) * 150 * fireP);
                 }
                 ctx.fill();
                 
                 // Blood Red core slice
                 ctx.fillStyle = '#ef4444';
                 ctx.beginPath();
                 ctx.ellipse(bx + bw/2, this.y + this.h/2, bw/2, 40 * fireP, 0, 0, Math.PI*2);
                 ctx.fill();
                 
                 // Pure white hot center
                 ctx.fillStyle = '#fff';
                 ctx.fillRect(bx, this.y + this.h/2 - 5 * fireP, bw, 10 * fireP);
                 
                 // Directional motion smears
                 ctx.strokeStyle = '#ef4444';
                 ctx.lineWidth = 4 * fireP;
                 ctx.beginPath();
                 for(let i = 0; i < 5; i++) {
                     const rx = bx + Math.random() * bw;
                     const length = (Math.random() * 200 + 100) * fireP;
                     ctx.moveTo(rx - length/2, this.y + this.h/2 - 20 * fireP);
                     ctx.lineTo(rx + length/2, this.y + this.h/2 - 20 * fireP);
                 }
                 ctx.stroke();
             }
          } else {
              // Apocalypse Beam - Screen-rending ink fracture
              ctx.fillStyle = `rgba(5, 5, 5, ${progress})`;
              ctx.fillRect(bx, this.y, bw, this.h * progress);
              
              ctx.fillStyle = '#ef4444';
              ctx.fillRect(bx, this.y + this.h/2 - 30 * progress, bw, 60 * progress);
              
              ctx.fillStyle = '#fff';
              ctx.fillRect(bx, this.y + this.h/2 - 10 * progress, bw, 20 * progress);
              
              ctx.strokeStyle = '#050505';
              ctx.lineWidth = 10 * progress;
              ctx.beginPath();
              for(let i=0; i<15; i++) {
                  ctx.moveTo(bx + Math.random()*bw, this.y - Math.random() * 100);
                  ctx.lineTo(bx + Math.random()*bw, this.y + this.h * progress + Math.random() * 100);
              }
              ctx.stroke();
          }
      }
      
      ctx.restore();
  }
}

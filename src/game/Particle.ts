import { Vector2 } from '../types';
import { randomRange } from './math';

export class Particle {
  pos: Vector2;
  vel: Vector2;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  friction: number;
  gravity: number;
  isSketchy: boolean;
  type: 'normal' | 'splash' | 'trail' | 'text' | 'distortion';
  text?: string;
  angle: number;

  constructor(x: number, y: number, color: string, isSketchy: boolean = false, type: 'normal' | 'splash' | 'trail' | 'text' | 'distortion' = 'normal') {
    this.pos = { x, y };
    this.type = type;
    this.isSketchy = isSketchy;
    this.angle = randomRange(0, Math.PI * 2);
    
    // adjust velocity and life based on type
    let spd = type === 'splash' ? 300 : (type === 'text' ? 50 : 150);
    this.vel = { 
      x: randomRange(-spd, spd), 
      y: randomRange(-spd, spd) 
    };
    
    if (type === 'text') {
        this.vel.y = -randomRange(20, 50); // float up
        this.vel.x = randomRange(-20, 20);
    }
    
    this.life = randomRange(0.2, type === 'splash' ? 0.6 : 1.0);
    this.maxLife = this.life;
    this.color = color;
    this.size = randomRange(2, type === 'splash' ? 8 : 5);
    this.friction = type === 'trail' ? 0.8 : 0.95;
    this.gravity = type === 'text' || type === 'trail' ? 0 : 400;
  }

  update(dt: number) {
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.vel.y += this.gravity * dt;
    
    this.vel.x *= Math.pow(this.friction, dt * 60);
    this.vel.y *= Math.pow(this.friction, dt * 60);
    
    this.life -= dt;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    
    if (this.type === 'text' && this.text) {
        ctx.font = 'bold 16px sans-serif';
        // Add a bit of distortion if red
        const xOff = this.color === '#ef4444' ? randomRange(-1, 1) : 0;
        ctx.fillText(this.text, this.pos.x + xOff, this.pos.y);
    } else if (this.isSketchy || this.type === 'splash' || this.type === 'trail') {
      // Draw as a small rough line snippet or fluid blob depending on type/color
      if (this.type === 'trail' && (this.color === '#22d3ee' || this.color === '#facc15')) {
          // Flow trails (liquid neon arcs)
          ctx.beginPath();
          ctx.arc(this.pos.x, this.pos.y, this.size * alpha, 0, Math.PI * 2);
          ctx.shadowColor = this.color;
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.shadowBlur = 0;
      } else {
          ctx.strokeStyle = this.color;
          ctx.lineWidth = this.type === 'splash' ? this.size : (this.type === 'trail' ? 3 * alpha : 1.5);
          ctx.beginPath();
          ctx.moveTo(this.pos.x, this.pos.y);
          ctx.lineTo(this.pos.x + this.vel.x * 0.05, this.pos.y + this.vel.y * 0.05);
          ctx.stroke();
      }
    } else {
      ctx.fillRect(this.pos.x - this.size/2, this.pos.y - this.size/2, this.size, this.size);
    }
    
    ctx.globalAlpha = 1.0;
  }
}

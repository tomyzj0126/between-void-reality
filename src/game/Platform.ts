import { Rect, drawSketchyRect, drawCrossHatch, randomRange } from './math';

export class Platform {
  rect: Rect;
  isVoid: boolean;
  isHidden: boolean; // Needs Yellow light to reveal
  cracks: {x: number, y: number, length: number, angle: number}[] = [];

  isCyber: boolean;
  isDestructible: boolean;
  hp: number = 100;

  constructor(x: number, y: number, w: number, h: number, isVoid: boolean = false, isHidden: boolean = false, isCyber: boolean = false, isDestructible: boolean = false) {
    this.rect = { x, y, w, h };
    this.isVoid = isVoid;
    this.isHidden = isHidden;
    this.isCyber = isCyber;
    this.isDestructible = isDestructible;
    
    // Generate some internal cracks/texture
    const numCracks = Math.floor(w / 100);
    for(let i=0; i<numCracks; i++) {
       this.cracks.push({
           x: x + randomRange(10, w - 10),
           y: y + randomRange(0, h/2),
           length: randomRange(20, 50),
           angle: randomRange(Math.PI/4, 3*Math.PI/4)
       });
    }
  }

  draw(ctx: CanvasRenderingContext2D, activeColor: string) {
    const isPurple = activeColor === 'PURPLE';
    const isYellow = activeColor === 'YELLOW';

    // Hidden platforms logic
    if (this.isHidden) {
       if (!isYellow) {
           // Completely invisible or barely visible particles
           if (Math.random() > 0.99) {
               ctx.fillStyle = 'rgba(250, 204, 21, 0.2)';
               ctx.fillRect(this.rect.x + randomRange(0, this.rect.w), this.rect.y + randomRange(0, this.rect.h), 2, 2);
           }
           return;
       } else {
           // Revealed by Yellow (Light)
           ctx.fillStyle = 'rgba(250, 204, 21, 0.1)';
           ctx.fillRect(this.rect.x, this.rect.y, this.rect.w, this.rect.h);
           drawSketchyRect(ctx, this.rect, '#facc15', 2);
           
           // Golden dust effect on it
           ctx.fillStyle = '#facc15';
           for (let i = 0; i < 5; i++) {
               ctx.fillRect(this.rect.x + randomRange(0, this.rect.w), this.rect.y + randomRange(0, this.rect.h), 1, 1);
           }
           return; 
       }
    }

    // Void platform
    if (this.isVoid) {
      if (!isPurple) {
        ctx.globalAlpha = 0.15;
        // Glitchy/flickering outline
        if (Math.random() > 0.1) {
           drawSketchyRect(ctx, this.rect, '#a855f7', 1);
           // random interference line
           ctx.strokeStyle = 'rgba(168, 85, 247, 0.4)'; // Purple hints
           ctx.beginPath();
           ctx.moveTo(this.rect.x + randomRange(0, this.rect.w), this.rect.y + randomRange(-10, 10));
           ctx.lineTo(this.rect.x + randomRange(0, this.rect.w), this.rect.y + this.rect.h);
           ctx.stroke();
        }
        ctx.globalAlpha = 1.0;
      } else {
        // We ARE purple, so we can phase through it. Make it look ethereal.
        ctx.fillStyle = 'rgba(168, 85, 247, 0.1)';
        ctx.fillRect(this.rect.x, this.rect.y, this.rect.w, this.rect.h);
        drawSketchyRect(ctx, this.rect, '#a855f7', 2, 'rgba(168, 85, 247, 0.05)');
        drawCrossHatch(ctx, this.rect, 15, 'rgba(168, 85, 247, 0.2)');
        
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        this.cracks.forEach(c => {
           ctx.moveTo(c.x, c.y);
           ctx.lineTo(c.x + Math.cos(c.angle) * c.length, c.y + Math.sin(c.angle) * c.length);
        });
        ctx.stroke();
      }
      return;
    }

    // Destructible (Red)
    if (this.isDestructible) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.1)';
      ctx.fillRect(this.rect.x, this.rect.y, this.rect.w, this.rect.h);
      drawSketchyRect(ctx, this.rect, '#ef4444', 3);
      
      // Cracks
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      this.cracks.forEach(c => {
         ctx.moveTo(c.x, c.y);
         ctx.lineTo(c.x + Math.cos(c.angle) * c.length, c.y + Math.sin(c.angle) * c.length);
      });
      ctx.stroke();
      return;
    }

    // Cyber (Cyan)
    if (this.isCyber) {
      if (activeColor === 'CYAN') {
         ctx.fillStyle = 'rgba(34, 211, 238, 0.2)';
      } else {
         ctx.fillStyle = 'rgba(34, 211, 238, 0.05)';
      }
      ctx.fillRect(this.rect.x, this.rect.y, this.rect.w, this.rect.h);
      drawSketchyRect(ctx, this.rect, '#22d3ee', 2);
      
      // Energy flow lines
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for(let i=0; i<this.rect.w; i+=40) {
         let offset = (Date.now()/5) % 40;
         let lx = this.rect.x + i + offset;
         if (lx > this.rect.x + this.rect.w) lx -= this.rect.w;
         ctx.moveTo(lx, this.rect.y);
         ctx.lineTo(lx, this.rect.y + this.rect.h);
      }
      ctx.stroke();
      return;
    }

    // Foreground 2.5D depth for all real platforms (and void platforms depending on color)
    const isEthereal = this.isHidden || (this.isVoid && !isPurple);
    const depth = isEthereal ? 0 : 30;
    
    if (depth > 0) {
        // Draw the solid block depth first
        ctx.fillStyle = this.isVoid ? '#111' : '#030303';
        ctx.beginPath();
        ctx.moveTo(this.rect.x, this.rect.y + this.rect.h);
        ctx.lineTo(this.rect.x + this.rect.w, this.rect.y + this.rect.h);
        ctx.lineTo(this.rect.x + this.rect.w, this.rect.y + this.rect.h + depth);
        ctx.lineTo(this.rect.x, this.rect.y + this.rect.h + depth);
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 1;
        ctx.stroke();
        
        // Vertical depth edges for perspective
        ctx.beginPath();
        ctx.moveTo(this.rect.x, this.rect.y);
        ctx.lineTo(this.rect.x, this.rect.y + this.rect.h + depth);
        ctx.moveTo(this.rect.x + this.rect.w, this.rect.y);
        ctx.lineTo(this.rect.x + this.rect.w, this.rect.y + this.rect.h + depth);
        ctx.stroke();
    }
    ctx.fillStyle = '#050505';
    ctx.fillRect(this.rect.x, this.rect.y, this.rect.w, this.rect.h);
    
    drawSketchyRect(ctx, this.rect, 'rgba(255, 255, 255, 0.8)', Math.random() > 0.9 ? 3 : 1.5);
    
    // Cross-hatching for charcoal texture
    drawCrossHatch(ctx, this.rect, 10, 'rgba(255,255,255,0.1)');
    drawCrossHatch(ctx, this.rect, 15, 'rgba(255,255,255,0.05)'); // double hatch
    
    // Ink smear cracks
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    this.cracks.forEach(c => {
       ctx.moveTo(c.x, c.y);
       
       // jagged crack
       let cx = c.x;
       let cy = c.y;
       const segments = 4;
       for(let s=0; s<segments; s++) {
           cx += Math.cos(c.angle + randomRange(-0.5, 0.5)) * (c.length/segments);
           cy += Math.sin(c.angle + randomRange(-0.5, 0.5)) * (c.length/segments);
           ctx.lineTo(cx, cy);
       }
    });
    ctx.stroke();
    
    // Top rough edge
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for(let i=0; i<this.rect.w; i+=20) {
       if (Math.random() > 0.5) {
           ctx.fillRect(this.rect.x + i, this.rect.y, randomRange(5, 15), randomRange(2, 6));
       }
    }
  }
}

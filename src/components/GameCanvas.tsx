import React, { useEffect, useRef } from 'react';
import { World } from '../game/World';
import { audioManager } from '../game/Audio';

import { t } from '../game/Settings';

interface Props {
  onBack: () => void;
  onGameOver: (stats: any) => void;
}

export default function GameCanvas({ onBack, onGameOver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const frameRef = useRef<number>(0);

  const syncRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const colorUIBoxRef = useRef<HTMLDivElement>(null);
  const memoryBlocksRef = useRef<HTMLDivElement>(null);
  const comboRef = useRef<HTMLDivElement>(null);
  const comboTextRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    worldRef.current = new World();
    const world = worldRef.current;
    world.onGameOver = onGameOver;

    const handleKeyDown = (e: KeyboardEvent) => {
      audioManager.init();
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') world.input.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') world.input.right = true;
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        world.input.jump = true;
        world.input.jumpHeld = true;
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') world.input.dash = true;
      if (e.code === 'KeyJ' || e.code === 'KeyX') world.input.attack = true;
      
      // Color selection
      if (e.code === 'Digit1') world.input.color1 = true;
      if (e.code === 'Digit2') world.input.color2 = true;
      if (e.code === 'Digit3') world.input.color3 = true;
      if (e.code === 'Digit4') world.input.color4 = true;
      
      if (e.code === 'KeyF') world.input.ultimate = true;

      if (e.code === 'Escape') onBack();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') world.input.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') world.input.right = false;
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') world.input.jumpHeld = false;
      
      if (e.code === 'Digit1') world.input.color1 = false;
      if (e.code === 'Digit2') world.input.color2 = false;
      if (e.code === 'Digit3') world.input.color3 = false;
      if (e.code === 'Digit4') world.input.color4 = false;
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0) world.input.attack = true;
      if (e.button === 2) world.input.dash = true; // right click dash
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);
    // disable context menu for rclick
    const handleContext = (e: Event) => e.preventDefault();
    window.addEventListener('contextmenu', handleContext);

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    let lastTime = performance.now();

    const uiColors: Record<string, string> = {
        'CYAN': '#22d3ee',
        'PURPLE': '#a855f7',
        'RED': '#ef4444',
        'YELLOW': '#facc15'
    };

    const updateUI = () => {
       const w = worldRef.current;
       if (!w) return;
       const player = w.player;
       
       if (syncRef.current) {
           syncRef.current.innerText = `${Math.max(0, Math.floor(player.syncRate))}.0%`;
           syncRef.current.style.color = player.syncRate < 30 ? '#ef4444' : (player.syncRate < 60 ? '#a855f7' : '#22d3ee');
       }
       
       if (ringRef.current) {
           ringRef.current.style.borderColor = player.syncRate < 30 ? '#ef4444' : (player.syncRate < 60 ? '#a855f7' : '#22d3ee');
           ringRef.current.style.opacity = player.syncRate < 30 ? (Math.random() > 0.5 ? '0.2' : '1') : '0.8';
       }

       if (colorUIBoxRef.current) {
           colorUIBoxRef.current.style.backgroundColor = uiColors[player.activeColor];
           colorUIBoxRef.current.style.boxShadow = `0 0 20px ${uiColors[player.activeColor]}`;
       }
       
       if (memoryBlocksRef.current) {
           const blocksNum = Math.floor((player.syncRate / 100) * 6);
           Array.from(memoryBlocksRef.current.children).forEach((child: any, idx) => {
               if (idx < blocksNum) {
                   child.className = `w-4 h-6 bg-white shadow-[0_0_15px_rgba(255,255,255,0.8)]`;
               } else {
                   child.className = `w-4 h-6 bg-neutral-800 border border-neutral-700`;
               }
           });
       }

       if (comboRef.current && comboTextRef.current) {
           if (player.combo > 0) {
               comboRef.current.style.opacity = '1';
               comboRef.current.style.transform = `scale(${1 + Math.min(player.combo * 0.05, 0.5)})`;
               let rank = t('FLOW');
               let color = '#22d3ee';
               if (player.combo >= 20) { rank = t('TRANSCENDENT'); color = '#facc15'; }
               else if (player.combo >= 10) { rank = t('OVERDRIVE'); color = '#ef4444'; }
               else if (player.combo >= 5) { rank = t('FRACTURE'); color = '#a855f7'; }
               
               comboTextRef.current.innerText = `${rank} [x${player.combo}]`;
               comboTextRef.current.style.color = color;
               comboTextRef.current.style.textShadow = `0 0 10px ${color}`;
           } else {
               comboRef.current.style.opacity = '0';
               comboRef.current.style.transform = 'scale(0.8)';
           }
       }
    };
    
    const loop = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;
      
      world.update(dt);
      world.draw(ctx, canvas.width, canvas.height);
      
      updateUI();
      
      frameRef.current = requestAnimationFrame(loop);
    };
    
    frameRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('contextmenu', handleContext);
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(frameRef.current);
    };
  }, [onBack, onGameOver]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#030303] select-none font-mono">
      <canvas ref={canvasRef} className="block cursor-crosshair mix-blend-lighten" />
      
      {/* Glitch Overlay Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] mix-blend-exclusion bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjQiIGZpbGw9IiNmZmYiLz48cmVjdCB3aWR0aD0iMiIgaGVpZ2h0PSIyIiBmaWxsPSIjMDAwIi8+PC9zdmc+')]"></div>

      {/* Tactical Glitch HUD Info (Top Left) */}
      <div className="absolute top-10 left-10 text-neutral-400 text-xs pointer-events-none drop-shadow-[0_0_8px_rgba(255,255,255,0.2)] tracking-[0.2em] leading-loose">
        <div className="flex items-center gap-6 text-white relative">
           <div className="relative w-24 h-24 flex items-center justify-center">
              {/* Massive Sync Ring */}
              <div ref={ringRef} className="absolute inset-0 border-[4px] border-[#22d3ee] rounded-full opacity-80 border-dashed animate-[spin_6s_linear_infinite]" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 85%, 0 85%)' }}></div>
              <div className="absolute inset-1 border-[1px] border-white/40 border-dashed rounded-full animate-[spin_3s_linear_infinite_reverse]"></div>
              <div className="absolute inset-2 border-[2px] border-[#22d3ee]/20 rounded-full"></div>
              <div className="absolute w-full h-[1px] bg-[#22d3ee]/30 rotate-45"></div>
              <div className="absolute w-full h-[1px] bg-[#22d3ee]/30 -rotate-45"></div>
              
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 rounded-full">
                 <span ref={syncRef} className="text-[#22d3ee] font-mono font-bold text-lg drop-shadow-[0_0_15px_#22d3ee]">100.0</span>
              </div>
           </div>
           
           <div className="flex flex-col">
              <span className="font-bold tracking-[0.4em] block text-xl mb-1 drop-shadow-[0_0_10px_#fff]">{t('SYNC_CORE')}</span>
              <div className="flex items-center gap-4">
                 <div className="h-[2px] w-16 bg-gradient-to-r from-white to-transparent"></div>
                 <span className="text-[9px] tracking-widest opacity-40">{t('CRITICAL_STABILITY')}</span>
              </div>
           </div>
        </div>
      </div>
      
      {/* Dynamic HUD Indicator (Bottom Left) */}
      <div className="absolute bottom-8 left-8 pointer-events-none mix-blend-lighten">
        <div className="font-mono text-[10px] text-neutral-500 tracking-[0.4em] mb-3 flex items-center gap-2">
            <span>{t('MEM_BLOCK')} A</span>
            <div className="w-full h-[1px] bg-neutral-800"></div>
        </div>
        <div className="flex gap-[2px] mb-2" ref={memoryBlocksRef}>
            {[1,2,3,4,5,6].map(i => (
                <div key={i} className="w-4 h-6 bg-white shadow-[0_0_15px_rgba(255,255,255,0.8)]"></div>
            ))}
        </div>
        <p className="text-white/40 tracking-[0.3em] text-[10px] font-bold">
            {t('STRUCTURAL_DEGRADATION')}
        </p>
      </div>

      {/* Active Color HUD (Bottom Right) */}
      <div className="absolute bottom-8 right-8 pointer-events-none text-right flex flex-col items-end">
          <p className="font-mono text-[10px] text-neutral-500 tracking-[0.4em] mb-4">
              {t('ACTIVE_RESONANCE')}
          </p>
          <div className="flex gap-4 items-center">
              <div className="h-[1px] w-12 bg-neutral-600"></div>
              <div ref={colorUIBoxRef} className="w-12 h-12 bg-[#22d3ee] rotate-45 transform bg-opacity-80 border-2 border-white/50 transition-colors duration-300"></div>
          </div>
      </div>

      {/* Style Resonance Combo UI (Top Right) */}
      <div ref={comboRef} className="absolute top-24 right-16 pointer-events-none text-right transition-all duration-300 origin-right opacity-0 scale-80">
          <p className="font-mono text-[10px] text-neutral-400 tracking-[0.5em] mb-2">{t('STYLE_RESONANCE')}</p>
          <p ref={comboTextRef} className="font-sans font-black text-4xl italic tracking-widest text-[#22d3ee] drop-shadow-[0_0_15px_#22d3ee]">
             {t('FLOW')} [x1]
          </p>
          <div className="w-full h-[2px] bg-white mt-4 opacity-50"></div>
      </div>

      {/* Target Reticle Center */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-20">
         <div className="relative w-32 h-32 border-[1px] border-white/20 rounded-full flex items-center justify-center">
            <div className="absolute top-0 w-[1px] h-4 bg-white/50"></div>
            <div className="absolute bottom-0 w-[1px] h-4 bg-white/50"></div>
            <div className="absolute left-0 w-4 h-[1px] bg-white/50"></div>
            <div className="absolute right-0 w-4 h-[1px] bg-white/50"></div>
            <div className="w-1 h-1 bg-white/50 rounded-full"></div>
         </div>
      </div>
    </div>
  );
}

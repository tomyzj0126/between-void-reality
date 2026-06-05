import React, { useState, useEffect } from "react";
import GameCanvas from "./components/GameCanvas";
import { audioManager } from "./game/Audio";
import { updateGlobalSettings, t } from "./game/Settings";

export default function App() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [gameOverStats, setGameOverStats] = useState<any>(null);

  // Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem("voidInk_settings");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return {
      language: "English",
      masterVolume: 100,
      musicVolume: 100,
      sfxVolume: 100,
      screenShake: true,
      vfxQuality: "HIGH",
    };
  });

  useEffect(() => {
    localStorage.setItem("voidInk_settings", JSON.stringify(settings));
    updateGlobalSettings(settings);
    if (audioManager.realMasterGain) {
      audioManager.realMasterGain.gain.value = 0.2875 * (settings.masterVolume / 100);
      if (audioManager.musicGain) audioManager.musicGain.gain.value = 1.1 * (settings.musicVolume / 100);
      if (audioManager.sfxGain) audioManager.sfxGain.gain.value = 1.15 * (settings.sfxVolume / 100);
    }
  }, [settings]);

  useEffect(() => {
    setTimeout(() => setMounted(true), 100);
    const initAudio = () => {
      audioManager.init();
      audioManager.startMenuMusic();
      document.removeEventListener("click", initAudio);
      document.removeEventListener("keydown", initAudio);
    };
    document.addEventListener("click", initAudio);
    document.addEventListener("keydown", initAudio);
    return () => {
      document.removeEventListener("click", initAudio);
      document.removeEventListener("keydown", initAudio);
    };
  }, []);

  // Save Settings to LocalStorage mock
  const updateSetting = (key: string, value: any) => {
    audioManager.playUIClick();
    setSettings((s) => ({ ...s, [key]: value }));
  };

  const handleStart = () => {
    audioManager.init();
    audioManager.playUIClick();
    setStarting(true);
    setTimeout(() => {
      audioManager.startCombatMusic();
      setIsPlaying(true);
      setStarting(false);
      setGameOverStats(null);
      setShowSettings(false);
    }, 1500);
  };

  if (isPlaying) {
    return (
      <GameCanvas
        onBack={() => {
          audioManager.playUIClick();
          audioManager.currentTrack = 'none'; // reset just in case
          audioManager.startMenuMusic();
          setIsPlaying(false);
        }}
        onGameOver={(stats) => {
          audioManager.currentTrack = 'none'; // Reset to force trigger
          if (stats.isWin) {
             audioManager.startVictoryMusic();
          } else {
             audioManager.startMenuMusic();
          }
          setGameOverStats(stats);
          setIsPlaying(false);
        }}
      />
    );
  }

  return (
    <div
      className={`relative w-full h-screen bg-[#020202] flex items-center font-sans overflow-hidden select-none transition-colors duration-1000 ${starting ? "bg-black" : ""}`}
    >
      {/* Cinematic Background */}
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ${starting ? "opacity-0" : "opacity-100"}`}
      >
        {/* Sky Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#050510] via-[#020202] to-[#000000]"></div>
        
        {/* Shattered Moon */}
        <div className="absolute top-[10%] right-[15%] w-64 h-64 rounded-full border border-neutral-800/30 bg-neutral-900/20 shadow-[0_0_100px_rgba(168,85,247,0.1)] overflow-hidden">
            <div className="absolute top-1/3 left-0 w-full h-[2px] bg-[#020202] -rotate-12"></div>
            <div className="absolute top-1/2 left-0 w-full h-[4px] bg-[#020202] rotate-45"></div>
            <div className="absolute bottom-1/4 left-1/4 w-full h-[1px] bg-[#020202] -rotate-[30deg]"></div>
        </div>

        {/* Sky Rift */}
        <div className="absolute top-[5%] left-[20%] w-[40%] h-[300px] border-b-2 border-r-2 border-[#a855f7]/20 rounded-full blur-[2px] opacity-40 rotate-[15deg]"></div>
        <div className="absolute top-[8%] left-[22%] w-[38%] h-[280px] bg-gradient-to-tr from-transparent via-[#a855f7]/5 to-transparent rotate-[15deg]"></div>

        {/* Distant Statue Silhouette */}
        <div className="absolute bottom-[20%] right-[10%] w-[300px] h-[500px] bg-[#010101] blur-[1px] transform -skew-x-[5deg]">
            <div className="absolute top-[-40px] right-[100px] w-[80px] h-[80px] bg-[#020202] rounded-full drop-shadow-[0_0_20px_rgba(239,68,68,0.1)] blur-[2px]"></div>
            <div className="absolute top-[40px] right-[50px] border-[50px] border-transparent border-b-[#020202] w-0 h-0"></div>
        </div>

        {/* Floating Ruins (Midground) */}
        <div className="absolute top-[30%] left-[5%] w-[150px] h-[40px] bg-[#030303] rotate-[8deg] shadow-[0_10px_20px_rgba(0,0,0,0.5)] animate-pulse" style={{animationDuration: '6s'}}></div>
        <div className="absolute top-[45%] right-[30%] w-[80px] h-[20px] bg-[#020202] -rotate-[12deg] shadow-[0_10px_20px_rgba(0,0,0,0.5)] animate-pulse" style={{animationDuration: '8s'}}></div>
        
        {/* Ground Ruins */}
        <div className="absolute bottom-0 left-[-10%] w-[120%] h-[30%] border-t border-neutral-800/40 bg-[#010101] rotate-[2deg]"></div>
        <div className="absolute bottom-10 right-[-10%] w-[120%] h-[20%] border-t border-neutral-800/30 bg-[#000000] -rotate-[3deg]"></div>
        <div className="absolute bottom-0 left-0 w-full h-[25%] bg-gradient-to-t from-black to-transparent z-10"></div>

        {/* Fog / Mist */}
        <div className="absolute bottom-0 left-[-50%] w-[200%] h-[50%] bg-gradient-to-t from-[#22d3ee]/5 via-[#a855f7]/5 to-transparent opacity-40 blur-2xl animate-[spin_20s_linear_infinite] origin-bottom"></div>

        {/* Neon Particles */}
        <div className="absolute inset-0 pointer-events-none z-0">
          {[...Array(30)].map((_, i) => (
            <div
              key={i}
              className={`absolute w-[2px] h-[2px] rounded-full animate-ping ${i%2 === 0 ? 'bg-[#22d3ee]/60 shadow-[0_0_5px_#22d3ee]' : 'bg-[#a855f7]/60 shadow-[0_0_5px_#a855f7]'}`}
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 4}s`,
                animationDuration: `${3 + Math.random() * 4}s`,
              }}
            ></div>
          ))}
        </div>

        {/* Satelite Ring */}
        <div className="absolute top-[60%] left-[-20%] w-[140%] h-[1px] bg-gradient-to-r from-transparent via-[#22d3ee]/10 to-transparent -rotate-6 blur-[1px]"></div>
        
        {/* Glitch Overlay */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDMpIiAvPjwvc3ZnPg==')] pointer-events-none mix-blend-overlay opacity-50"></div>
      </div>

      {starting && (
        <div className="absolute inset-0 z-50 pointer-events-none flex flex-col justify-center items-center">
          <div className="w-full h-[2px] bg-white animate-ping"></div>
          <div className="w-px h-screen bg-[#ef4444] mix-blend-screen opacity-50 relative top-0 rotate-[15deg]"></div>
          <div className="absolute w-full h-1 bg-[#22d3ee]/30 top-1/3 z-10 blur-sm"></div>
        </div>
      )}

      {showSettings ? (
        /* SETTINGS MENU */
        <div className="relative z-20 w-full max-w-3xl mx-auto px-8 animate-in fade-in duration-500">
          <div className="border border-neutral-800/50 bg-[#050505]/95 backdrop-blur-md p-8 md:p-12 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-px bg-gradient-to-l from-transparent to-[#22d3ee]/50"></div>
            <div className="absolute bottom-0 left-0 w-32 h-px bg-gradient-to-r from-transparent to-[#ef4444]/50"></div>

            <h2 className="text-2xl tracking-[0.4em] font-light text-white/90 mb-10 border-l-2 border-neutral-800 pl-4">
              {t('SETTINGS')}
            </h2>

            <div className="flex flex-col gap-8 text-xs tracking-widest text-neutral-400">
              {/* Language */}
              <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
                <div>{t('DISPLAY_LANGUAGE')}</div>
                <div className="col-span-2 flex gap-4">
                  {["中文", "English", "한국어"].map((lang) => (
                    <button
                      key={lang}
                      onClick={() => updateSetting("language", lang)}
                      className={`px-4 py-2 border transition-colors ${settings.language === lang ? "border-[#22d3ee] text-[#22d3ee] bg-[#22d3ee]/10" : "border-neutral-800 hover:border-neutral-600"}`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              {/* Volume Sliders */}
              {[
                { id: "masterVolume", label: t('MASTER_VOLUME') },
                { id: "musicVolume", label: t('MUSIC_VOLUME') },
                { id: "sfxVolume", label: t('SFX_VOLUME') },
              ].map((vol) => (
                <div
                  key={vol.id}
                  className="grid grid-cols-1 md:grid-cols-3 items-center gap-4"
                >
                  <div>{vol.label}</div>
                  <div className="col-span-2 flex items-center gap-4">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={(settings as any)[vol.id]}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          [vol.id]: parseInt(e.target.value),
                        }))
                      }
                      onMouseUp={() => audioManager.playUIClick()}
                      className="w-full h-1 bg-neutral-800 appearance-none outline-none hover:bg-neutral-700 transition-colors cursor-pointer"
                    />
                    <span className="w-8 text-right text-white/80">
                      {(settings as any)[vol.id]}
                    </span>
                  </div>
                </div>
              ))}

              {/* Screen Shake */}
              <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
                <div>{t('SCREEN_SHAKE')}</div>
                <div className="col-span-2 flex gap-4">
                  {["ON", "OFF"].map((opt) => {
                    const isActive = (opt === "ON") === settings.screenShake;
                    return (
                      <button
                        key={opt}
                        onClick={() =>
                          updateSetting("screenShake", opt === "ON")
                        }
                        className={`px-6 py-2 border transition-colors ${isActive ? "border-white text-white bg-white/5" : "border-neutral-800 hover:border-neutral-600"}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* VFX Quality */}
              <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
                <div>{t('VFX_QUALITY')}</div>
                <div className="col-span-2 flex gap-4">
                  {["LOW", "MEDIUM", "HIGH"].map((opt) => (
                    <button
                      key={opt}
                      onClick={() => updateSetting("vfxQuality", opt)}
                      className={`px-4 py-2 border transition-colors flex-1 ${settings.vfxQuality === opt ? "border-[#ef4444] text-[#ef4444] bg-[#ef4444]/10" : "border-neutral-800 hover:border-neutral-600"}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-12 flex justify-end">
              <button
                onClick={() => {
                  audioManager.playUIClick();
                  setShowSettings(false);
                }}
                onMouseEnter={() => audioManager.playUIHover()}
                className="text-sm tracking-[0.3em] font-light text-white/50 hover:text-white transition-colors relative group py-2 flex items-center pr-4"
              >
                <span className="absolute right-0 w-0 h-px bg-white group-hover:w-full transition-all duration-300"></span>
                {t('BACK_TO_SYSTEM')}
              </button>
            </div>
          </div>
        </div>
      ) : !gameOverStats ? (
        /* MAIN MENU */
        <div
          className={`relative z-10 w-full max-w-7xl mx-auto px-12 md:px-24 flex flex-col justify-center h-full transition-all duration-1000 ${mounted && !starting ? "opacity-100 translate-x-0" : "opacity-0 translate-x-[-2%]"} ${starting ? "scale-105 blur-md" : ""}`}
        >
          <div className="w-12 h-px bg-white/30 mb-8"></div>

          <h1 className="text-6xl md:text-8xl font-sans tracking-[0.2em] text-white/90 mb-20 relative w-max group animate-in fade-in slide-in-from-left-8 duration-[2000ms]">
            <span className="font-light tracking-[0.3em] drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">VOID</span>
            <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-neutral-100 to-[#a855f7]/80 drop-shadow-[0_0_15px_rgba(168,85,247,0.4)]">
              _INK
            </span>
            <div className="absolute top-0 -left-[2px] text-[#ef4444] mix-blend-screen opacity-10 group-hover:opacity-60 animate-[pulse_2s_infinite] blur-[1px]">
              VOID_INK
            </div>
            <div
              className="absolute top-0 left-[2px] text-[#22d3ee] mix-blend-screen opacity-10 group-hover:opacity-60 animate-[pulse_1.5s_infinite] blur-[1px]"
              style={{ animationDelay: "0.1s" }}
            >
              VOID_INK
            </div>
          </h1>

          <nav className="flex flex-col gap-6 w-max relative z-20">
            <button
              onClick={handleStart}
              onMouseEnter={() => audioManager.playUIHover()}
              className="text-left text-white/50 hover:text-white transition-all duration-300 relative group py-3 px-8 bg-transparent border border-[#22d3ee]/30 hover:border-[#22d3ee]/80 hover:bg-[#22d3ee]/5 hover:shadow-[0_0_20px_rgba(34,211,238,0.3)] active:bg-white/20 font-mono tracking-[0.5em] text-sm overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
              <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#22d3ee] opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[#a855f7] opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <span className="relative z-10">{t('START')}</span>
              <span className="absolute right-4 opacity-0 group-hover:opacity-100 transition-opacity text-[#a855f7] drop-shadow-[0_0_8px_rgba(168,85,247,0.8)] blur-[0.5px]">
                //
              </span>
            </button>
            <button
              onMouseEnter={() => audioManager.playUIHover()}
              onClick={() => {
                audioManager.playUIClick();
                setShowSettings(true);
              }}
              className="text-left text-white/50 hover:text-white transition-all duration-300 relative group py-3 px-8 bg-transparent border border-[#a855f7]/30 hover:border-[#a855f7]/80 hover:bg-[#a855f7]/5 hover:shadow-[0_0_20px_rgba(168,85,247,0.3)] active:bg-white/20 font-mono tracking-[0.5em] text-sm overflow-hidden"
            >
               <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
               <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#a855f7] opacity-0 group-hover:opacity-100 transition-opacity"></div>
               <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[#22d3ee] opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <span className="relative z-10">{t('SETTINGS')}</span>
            </button>
            <button
              onMouseEnter={() => audioManager.playUIHover()}
              onClick={() => {
                audioManager.playUIClick();
                setShowExitConfirm(true);
              }}
              className="text-left text-white/50 hover:text-white transition-all duration-300 relative group py-3 px-8 bg-transparent border border-[#ef4444]/30 hover:border-[#ef4444]/80 hover:bg-[#ef4444]/5 hover:shadow-[0_0_20px_rgba(239,68,68,0.3)] active:bg-white/20 font-mono tracking-[0.5em] text-sm overflow-hidden"
            >
               <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
               <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[#ef4444] opacity-0 group-hover:opacity-100 transition-opacity"></div>
               <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-[#ef4444] opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <span className="relative z-10">{t('EXIT')}</span>
            </button>
          </nav>

          <div className="absolute bottom-12 left-12 md:left-24 text-[9px] tracking-[0.5em] text-neutral-600 font-mono">
            SYS.VER.2.0.4
            <br />
            {t('DIMENSIONAL_ANCHOR_OFF')}
          </div>

          {showExitConfirm && (
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center animate-in fade-in duration-300">
               <div className="border border-neutral-800 bg-[#050505] p-8 max-w-sm w-full text-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-16 h-px bg-gradient-to-l from-transparent to-[#ef4444]/50"></div>
                  <div className="absolute bottom-0 left-0 w-16 h-px bg-gradient-to-r from-transparent to-[#ef4444]/50"></div>
                  
                  <h3 className="text-white tracking-[0.3em] font-light mb-8">{t('EXIT_CONFIRM')}</h3>
                  <div className="flex justify-center gap-8">
                     <button 
                        onMouseEnter={() => audioManager.playUIHover()}
                        onClick={() => {
                          audioManager.playUIClick();
                          setTimeout(() => {
                             window.close();
                             window.location.reload(); // Fallback if browser blocks close
                          }, 300);
                        }}
                        className="text-white/50 hover:text-[#ef4444] transition-colors tracking-widest text-sm"
                     >
                        [{t('YES')}]
                     </button>
                     <button 
                        onMouseEnter={() => audioManager.playUIHover()}
                        onClick={() => {
                          audioManager.playUIClick();
                          setShowExitConfirm(false);
                        }}
                        className="text-white/50 hover:text-white transition-colors tracking-widest text-sm"
                     >
                        [{t('NO')}]
                     </button>
                  </div>
               </div>
            </div>
          )}
        </div>
      ) : (
        /* RESULT SCREEN */
        <div
          className={`relative z-10 w-full max-w-4xl mx-auto px-8 transition-all duration-1000 ${mounted ? "opacity-100" : "opacity-0"}`}
        >
          <div className="border border-neutral-800/50 bg-[#030303]/80 backdrop-blur-md p-12 relative overflow-hidden">
            {/* Tech Corners */}
            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-white/50 -translate-x-px -translate-y-px"></div>
            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-white/50 translate-x-px translate-y-px"></div>

            <div className="text-[10px] tracking-[0.6em] text-neutral-500 mb-8 flex items-center gap-4">
              <div className="w-12 h-px bg-[#ef4444]/50"></div>
              <span>{t('CYCLE_TERMINATED')}</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-light text-white tracking-[0.3em] mb-12">
              {gameOverStats.isWin ? (
                <span className="text-amber-400">{t('MISSION_COMPLETE')}</span>
              ) : gameOverStats.realityBreaches > 3 ? (
                <span className="text-[#ef4444]">{t('REALITY_COLLAPSED')}</span>
              ) : (
                <span>{t('TRANSCENDED')}</span>
              )}
            </h1>

            <div className="grid grid-cols-2 gap-y-6 gap-x-12 text-xs tracking-[0.2em] text-neutral-400 font-mono mb-16 border-l border-neutral-800 pl-6">
              <div className="flex flex-col gap-1">
                <span className="text-neutral-600">{t('TIME')}</span>
                <span className="text-[#22d3ee] text-lg">
                  {gameOverStats.time || 0}s
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-neutral-600">{t('ENEMIES_DEFEATED')}</span>
                <span className="text-white text-lg">
                  {gameOverStats.enemiesKilled}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-neutral-600">{t('DAMAGE_TAKEN')}</span>
                <span className="text-[#ef4444] text-lg">
                  {gameOverStats.damageTaken || 0}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-neutral-600">{t('FINAL_RANK')}</span>
                <span className="text-yellow-500/80 text-lg">{gameOverStats.rank || 'F'}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-6">
              <button
                onClick={() => {
                  audioManager.playUIClick();
                  handleStart();
                }}
                onMouseEnter={() => audioManager.playUIHover()}
                className="text-xs tracking-[0.4em] text-white/50 hover:text-white transition-all duration-300 flex items-center gap-4 group"
              >
                <div className="w-8 h-px bg-white/20 group-hover:w-16 group-hover:bg-white transition-all duration-300"></div>
                {t('RESTART')}
              </button>
              
              <button
                onClick={() => {
                  audioManager.playUIClick();
                  setGameOverStats(null);
                }}
                onMouseEnter={() => audioManager.playUIHover()}
                className="text-xs tracking-[0.4em] text-white/50 hover:text-white transition-all duration-300 flex items-center gap-4 group"
              >
                <div className="w-8 h-px bg-white/20 group-hover:w-16 group-hover:bg-white transition-all duration-300"></div>
                {t('MAIN_MENU')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

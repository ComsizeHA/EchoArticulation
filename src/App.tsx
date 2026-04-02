import { useState, useRef, useEffect } from 'react';
import { GameState, NoteEvent, generateSequence, evaluateSingleInput } from './utils/gameLogic';
import { initAudio, playNote, playCountIn, startBGM, stopBGM } from './utils/audio';
import { Keyboard } from './components/Keyboard';
import { FeedbackPopup } from './components/Key';
import { HPBar } from './components/HPBar';

const MAX_HP = 100;
const HIGH_SCORE_KEY = 'echo_articulation_highscore';

export type Difficulty = "EASY" | "NORMAL" | "HARD";

function App() {
  const [gameState, setGameState] = useState<GameState>("TITLE");
  const [difficulty, setDifficulty] = useState<Difficulty>("EASY");
  const [isLoadingAssets, setIsLoadingAssets] = useState(false);
  const [sequence, setSequence] = useState<NoteEvent[]>([]);
  const [playerInput, setPlayerInput] = useState<NoteEvent[]>([]);
  
  const [playerHp, setPlayerHp] = useState(MAX_HP);
  const [enemyHp, setEnemyHp] = useState(MAX_HP);
  const [enemyMaxHp, setEnemyMaxHp] = useState(MAX_HP);
  
  // Game progression & score
  const [turn, setTurn] = useState<number>(1);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(
    parseInt(localStorage.getItem(HIGH_SCORE_KEY) || "0")
  );
  
  // Turn accumulators for end-of-turn processing
  const [turnPlayerDmg, setTurnPlayerDmg] = useState(0);
  const [turnEnemyDmg, setTurnEnemyDmg] = useState(0);
  const [turnMisses, setTurnMisses] = useState(0);
  
  // UI States
  const [activeNote, setActiveNote] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState("");
  // key: "C4", value: array of floating text objects
  const [keyFeedbacks, setKeyFeedbacks] = useState<Record<string, FeedbackPopup[]>>({});
  
  const [playerShaking, setPlayerShaking] = useState(false);
  const [enemyShaking, setEnemyShaking] = useState(false);
  const [playerFlashing, setPlayerFlashing] = useState(false);
  const [enemyFlashing, setEnemyFlashing] = useState(false);
  
  const [pianistImg, setPianistImg] = useState("/assets/pianist.png");
  const [maestroImg, setMaestroImg] = useState("/assets/maestro.png");
  
  const [countdownMsg, setCountdownMsg] = useState<string>("");
  
  const startTimeRef = useRef<number>(0);

  const startGame = async (diff: Difficulty) => {
    setIsLoadingAssets(true);
    await initAudio();
    setIsLoadingAssets(false);
    
    startBGM(); 
    
    setDifficulty(diff);
    
    // Set appropriate Max HP
    // EASY: 100, NORMAL: 250, HARD: 500
    const eMax = diff === "EASY" ? 100 : diff === "NORMAL" ? 250 : 500;
    setEnemyMaxHp(eMax);
    setPlayerHp(MAX_HP);
    setEnemyHp(eMax);
    
    setScore(0);
    setTurn(1);
    setSequence([]);
    setPlayerInput([]);
    setResultMsg("");
    setKeyFeedbacks({});
    setPianistImg("/assets/pianist.png");
    setMaestroImg("/assets/maestro.png");
    setGameState("ENEMY_TURN");
  };

  useEffect(() => {
    let active = true;

    if (gameState === "ENEMY_TURN") {
      const runEnemyTurn = async () => {
        await new Promise(r => setTimeout(r, 1000));
        if (!active) return;
        
        setTurnPlayerDmg(0);
        setTurnEnemyDmg(0);
        setTurnMisses(0);

        const isEnraged = difficulty === "HARD" && enemyHp <= enemyMaxHp / 2;
        const currentBpm = isEnraged ? 160 : 120;
        
        if (isEnraged) {
           setCountdownMsg("MAESTRO IS ENRAGED!!!");
           setMaestroImg("/assets/maestro_dumb.png");
           setEnemyShaking(true);
           await new Promise(r => setTimeout(r, 1500));
           setEnemyShaking(false);
        } else {
           setCountdownMsg("Maestro is preparing...");
           setMaestroImg("/assets/maestro.png");
        }
        
        await playCountIn(currentBpm); 
        if (!active) return;
        setCountdownMsg("");

        const seq = generateSequence(turn, currentBpm, isEnraged);
        setSequence(seq);
        
        // Show highlights ONLY in EASY mode now
        const showHighlights = difficulty === "EASY";
        
        for (let i = 0; i < seq.length; i++) {
          const ev = seq[i];
          if (i > 0) {
             const waitTime = (ev.timeOffset - seq[i-1].timeOffset) * 1000;
             await new Promise(r => setTimeout(r, waitTime));
             if (!active) return;
          }
          playNote(ev.note, true); // Use Maestro's Violin
          if (showHighlights) {
            setActiveNote(ev.note);
            setTimeout(() => { if (active) setActiveNote(null); }, 200); 
          }
        }
        
        await new Promise(r => setTimeout(r, 1000));
        if (!active) return;
        
        setGameState("PLAYER_TURN");
      };
      
      runEnemyTurn();
    } else if (gameState === "PLAYER_TURN") {
       const prepPlayerTurn = async () => {
          setCountdownMsg("Your Turn! 3, 2, 1...");
          const isEnraged = difficulty === "HARD" && enemyHp <= enemyMaxHp / 2;
          const currentBpm = isEnraged ? 160 : 120;
          await playCountIn(currentBpm);
          if (!active) return;
          
          setCountdownMsg("");
          setPlayerInput([]);
          startTimeRef.current = Date.now();
       };
       prepPlayerTurn();
    }

    return () => {
      active = false;
    };
  }, [gameState, turn, difficulty, enemyHp, enemyMaxHp]);

  useEffect(() => {
    if (gameState === "RESULT") {
      if (score > highScore) {
        setHighScore(score);
        localStorage.setItem(HIGH_SCORE_KEY, score.toString());
      }
    }
  }, [gameState, score, highScore]);

  const handlePlayerNote = (note: string) => {
    if (gameState !== "PLAYER_TURN" || countdownMsg !== "") return;
    
    playNote(note);
    setActiveNote(note);
    setTimeout(() => setActiveNote(null), 100);
    
    const timeOffset = (Date.now() - startTimeRef.current) / 1000;
    const step = playerInput.length;
    
    if (step >= sequence.length) return; // Prevent extra inputs
    
    const expected = sequence[step];
    const actual = { note, timeOffset };
    
    const isHardTier = difficulty !== "EASY";
    const isEnraged = difficulty === "HARD" && enemyHp <= enemyMaxHp / 2;
    const tolerance = isEnraged ? 0.15 : isHardTier ? 0.2 : 0.25;

    const res = evaluateSingleInput(expected, actual, tolerance);
    
    // UI Local Feedback Spawn
    const fbId = Date.now();
    const isMissType = !res.isCorrectNote || res.damage > 0;
    setKeyFeedbacks(prev => ({
       ...prev,
       [note]: [...(prev[note] || []), { id: fbId, msg: res.msg, isMiss: isMissType }]
    }));
    
    // Clean up feedback node after anim
    setTimeout(() => {
      setKeyFeedbacks(prev => {
        const next = { ...prev };
        if (next[note]) {
          next[note] = next[note].filter(f => f.id !== fbId);
        }
        return next;
      });
    }, 1000);
    
    // Accumulate states
    setScore(prev => prev + res.score);
    let pdmg = 0;
    let edmg = 0;
    
    if (isMissType) {
       pdmg = res.damage;
       setTurnPlayerDmg(prev => prev + pdmg);
       setTurnMisses(prev => prev + 1);
    } else {
       // Correct hit, 20 dmg to enemy conceptually (per evaluated note structure previously)
       edmg = 20; 
       setTurnEnemyDmg(prev => prev + edmg);
    }
    
    const newInput = [...playerInput, actual];
    setPlayerInput(newInput);
    
    if (newInput.length === sequence.length) {
      setGameState("EVALUATION");
      
      // Determine overall run
      // Because state updates are async, we use the local accumulated + current note values
      const finalMisses = turnMisses + (isMissType ? 1 : 0);
      const finalPDmg = turnPlayerDmg + pdmg;
      const finalEDmg = turnEnemyDmg + edmg;
      
      const overallText = finalMisses === 0 ? "Perfect Phase!" : finalMisses < sequence.length / 2 ? "Good Phase!" : "Poor Phase...";
      setResultMsg(overallText);
      
      if (finalMisses === 0) {
        setPianistImg("/assets/pianist_happy.png");
        setMaestroImg("/assets/maestro_hurt.png");
      } else {
        setPianistImg("/assets/pianist_sad.png");
        setMaestroImg("/assets/maestro_smug.png");
      }
      
      let nextPlayerHp = playerHp;
      let nextEnemyHp = enemyHp;
      
      if (finalPDmg > 0) {
         nextPlayerHp = Math.max(0, playerHp - finalPDmg);
         setPlayerHp(nextPlayerHp);
         setPlayerShaking(true);
         setPlayerFlashing(true);
      }
      if (finalEDmg > 0) {
         nextEnemyHp = Math.max(0, enemyHp - finalEDmg);
         setEnemyHp(nextEnemyHp);
         setEnemyShaking(true);
         setEnemyFlashing(true);
      }
      
      setTimeout(() => {
        setPlayerShaking(false);
        setEnemyShaking(false);
        setPlayerFlashing(false);
        setEnemyFlashing(false);
        
        setTimeout(() => {
           if (nextPlayerHp <= 0 || nextEnemyHp <= 0) {
             setGameState("RESULT");
           } else {
             if (finalMisses === 0) {
                setTurn(prev => prev + 1);
             }
             setGameState("ENEMY_TURN");
             setPianistImg("/assets/pianist.png");
             
             // Check enraged state here to prevent flicker
             const isEnragedNow = difficulty === "HARD" && nextEnemyHp <= enemyMaxHp / 2;
             setMaestroImg(isEnragedNow ? "/assets/maestro_dumb.png" : "/assets/maestro.png");
           }
        }, 1500);
      }, 1000);
    }
  };

  if (gameState === "TITLE") {
    // Wrapped in the game-window centered style
    return (
      <div className="app-wrapper" style={{ backgroundImage: 'url("/assets/bg_title.png")' }}>
        <div className="title-screen-content" style={{ padding: '20px', height: '100dvh', overflow: 'hidden' }}>

          <h1 className="title-text" style={{ fontSize: 'clamp(3rem, 10vw, 6rem)', margin: '0' }}>Maestro's Echo</h1>
          <p style={{ fontSize: 'clamp(1rem, 4vw, 1.8rem)', marginBottom: '3vh', opacity: 0.9, letterSpacing: '2px', textShadow: '0 2px 4px #000', textAlign: 'center' }}>
            A Romantic Pitch Memory Battle
          </p>
          
          <div className="glass-panel" style={{ padding: '1.5vh 3vw', margin: '2vh 0 4vh 0', display: 'flex', gap: '20px', fontSize: 'clamp(1rem, 3.5vw, 1.2rem)' }}>
              <span>HIGH SCORE</span>
              <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>{highScore}</span>
          </div>

          <p style={{ fontSize: 'clamp(0.9rem, 3vw, 1.2rem)', marginBottom: '2vh', fontStyle: 'italic', opacity: 0.7 }}>Select your movement</p>
          <div className="title-buttons" style={{ display: 'flex', flexDirection: 'column', gap: '2vh' }}>
             <button 
               onClick={() => startGame("EASY")}
               disabled={isLoadingAssets}
               style={{ padding: '1.5vh 4vw', fontSize: 'clamp(1.2rem, 4vw, 1.4rem)', background: 'linear-gradient(135deg, #a38c40, #ffd700)', color: '#111', border: 'none', borderRadius: '4px', cursor: isLoadingAssets ? 'wait' : 'pointer', fontFamily: 'var(--font-title)', fontWeight: 'bold', opacity: isLoadingAssets ? 0.6 : 1 }}
             >
               {isLoadingAssets ? "Tuning..." : "EASY"}
             </button>
             <button 
               onClick={() => startGame("NORMAL")}
               disabled={isLoadingAssets}
               style={{ padding: '1.5vh 4vw', fontSize: 'clamp(1.2rem, 4vw, 1.4rem)', background: 'linear-gradient(135deg, var(--color-primary), #ffd700)', color: '#111', border: 'none', borderRadius: '4px', cursor: isLoadingAssets ? 'wait' : 'pointer', fontFamily: 'var(--font-title)', fontWeight: 'bold', opacity: isLoadingAssets ? 0.6 : 1 }}
             >
               {isLoadingAssets ? "Tuning..." : "NORMAL"}
             </button>
             <button 
               onClick={() => startGame("HARD")}
               disabled={isLoadingAssets}
               style={{ padding: '1.5vh 4vw', fontSize: 'clamp(1.2rem, 4vw, 1.4rem)', background: 'linear-gradient(135deg, #883333, #ff4c4c)', color: '#fff', border: '1px solid #ff4c4c', borderRadius: '4px', cursor: isLoadingAssets ? 'wait' : 'pointer', fontFamily: 'var(--font-title)', fontWeight: 'bold', opacity: isLoadingAssets ? 0.6 : 1 }}
             >
               {isLoadingAssets ? "Tuning..." : "HARD"}
             </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-wrapper" style={{ backgroundImage: 'url("/assets/bg_orchestra.png")' }}>
      <div className="game-container">
        
        {/* Zone A: HUD */}
        <div className="zone-hud">
          
          {/* Score Indicator (Left) */}
          <div style={{ fontSize: 'clamp(18px, 4vw, 24px)', fontWeight: 'bold', textShadow: '0 2px 4px #000', letterSpacing: '1px', background: 'rgba(0,0,0,0.5)', padding: '5px 15px', borderRadius: '20px', border: '1px solid rgba(212,175,55,0.4)' }}>
             Score: <span style={{ color: 'var(--color-primary)' }}>{score}</span>
          </div>

          {/* Turn Indicator (Right) */}
          <div style={{ fontSize: 'clamp(20px, 5vw, 28px)', fontWeight: 'bold', textShadow: '0 0 15px #000', textAlign: 'right', fontFamily: 'var(--font-title)', color: 'var(--color-primary)', letterSpacing: '1px' }}>
            {gameState === "EVALUATION" ? 
              <span style={{ color: resultMsg.includes('Poor') ? 'var(--color-danger)' : 'var(--color-success)' }}>{resultMsg}</span> 
             : 
              <span>{gameState.replace('_', ' ')} <span style={{ fontSize: '0.7em' }}><br/>(Lv.{turn})</span></span>
            }
          </div>
        </div>

        {/* Zone B: Battle Scene */}
        <div className="zone-battle">
          
          {/* Dynamic Center Overlay (Only for Countdowns) */}
          <div className="center-overlay">
              {countdownMsg && (
                 <div style={{ fontSize: '26px', fontWeight: 'bold', color: '#ffd700', textShadow: '0 0 15px #ffd700', animation: 'shake 0.5s infinite alternate' }}>
                   {countdownMsg}
                 </div>
              )}
          </div>
          
          <div className="character-block">
             <HPBar label="Pianist (You)" currentHp={playerHp} maxHp={MAX_HP} />
             <div className={`glass-panel character-card ${playerShaking ? 'anim-shake' : ''} ${playerFlashing ? 'anim-damage' : ''} ${gameState === "PLAYER_TURN" ? 'spotlight-active' : 'spotlight-inactive'}`}>
               <img src={pianistImg} alt="Pianist" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} />
             </div>
          </div>

          <div style={{ width: '2px', height: '80%', background: 'linear-gradient(to bottom, transparent, rgba(212,175,55,0.6), transparent)', zIndex: 1 }} />

          <div className="character-block">
             <HPBar label="The Maestro" currentHp={enemyHp} maxHp={enemyMaxHp} isEnemy />
             <div className={`glass-panel character-card ${enemyShaking ? 'anim-shake' : ''} ${enemyFlashing ? 'anim-damage' : ''} ${gameState === "ENEMY_TURN" ? 'spotlight-active' : 'spotlight-inactive'}`}>
                <img src={maestroImg} alt="Maestro" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} />
             </div>
          </div>

        </div>

        {/* Zone C: Input Keyboard */}
        <div className="zone-keyboard">
          <div className="keyboard-scaler">
            <Keyboard 
             onNotePlayed={handlePlayerNote} 
             activeNote={activeNote}
             feedbacks={keyFeedbacks}
             hideEnemyNotes={difficulty !== "EASY"}
             disabled={gameState !== "PLAYER_TURN" || countdownMsg !== ""}
            />
          </div>
        </div>

        {/* Result Overlay */}
        {gameState === "RESULT" && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(20, 5, 10, 0.95)', backdropFilter: 'blur(8px)', zIndex: 100, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: '10px' }}>
            <h1 className="title-text" style={{ fontSize: 'clamp(3rem, 15vw, 6rem)', color: playerHp > 0 ? 'var(--color-success)' : 'var(--color-danger)', marginBottom: '1vh', textAlign: 'center' }}>
              {playerHp > 0 ? "BRAVO!" : "GAME OVER"}
            </h1>
            <p style={{ fontSize: 'clamp(1rem, 5vw, 1.8rem)', marginBottom: '4vh', color: '#e5d5b5', fontStyle: 'italic', textAlign: 'center' }}>
              {playerHp > 0 ? "The Maestro has been silenced by your rhythm." : "Your articulation faltered in the grand hall."}
            </p>
            <div className="glass-panel" style={{ padding: '2vh 5vw', marginBottom: '8vh', textAlign: 'center' }}>
                <div style={{ fontSize: 'clamp(1.2rem, 5vw, 1.8rem)', marginBottom: '1vh' }}>Final Score: <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>{score}</span></div>
                <div style={{ fontSize: 'clamp(0.9rem, 3.5vw, 1.2rem)', color: '#bbaea0' }}>Difficulty: {difficulty} | Max Level: {turn}</div>
            </div>
            
            <button 
              onClick={() => { stopBGM(); setGameState("TITLE"); }}
              style={{ 
                padding: '1.5vh 5vw', fontSize: 'clamp(1rem, 4vw, 1.4rem)', cursor: 'pointer', background: 'transparent',
                color: 'var(--color-primary)', border: '2px solid var(--color-primary)', borderRadius: '4px',
                fontFamily: 'var(--font-title)', transition: 'all 0.3s'
              }}
              onMouseOver={e => { e.currentTarget.style.background = 'var(--color-primary)'; e.currentTarget.style.color = '#111'; e.currentTarget.style.boxShadow = '0 0 20px rgba(212,175,55,0.4)'; }}
              onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-primary)'; e.currentTarget.style.boxShadow = 'none'; }}
            >
              Return to Symphony
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;

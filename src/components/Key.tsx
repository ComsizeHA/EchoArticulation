import React, { useEffect, useState } from 'react';

export interface FeedbackPopup {
  id: number;
  msg: string;
  isMiss: boolean;
}

interface KeyProps {
  note: string;
  keyboardKey: string;
  isActive: boolean; 
  feedbacks: FeedbackPopup[];
  hiddenMode: boolean;
  onPress: (note: string) => void;
  hasBlackKey?: boolean;
  disabled?: boolean;
}

export const BlackKey: React.FC<{ disabled: boolean }> = ({ disabled }) => {
  return (
    <div style={{
      position: 'absolute',
      top: 0,
      right: '2px', // Centered on the 4px gap
      transform: 'translateX(50%)',
      width: '55%', // Relative to white key width
      maxWidth: '28px',
      height: '65%',
      background: 'linear-gradient(to bottom, #222, #000)',
      borderRadius: '0 0 4px 4px',
      boxShadow: '0 5px 6px rgba(0,0,0,0.7), inset 0 -4px 4px rgba(255,255,255,0.05)',
      zIndex: 15,
      cursor: 'default',
      pointerEvents: 'none',
      opacity: disabled ? 0.6 : 1
    }} />
  );
};

export const Key: React.FC<KeyProps> = ({ note, keyboardKey, isActive, feedbacks, hiddenMode, onPress, hasBlackKey, disabled }) => {
  const [internalActive, setInternalActive] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.key.toLowerCase() === keyboardKey.toLowerCase() && !e.repeat) {
        setInternalActive(true);
        onPress(note);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === keyboardKey.toLowerCase()) {
        setInternalActive(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [keyboardKey, note, onPress]);

  // If hiddenMode is true, we ignore external 'isActive' (Enemy playing shouldn't light up)
  // but we still light up 'internalActive' when the player presses it.
  const showActive = (isActive && !hiddenMode) || internalActive;

  return (
    <div style={{ position: 'relative', flex: 1, minWidth: 0, paddingRight: '4px', height: '100%' }}>
      {/* Floating Feedbacks */}
      {feedbacks.map(fb => (
        <div key={fb.id} className="anim-fadeUp" style={{
          position: 'absolute',
          top: '-30px',
          left: '50%',
          transform: 'translateX(-50%)',
          color: fb.isMiss ? 'var(--color-danger)' : 'var(--color-success)',
          fontWeight: 'bold',
          fontSize: '14px',
          whiteSpace: 'nowrap',
          textShadow: '0 2px 4px #000',
          pointerEvents: 'none',
          zIndex: 20
        }}>
          {fb.msg}
        </div>
      ))}
      
      {/* Physical White Key */}
      <div
        onPointerDown={(e) => {
          // pointer events automatically handle both mouse and touch
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          setInternalActive(true);
          onPress(note);
        }}
        onPointerUp={(e) => {
          (e.target as HTMLElement).releasePointerCapture(e.pointerId);
          setInternalActive(false);
        }}
        onPointerLeave={() => setInternalActive(false)}
        onPointerCancel={() => setInternalActive(false)}
        style={{
          touchAction: 'none', // Prevents scrolling when touching the key
          width: '100%',
          height: '100%',
          background: showActive ? 'var(--color-primary)' : 'var(--color-active)',
          border: '1px solid #111',
          borderRadius: '0 0 6px 6px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          paddingBottom: '15px',
          color: showActive ? '#111' : '#444',
          fontWeight: 'bold',
          cursor: 'pointer',
          boxShadow: showActive ? '0 0 30px var(--color-primary), inset 0 -6px 8px rgba(0,0,0,0.3)' : '0 6px 10px rgba(0,0,0,0.4), inset 0 -4px 6px rgba(0,0,0,0.1)',
          transform: showActive ? 'translateY(6px)' : 'none',
          transition: 'all 0.05s ease-out',
          userSelect: 'none',
          fontFamily: 'var(--font-title)',
          position: 'relative',
          zIndex: 10,
          boxSizing: 'border-box'
        }}
      >
        <span style={{ fontSize: '12px', opacity: 0.6, marginBottom: '6px', pointerEvents: 'none' }}>{keyboardKey.toUpperCase()}</span>
        <span style={{ fontSize: '15px', pointerEvents: 'none', letterSpacing: '1px' }}>{note}</span>
      </div>

      {hasBlackKey && <BlackKey disabled={disabled || false} />}
    </div>
  );
};

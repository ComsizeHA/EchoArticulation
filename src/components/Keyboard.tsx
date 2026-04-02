import React from 'react';
import { Key, FeedbackPopup } from './Key';
import { NOTES } from '../utils/gameLogic';

const KEY_MAPPINGS = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];
const HAS_BLACK_KEY = [true, true, false, true, true, true, false, false];

interface KeyboardProps {
  onNotePlayed: (note: string) => void;
  activeNote: string | null;
  feedbacks: Record<string, FeedbackPopup[]>;
  disabled: boolean;
  hideEnemyNotes?: boolean;
}

export const Keyboard: React.FC<KeyboardProps> = ({ onNotePlayed, activeNote, feedbacks, disabled, hideEnemyNotes = false }) => {
  return (
    <div style={{
      display: 'flex',
      width: '100%',
      height: '100%',
      maxHeight: '200px',
      maxWidth: '500px',
      padding: '16px 12px 16px 16px', // 12px right padding to balance the last key's 4px right padding
      background: 'linear-gradient(to bottom, #2b2b36, #1a1a24)',
      borderRadius: '12px',
      boxShadow: 'inset 0 0 40px rgba(0,0,0,0.9), 0 20px 40px rgba(0,0,0,0.6)',
      opacity: disabled ? 0.6 : 1,
      pointerEvents: disabled ? 'none' : 'auto',
      transition: 'opacity 0.3s ease-in-out',
      position: 'relative',
      zIndex: 10,
      border: '1px solid rgba(255,255,255,0.05)'
    }}>
      {/* Decorative inner lip */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, height: '10px',
        background: 'rgba(0,0,0,0.3)',
        borderRadius: '12px 12px 0 0',
        pointerEvents: 'none',
        zIndex: 20,
        borderBottom: '1px solid rgba(255,255,255,0.05)'
      }} />
      
      {NOTES.map((note, idx) => (
        <Key
          key={note}
          note={note}
          keyboardKey={KEY_MAPPINGS[idx]}
          isActive={activeNote === note}
          feedbacks={feedbacks[note] || []}
          hiddenMode={hideEnemyNotes}
          onPress={onNotePlayed}
          hasBlackKey={HAS_BLACK_KEY[idx]}
          disabled={disabled}
        />
      ))}
    </div>
  );
};

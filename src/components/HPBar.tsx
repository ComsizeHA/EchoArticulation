import React from 'react';

interface HPBarProps {
  label: string;
  currentHp: number;
  maxHp: number;
  isEnemy?: boolean;
}

export const HPBar: React.FC<HPBarProps> = ({ label, currentHp, maxHp, isEnemy = false }) => {
  const percentage = Math.max(0, Math.min(100, (currentHp / maxHp) * 100));
  
  return (
    <div style={{
      width: '100%',
      maxWidth: '300px',
      margin: '0 10px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      textShadow: '0 2px 4px rgba(0,0,0,0.8)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '18px' }}>
        <span>{label}</span>
        <span style={{ color: percentage < 30 ? '#ff4c4c' : 'inherit' }}>{currentHp} / {maxHp}</span>
      </div>
      
      {/* Container */}
      <div style={{
        height: '24px',
        background: 'rgba(0,0,0,0.6)',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '2px solid rgba(255,255,255,0.1)',
        boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.8)'
      }}>
        {/* Fill level */}
        <div style={{
          width: `${percentage}%`,
          height: '100%',
          background: isEnemy 
              ? 'linear-gradient(90deg, #8b0000, #ff4c4c)' 
              : 'linear-gradient(90deg, #006400, #4ade80)',
          transition: 'width 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: 'inset 0 2px 5px rgba(255,255,255,0.3), 0 0 10px ' + (isEnemy ? 'rgba(255, 76, 76, 0.5)' : 'rgba(74, 222, 128, 0.5)'),
          position: 'relative'
        }}>
          {/* Shimmer effect */}
          <div style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, height: '50%',
            background: 'linear-gradient(to bottom, rgba(255,255,255,0.4), rgba(255,255,255,0))'
          }} />
        </div>
      </div>
    </div>
  );
};

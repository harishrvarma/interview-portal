import React from 'react';



export default function InstructionsModal({ show, onClose, instructions, onConfirm }) {
  if (!show) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop — click does not close */}
      <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm transition-opacity" />

      {/* Content Card — 1100 × 730 */}
      <div
        style={{
          position: 'relative',
          width: '1100px',
          maxWidth: '95vw',
          height: '730',
          maxHeight: '95vh',
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '16px',
          boxShadow: '0 25px 60px rgba(0,0,0,0.18)',
          overflow: 'hidden',
          zIndex: 50,
          display: 'flex',
          flexDirection: 'column',
          fontFamily: "'Inter', sans-serif",
        }}
      >
        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '40px 48px' }}>
          <div dangerouslySetInnerHTML={{ __html: instructions || "" }} />
        </div>

        {/* Footer — Centered Action Button */}
        <div style={{
          borderTop: '1px solid #EEEEEE',
          padding: '16px 48px',
          background: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          {onConfirm ? (
            <button
              onClick={onConfirm}
              style={{
                boxSizing: 'border-box',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 28px',
                height: '36px',
                background: '#F97316',
                border: '1px solid #F97316',
                borderRadius: '4px',
                fontFamily: "'Inter', sans-serif",
                fontWeight: 650,
                fontSize: '14px',
                lineHeight: '20px',
                letterSpacing: '0px',
                color: '#FFFFFF',
                cursor: 'pointer',
                boxShadow: '0px 1px 2px rgba(0,0,0,0.05)',
                transition: 'all 0.15s ease',
                userSelect: 'none',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#EA580C'; e.currentTarget.style.borderColor = '#EA580C'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#F97316'; e.currentTarget.style.borderColor = '#F97316'; }}
            >
              Continue With Your Exam
            </button>
          ) : (
            <button
              onClick={onClose}
              style={{
                boxSizing: 'border-box',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 28px',
                height: '36px',
                background: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: '4px',
                fontFamily: "'Inter', sans-serif",
                fontWeight: 600,
                fontSize: '14px',
                lineHeight: '20px',
                letterSpacing: '0px',
                color: '#334155',
                cursor: 'pointer',
                boxShadow: '0px 1px 2px rgba(0,0,0,0.05)',
                transition: 'all 0.15s ease',
                userSelect: 'none',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#F1F5F9'; e.currentTarget.style.borderColor = '#94A3B8'; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#FFFFFF'; e.currentTarget.style.borderColor = '#CBD5E1'; }}
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

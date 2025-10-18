import React from 'react';

export default function FloatingActions({ onToggleChat }){
  return (
    <div className="floating">
      <button className="fab play" title="Run">
        ▶
      </button>
      <button className="fab chat" title="Chat" onClick={onToggleChat}>
        💬
      </button>
    </div>
  );
}

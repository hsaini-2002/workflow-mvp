import React from 'react';

export default function StackCard({ stack, onEdit }){
  return (
    <div className="stack-card">
      <div className="stack-card-title">{stack.name}</div>
      <div className="stack-card-sub">{stack.description || 'No description'}</div>
      <div style={{marginTop: 12}}>
        <button className="btn" onClick={onEdit}>Edit Stack ↗</button>
      </div>
    </div>
  );
}

import React from 'react';

export default function LeftPanel({ onOpenChat }){
  function add(type){
    window.dispatchEvent(new CustomEvent('add-node', { detail: type }));
  }

  function onDragStart(e, type){
    e.dataTransfer.setData('application/reactflow', type);
    e.dataTransfer.effectAllowed = 'move';
  }

  return (
    <div className="sidebar">
      <button className="btn" style={{display:'flex', alignItems:'center', justifyContent:'space-between'}} onClick={onOpenChat} title="Open Chat">
        <span className="component-left">
          <span className="component-icon">💬</span>
          Chat With AI
        </span>
        <span className="drag-lines">↗</span>
      </button>

      <div className="section-title">Components</div>

      <button className="component-btn" onClick={()=>add('User Query')} draggable onDragStart={(e)=>onDragStart(e,'User Query')}>
        <span className="component-left">
          <span className="component-icon">📝</span>
          User Query
        </span>
        <span className="drag-lines">≡</span>
      </button>

      <button className="component-btn" onClick={()=>add('LLM (OpenAI)')} draggable onDragStart={(e)=>onDragStart(e,'LLM (OpenAI)')}>
        <span className="component-left">
          <span className="component-icon">⚙️</span>
          LLM (OpenAI)
        </span>
        <span className="drag-lines">≡</span>
      </button>

      <button className="component-btn" onClick={()=>add('Knowledge Base')} draggable onDragStart={(e)=>onDragStart(e,'Knowledge Base')}>
        <span className="component-left">
          <span className="component-icon">📚</span>
          Knowledge Base
        </span>
        <span className="drag-lines">≡</span>
      </button>

      <button className="component-btn" onClick={()=>add('Output')} draggable onDragStart={(e)=>onDragStart(e,'Output')}>
        <span className="component-left">
          <span className="component-icon">➡️</span>
          Output
        </span>
        <span className="drag-lines">≡</span>
      </button>
    </div>
  );
}

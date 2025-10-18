import React from 'react';
import { useReactFlow, useStore } from 'reactflow';

export default function CanvasToolbar(){
  const rf = useReactFlow();
  const zoomVal = useStore(s => (s.transform && s.transform[2]) || 1);
  const zoomPct = Math.round(zoomVal * 100);

  function adjustZoom(delta){
    const { zoom: currentZoom, x, y } = rf.getViewport();
    const newZoom = Math.max(0.25, Math.min(2, currentZoom + delta));
    rf.setViewport({ x, y, zoom: newZoom });
  }

  return (
    <div className="canvas-toolbar">
      <button className="toolbar-btn" onClick={()=>adjustZoom(-0.1)}>−</button>
      <button className="toolbar-btn" onClick={()=>adjustZoom(+0.1)}>+</button>
      <button className="toolbar-btn" onClick={()=>rf.fitView({ padding: 0.2 })}>⤢</button>
      <div className="btn" style={{padding:'6px 10px'}}>{zoomPct}%</div>
    </div>
  );
}

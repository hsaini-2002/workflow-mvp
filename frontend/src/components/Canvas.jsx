import React, { useEffect, useMemo, useRef } from 'react';
import ReactFlow, { Background, useNodesState, useEdgesState, addEdge, useReactFlow, MarkerType } from 'reactflow';
import 'reactflow/dist/style.css';
import CanvasToolbar from './CanvasToolbar';

export default function Canvas(){
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const nextIdRef = useRef(1);
  const rf = useReactFlow();

  const isEmpty = useMemo(() => nodes.length === 0 && edges.length === 0, [nodes, edges]);

  useEffect(() => {
    function handleAddNode(e){
      const type = e.detail || 'Node';
      const id = String(nextIdRef.current++);
      const x = 200 + Math.random()*400;
      const y = 120 + Math.random()*240;
      setNodes(nds => nds.concat({ id, position: { x, y }, data: { label: type, config: defaultConfig(type) }, style: { border: '1px solid #e5e7eb', borderRadius: 12, padding: 8, background: '#fff', boxShadow: '0 1px 2px rgba(16,24,40,.06)'} }));
    }
    function handleGetWorkflow(){
      const wf = {
        nodes: nodes.map(n => ({ id: n.id, type: n.data?.label || 'Node', config: n.data?.config || {} })),
        edges: edges.map(e => ({ source: e.source, target: e.target })),
      };
      window.dispatchEvent(new CustomEvent('workflow-response', { detail: wf }));
    }
    function handleUpdateNodeConfig(e){
      const { id, patch } = e.detail || {};
      if(!id) return;
      setNodes(nds => nds.map(n => n.id===id ? { ...n, data: { ...n.data, config: { ...(n.data?.config||{}), ...(patch||{}) } } } : n));
    }
    window.addEventListener('add-node', handleAddNode);
    window.addEventListener('get-workflow', handleGetWorkflow);
    window.addEventListener('update-node-config', handleUpdateNodeConfig);
    return () => {
      window.removeEventListener('add-node', handleAddNode);
      window.removeEventListener('get-workflow', handleGetWorkflow);
      window.removeEventListener('update-node-config', handleUpdateNodeConfig);
    };
  }, [setNodes, nodes, edges]);

  function defaultConfig(type){
    if(type === 'Knowledge Base') return { top_k: 3, embed_model: '' };
    if(type.includes('LLM')) return { model: '', use_web: false };
    return {};
  }

  function onDragOver(event){
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }

  function onDrop(event){
    event.preventDefault();
    const type = event.dataTransfer.getData('application/reactflow');
    if (!type) return;
    const pos = rf.screenToFlowPosition({ x: event.clientX, y: event.clientY });
    const id = String(nextIdRef.current++);
    setNodes(nds => nds.concat({ id, position: pos, data: { label: type, config: defaultConfig(type) }, style: { border: '1px solid #e5e7eb', borderRadius: 12, padding: 8, background: '#fff', boxShadow: '0 1px 2px rgba(16,24,40,.06)'} }));
  }

  return (
    <div className="canvas-wrap">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={(params) => setEdges(eds => addEdge({ ...params, animated: false, style: { stroke: '#94a3b8' }, markerEnd: { type: MarkerType.ArrowClosed } }, eds))}
          onSelectionChange={({ nodes: sel }) => {
            const n = sel && sel[0];
            const detail = n ? { id: n.id, type: n.data?.label, config: n.data?.config || {} } : null;
            window.dispatchEvent(new CustomEvent('selection-changed', { detail }));
          }}
          onDrop={onDrop}
          onDragOver={onDragOver}
          fitView
        >
          <Background variant="dots" gap={24} size={1} color="#e2e8f0" />
        </ReactFlow>

        {isEmpty && (
          <div className="canvas-empty">
            <div className="empty-badge">🖱️</div>
            <div>Drag & drop to get started</div>
          </div>
        )}

        <CanvasToolbar />
    </div>
  );
}

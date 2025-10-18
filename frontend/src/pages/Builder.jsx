import React, { useState } from 'react';
import TopBar from '../components/TopBar';
import LeftPanel from '../components/LeftPanel';
import Canvas from '../components/Canvas';
import FloatingActions from '../components/FloatingActions';
import ChatOverlay from '../components/ChatOverlay';
import ConfigPanel from '../components/ConfigPanel';
import { ReactFlowProvider } from 'reactflow';

export default function BuilderPage(){
  const [chatOpen, setChatOpen] = useState(false);
  const [builtWorkflow, setBuiltWorkflow] = useState(null);

  return (
    <div style={{height:'100vh', display:'flex', flexDirection:'column'}}>
      <TopBar />
      <div className="builder-actions">
        <button className="btn" onClick={() => {
          const wait = new Promise(resolve => {
            function handler(e){ window.removeEventListener('workflow-response', handler); resolve(e.detail); }
            window.addEventListener('workflow-response', handler, { once: true });
          });
          window.dispatchEvent(new CustomEvent('get-workflow'));
          wait.then((wf) => {
            const nodes = (wf && wf.nodes) || [];
            const edges = (wf && wf.edges) || [];
            const types = nodes.map(n=>n.type);

            const missing = [];
            if(!types.includes('User Query')) missing.push('User Query');
            if(!types.some(t=>t.includes('LLM'))) missing.push('LLM');
            if(!types.includes('Output')) missing.push('Output');
            if(missing.length){
              alert(`Invalid workflow: missing components -> ${missing.join(', ')}.`);
              setBuiltWorkflow(null);
              return;
            }

            // Build adjacency and find connected path User Query -> ... -> Output that passes through an LLM
            const byId = Object.fromEntries(nodes.map(n=>[n.id,n]));
            const adj = {};
            edges.forEach(e=>{ if(e.source && e.target){ (adj[e.source]||(adj[e.source]=[])).push(e.target); } });
            const starts = nodes.filter(n=>n.type==='User Query').map(n=>n.id);
            const outputs = new Set(nodes.filter(n=>n.type==='Output').map(n=>n.id));
            const isLLM = (id)=> (byId[id]?.type||'').includes('LLM');

            let ok = false;
            for(const s of starts){
              const stack = [[s, false]]; // [nodeId, seenLLM]
              const seen = new Set();
              while(stack.length){
                const [u, seenLLM] = stack.pop();
                const key = `${u}|${seenLLM}`;
                if(seen.has(key)) continue;
                seen.add(key);
                const nowLLM = seenLLM || isLLM(u);
                if(outputs.has(u) && nowLLM){ ok = true; break; }
                (adj[u]||[]).forEach(v=> stack.push([v, nowLLM]));
              }
              if(ok) break;
            }

            if(!ok){
              alert('Invalid workflow: connect nodes with arrows to form a path User Query -> LLM -> Output. You may put Knowledge Base between User Query and LLM.');
              setBuiltWorkflow(null);
              return;
            }

            setBuiltWorkflow(wf);
            alert('Stack built successfully.');
          });
        }}>Build Stack</button>
        <button className="btn" onClick={() => setChatOpen(true)} style={{background:'#8b5cf6', color:'#fff', borderColor:'#8b5cf6'}}>Chat with Stack</button>
      </div>
      <div className="layout">
        <ReactFlowProvider>
          <LeftPanel onOpenChat={() => setChatOpen(true)} />
          <Canvas />
          <ConfigPanel />
        </ReactFlowProvider>
      </div>
      {chatOpen && <ChatOverlay onClose={() => setChatOpen(false)} workflow={builtWorkflow} />}
      <FloatingActions onToggleChat={() => setChatOpen(v => !v)} />
    </div>
  );
}

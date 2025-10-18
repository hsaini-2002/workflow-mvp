import React, { useEffect, useState } from 'react';
import UploadBox from './UploadBox';

export default function ConfigPanel(){
  const [sel, setSel] = useState(null);

  useEffect(() => {
    function onSel(e){ setSel(e.detail); }
    window.addEventListener('selection-changed', onSel);
    return () => window.removeEventListener('selection-changed', onSel);
  }, []);

  function patch(p){
    if(!sel) return;
    window.dispatchEvent(new CustomEvent('update-node-config', { detail: { id: sel.id, patch: p } }));
    setSel(s => s ? { ...s, config: { ...(s.config||{}), ...p } } : s);
  }

  return (
    <div className="config-panel">
      <div className="config-title">Configuration</div>
      {!sel && <div className="muted">Select a node to configure</div>}
      {sel && (
        <div className="config-body">
          <div className="config-row"><div className="label">Type</div><div className="value">{sel.type}</div></div>

          {sel.type === 'Knowledge Base' && (
            <>
              <div className="field">
                <label>Top K</label>
                <input className="input" type="number" min={1} max={10} value={sel.config?.top_k ?? 3} onChange={e=>patch({ top_k: Number(e.target.value) })} />
              </div>
              <div className="field">
                <label>Embedding Model</label>
                <input className="input" placeholder="nomic-embed-text" value={sel.config?.embed_model ?? ''} onChange={e=>patch({ embed_model: e.target.value })} />
              </div>
              <div style={{marginTop:12}}>
                <UploadBox />
              </div>
            </>
          )}

          {sel.type?.includes('LLM') && (
            <>
              <div className="field">
                <label>Chat Model</label>
                <input className="input" placeholder="qwen2.5:3b-instruct" value={sel.config?.model ?? ''} onChange={e=>patch({ model: e.target.value })} />
              </div>
              <div className="field" style={{display:'flex', alignItems:'center', gap:8}}>
                <input id="use_web" type="checkbox" checked={!!sel.config?.use_web} onChange={e=>patch({ use_web: e.target.checked })} />
                <label htmlFor="use_web">Use Web (SerpAPI)</label>
              </div>
            </>
          )}

          {(sel.type === 'User Query' || sel.type === 'Output') && (
            <div className="muted">No configuration for this component.</div>
          )}
        </div>
      )}
    </div>
  );
}

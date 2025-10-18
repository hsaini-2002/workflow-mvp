import React, { useEffect, useRef, useState } from 'react';

export default function NewStackModal({ onCancel, onCreate }){
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const ref = useRef(null);
  useEffect(() => { if(ref.current) ref.current.focus(); }, []);

  return (
    <div className="overlay">
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">Create New Stack</div>
          <button className="btn" onClick={onCancel}>✕</button>
        </div>
        <div className="modal-body">
          <div className="field">
            <label>Name</label>
            <input ref={ref} className="input" value={name} onChange={e=>setName(e.target.value)} placeholder="" />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea className="textarea" rows={5} value={desc} onChange={e=>setDesc(e.target.value)} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn" onClick={()=> onCreate({ name, description: desc })} disabled={!name} style={{background: name? '#16a34a': '#dcfce7', color: name? '#fff': '#166534', borderColor: name? '#16a34a':'#bbf7d0'}}>Create</button>
        </div>
      </div>
    </div>
  );
}

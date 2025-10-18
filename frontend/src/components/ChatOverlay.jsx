import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';

export default function ChatOverlay({ onClose, workflow }){
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { if (inputRef.current) inputRef.current.focus(); }, []);

  async function send(){
    if(!query || sending) return;
    setSending(true);
    const toSend = query;
    setMessages(prev => [...prev, {from:'user', text: toSend}]);
    setQuery('');
    try{
      const payload = { query: toSend, use_kb: true, top_k: 5 };
      if (workflow) payload.workflow = workflow;
      const res = await axios.post('http://localhost:8000/api/run', payload);
      setMessages(prev => [...prev, {from:'assistant', text: res.data.answer || 'ok'}]);
    }catch{
      setMessages(prev => [...prev, {from:'assistant', text: 'Error contacting backend'}]);
    }finally{
      setSending(false);
    }
  }

  return (
    <div className="overlay">
      <div className="chat-dialog">
        <div className="chat-dialog-header">
          <div className="brand"><div className="brand-badge">ai</div> GenAI Stack Chat</div>
          <button className="btn" onClick={onClose}>✕</button>
        </div>
        <div className="chat-dialog-body">
          {messages.length === 0 ? (
            <div className="chat-center">
              <div className="brand" style={{gap:8}}><div className="brand-badge">ai</div> GenAI Stack Chat</div>
              <div className="muted">Start a conversation to test your stack</div>
            </div>
          ) : (
            <div className="chat-scroll">
              {messages.map((m,i)=> (
                <div key={i} className="chat-line"><b>{m.from}:</b> {m.text}</div>
              ))}
            </div>
          )}
        </div>
        <div className="chat-dialog-input">
          <input
            ref={inputRef}
            className="input"
            value={query}
            onChange={e=>setQuery(e.target.value)}
            onKeyDown={e=>{ if(e.key==='Enter') send(); }}
            placeholder="Send a message"
            disabled={sending}
          />
          <button className="btn" onClick={send} disabled={!query || sending}>{sending? '...' : '➤'}</button>
        </div>
      </div>
    </div>
  );
}

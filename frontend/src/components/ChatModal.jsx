import React, {useEffect, useRef, useState} from 'react';
import axios from 'axios';

export default function ChatModal({ onClose }){
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [useKb, setUseKb] = useState(true);
  const [topK, setTopK] = useState(5);
  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, []);

  async function send(){
    if(!query || sending) return;
    setSending(true);
    setMessages(prev => [...prev, {from:'user', text: query}]);
    const toSend = query; // capture before clearing
    setQuery('');
    try{
      const res = await axios.post('http://localhost:8000/api/run', { query: toSend, use_kb: useKb, top_k: topK });
      setMessages(prev => [...prev, {from:'assistant', text: res.data.answer || 'ok'}]);
    }catch(err){
      setMessages(prev => [...prev, {from:'assistant', text: 'Error contacting backend'}]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="chat-modal">
      <div className="chat-header">
        Chat
        <span style={{flex:1}} />
        <button className="btn" onClick={onClose}>Close</button>
      </div>
      <div className="chat-messages">
        {messages.map((m,i)=> (
          <div key={i} style={{marginBottom:8}}>
            <b>{m.from}:</b> {m.text}
          </div>
        ))}
      </div>
      <div className="chat-controls" style={{display:'flex', gap:8, alignItems:'center', padding:'8px 12px'}}>
        <label style={{display:'flex', alignItems:'center', gap:6}}>
          <input type="checkbox" checked={useKb} onChange={e=>setUseKb(e.target.checked)} /> Use KB
        </label>
        <label style={{display:'flex', alignItems:'center', gap:6}}>
          top_k
          <select value={topK} onChange={e=>setTopK(Number(e.target.value))}>
            <option value={1}>1</option>
            <option value={3}>3</option>
            <option value={5}>5</option>
          </select>
        </label>
      </div>
      <div className="chat-input">
        <input
          ref={inputRef}
          className="input"
          value={query}
          onChange={e=>setQuery(e.target.value)}
          onKeyDown={e=>{ if(e.key==='Enter') send(); }}
          placeholder="Ask..."
          disabled={sending}
        />
        <button className="btn" onClick={send} disabled={!query || sending}>{sending ? 'Sending...' : 'Send'}</button>
      </div>
    </div>
  );
}

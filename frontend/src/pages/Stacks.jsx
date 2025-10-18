import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/TopBar';
import NewStackModal from '../components/NewStackModal';
import StackCard from '../components/StackCard';

function useStacks() {
  const [stacks, setStacks] = useState([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem('stacks');
      if (raw) setStacks(JSON.parse(raw));
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem('stacks', JSON.stringify(stacks));
  }, [stacks]);
  return { stacks, setStacks };
}

export default function StacksPage(){
  const { stacks, setStacks } = useStacks();
  const [modalOpen, setModalOpen] = useState(false);
  const navigate = useNavigate();

  const empty = useMemo(() => stacks.length === 0, [stacks]);

  function createStack(values){
    const id = String(Date.now());
    const next = [...stacks, { id, name: values.name, description: values.description || '', createdAt: new Date().toISOString() }];
    setStacks(next);
    setModalOpen(false);
    navigate(`/builder/${id}`);
  }

  return (
    <div style={{height:'100vh', display:'flex', flexDirection:'column'}}>
      <TopBar />
      <div className="stacks-page">
        <div className="stacks-header">
          <div className="stacks-title">My Stacks</div>
          <button className="btn" onClick={()=>setModalOpen(true)} style={{background:'#16a34a', color:'#fff', borderColor:'#16a34a'}}>+ New Stack</button>
        </div>
        {empty ? (
          <div className="stacks-empty">
            <div className="stacks-empty-card">
              <div className="stacks-empty-title">Create New Stack</div>
              <div className="stacks-empty-sub">Start building your generative AI apps with our essential tools and frameworks</div>
              <button className="btn" onClick={()=>setModalOpen(true)} style={{background:'#16a34a', color:'#fff', borderColor:'#16a34a'}}>+ New Stack</button>
            </div>
          </div>
        ) : (
          <div className="stack-grid">
            {stacks.map(s => (
              <StackCard key={s.id} stack={s} onEdit={()=>navigate(`/builder/${s.id}`)} />
            ))}
          </div>
        )}
      </div>
      {modalOpen && <NewStackModal onCancel={()=>setModalOpen(false)} onCreate={createStack} />}
    </div>
  );
}

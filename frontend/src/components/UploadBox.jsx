import React, { useState } from 'react';
import axios from 'axios';

export default function UploadBox(){
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  async function upload(){
    if(!file || loading) return;
    setLoading(true);
    setStatus('');
    try{
      const form = new FormData();
      form.append('file', file);
      const res = await axios.post('http://localhost:8000/api/upload_doc', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      setStatus(`Uploaded: chunks=${res.data.chunks}${res.data.db_saved ? ' (saved to DB)' : ''}`);
    }catch(e){
      setStatus('Upload failed');
    }finally{
      setLoading(false);
    }
  }

  return (
    <div className="upload-box">
      <div className="field">
        <label>Upload Document (PDF)</label>
        <input type="file" accept="application/pdf" onChange={e=>setFile(e.target.files?.[0] || null)} />
      </div>
      <button className="btn" onClick={upload} disabled={!file || loading}>{loading ? 'Uploading...' : 'Upload'}</button>
      {status && <div className="muted" style={{marginTop:8}}>{status}</div>}
    </div>
  );
}

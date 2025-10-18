import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import StacksPage from './pages/Stacks';
import BuilderPage from './pages/Builder';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StacksPage />} />
        <Route path="/builder/:id" element={<BuilderPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App

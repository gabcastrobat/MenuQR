import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Carta from './pages/Carta.jsx'
import Admin from './pages/Admin.jsx'
import { configurado } from './supabase.js'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      {!configurado && (
        <p className="banda-demo">
          Modo demo: datos de ejemplo en memoria (se reinician al recargar). Pon tu .env de Supabase para usar datos reales.
        </p>
      )}
      <Routes>
        <Route path="/" element={<Carta />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Carta />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
)

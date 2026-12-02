import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Component as Dashboard } from './pages/dashboard'
import { Component as Session } from './pages/session'
import './main.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/session/:id" element={<Session />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  </StrictMode>
)

import { lazy, Suspense, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { UIProvider } from './lib/ui';
import { DataProvider, useStore } from './lib/store';
import { supabaseConfigured } from './lib/supabase';
import Shell from './components/Shell';
import Login from './pages/Login';
import Inicio from './pages/Inicio';
import Atividades from './pages/Atividades';
import Objetivos from './pages/Objetivos';
import Favoritos from './pages/Favoritos';
import Turmas from './pages/Turmas';
import Config from './pages/Config';
import Diario from './pages/Diario';
import Semanal from './pages/Semanal';
import Mensal from './pages/Mensal';
import Relatorios from './pages/Relatorios';
import Calendario from './pages/Calendario';
void lazy; void Suspense;

function FirstRun() {
  const { loadInitialData, startEmpty } = useStore(); const [busy, setBusy] = useState(false);
  return <div className="wrap" style={{ maxWidth: 560, margin: '10vh auto' }}><div className="card"><h1>Bem-vindo(a)!</h1>
    <p>Sua conta está vazia. Carregue os dados iniciais (objetivos, atividades e planejamentos importados das suas planilhas e documentos) ou comece do zero.</p>
    <div className="row"><button className="btn p" disabled={busy} onClick={async () => { setBusy(true); await loadInitialData(); setBusy(false); }}>{busy ? 'Carregando…' : 'Carregar dados iniciais'}</button><button className="btn" disabled={busy} onClick={() => void startEmpty()}>Começar do zero</button></div></div></div>;
}
function Gate() {
  const { user, loading } = useAuth(); const { status, error, reload, db } = useStore();
  if (!supabaseConfigured) return <div className="wrap" style={{ maxWidth: 560, margin: '40px auto' }}><div className="card"><h1>Configure o Supabase</h1><p>Copie <code>.env.example</code> para <code>.env</code> e preencha <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code>. Depois execute o SQL de <code>supabase/migrations</code> no seu projeto.</p></div></div>;
  if (loading) return <div className="wrap"><p>Carregando…</p></div>;
  if (!user) return <Login />;
  if (status === 'error') return <div className="wrap" style={{ maxWidth: 560, margin: '40px auto' }}><div className="card"><h1>Não foi possível carregar os dados</h1><p>{error}</p><p className="hint">Confira se o SQL de supabase/migrations foi executado.</p><button className="btn p" onClick={() => void reload()}>Tentar de novo</button></div></div>;
  if (status === 'loading') return <div className="wrap"><p>Carregando seus dados…</p></div>;
  if (!db.seedImported && !db.turmas.length) return <FirstRun />;
  return (
    <Shell>
      <Routes>
        <Route path="/inicio" element={<Inicio />} /><Route path="/atividades" element={<Atividades />} /><Route path="/objetivos" element={<Objetivos />} />
        <Route path="/diario" element={<Diario />} /><Route path="/semanal" element={<Semanal />} /><Route path="/mensal" element={<Mensal />} />
        <Route path="/relatorios" element={<Relatorios />} /><Route path="/calendario" element={<Calendario />} /><Route path="/favoritos" element={<Favoritos />} />
        <Route path="/turmas" element={<Turmas />} /><Route path="/config" element={<Config />} /><Route path="*" element={<Navigate to="/inicio" replace />} />
      </Routes>
    </Shell>
  );
}
export default function App() { return <UIProvider><AuthProvider><DataProvider><Gate /></DataProvider></AuthProvider></UIProvider>; }

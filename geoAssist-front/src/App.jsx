import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import http from './api/http';
import { errorText } from './ui';
import { Dashboard as ClientHome, ClientMap, Interventions, Sites } from './pages/client/Client';
import { Dashboard as TechHome, TakeJob, Missions } from './pages/technicien/Technician';

function Login({ onLogin }) {
  const [fail, setFail] = useState('');
  const [role, setRole] = useState('CLIENT');
  const submit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await http.post('/auth/login', Object.fromEntries(new FormData(e.target)));
      if (data.user.role !== role) return setFail(`Ce compte n’est pas un compte ${role === 'CLIENT' ? 'client' : 'technicien'}.`);
      localStorage.setItem('token', data.token);
      onLogin(data.user);
    } catch (err) { setFail(errorText(err)); }
  };
  return (
    <main className="login">
      <aside><b className="logo">⚲ GeoAssist</b><h2>La bonne intervention.<br />Au bon endroit.</h2><p>Une plateforme simple pour suivre vos demandes, trouver des missions et coordonner les interventions.</p></aside>
      <form onSubmit={submit}>
        <h1>Bienvenue sur GeoAssist</h1>
        <p className="muted">Connectez-vous pour accéder à votre espace.</p>
        <div className="roles">{[['CLIENT', 'Client'], ['TECHNICIEN', 'Technicien']].map(([v, l]) => <button type="button" key={v} aria-pressed={role === v} onClick={() => setRole(v)}>{l}</button>)}</div>
        <label>Adresse e-mail<input name="email" type="email" required autoComplete="username" /></label>
        <label>Mot de passe<input name="motDePasse" type="password" required autoComplete="current-password" /></label>
        <button>Se connecter</button>
        {fail && <p className="error">{fail}</p>}
      </form>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(() => localStorage.getItem('token') ? undefined : null);
  const logout = () => { localStorage.removeItem('token'); setUser(null); };
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    http.get('/auth/me').then((r) => setUser(r.data.user)).catch(logout);
  }, []);
  if (user === undefined) return <p className="muted">Chargement…</p>;
  if (!user) return <Login onLogin={setUser} />;
  const pages = user.role === 'CLIENT'
    ? [['/', 'Vue d’ensemble', ClientHome, { user }], ['/interventions', 'Interventions', Interventions, {}], ['/carte', 'Carte', ClientMap, {}], ['/sites', 'Mes sites', Sites, {}]]
    : [['/', 'Mon espace', TechHome, { user }], ['/missions', 'Mes missions', Missions, {}], ['/prendre', 'Prendre une intervention', TakeJob, { user, setUser }]];
  return (
    <div className="shell">
      <nav>
        <strong>⚲ GeoAssist</strong>
        {pages.map(([to, label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}
        <span>{user.nom}</span>
        <button onClick={logout}>Se déconnecter</button>
      </nav>
      <main>
        <Routes>
          {pages.map(([to, , Page, props]) => <Route key={to} path={to} element={<Page {...props} />} />)}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}

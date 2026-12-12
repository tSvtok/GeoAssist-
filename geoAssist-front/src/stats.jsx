import { useState } from 'react';
const ACTIVE = ['AFFECTEE', 'EN_COURS'];
export const count = (list) => ({
  total: list.length,
  open: list.filter((i) => i.statut === 'A_PRENDRE_EN_CHARGE').length,
  active: list.filter((i) => ACTIVE.includes(i.statut)).length,
  done: list.filter((i) => i.statut === 'TERMINEE').length,
});

export const Cards = ({ items }) => (
  <div className="cards">{items.map(([label, value, tone = '']) => <div className="panel stat" key={label}><i className={`dot ${tone}`} /><small>{label}</small><strong>{value}</strong></div>)}</div>
);

export function Charts({ list }) {
  const c = count(list);
  const [now] = useState(() => new Date());
  const months = [...Array(7)].map((_, k) => {
    const m = new Date(now.getFullYear(), now.getMonth() - 6 + k, 1);
    const n = list.filter((i) => { const d = new Date(i.creeLe); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }).length;
    return { label: m.toLocaleDateString('fr-FR', { month: 'short' }), n };
  });
  const max = Math.max(1, ...months.map((m) => m.n));
  const a = (c.done / (c.total || 1)) * 100;
  const b = a + (c.active / (c.total || 1)) * 100;
  const ring = c.total ? `conic-gradient(#23dc55 0 ${a}%, #585ae8 0 ${b}%, #d32c3a 0)` : '#e7e9f0';
  return (
    <div className="charts">
      <section className="panel">
        <h2>Volume des interventions</h2><small>7 derniers mois, par date de signalement</small>
        <div className="columns">{months.map((m) => <div key={m.label}><b>{m.n}</b><i style={{ height: `${(m.n / max) * 130}px` }} /><small>{m.label}</small></div>)}</div>
      </section>
      <section className="panel">
        <h2>Répartition par statut</h2><small>État actuel</small>
        <div className="donut-row">
          <div className="donut" style={{ background: ring }}><span><strong>{c.total}</strong>Total</span></div>
          <ul>{[['Terminées', c.done, 'green'], ['En cours', c.active, ''], ['À traiter', c.open, 'red']].map(([l, n, t]) => <li key={l}><i className={`dot ${t}`} />{l}<b>{n}</b></li>)}</ul>
        </div>
      </section>
    </div>
  );
}

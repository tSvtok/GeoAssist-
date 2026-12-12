import { useState } from 'react';
import http from '../../api/http';
import { useApi, errorText, Map, Detail, Badge, STATUS, STATUS_COLOR, pointInBoundary, toPoint, toLatLng } from '../../ui';
import { Cards, Charts, count } from '../../stats';

export function Interventions() {
  const [filter, setFilter] = useState({});
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [fail, setFail] = useState('');
  const [query, setQuery] = useState('');
  const list = useApi('/interventions', filter);
  const sites = useApi('/sites').data || [];
  const sectors = useApi('/secteurs', { actif: true }).data || [];
  const pick = (k) => (e) => setFilter({ ...filter, [k]: e.target.value || undefined });
  const create = async (e) => {
    e.preventDefault();
    try {
      await http.post('/interventions', Object.fromEntries(new FormData(e.target)));
      setAdding(false); setFail(''); list.reload();
    } catch (err) { setFail(errorText(err)); }
  };
  return (
    <>
      <header><h1>Interventions</h1><button onClick={() => setAdding(!adding)}>{adding ? 'Annuler' : '+ Nouvelle demande'}</button></header>
      {adding && (
        <form className="panel" onSubmit={create}>
          <input name="titre" required maxLength={150} placeholder="Titre" />
          <select name="site" required><option value="">Choisir un site</option>{sites.map((s) => <option key={s._id} value={s._id}>{s.nom}</option>)}</select>
          <textarea name="description" required maxLength={2000} placeholder="Décrivez le problème" />
          <button>Envoyer la demande</button>
          {fail && <p className="error">{fail}</p>}
        </form>
      )}
      <div className="filters">
        <input placeholder="Rechercher une intervention…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select onChange={pick('statut')}><option value="">Tous les statuts</option>{Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select onChange={pick('secteur')}><option value="">Tous les secteurs</option>{sectors.map((s) => <option key={s._id} value={s._id}>{s.libelle}</option>)}</select>
      </div>
      <div className="split">
        <div>
          {list.error && <p className="error">{list.error}</p>}
          {list.data?.length === 0 && <p className="muted">Aucune intervention trouvée. Créez une nouvelle demande.</p>}
          {list.data?.filter((i) => i.titre.toLowerCase().includes(query.toLowerCase())).map((i) => (
            <button key={i._id} className={`row ${open === i._id ? 'on' : ''}`} onClick={() => setOpen(i._id)}>
              <span><b>{i.titre}</b><small>{i.site?.nom}, {i.secteur?.libelle}</small></span><Badge s={i.statut} />
            </button>
          ))}
        </div>
        {open && <Detail key={open} id={open} />}
      </div>
    </>
  );
}

export function Sites() {
  const sites = useApi('/sites');
  const sectors = useApi('/secteurs').data || [];
  const [form, setForm] = useState(null);
  const [fail, setFail] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const changeSector = (e) => {
    setForm({ ...form, secteur: e.target.value, at: null });
    setFail('');
  };
  const edit = (s) => { setFail(''); setForm({ ...s, secteur: s.secteur._id, at: toLatLng(s.location) }); };
  const save = async (e) => {
    e.preventDefault();
    if (!form.at) return setFail('Cliquez sur la carte pour placer le site.');
    const selectedSector = sectors.find((sector) => sector._id === form.secteur);
    if (selectedSector?.geometry && !pointInBoundary([form.at[1], form.at[0]], selectedSector.geometry)) {
      return setFail('La position choisie doit se trouver dans le secteur sélectionné.');
    }
    const body = { nom: form.nom, adresse: form.adresse };
    if (!form.verrouille) Object.assign(body, { secteur: form.secteur, location: toPoint(form.at) });
    try {
      await (form._id ? http.patch(`/sites/${form._id}`, body) : http.post('/sites', body));
      setForm(null); sites.reload();
    } catch (err) { setFail(errorText(err)); }
  };
  const selectedSector = sectors.find((sector) => sector._id === form?.secteur);
  const pins = form ? (form.at ? [{ id: 'new', at: form.at, color: '#d32c3a' }] : []) : (sites.data || []).map((s) => ({ id: s._id, at: toLatLng(s.location), label: s.nom }));
  return (
    <>
      <header><h1>Sites</h1><button onClick={() => { setFail(''); setForm(form ? null : { nom: '', adresse: '', secteur: '' }); }}>{form ? 'Annuler' : '+ Ajouter un site'}</button></header>
      <div className="split">
        <div>
          {form ? (
            <form className="panel" onSubmit={save}>
              <input required maxLength={120} placeholder="Nom du site" value={form.nom} onChange={set('nom')} />
              <input required maxLength={250} placeholder="Adresse" value={form.adresse} onChange={set('adresse')} />
              <select required disabled={form.verrouille} value={form.secteur} onChange={changeSector}><option value="">Choisir un secteur</option>{sectors.map((s) => <option key={s._id} value={s._id}>{s.libelle}</option>)}</select>
              <p className="muted">
                {form.verrouille
                  ? 'Secteur et position verrouillés : ce site a déjà des demandes.'
                  : !form.secteur
                    ? 'Choisissez un secteur pour activer la carte.'
                    : selectedSector?.geometry
                      ? 'Cliquez dans les limites du secteur sur la carte pour placer le site.'
                      : 'Les contours de ce secteur ne sont pas encore fournis; la validation géographique sera active dès leur ajout.'}
              </p>
              <button>Enregistrer</button>
              {fail && <p className="error">{fail}</p>}
            </form>
          ) : sites.data?.map((s) => (
            <button key={s._id} className="row" onClick={() => edit(s)}><span><b>{s.nom}</b><small>{s.adresse}</small></span><small>{s.secteur?.libelle}</small></button>
          ))}
          {sites.error && <p className="error">{sites.error}</p>}
        </div>
        <Map
          pins={pins}
          boundary={form ? selectedSector?.geometry : undefined}
          center={form?.at}
          onPick={form?.secteur && !form.verrouille ? (at) => { setForm({ ...form, at }); setFail(''); } : undefined}
          onOutsidePick={form?.secteur && !form.verrouille ? () => setFail('La position choisie doit se trouver dans le secteur sélectionné.') : undefined}
        />
      </div>
    </>
  );
}

export function Dashboard({ user }) {
  const list = useApi('/interventions');
  const [dashboardRange] = useState(() => {
    const end = new Date();
    const start = new Date(end);
    start.setFullYear(start.getFullYear() - 1);
    const toDate = (date) => date.toISOString().slice(0, 10);
    return { debut: toDate(start), fin: toDate(end) };
  });
  const sectors = useApi('/statistiques/secteurs', dashboardRange);
  const data = list.data || [];
  const c = count(data);
  return (
    <>
      <header><div><h1>Bonjour {user.nom}</h1><p className="muted">Suivez l’activité et l’état de vos interventions.</p></div></header>
      {(list.error || sectors.error) && <p className="error">{list.error || sectors.error}</p>}
      <Cards items={[['Interventions totales', c.total], ['À traiter', c.open, 'red'], ['En cours', c.active], ['Terminées', c.done, 'green']]} />
      <Charts list={data} />
      <section className="panel">
        <h2>Performance par secteur</h2><small>Part des interventions terminées</small>
        {sectors.data?.map((r) => {
          const pct = Math.round((r.terminees / r.total) * 100);
          return <div className="perf" key={r.secteur._id}><span>{r.secteur.libelle}</span><div className="bar"><i style={{ width: `${pct}%` }} /></div><b>{pct} %</b></div>;
        })}
      </section>
    </>
  );
}

export function ClientMap() {
  const list = useApi('/interventions');
  const pins = (list.data || []).map((i) => ({ id: i._id, at: toLatLng(i.location), label: `${i.titre} (${STATUS[i.statut]})`, color: STATUS_COLOR[i.statut] }));
  return (<><header><h1>Carte des interventions</h1></header>{list.error && <p className="error">{list.error}</p>}<Map pins={pins.filter((p) => p.at)} /></>);
}

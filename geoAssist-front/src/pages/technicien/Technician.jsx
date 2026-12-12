import { useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../../api/http';
import { useApi, errorText, Map, Detail, Badge, STATUS, STATUS_COLOR, toPoint, toLatLng } from '../../ui';
import { Cards, Charts, count } from '../../stats';

const isActive = (i) => i.statut === 'AFFECTEE' || i.statut === 'EN_COURS';

export function Dashboard({ user }) {
  const list = useApi('/interventions');
  const jobs = list.data || [];
  const c = count(jobs);
  const current = jobs.find(isActive);
  const closed = jobs.filter((i) => i.clotureLe);
  const hours = closed.reduce((s, i) => s + (new Date(i.clotureLe) - new Date(i.creeLe)), 0) / closed.length / 36e5;
  return (
    <>
      <header><div><h1>Bonjour {user.nom}</h1><p className="muted">Suivez votre activité.</p></div><Link className="cta" to="/prendre">Prendre une intervention</Link></header>
      {list.error && <p className="error">{list.error}</p>}
      <Cards items={[['Total des missions', c.total], ['En cours', c.active], ['Terminées', c.done, 'green'], ['Délai moyen de clôture', closed.length ? `${hours.toFixed(1)} h` : 'Aucun']]} />
      <Charts list={jobs} />
      <h2>Ma mission en cours</h2>
      {current ? <Detail key={current._id} id={current._id} tech onChange={list.reload} /> : <p className="muted">Aucune mission en cours.</p>}
    </>
  );
}

export function TakeJob({ user, setUser }) {
  const [radius, setRadius] = useState(10);
  const [selected, setSelected] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [fail, setFail] = useState('');
  const at = toLatLng(user.location);
  const near = useApi(at && '/interventions/proches', { rayon: radius });
  const list = useApi('/interventions');
  const mapData = useApi('/interventions/carte');
  const current = list.data?.find(isActive);
  const jobs = near.data || [];
  const blocked = (!user.disponible && 'Passez disponible pour accepter une intervention.') || (current && 'Terminez votre mission en cours avant d’en accepter une autre.');

  const patch = async (path, body) => {
    try { const { data } = await http.patch(`/techniciens/me/${path}`, body); setUser(data.user || data); setFail(''); near.reload(); }
    catch (e) { setFail(errorText(e)); }
  };
  const move = (p) => { setPlacing(false); patch('position', { location: toPoint(p) }); };
  const locate = () => navigator.geolocation.getCurrentPosition((p) => move([p.coords.latitude, p.coords.longitude]), () => setFail('Position bloquée. Utilisez « Choisir sur la carte ».'));
  const take = async (id) => {
    try { await http.patch(`/interventions/${id}/prise-en-charge`, { rayon: radius }); setFail(''); setSelected(null); }
    catch (e) { setFail(errorText(e)); }
    near.reload(); list.reload(); mapData.reload();
  };

  const pins = (mapData.data || []).filter((i) => i.location).map((i) => ({
    id: i._id,
    at: toLatLng(i.location),
    label: `${i.titre} (${STATUS[i.statut]})`,
    color: STATUS_COLOR[i.statut],
    size: selected === i._id ? 14 : 9,
    onClick: () => setSelected(i._id),
  }));
  if (at) pins.push({ id: 'me', at, label: 'Vous' });

  return (
    <>
      <header><h1>Prendre une intervention</h1></header>
      <section className="panel">
        <header><div><h2>Votre disponibilité</h2><span className={`badge ${user.disponible ? 'TERMINEE' : ''}`}>{user.disponible ? 'Actif' : 'Indisponible'}</span></div>
          <button className="ghost" onClick={() => patch('disponibilite', { disponible: !user.disponible })}>{user.disponible ? 'Passer indisponible' : 'Passer disponible'}</button></header>
        <div className="filters">
          <label>Rayon de recherche : {radius} km<input type="range" min="1" max="50" value={radius} onChange={(e) => setRadius(+e.target.value)} /></label>
          <button className="ghost" onClick={locate}>Utiliser ma position</button>
          <button className={placing ? '' : 'ghost'} aria-pressed={placing} onClick={() => setPlacing(!placing)}>{placing ? 'Cliquez sur la carte…' : 'Choisir sur la carte'}</button>
        </div>
      </section>
      {(fail || near.error || list.error || mapData.error) && <p className="error">{fail || near.error || list.error || mapData.error}</p>}
      <div className="take">
        <div>
          <Map center={at} radius={at && radius} pins={pins} fitPins onPick={placing ? move : undefined} />
          <div className="map-legend" aria-label="Légende des statuts">
            {Object.entries(STATUS).map(([status, label]) => (
              <span key={status}><i style={{ backgroundColor: STATUS_COLOR[status] }} />{label}</span>
            ))}
          </div>
        </div>
        <aside>
          {current && <Detail key={current._id} id={current._id} tech onChange={() => { list.reload(); near.reload(); mapData.reload(); }} />}
          <h2>5 interventions « À traiter » les plus proches ({jobs.length})</h2>
          <small className="muted">Dans le rayon choisi : {radius} km</small>
          {blocked && <p className="muted">{blocked}</p>}
          {!at && <p className="muted">Indiquez votre position pour voir les demandes proches.</p>}
          {near.data?.length === 0 && <p className="muted">Aucune demande dans ce rayon. Essayez un rayon plus large.</p>}
          {jobs.map((j) => (
            <div key={j._id} className={`panel job ${selected === j._id ? 'on' : ''}`} onClick={() => setSelected(j._id)}>
              <b>{j.titre}</b> <Badge s={j.statut} />
              <p className="muted">{j.site}, secteur {j.secteur?.libelle}, {j.distanceKm} km</p>
              <button disabled={!!blocked} onClick={() => take(j._id)}>Accepter la mission</button>
            </div>
          ))}
        </aside>
      </div>
    </>
  );
}

export function Missions() {
  const list = useApi('/interventions');
  const [open, setOpen] = useState(null);
  return (
    <>
      <header><h1>Mes missions</h1></header>
      <div className="split">
        <div>
          {list.error && <p className="error">{list.error}</p>}
          {list.data?.length === 0 && <p className="muted">Aucune mission. Acceptez-en une depuis « Prendre une intervention ».</p>}
          {list.data?.map((i) => (
            <button key={i._id} className="row" onClick={() => setOpen(i._id)}><span><b>{i.titre}</b><small>{i.site?.nom}</small></span><Badge s={i.statut} /></button>
          ))}
        </div>
        {open && <Detail key={open} id={open} tech onChange={list.reload} />}
      </div>
    </>
  );
}

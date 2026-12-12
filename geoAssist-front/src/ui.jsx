import { useCallback, useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Circle, Polygon, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import http from './api/http';

export const STATUS = { A_PRENDRE_EN_CHARGE: 'À traiter', AFFECTEE: 'Affectée', EN_COURS: 'En cours', TERMINEE: 'Terminée' };
export const STATUS_COLOR = {
  A_PRENDRE_EN_CHARGE: '#d32c3a',
  AFFECTEE: '#e58a00',
  EN_COURS: '#585ae8',
  TERMINEE: '#168b39',
};
export const errorText = (e) => e.response?.data?.message || e.response?.data?.error?.message || 'Serveur injoignable. Vérifiez que l’API est lancée.';
export const toPoint = ([lat, lng]) => ({ type: 'Point', coordinates: [lng, lat] });
export const toLatLng = (p) => p?.coordinates && [p.coordinates[1], p.coordinates[0]];
const date = (d) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

function pointOnSegment([x, y], [x1, y1], [x2, y2]) {
  const cross = (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);
  return Math.abs(cross) <= 1e-10
    && x >= Math.min(x1, x2) - 1e-10
    && x <= Math.max(x1, x2) + 1e-10
    && y >= Math.min(y1, y2) - 1e-10
    && y <= Math.max(y1, y2) + 1e-10;
}

function pointInRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const current = ring[i];
    const previous = ring[j];
    if (pointOnSegment(point, previous, current)) return true;
    if ((current[1] > point[1]) !== (previous[1] > point[1])) {
      const intersectionX = ((previous[0] - current[0]) * (point[1] - current[1]))
        / (previous[1] - current[1]) + current[0];
      if (point[0] < intersectionX) inside = !inside;
    }
  }
  return inside;
}

export function pointInBoundary([longitude, latitude], geometry) {
  if (!geometry) return true;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return polygons.some((rings) => pointInRing([longitude, latitude], rings[0])
    && !rings.slice(1).some((hole) => pointInRing([longitude, latitude], hole)));
}

export function useApi(url, params) {
  const [state, set] = useState({ data: null, error: '' });
  const key = JSON.stringify(params);
  const reload = useCallback(() => {
    if (!url) return;
    http.get(url, { params: key && JSON.parse(key) })
      .then((r) => set({ data: r.data, error: '' }))
      .catch((e) => set({ data: null, error: errorText(e) }));
  }, [url, key]);
  useEffect(reload, [reload]);
  return { ...state, reload };
}

export const Badge = ({ s }) => <span className={`badge ${s}`}>{STATUS[s]}</span>;

function Events({ center, boundary, onPick, onOutsidePick }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center);
  }, [center, map]);
  useMapEvents({
    click: (e) => {
      const coordinates = [e.latlng.lng, e.latlng.lat];
      if (!pointInBoundary(coordinates, boundary)) {
        onOutsidePick?.();
        return;
      }
      onPick?.([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

function SectorBoundary({ geometry }) {
  const map = useMap();
  const polygons = geometry?.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
  const positions = polygons.map((rings) => rings.map((ring) => ring.map(([lng, lat]) => [lat, lng])));

  useEffect(() => {
    const boundaryPolygons = geometry?.type === 'Polygon'
      ? [geometry.coordinates]
      : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
    const points = boundaryPolygons.flatMap((polygon) => polygon[0] || [])
      .map(([lng, lat]) => [lat, lng]);
    if (points.length) {
      map.fitBounds(points, { padding: [20, 20] });
      map.setMaxBounds(points);
    }
    return () => map.setMaxBounds(null);
  }, [geometry, map]);

  return positions.map((polygon, index) => (
    <Polygon
      key={index}
      positions={polygon}
      pathOptions={{ color: '#585ae8', weight: 2, fillColor: '#585ae8', fillOpacity: 0.12 }}
    />
  ));
}

function FitPins({ pins }) {
  const map = useMap();
  useEffect(() => {
    const points = pins.filter((pin) => pin.at).map((pin) => pin.at);
    if (points.length > 1) map.fitBounds(points, { padding: [24, 24], maxZoom: 12 });
    else if (points.length === 1) map.setView(points[0], 12);
  }, [pins, map]);
  return null;
}

export function Map({ pins = [], center, radius, boundary, fitPins = false, onPick, onOutsidePick }) {
  const c = center || pins[0]?.at;
  return (
    <MapContainer className="map" center={c || [31.63, -8]} zoom={c ? 12 : 6}>
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
      <Events center={c} boundary={boundary} onPick={onPick} onOutsidePick={onOutsidePick} />
      {boundary && <SectorBoundary geometry={boundary} />}
      {fitPins && <FitPins pins={pins} />}
      {radius && c && <Circle center={c} radius={radius * 1000} pathOptions={{ color: '#585ae8', weight: 1 }} />}
      {pins.map((p) => (
        <CircleMarker key={p.id} center={p.at} radius={p.size || 9} bubblingMouseEvents={!p.onClick} eventHandlers={{ click: () => p.onClick?.() }} pathOptions={{ color: '#fff', weight: 2, fillColor: p.color || '#585ae8', fillOpacity: 1 }}>
          {p.label && <Tooltip>{p.label}</Tooltip>}
        </CircleMarker>
      ))}
    </MapContainer>
  );
}

export function Detail({ id, tech, onChange }) {
  const { data: i, error, reload } = useApi(`/interventions/${id}`);
  const [note, setNote] = useState('');
  const [fail, setFail] = useState('');
  const send = async (request) => {
    try { await request(); setFail(''); setNote(''); reload(); onChange?.(); } catch (e) { setFail(errorText(e)); }
  };
  if (!i) return <p className="muted">{error || 'Chargement…'}</p>;
  const next = { AFFECTEE: ['en_cours', 'Démarrer l’intervention'], EN_COURS: ['terminee', 'Terminer l’intervention'] }[i.statut];
  return (
    <article className="panel">
      <h2>{i.titre}</h2>
      <p><Badge s={i.statut} /> {i.site?.nom}, {i.site?.adresse}</p>
      <p>{i.description}</p>
      <p className="muted">Secteur : {i.secteur?.libelle}. Technicien : {i.technicien?.nom || 'pas encore affecté'}.</p>
      {tech && next && <button onClick={() => send(() => http.patch(`/interventions/${id}/statut`, { statut: next[0] }))}>{next[1]}</button>}
      <h3>Notes</h3>
      {i.notes.map((n) => <p key={n._id}><b>{n.auteur?.nom}</b> <small>{date(n.date)}</small><br />{n.texte}</p>)}
      <form onSubmit={(e) => { e.preventDefault(); send(() => http.post(`/interventions/${id}/notes`, { texte: note })); }}>
        <textarea required maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Écrire une note" />
        <button className="ghost">Ajouter la note</button>
      </form>
      {fail && <p className="error">{fail}</p>}
      <h3>Étapes de l’intervention</h3>
      <ol>{i.historique.map((h, n) => <li key={n}>{STATUS[h.statut]} <small>{date(h.date)}, {h.acteur?.nom}</small></li>)}</ol>
    </article>
  );
}

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { union } from "@turf/union";
import { featureCollection } from "@turf/helpers";

const API = "https://communes.pages.dev/api";
const CASABLANCA_COMMUNE_CODE = "06.141.01.0";

const normalize = (value) =>
  String(value ?? "").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

async function getJSON(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });

  if (!response.ok) {
    throw new Error(`Erreur ${response.status}: ${url}`);
  }

  return response.json();
}

const arrondissements = (
  await getJSON(`${API}/arrondissements.json`)
).data;

async function getArrondissement(name, aliases = []) {
  const names = [name, ...aliases].map(normalize);

  const matches = arrondissements.filter((a) =>
    a.communeCode === CASABLANCA_COMMUNE_CODE
      && names.includes(normalize(a.name?.fr ?? a.name))
  );

  if (matches.length !== 1) {
    throw new Error(`Arrondissement ${matches.length ? "ambigu" : "introuvable"} à Casablanca: ${name}`);
  }
  const [item] = matches;

  return getJSON(
    `${API}/arrondissements/${encodeURIComponent(item.code)}/boundary.geojson`
  );
}

async function getCommune(name, aliases = [], code) {
  if (code) {
    return getJSON(`${API}/communes/${encodeURIComponent(code)}/boundary.geojson`);
  }

  const result = await getJSON(
    `${API}/search?q=${encodeURIComponent(name)}&levels=commune&limit=10`
  );

  if (!Array.isArray(result.data)) throw new Error(`Réponse de recherche invalide: ${name}`);
  const names = [name, ...aliases].map(normalize);
  const matches = result.data.filter((x) =>
    names.includes(normalize(x.name?.fr ?? x.nameFrRaw ?? ""))
  );

  if (matches.length !== 1) {
    throw new Error(`Commune ${matches.length ? "ambiguë" : "introuvable"}: ${name}`);
  }
  const [item] = matches;

  return getJSON(
    `${API}/communes/${encodeURIComponent(item.code)}/boundary.geojson`
  );
}

async function buildSector(code, libelle, units, getter) {
  const features = [];

  for (const unit of units) {
    const feature = await getter(unit.name, unit.aliases ?? [], unit.code);

    if (feature?.type !== "Feature" || !feature.geometry) {
      throw new Error(`Géométrie absente: ${unit.name}`);
    }
    if (!["Polygon", "MultiPolygon"].includes(feature.geometry.type)) {
      throw new Error(`Type de géométrie non pris en charge: ${unit.name}`);
    }

    features.push(feature);
    console.log(`Récupéré: ${unit.name}`);
  }

  const merged = union(featureCollection(features));

  if (!merged?.geometry) {
    throw new Error(`Fusion impossible: ${code}`);
  }

  return {
    type: "Feature",
    properties: {
      code,
      libelle,
      units: units.map((u) => u.name),
      source: API,
      attribution: [...new Set(features.map((feature) => feature.attribution).filter(Boolean))]
    },
    geometry: merged.geometry
  };
}

const arr = (name, aliases = []) => ({ name, aliases });
const com = (name, aliases = [], code) => ({ name, aliases, code });

const sectors = [
  {
    code: "CASA-CENTRE",
    label: "Casablanca Centre",
    units: [
      arr("Anfa"),
      arr("El Maarif", ["Maarif", "Maârif"]),
      arr("Sidi Belyout"),
      arr("Al Fida"),
      arr("Mers Sultan")
    ],
    getter: getArrondissement
  },
  {
    code: "CASA-NORD",
    label: "Casablanca Nord / Mohammedia",
    units: [
      arr("Ain Sebaa", ["Aïn-Sebaâ"]),
      arr("Hay Mohammadi"),
      arr("Assoukhour Assawda", ["Asoukhour Assawda", "Roches Noires"]),
      arr("Sidi Bernoussi"),
      arr("Sidi Moumen"),
      com("Mohammedia", ["Mohammadia"]),
      com("Ain Harrouda"),
      com("Bni Yakhlef"),
      com("Ech-challalate"),
      com("Sidi Moussa Majdoub", ["Sidi Moussa El Majdoub"]),
      com("Sidi Moussa Ben Ali")
    ],
    getter: async (name, aliases, code) =>
      name === "Mohammedia" ||
      name === "Ain Harrouda" ||
      name === "Bni Yakhlef" ||
      name === "Ech-challalate" ||
      name === "Sidi Moussa Majdoub" ||
      name === "Sidi Moussa Ben Ali"
        ? getCommune(name, aliases, code)
        : getArrondissement(name, aliases)
  },
  {
    code: "CASA-SUD",
    label: "Casablanca Sud",
    units: [
      arr("Ain Chock"),
      arr("Hay Hassani"),
      arr("Ben M'Sick"),
      arr("Sbata"),
      arr("Moulay Rachid"),
      arr("Sidi Othmane"),
      com("Dar Bouazza"),
      com("Oulad Azzouz", [], "06.385.01.07"),
      com("Bouskoura"),
      com("Nouaceur"),
      com("Oulad Salah", ["Ouled Salah"]),
      com("Tit Mellil"),
      com("Lahraouiyne", ["Lahraouyine"]),
      com("Sidi Hajjaj Oued Hassar"),
      com("Al Majjatia Oulad Taleb", ["Almajjatia Oulad Taleb"]),
      com("Mediouna")
    ],
    getter: async (name, aliases, code) => {
      const communes = [
        "Dar Bouazza", "Oulad Azzouz", "Bouskoura",
        "Nouaceur", "Oulad Salah", "Tit Mellil",
        "Lahraouiyne", "Sidi Hajjaj Oued Hassar",
        "Al Majjatia Oulad Taleb", "Mediouna"
      ];

      return communes.includes(name)
        ? getCommune(name, aliases, code)
        : getArrondissement(name, aliases);
    }
  }
];

const features = [];

for (const sector of sectors) {
  const feature = await buildSector(
    sector.code,
    sector.label,
    sector.units,
    sector.getter
  );

  features.push(feature);
}

const geojson = {
  type: "FeatureCollection",
  name: "GeoAssist Administrative Sectors",
  features
};

const output = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../src/data/secteurs.geojson"
);

fs.mkdirSync(path.dirname(output), { recursive: true });

fs.writeFileSync(output, JSON.stringify(geojson, null, 2));

console.log(`\nGeoJSON généré: ${output}`);

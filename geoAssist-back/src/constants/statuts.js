const STATUTS = Object.freeze({
  A_PRENDRE_EN_CHARGE: 'A_PRENDRE_EN_CHARGE',
  AFFECTEE: 'AFFECTEE',
  EN_COURS: 'EN_COURS',
  TERMINEE: 'TERMINEE',
});

// API payload value -> internal status (PATCH /interventions/:id/statut)
const STATUT_API_MAP = Object.freeze({ en_cours: STATUTS.EN_COURS, terminee: STATUTS.TERMINEE });

module.exports = { STATUTS, STATUT_API_MAP };

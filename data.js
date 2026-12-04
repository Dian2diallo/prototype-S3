/* Jeu local provisoire : 4 lignes de démonstration reprises du prototype S2.
   Ce jeu local est distinct du fichier commun SIMULATION n°6 (43 lignes / 14 colonnes).
   Les identifiants ci-dessous sont ceux présents dans cet extrait local. */
const MOCK_META = {
  source: "Extrait démonstration du prototype S2 fourni",
  source_version: "S2-v1.1 / extrait",
  row_count: 4,
  is_synthetic: true,
  completeness: "PARTIEL — remplacer par le CSV commun n°6 pour la recette sur le jeu partagé"
};

const MOCK_BL = [
  {
    bl_id: 1001, numero_bl: "SIM-BL-0001", client_id: "CLI-001",
    client_libelle: "Client A [SIMULÉ]", date_depart: "2026-11-09",
    date_livraison: "2026-11-09", produit: "GASOIL",
    chauffeur_id: "SIM-CHF-01", vehicule_id: "VEH-001",
    volume_charge_l: 18000, volume_livre_l: 18000,
    statut_livraison: "LIVRE", statut_validation: "VALIDE",
    reference_facture: "SIM-2026-0041", anomalie: false,
    details: "Aucune anomalie signalée dans l'extrait S2."
  },
  {
    bl_id: 1003, numero_bl: "SIM-BL-0003", client_id: "CLI-001",
    client_libelle: "Client A [SIMULÉ]", date_depart: "2026-11-10",
    date_livraison: "2026-11-10", produit: "ESSENCE",
    chauffeur_id: "SIM-CHF-03", vehicule_id: "VEH-003",
    volume_charge_l: 20000, volume_livre_l: 20000,
    statut_livraison: "LIVRE", statut_validation: "A_EXAMINER",
    reference_facture: "Non attribué", anomalie: false,
    details: "En attente de contrôle selon l'extrait S2."
  },
  {
    bl_id: 1004, numero_bl: "SIM-BL-0004", client_id: "CLI-003",
    client_libelle: "Client C [SIMULÉ]", date_depart: "2026-11-11",
    date_livraison: "2026-11-11", produit: "FIOUL",
    chauffeur_id: null, vehicule_id: null,
    volume_charge_l: 15000, volume_livre_l: 15000,
    statut_livraison: "A_PLANIFIER", statut_validation: "SOUMIS",
    reference_facture: "Non attribué", anomalie: false,
    details: "Affectation chauffeur/véhicule non fournie dans l'extrait."
  },
  {
    bl_id: 1005, numero_bl: "SIM-BL-0005", client_id: "CLI-002",
    client_libelle: "Client B [SIMULÉ]", date_depart: "2026-11-12",
    date_livraison: "2026-11-12", produit: "GASOIL",
    chauffeur_id: "SIM-CHF-02", vehicule_id: "VEH-002",
    volume_charge_l: 18000, volume_livre_l: 16500,
    statut_livraison: "LIVRE", statut_validation: "A_CORRIGER",
    reference_facture: "Non attribué (bloqué)", anomalie: true,
    details: "Écart : 16 500 L livrés contre 18 000 L chargés dans l'extrait S2."
  }
];

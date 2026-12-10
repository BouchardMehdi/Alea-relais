CREATE TABLE IF NOT EXISTS Prospect (
  IdProspect INTEGER PRIMARY KEY,
  Prenom TEXT,
  Email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  ProfilSouhaite TEXT,
  MoyenTransport TEXT,
  ConsentementMarketing INTEGER NOT NULL CHECK (ConsentementMarketing IN (0, 1)),
  DateInscription TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Simulation (
  IdSimulation INTEGER PRIMARY KEY,
  DistanceKm REAL NOT NULL CHECK (DistanceKm > 0),
  TrajetsSemaine INTEGER NOT NULL CHECK (TrajetsSemaine BETWEEN 1 AND 7),
  JoursSansVoiture INTEGER NOT NULL CHECK (JoursSansVoiture BETWEEN 0 AND TrajetsSemaine),
  CoutVoitureKm REAL NOT NULL CHECK (CoutVoitureKm >= 0),
  CoutAlternatifJour REAL NOT NULL CHECK (CoutAlternatifJour >= 0),
  EconomieMensuelle REAL NOT NULL,
  CO2EviteKg REAL NOT NULL CHECK (CO2EviteKg >= 0),
  DateSimulation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Realiser_IdProspect INTEGER REFERENCES Prospect (IdProspect)
);

CREATE TABLE IF NOT EXISTS TrajetDemo (
  IdTrajetDemo INTEGER PRIMARY KEY,
  Nom TEXT NOT NULL,
  TermesRecherche TEXT NOT NULL,
  Alternative TEXT NOT NULL,
  DureeMinutes INTEGER NOT NULL CHECK (DureeMinutes > 0)
);

INSERT INTO TrajetDemo (IdTrajetDemo, Nom, TermesRecherche, Alternative, DureeMinutes)
VALUES
  (1, 'Gares → République', 'gares republique metro a marche', 'Continuer à pied en passant par les Champs Libres.', 16),
  (2, 'République → Sainte-Anne', 'republique sainte anne centre ville c1', 'Rejoindre Sainte-Anne à pied par le centre-ville.', 12),
  (3, 'Gares → Beaulieu–Université', 'gares beaulieu universite metro b velo', 'Essayer un trajet à vélo en direction du campus de Beaulieu.', 22)
ON CONFLICT (IdTrajetDemo) DO NOTHING;

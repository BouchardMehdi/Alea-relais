CREATE FUNCTION demo_search_key(value text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT
AS $$
    SELECT trim(regexp_replace(
        translate(lower(value), 'àâäçéèêëîïôöùûüÿ–—', 'aaaceeeeiioouuuy--'),
        '[^[:alnum:]]+', ' ', 'g'
    ))
$$;

ALTER TABLE trajetdemo
    ADD COLUMN depart text NOT NULL DEFAULT '',
    ADD COLUMN destination text NOT NULL DEFAULT '',
    ADD COLUMN alias_depart text NOT NULL DEFAULT '',
    ADD COLUMN alias_destination text NOT NULL DEFAULT '',
    ADD COLUMN recherchable boolean NOT NULL DEFAULT false,
    ADD COLUMN segments jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(segments) = 'array'),
    ADD COLUMN arrets jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(arrets) = 'array');

-- Portions STAR et Rennes Métropole simplifiées (ODbL). Les correspondances à pied et à vélo
-- sont indicatives. Les horaires, durées et perturbations sont des données de démonstration.
-- https://data.rennesmetropole.fr/explore/dataset/metro-du-reseau-star-traces-de-laxe-des-lignes/
-- https://data.rennesmetropole.fr/explore/dataset/parcours-des-lignes-de-bus-du-reseau-star/
INSERT INTO trajetdemo
    (idtrajetdemo, nom, termesrecherche, alternative, dureeminutes, depart, destination,
     alias_depart, alias_destination, recherchable, segments, arrets)
VALUES
    (1, 'Gares → République', 'gares republique marche', 'Rejoignez République à pied depuis la gare.', 16, 'Gare de Rennes', 'République', 'Gares Rennes', 'Place de la République', true, $data$
        [
            {"label": "À pied", "color": "#494d51", "dashArray": "3 5", "points": [
                [48.10421, -1.67209], [48.10517, -1.67329], [48.10719, -1.6759], [48.10899, -1.67753],
                [48.10976, -1.679]
            ]}
        ]
    $data$::jsonb, $data$
        [
            {"name": "Départ · Gare de Rennes", "point": [48.10421, -1.67209], "color": "#0e6456", "radius": 5},
            {"name": "Arrivée · République", "point": [48.10976, -1.679], "color": "#494d51", "radius": 5}
        ]
    $data$::jsonb),
    (2, 'République → Sainte-Anne', 'republique sainte anne marche', 'Rejoignez Sainte-Anne à pied par le centre-ville.', 12, 'République', 'Sainte-Anne', 'Place de la République', 'Sainte Anne', true, $data$
        [
            {"label": "À pied", "color": "#494d51", "dashArray": "3 5", "points": [
                [48.10976, -1.679], [48.11073, -1.67913], [48.1121, -1.6795], [48.11374, -1.68003],
                [48.11452, -1.68051]
            ]}
        ]
    $data$::jsonb, $data$
        [
            {"name": "Départ · République", "point": [48.10976, -1.679], "color": "#494d51", "radius": 5},
            {"name": "Arrivée · Sainte-Anne", "point": [48.11452, -1.68051], "color": "#494d51", "radius": 5}
        ]
    $data$::jsonb),
    (3, 'Gares → Beaulieu–Université', 'gares beaulieu universite metro b', 'Prenez le métro B en direction de Cesson–Viasilva jusqu’à Beaulieu–Université.', 22, 'Gare de Rennes', 'Beaulieu–Université', 'Gares Rennes', 'Université de Rennes', true, $data$
        [
            {"label": "Métro B", "color": "#0e6456", "points": [
                [48.10421, -1.67209], [48.10448, -1.67059], [48.10509, -1.66957], [48.10599, -1.66913],
                [48.10696, -1.66942], [48.10791, -1.67048], [48.11154, -1.67807], [48.11542, -1.68033],
                [48.1166, -1.68038], [48.11764, -1.67954], [48.11825, -1.67803], [48.11873, -1.66963],
                [48.11931, -1.66785], [48.12034, -1.6669], [48.12327, -1.66587], [48.12762, -1.66289],
                [48.1285, -1.66179], [48.1293, -1.65928], [48.12924, -1.65405], [48.12792, -1.65226],
                [48.12353, -1.65139], [48.1227, -1.65055], [48.12249, -1.64921], [48.12305, -1.64647],
                [48.12191, -1.64056], [48.12213, -1.63912]
            ]}
        ]
    $data$::jsonb, $data$
        [
            {"name": "Départ · Gare de Rennes", "point": [48.10421, -1.67209], "color": "#0e6456", "radius": 5},
            {"name": "Arrivée · Beaulieu–Université", "point": [48.12213, -1.63912], "color": "#0e6456", "radius": 5}
        ]
    $data$::jsonb),
    (4, 'Gare de Rennes → Campus Beaulieu', 'gares rennes campus beaulieu metro b bus c4', 'Prenez le métro B jusqu’à Saint-Germain, puis rejoignez à pied l’arrêt Musée Beaux Arts. Le bus C4 vous dépose à Beaulieu INSA.', 17, 'Gare de Rennes', 'Campus Beaulieu', 'Gares Rennes', 'Beaulieu INSA Campus de Beaulieu', true, $data$
        [
            {"label": "Métro B", "color": "#0e6456", "points": [
                [48.10421, -1.67209], [48.10448, -1.67059], [48.10509, -1.66957], [48.10599, -1.66913],
                [48.10694, -1.6694], [48.10791, -1.67048], [48.11062, -1.67627]
            ]},
            {"label": "À pied", "color": "#494d51", "dashArray": "3 5", "points": [
                [48.11062, -1.67627], [48.11029, -1.67624], [48.10984, -1.67596], [48.10985, -1.67314]
            ]},
            {"label": "Bus C4", "color": "#772682", "points": [
                [48.10985, -1.67314], [48.11005, -1.67024], [48.11002, -1.65759], [48.11021, -1.65302],
                [48.11271, -1.64161], [48.11399, -1.64076], [48.11408, -1.63422], [48.11391, -1.63371],
                [48.1141, -1.63354], [48.11436, -1.63383], [48.11565, -1.6332], [48.11921, -1.63523],
                [48.1191, -1.63509]
            ]}
        ]
    $data$::jsonb, $data$
        [
            {"name": "Départ · Gare de Rennes", "point": [48.10421, -1.67209], "color": "#0e6456", "radius": 5},
            {"name": "Métro B · Saint-Germain", "point": [48.11062, -1.67627], "color": "#0e6456", "radius": 3},
            {"name": "Bus C4 · Musée Beaux Arts", "point": [48.10985, -1.67314], "color": "#772682", "radius": 3},
            {"name": "Arrivée · Campus Beaulieu (arrêt Beaulieu INSA)", "point": [48.1191, -1.63509], "color": "#772682", "radius": 5}
        ]
    $data$::jsonb),
    (5, 'Plan B · Gare de Rennes → Campus Beaulieu', 'gares campus beaulieu metro b velo star', 'Prenez le métro B jusqu’à Beaulieu–Université, puis rejoignez le campus de Beaulieu à Vélo STAR.', 18, 'Gare de Rennes', 'Campus Beaulieu', 'Gares Rennes', 'Beaulieu INSA Campus de Beaulieu', false, $data$
        [
            {"label": "Métro B", "color": "#0e6456", "points": [
                [48.10421, -1.67209], [48.10448, -1.67059], [48.10509, -1.66957], [48.10599, -1.66913],
                [48.10696, -1.66942], [48.10791, -1.67048], [48.11154, -1.67807], [48.11542, -1.68033],
                [48.1166, -1.68038], [48.11764, -1.67954], [48.11825, -1.67803], [48.11873, -1.66963],
                [48.11931, -1.66785], [48.12034, -1.6669], [48.12327, -1.66587], [48.12762, -1.66289],
                [48.1285, -1.66179], [48.1293, -1.65928], [48.12924, -1.65405], [48.12792, -1.65226],
                [48.12353, -1.65139], [48.1227, -1.65055], [48.12249, -1.64921], [48.12305, -1.64647],
                [48.12191, -1.64056], [48.12213, -1.63912]
            ]},
            {"label": "Vélo STAR", "color": "#a6500d", "points": [
                [48.12213, -1.63912], [48.12186, -1.63848], [48.12156, -1.6371], [48.12053, -1.63573],
                [48.1191, -1.63509]
            ]}
        ]
    $data$::jsonb, $data$
        [
            {"name": "Départ · Gare de Rennes", "point": [48.10421, -1.67209], "color": "#0e6456", "radius": 5},
            {"name": "Correspondance · Beaulieu–Université", "point": [48.12213, -1.63912], "color": "#a6500d", "radius": 3},
            {"name": "Arrivée · Campus Beaulieu", "point": [48.1191, -1.63509], "color": "#a6500d", "radius": 5}
        ]
    $data$::jsonb)
ON CONFLICT (idtrajetdemo) DO UPDATE SET
    alternative = EXCLUDED.alternative,
    depart = EXCLUDED.depart,
    destination = EXCLUDED.destination,
    alias_depart = EXCLUDED.alias_depart,
    alias_destination = EXCLUDED.alias_destination,
    recherchable = EXCLUDED.recherchable,
    segments = EXCLUDED.segments,
    arrets = EXCLUDED.arrets;

CREATE TABLE demo_scenario (
    id integer PRIMARY KEY,
    route_id integer NOT NULL REFERENCES trajetdemo(idtrajetdemo),
    alternative_route_id integer NOT NULL REFERENCES trajetdemo(idtrajetdemo),
    next_trip jsonb NOT NULL,
    alert jsonb NOT NULL,
    monthly jsonb NOT NULL
);

INSERT INTO demo_scenario (id, route_id, alternative_route_id, next_trip, alert, monthly)
VALUES (1, 4, 5,
    '{"departureTime":"17h42","minutesUntilDeparture":12,"status":"À l’heure","service":"Métro B / Bus C4","carbon":"28 g de CO₂ (85 % économisés)"}',
    '{"title":"Alerte perturbation en cours","delay":"Bus C4 retardé +15 min","planService":"Métro B + Vélo STAR","arrivalTime":"18h02","arrivalDelay":3,"carbon":"32 g de CO₂ (90 % économisés)"}',
    '{"support":"42,50 €","carbon":"74 kg de CO₂ évités","plans":"3 plans B activés","carbonEquivalent":"Équivalent 3 arbres"}');

CREATE TABLE demo_carpool (
    id integer PRIMARY KEY,
    departure text NOT NULL,
    destination text NOT NULL,
    driver text NOT NULL,
    category text NOT NULL,
    rating text NOT NULL,
    verified boolean NOT NULL,
    day_offset integer NOT NULL CHECK (day_offset BETWEEN 0 AND 7),
    departure_time time NOT NULL,
    arrival_time time NOT NULL CHECK (arrival_time > departure_time),
    countdown text,
    detour text NOT NULL,
    carbon text NOT NULL,
    price_cents integer NOT NULL CHECK (price_cents >= 0),
    seats integer NOT NULL CHECK (seats BETWEEN 1 AND 4)
);

INSERT INTO demo_carpool VALUES
    (1, 'Gare de Rennes', 'Campus Beaulieu', 'Thomas', 'Conducteur Relais - Trajet direct',
     '4,9 (42 avis)', true, 0, '17:45', '18:00', 'Dans 15 min', 'Détour max 5 min', 'Économie : 85 % de CO₂', 0, 3),
    (2, 'République', 'Cesson-Sévigné', 'Amandine', 'Conducteur Relais - Trajet direct',
     '4,2 (30 avis)', true, 0, '18:10', '18:25', NULL, 'Détour max 8 min', 'Économie : 86 % de CO₂', 50, 2),
    (3, 'Villejean Université', 'Ker Lann (Bruz)', 'Marc', 'Trajet quotidien - Cercles de confiance',
     '4,4 (25 avis)', true, 1, '08:15', '08:50', NULL, 'Détour max 2 min', 'Économie : 96 % de CO₂', 150, 1);

INSERT INTO demo_carpool (
    id, departure, destination, driver, category, rating, verified,
    day_offset, departure_time, arrival_time, detour, carbon, price_cents, seats
)
VALUES
    (4, 'Gare de Rennes', 'Campus Beaulieu', 'Inès', 'Conducteur Relais - Trajet direct',
     '4,8 (19 avis)', true, 0, '18:15', '18:35', 'Détour max 4 min', '', 100, 2),
    (5, 'Gare de Rennes', 'Campus Beaulieu', 'Yanis', 'Trajet quotidien - Cercles de confiance',
     '4,7 (14 avis)', true, 1, '08:00', '08:22', 'Détour max 5 min', '', 75, 4),
    (6, 'Campus Beaulieu', 'Gare de Rennes', 'Léa', 'Conducteur Relais - Trajet direct',
     '4,9 (23 avis)', true, 1, '17:30', '17:52', 'Détour max 3 min', '', 100, 3),
    (7, 'République', 'Cesson-Sévigné', 'Sami', 'Trajet quotidien - Cercles de confiance',
     '4,6 (11 avis)', true, 1, '07:50', '08:12', 'Détour max 6 min', '', 50, 3),
    (8, 'Saint-Jacques - Gaîté', 'Ker Lann (Bruz)', 'Camille', 'Conducteur Relais - Trajet direct',
     '', false, 1, '08:10', '08:30', 'Détour max 5 min', '', 0, 1),
    (9, 'Villejean Université', 'CHU Pontchaillou', 'Nora', 'Trajet quotidien - Cercles de confiance',
     '4,8 (17 avis)', true, 2, '06:50', '07:05', 'Détour max 4 min', '', 50, 2),
    (10, 'Gare de Rennes', 'Chantepie', 'Hugo', 'Conducteur Relais - Trajet direct',
     '4,5 (8 avis)', true, 3, '18:00', '18:25', 'Détour max 7 min', '', 150, 4)
ON CONFLICT (id) DO NOTHING;

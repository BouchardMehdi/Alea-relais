import { Injectable, NotFoundException } from '@nestjs/common';
import { Database } from './database.js';

const routeColumns = `
    idtrajetdemo AS id, nom AS name, depart AS departure, destination,
    alternative AS description, dureeminutes AS "durationMinutes",
    segments, arrets AS stops
`;

@Injectable()
export class DemoService {
    constructor(private readonly database: Database) {}

    async dashboard() {
        const { rows } = await this.database.pool.query(`
            SELECT scenario.next_trip AS "nextTrip", scenario.alert, scenario.monthly,
                   to_jsonb(regular) AS route, to_jsonb(alternative) AS "alternativeRoute"
            FROM demo_scenario scenario
            JOIN (SELECT ${routeColumns} FROM trajetdemo) regular ON regular.id = scenario.route_id
            JOIN (SELECT ${routeColumns} FROM trajetdemo) alternative ON alternative.id = scenario.alternative_route_id
            WHERE scenario.id = 1
        `);
        if (!rows[0]) throw new NotFoundException('Le scénario de démonstration est indisponible.');

        return rows[0];
    }

    async routes(departure: string, destination: string, date: string | null) {
        const { rows } = await this.database.pool.query(`
            SELECT ${routeColumns}, $3::date::text AS date
            FROM trajetdemo
            WHERE recherchable
              AND (strpos(demo_search_key(depart), demo_search_key($1)) > 0
                   OR strpos(demo_search_key(alias_depart), demo_search_key($1)) > 0)
              AND (strpos(demo_search_key(destination), demo_search_key($2)) > 0
                   OR strpos(demo_search_key(alias_destination), demo_search_key($2)) > 0)
            ORDER BY idtrajetdemo
        `, [departure, destination, date]);
        return rows;
    }

    async rides(departure: string, destination: string, date: string | null, seats: number) {
        const { rows } = await this.database.pool.query(`
            SELECT id, departure, destination, driver, category, rating, verified, seats, countdown, detour, carbon,
                   ((now() AT TIME ZONE 'Europe/Paris')::date + day_offset)::text AS date,
                   to_char(departure_time, 'HH24:MI') AS time,
                   to_char(arrival_time, 'HH24:MI') AS arrival, price_cents / 100.0 AS price
            FROM demo_carpool
            WHERE strpos(demo_search_key(departure), demo_search_key($1)) > 0
              AND strpos(demo_search_key(destination), demo_search_key($2)) > 0
              AND ($3::date IS NULL OR (now() AT TIME ZONE 'Europe/Paris')::date + day_offset = $3::date)
              AND seats >= $4
            ORDER BY id
        `, [departure, destination, date, seats]);
        return rows.map(({ price, ...ride }) => ({ ...ride, price: Number(price) }));
    }
}

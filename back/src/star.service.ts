import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { geocode, type Coordinates } from './geocoding.js';

type Point = [number, number];
type Place = { name: string | null; lat: number; lon: number };
type Stop = Place & { name: string };
type Leg = {
    mode: string;
    from: Place;
    to: Place;
    startTime: number;
    realTime: boolean;
    route: { shortName: string | null; color: string | null } | null;
    legGeometry: { points: string } | null;
};
type Itinerary = { startTime: number; endTime: number; legs: Leg[] };
type AlertRecord = {
    titre: string;
    description: string;
    nomcourtligne: string | null;
    debutvalidite: string | null;
    finvalidite: string | null;
};
type TrafficAlert = { title: string; description: string; line: string | null };
type Departure = { line: string; mode: 'Bus' | 'Métro'; destination: string; time: string; realtime: boolean };
type BusPassage = { nomcourtligne: string; destination: string; depart: string | null; departtheorique: string | null; precision: string };
type MetroPassage = { nomcourtligne: string; destination: string; departfirsttrain: string | null; departsecondtrain: string | null };

const parisDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
const parisTime = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
const starData = 'https://data.explore.star.fr/api/explore/v2.1/catalog/datasets/';
const alertsUrl = starData + 'tco-busmetro-trafic-alertes-tr/exports/json';
const stopAliases = new Map([['gare de rennes', 'gares'], ['campus beaulieu', 'beaulieu insa']]);
const point = ({ lat, lon }: Place): Point => [lat, lon];
const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const affects = ({ line }: TrafficAlert, lines: string[]) =>
    lines.length > 0 && (!line || lines.some((name) => normalize(name) === normalize(line)));

function decodePolyline(encoded: string): Point[] {
    const points: Point[] = [];
    let offset = 0;
    let latitude = 0;
    let longitude = 0;

    function delta() {
        let value = 0;
        let shift = 0;
        let byte: number;
        do {
            if (offset >= encoded.length || shift > 30) throw new Error('Invalid OTP polyline');
            byte = encoded.charCodeAt(offset++) - 63;
            value |= (byte & 31) << shift;
            shift += 5;
        } while (byte >= 32);
        return value & 1 ? ~(value >> 1) : value >> 1;
    }

    while (offset < encoded.length) {
        latitude += delta();
        longitude += delta();
        points.push([latitude / 1e5, longitude / 1e5]);
    }
    return points;
}

function presentRoute(itinerary: Itinerary, departure: string, destination: string) {
    const { legs, startTime, endTime } = itinerary;
    const transit = legs.filter((leg) => leg.route);
    const segments = legs.map((leg) => {
        const label = leg.route
            ? [leg.mode === 'SUBWAY' ? 'Métro' : 'Bus', leg.route.shortName?.toUpperCase()].filter(Boolean).join(' ')
            : 'À pied';
        const color = leg.route
            ? (/^[\da-f]{6}$/i.test(leg.route.color ?? '') ? '#' + leg.route.color : '#0e6456')
            : '#526461';
        const points = leg.legGeometry?.points ? decodePolyline(leg.legGeometry.points) : [point(leg.from), point(leg.to)];
        return { label, color, points, dashArray: leg.route ? undefined : '5 6' };
    });
    const service = [...new Set(segments.map(({ label }) => label))].join(' · ');
    const firstTransit = transit[0];
    return {
        name: departure + ' → ' + destination,
        departure,
        destination,
        description: legs.map((leg, index) => {
            const from = index === 0 ? departure : leg.from.name;
            const to = index === legs.length - 1 ? destination : leg.to.name;
            return segments[index].label + ' : ' + [from, to].filter(Boolean).join(' → ');
        }).join(' · '),
        durationMinutes: Math.ceil((endTime - startTime) / 60_000),
        departureTime: parisTime.format(startTime),
        arrivalTime: parisTime.format(endTime),
        firstTransitTime: firstTransit ? parisTime.format(firstTransit.startTime) : null,
        status: firstTransit ? (firstTransit.realTime ? 'Départ estimé en temps réel' : 'Horaire prévu') : 'Trajet à pied',
        service,
        lines: transit.flatMap(({ route }) => route?.shortName ? [route.shortName] : []),
        segments,
        stops: [
            { name: departure, point: point(legs[0].from), color: '#0e4d45', radius: 5 },
            ...transit.flatMap((leg) => [leg.from, leg.to].map((stop) =>
                ({ name: stop.name ?? 'Arrêt STAR', point: point(stop), color: '#0e4d45', radius: 4 }))),
            { name: destination, point: point(legs[legs.length - 1].to), color: '#0e4d45', radius: 5 },
        ],
    };
}

@Injectable()
export class StarService {
    private readonly logger = new Logger(StarService.name);
    private stopCache?: { expires: number; request: Promise<Map<string, Stop>> };
    private alertCache?: { expires: number; request: Promise<AlertRecord[]> };
    private dashboardCache?: { expires: number; request: ReturnType<StarService['loadDashboard']> };

    private async otp<T>(query: string, variables?: object): Promise<T> {
        try {
            const base = process.env.OTP_URL ?? 'http://localhost:8080';
            const response = await fetch(new URL('/otp/gtfs/v1', base), {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ query, variables }),
                signal: AbortSignal.timeout(8_000),
            });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            const result = await response.json() as { data?: T; errors?: { message: string }[] };
            if (!result.data || result.errors?.length) throw new Error(result.errors?.[0]?.message ?? 'No GraphQL data');
            return result.data;
        } catch (error) {
            this.logger.warn('OpenTripPlanner : ' + String(error));
            throw new ServiceUnavailableException('Le calcul des itinéraires STAR est momentanément indisponible.');
        }
    }

    private stops() {
        if (!this.stopCache || this.stopCache.expires <= Date.now()) {
            const request = this.otp<{ stops: Place[] }>('{ stops { name lat lon } }').then(({ stops }) => {
                const byName = new Map<string, Stop[]>();
                for (const stop of stops) {
                    if (!stop.name || !Number.isFinite(stop.lat) || !Number.isFinite(stop.lon)) continue;
                    const key = normalize(stop.name);
                    const matches = byName.get(key) ?? [];
                    matches.push({ ...stop, name: stop.name });
                    byName.set(key, matches);
                }
                return new Map([...byName].map(([key, matches]) => {
                    const { name, lat, lon } = matches[0];
                    // Opposite platforms share a name; use the middle of the local stop group.
                    const local = matches.filter((stop) => Math.hypot(stop.lat - lat, (stop.lon - lon) * 0.67) < 0.004);
                    return [key, {
                        name,
                        lat: local.reduce((sum, stop) => sum + stop.lat, 0) / local.length,
                        lon: local.reduce((sum, stop) => sum + stop.lon, 0) / local.length,
                    }];
                }));
            }).catch((error: unknown) => {
                this.stopCache = undefined;
                throw error;
            });
            this.stopCache = { expires: Date.now() + 15 * 60_000, request };
        }
        return this.stopCache.request;
    }

    async stopNames() {
        return [...(await this.stops()).values()].map(({ name }) => name).sort((a, b) => a.localeCompare(b, 'fr'));
    }

    async departures(stop: string): Promise<{ departures: Departure[]; complete: boolean }> {
        const stops = await this.stops();
        const key = normalize(stop);
        const match = stops.get(stopAliases.get(key) ?? key);
        if (!match) throw new BadRequestException('Sélectionnez un arrêt STAR dans les suggestions.');
        const filter = 'nomarret = ' + JSON.stringify(match.name);
        const now = new Date();
        const localNow = parisDate.format(now) + ' ' + new Intl.DateTimeFormat('fr-FR', {
            timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit',
        }).format(now);

        async function records<T>(dataset: string, where: string, order?: string): Promise<T[]> {
            const url = new URL(starData + dataset + '/records');
            url.searchParams.set('where', where);
            url.searchParams.set('limit', '30');
            if (order) url.searchParams.set('order_by', order);
            const response = await fetch(url, { signal: AbortSignal.timeout(4_000) });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return (await response.json() as { results: T[] }).results;
        }

        const [bus, metro] = await Promise.allSettled([
            records<BusPassage>('tco-bus-circulation-passages-tr',
                filter + ' AND visibilite = "Grand public" AND (depart >= now() OR (depart IS NULL AND departtheorique >= now()))', 'depart ASC'),
            records<MetroPassage>('tco-metro-circulation-deux-prochains-passages-tr', filter),
        ]);
        if (bus.status === 'rejected' && metro.status === 'rejected') {
            throw new ServiceUnavailableException('Les prochains passages STAR sont momentanément indisponibles.');
        }
        const departures: Departure[] = [];
        if (bus.status === 'fulfilled') {
            for (const row of bus.value) {
                const timestamp = Date.parse(row.depart ?? row.departtheorique ?? '');
                if (!Number.isFinite(timestamp) || timestamp < now.getTime()) continue;
                departures.push({
                    line: row.nomcourtligne, mode: 'Bus', destination: row.destination,
                    time: parisTime.format(timestamp), realtime: row.precision === 'Temps réel' && Boolean(row.depart),
                });
            }
        }
        if (metro.status === 'fulfilled') {
            for (const row of metro.value) {
                for (const time of [row.departfirsttrain, row.departsecondtrain]) {
                    if (!time || time < localNow) continue;
                    departures.push({
                        line: row.nomcourtligne.toUpperCase(), mode: 'Métro', destination: row.destination,
                        time: time.slice(11, 16), realtime: true,
                    });
                }
            }
        }
        const minutesUntil = (time: string) => {
            const [hour, minute] = time.split(':').map(Number);
            const [currentHour, currentMinute] = parisTime.format(now).split(':').map(Number);
            return (hour * 60 + minute - (currentHour * 60 + currentMinute) + 1440) % 1440;
        };
        departures.sort((a, b) => minutesUntil(a.time) - minutesUntil(b.time));
        return { departures: departures.slice(0, 5), complete: bus.status === 'fulfilled' && metro.status === 'fulfilled' };
    }

    private async resolvePlace(input: string, coordinates?: Coordinates) {
        if (coordinates) return { ...coordinates, name: input, stop: null };
        const key = normalize(input);
        const stops = await this.stops();
        const exact = stops.get(stopAliases.get(key) ?? key);
        if (exact) return { ...exact, stop: exact.name };
        const matches = [...stops].filter(([name]) => key && name.includes(key));
        if (matches.length === 1) return { ...matches[0][1], stop: matches[0][1].name };

        const places = await geocode(input);
        const addressKey = (name: string) => normalize(name).replace(/\b\d{5}\b/g, '').replace(/ +/g, ' ').trim();
        const place = places.find(({ name }) => addressKey(name) === addressKey(input));
        const [first, second] = places;
        const number = /^\d+/.exec(input)?.[0];
        const confident = first && first.score >= 0.8 && (!second || first.score - second.score >= 0.08)
            && (!number || /^\d+/.exec(first.name)?.[0] === number);
        if (place ?? confident) return { ...(place ?? first), stop: null };

        throw new BadRequestException('Sélectionnez un arrêt, une adresse ou un lieu-dit dans les suggestions pour « ' + input + ' ».');
    }

    async routes(departure: string, destination: string, date: string | null, longWindow = false,
        points: { departure?: Coordinates; destination?: Coordinates } = {}) {
        if (!departure || !destination) throw new BadRequestException('Renseignez le départ et la destination.');
        const now = new Date();
        const today = parisDate.format(now);
        if (date && date < today) throw new BadRequestException('Choisissez aujourd’hui ou une date à venir.');
        // Paris is UTC+1 or UTC+2 at 06:00, outside the daylight-saving transition hour.
        const future = date && date > today ? new Date(date + 'T05:00:00Z') : null;
        if (future && parisTime.format(future) === '07:00') future.setUTCHours(4);
        const [start, end] = await Promise.all([
            this.resolvePlace(departure, points.departure),
            this.resolvePlace(destination, points.destination),
        ]);
        if (start.lat === end.lat && start.lon === end.lon) throw new BadRequestException('Choisissez deux lieux différents.');
        const location = ({ name, lat, lon }: Place) => ({ label: name, location: { coordinate: { latitude: lat, longitude: lon } } });
        const { planConnection } = await this.otp<{ planConnection: { edges: { node: Itinerary }[] } }>(`
            query Trips($origin: PlanLabeledLocationInput!, $destination: PlanLabeledLocationInput!, $dateTime: PlanDateTimeInput!, $window: Duration!) {
                planConnection(origin: $origin, destination: $destination, dateTime: $dateTime, searchWindow: $window, first: 6) {
                    edges { node { startTime endTime legs {
                        mode startTime realTime
                        route { shortName color }
                        from { name lat lon }
                        to { name lat lon }
                        legGeometry { points }
                    } } }
                }
            }
        `, {
            origin: location(start),
            destination: location(end),
            dateTime: { earliestDeparture: (future ?? now).toISOString() },
            window: longWindow ? 'PT8H' : 'PT2H',
        });
        return planConnection.edges.map(({ node }) => node).filter(({ legs }) => legs.length)
            .sort((a, b) => a.endTime - b.endTime)
            .map((itinerary) => ({ ...presentRoute(itinerary, start.name, end.name), departureStop: start.stop }));
    }

    private alertRecords() {
        if (!this.alertCache || this.alertCache.expires <= Date.now()) {
            const request = fetch(alertsUrl, { signal: AbortSignal.timeout(4_000) }).then(async (response) => {
                if (!response.ok) throw new Error('HTTP ' + response.status);
                return await response.json() as AlertRecord[];
            }).catch((error: unknown) => {
                this.alertCache = undefined;
                this.logger.warn('Alertes STAR : ' + String(error));
                throw new ServiceUnavailableException('Les infos trafic STAR sont momentanément indisponibles.');
            });
            this.alertCache = { expires: Date.now() + 60_000, request };
        }
        return this.alertCache.request;
    }

    async alerts() {
        const now = Date.now();
        return (await this.alertRecords())
            .filter((record) => (!record.debutvalidite || Date.parse(record.debutvalidite) <= now)
                && (!record.finvalidite || Date.parse(record.finvalidite) > now))
            .map((record) => ({ title: record.titre, description: record.description, line: record.nomcourtligne }));
    }

    async search(departure: string, destination: string, date: string | null,
        points: { departure?: Coordinates; destination?: Coordinates }) {
        const [routes, alerts] = await Promise.all([
            this.routes(departure, destination, date, false, points),
            (!date || date === parisDate.format(new Date())) ? this.alerts().catch(() => null) : null,
        ]);
        return routes.map((route) => ({ ...route, alerts: alerts?.filter((alert) => affects(alert, route.lines)) ?? [] }));
    }

    private async loadDashboard() {
        const [routes, alerts] = await Promise.all([
            this.routes('Gares', 'Beaulieu INSA', null, true),
            this.alerts().catch(() => null),
        ]);
        const route = routes.find(({ lines }) => lines.length) ?? routes[0] ?? null;
        const options = route ? routes.filter((option) => option.lines.join() !== route.lines.join()) : [];
        const alternativeRoute = options.find((option) => option.lines.length && !alerts?.some((item) => affects(item, option.lines)))
            ?? options.find(({ lines }) => lines.length) ?? options[0] ?? null;
        const alert = route && alerts?.find((item) => affects(item, route.lines));
        return { route, alternativeRoute, alert: alert ?? null, alertsAvailable: alerts !== null };
    }

    dashboard() {
        if (!this.dashboardCache || this.dashboardCache.expires <= Date.now()) {
            const request = this.loadDashboard().catch((error: unknown) => {
                this.dashboardCache = undefined;
                throw error;
            });
            this.dashboardCache = { expires: Date.now() + 30_000, request };
        }
        return this.dashboardCache.request;
    }
}

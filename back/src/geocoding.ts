import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';

export type Coordinates = { lat: number; lon: number };
type Feature = {
    geometry: { type: string; coordinates: number[] };
    properties: {
        _type: string;
        label?: string;
        name?: string | string[];
        city?: string[];
        postcode?: string[];
        type?: string;
        category?: string[];
        score: number;
    };
};
type Location = Coordinates & { name: string; type: 'Adresse' | 'Lieu' | 'Lieu-dit'; score: number };

// Keep geocoding within the OpenStreetMap extract used by the route planner.
const minLon = -2.12;
const minLat = 47.78;
const maxLon = -1.23;
const maxLat = 48.45;

function inRoutingArea({ lat, lon }: Coordinates) {
    return lat >= minLat && lat <= maxLat && lon >= minLon && lon <= maxLon;
}

export function selectedPoint(value: unknown): Coordinates | undefined {
    if (value === undefined) return;
    if (typeof value !== 'string' || value.length > 50 || !/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(value)) {
        throw new BadRequestException('Les coordonnées du lieu sont invalides.');
    }
    const [lon, lat] = value.split(',').map(Number);
    if (!inRoutingArea({ lat, lon })) throw new BadRequestException('Ce lieu est en dehors de la zone couverte.');
    return { lat, lon };
}

export async function geocode(query: string): Promise<Location[]> {
    if (query.length < 3) return [];
    const url = new URL('https://data.geopf.fr/geocodage/search');
    url.search = new URLSearchParams({
        q: query, index: 'address,poi', lat: '48.11', lon: '-1.68', limit: '15',
    }).toString();

    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(3_500) });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const { features } = await response.json() as { features: Feature[] };
        const locations = new Map<string, Location>();
        for (const { geometry, properties } of features) {
            const [lon, lat] = geometry.coordinates;
            if (geometry.type !== 'Point' || !inRoutingArea({ lat, lon })) continue;
            const label = properties.label ?? [
                Array.isArray(properties.name) ? properties.name[0] : properties.name,
                properties.postcode?.[0], properties.city?.[0],
            ].filter(Boolean).join(' ');
            if (!label || label.length > 160 || locations.has(label)) continue;
            const locality = properties.type === 'locality' || properties.category?.some((category) => category.includes('lieu-dit'));
            const type = locality ? 'Lieu-dit' : properties._type === 'poi' ? 'Lieu' : 'Adresse';
            locations.set(label, { name: label, type, lat, lon, score: properties.score });
        }
        return [...locations.values()];
    } catch {
        throw new ServiceUnavailableException('La recherche d’adresses et de lieux-dits est momentanément indisponible.');
    }
}

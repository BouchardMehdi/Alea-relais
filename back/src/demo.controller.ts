import { BadRequestException, Controller, Get, Query, ServiceUnavailableException } from '@nestjs/common';
import { Database } from './database.js';
import { DemoService } from './demo.service.js';
import { StarService } from './star.service.js';

function endpoint(value: unknown): string {
    if (value === undefined) return '';
    if (typeof value !== 'string' || value.length > 100) {
        throw new BadRequestException('Les lieux doivent contenir au maximum 100 caractères.');
    }
    return value.trim();
}

function validDate(value: unknown): string | null {
    if (value === undefined || value === '') return null;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) {
        throw new BadRequestException('La date du trajet est invalide.');
    }
    const parsed = new Date(value + 'T00:00:00Z');
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
        throw new BadRequestException('La date du trajet est invalide.');
    }
    return value;
}

@Controller()
export class DemoController {
    constructor(private readonly demo: DemoService, private readonly database: Database, private readonly star: StarService) {}

    @Get('health')
    async health() {
        try {
            await this.database.pool.query('SELECT 1');
        } catch {
            throw new ServiceUnavailableException('PostgreSQL est indisponible.');
        }
        return { status: 'ok', database: 'ok' };
    }

    @Get('demo')
    dashboard() {
        return this.demo.dashboard();
    }

    @Get('trajets')
    routes(
        @Query('departure') departure: unknown,
        @Query('destination') destination: unknown,
        @Query('date') date: unknown,
    ) {
        return this.star.search(endpoint(departure), endpoint(destination), validDate(date));
    }

    @Get('star/arrets')
    stops() {
        return this.star.stopNames();
    }

    @Get('star/dashboard')
    starDashboard() {
        return this.star.dashboard();
    }

    @Get('star/alertes')
    alerts() {
        return this.star.alerts();
    }

    @Get('star/passages')
    departures(@Query('stop') stop: unknown) {
        return this.star.departures(endpoint(stop));
    }

    @Get('covoiturages')
    rides(
        @Query('departure') departure: unknown,
        @Query('destination') destination: unknown,
        @Query('date') date: unknown,
        @Query('seats') seats: unknown,
    ) {
        if (seats !== undefined && (typeof seats !== 'string' || !/^[1-4]$/.test(seats))) {
            throw new BadRequestException('Choisissez entre 1 et 4 places.');
        }
        return this.demo.rides(endpoint(departure), endpoint(destination), validDate(date), Number(seats ?? 1));
    }
}

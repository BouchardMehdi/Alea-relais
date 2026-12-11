import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { Database } from './database.js';
import { DemoController } from './demo.controller.js';
import { DemoService } from './demo.service.js';
import { StarService } from './star.service.js';

@Module({
    controllers: [DemoController],
    providers: [Database, DemoService, StarService],
})
class AppModule {}

async function start() {
    const app = await NestFactory.create(AppModule, new ExpressAdapter());
    app.enableShutdownHooks();
    app.setGlobalPrefix('api');
    try {
        await app.get(Database).migrate(process.env.MIGRATIONS_DIR ?? 'migrations');
        await app.listen(3000, '0.0.0.0');
    } catch (error) {
        await app.close();
        throw error;
    }
}

start().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
});

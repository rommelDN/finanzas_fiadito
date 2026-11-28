import 'reflect-metadata';
import { existsSync } from 'fs';
import { join } from 'path';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { configurarApp } from './setup';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configurarApp(app);

  // Producción (Railway): si existe el frontend compilado en ./public, la API también lo sirve.
  // Cualquier GET que no sea /api ni /uploads devuelve index.html (rutas de React Router).
  // En desarrollo no hay carpeta public y el frontend lo sirve Vite.
  const web = process.env.FRONTEND_DIR ?? join(process.cwd(), 'public');
  const index = join(web, 'index.html');
  if (existsSync(index)) {
    app.useStaticAssets(web);
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
      res.sendFile(index);
    });
  }

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();

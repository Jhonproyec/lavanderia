import express, { Application, Request, Response } from 'express';
import { validateEnv } from './config/env';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import morgan from 'morgan';
import { logger } from './config/logger';
import { notFound } from './utils/notFound';
import { errorHandler } from './utils/errorHandler';
import cookieParser from 'cookie-parser';
import path from 'path';

import authRoutes from '@/routes/authRouters';
import branchRoutes from '@/routes/branch.routes';
import onboarding from '@/routes/onboarding.routes';
import subscription from '@/routes/subscription.routes';
import subscriptionAdminRoutes from '@/routes/subscriptionadmin.routes';
import userRoutes from '@/routes/user.routes';
import roleRoutes from '@/routes/role.routes';
import boardStationRoutes from '@/routes/boardstation.routes';
import inventoryCategory from '@/routes/inventorycategory.routes';

export function createServer(): Application {
  validateEnv();
  const app: Application = express();

  // MIDDLEWARE DE SEGURIDAD
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: [
            "'self'",
            "'data:'",
            'https:',
            ...(process.env.NODE_ENV === 'development' ? ['http://localhost:3000'] : [])
          ],
        },
      },
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true,
      },
    })
  );

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN?.split(',') || ['https://localhost:4200'],
      credentials: true,
      optionsSuccessStatus: 200,
    })
  );
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

  // LIMITAR PETICIONES
  // Límite estricto solo para auth (prevenir fuerza bruta)
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'development' ? 1000 : 20,
    message: { error: 'Demasiados intentos de login, por favor intenta más tarde.' }
  });

  // Límite normal para API general
  // const apiLimiter = rateLimit({
  //   windowMs: 15 * 60 * 1000, // 15 minutos
  //   max: 500,
  //   message: { error: 'Demasiadas peticiones, por favor intenta más tarde.' }
  // });

  // // Límite alto para catálogos y formularios (muchas peticiones al cargar)
  // const catalogLimiter = rateLimit({
  //   windowMs: 15 * 60 * 1000,
  //   max: 1000,
  //   message: { error: 'Demasiadas peticiones a catálogos.' }
  // });

  //MIDDLEWARE GENERAL
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.use(
    morgan('combined', {
      stream: {
        write: (message: string) => logger.info(message.trim()),
      },
    })
  );
  // TODO IMPLEMENTAR HEAL RUTAS
  app.use('/public', express.static(path.join(__dirname, '../public'), {
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    }
  }));
  // API Routes
  const apiPrefix = process.env.API_PREFIX || '/api';
  const apiVersion = process.env.API_VERSION || 'v1';
  app.use(`${apiPrefix}/${apiVersion}/auth`, authLimiter, authRoutes);
  app.use(`${apiPrefix}/${apiVersion}/branches`, authLimiter, branchRoutes);
  app.use(`${apiPrefix}/${apiVersion}/onboarding`, authLimiter, onboarding);
  app.use(`${apiPrefix}/${apiVersion}/subscription`, authLimiter, subscription);
  app.use(`${apiPrefix}/${apiVersion}/admin/subscriptions`, authLimiter, subscriptionAdminRoutes);
  app.use(`${apiPrefix}/${apiVersion}/users`, authLimiter, userRoutes);
  app.use(`${apiPrefix}/${apiVersion}/roles`, authLimiter, roleRoutes);
  app.use(`${apiPrefix}/${apiVersion}/board-stations`, authLimiter, boardStationRoutes);
  app.use(`${apiPrefix}/${apiVersion}/inventory-categories`, authLimiter, inventoryCategory);








  app.get('/', (_: Request, res: Response) => {
    res.json({
      message: 'Backend API is running',
      version: '1.0.0',
      ENVIRONMENT: process.env.NODE_ENV,
    });
  });

  // TODO IMPLEMENTAR
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

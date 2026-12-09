import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { existsSync } from 'fs';
import { Request, Response } from 'express';
import { AppModule } from './module';
import { cloudMode } from './runtime';
import { ApiExceptionFilter } from './api-exception.filter';

async function bootstrap() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. Copy .env.example to .env');
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }
  const cloud=cloudMode();
  if (cloud && (process.env.JWT_SECRET!.includes('change-me') || !process.env.CORS_ORIGINS)) throw new Error('Cloud requires a unique JWT_SECRET and explicit CORS_ORIGINS');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors({origin: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(x=>x.trim()).filter(Boolean), credentials: false});
  app.enableShutdownHooks();
  // Single-instance pilot protections. Not a distributed production rate limiter.
  const attempts=new Map<string,{count:number;until:number}>();
  app.use((req:Request,res:Response,next:()=>void)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Referrer-Policy','no-referrer');
    if(req.path.startsWith('/api/')) res.setHeader('Cache-Control','no-store');
    if(cloud && req.method==='POST' && /^\/api\/v1\/auth\/(login|register)\/?$/.test(req.path)){
      const now=Date.now();
      for(const [key,value] of attempts) if(value.until<=now) attempts.delete(key);
      const key=(req.ip||'unknown')+':'+req.path.replace(/\/$/,'');
      const bucket=attempts.get(key)||{count:0,until:now+60000};
      if(bucket.count>=30 || (!attempts.has(key)&&attempts.size>=10000)) {res.setHeader('Retry-After','60');return res.status(429).json({detail:'Quá nhiều yêu cầu. Thử lại sau 60 giây.'});}
      bucket.count++;attempts.set(key,bucket);
    }
    next();
  });
  app.useGlobalPipes(new ValidationPipe({whitelist:true, forbidNonWhitelisted:true, transform:true}));
  app.useGlobalFilters(new ApiExceptionFilter());
  // NestJS REST API on :8000. Vite frontend on :5173 in development.
  // In production, serve the built React SPA from client/dist if available.
  const clientDist = join(__dirname, '../../client/dist');
  if (existsSync(clientDist)) app.useStaticAssets(clientDist);
  const config = new DocumentBuilder()
    .setTitle('TrustBridge — Pilot API v3')
    .setDescription('Pilot-ready workflows with mock adapters for AI, eKYC and escrow. No real transfers or legally binding signatures.')
    .setVersion('3.0.0-pilot').addBearerAuth().build();
  if (!cloud || process.env.ENABLE_SWAGGER==='true') SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  await app.init();
  if (existsSync(join(clientDist, 'index.html'))) {
    const expressApp = app.getHttpAdapter().getInstance();
    expressApp.get(/^\/(?!api\/|docs(?:\/|$)).*/, (req: Request, res: Response) => {
      if (req.path.includes('.')) return res.status(404).send('Not found');
      return res.sendFile(join(clientDist, 'index.html'));
    });
  }
  await app.listen(Number(process.env.PORT || 8000), cloud ? '0.0.0.0' : '127.0.0.1');
  console.log(`TrustBridge demo: http://localhost:${process.env.PORT || 8000}  Swagger: /docs`);
}
bootstrap().catch(err => { console.error(err); process.exit(1); });

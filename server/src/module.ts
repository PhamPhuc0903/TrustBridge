import { Module } from '@nestjs/common';
import { PilotService } from './pilot.service';
import { PilotController, RegistrationController } from './pilot.controller';
import { PrismaService } from './prisma.service';
import { AuthService, AuthController, AuthGuard } from './auth';
import { AiAdapter } from './ai';
import { TrustbridgeService } from './trustbridge.service';
import { TrustbridgeController, DemoController, HealthController } from './trustbridge.controller';
@Module({
  providers: [PrismaService, AuthService, AuthGuard, AiAdapter, TrustbridgeService, PilotService],
  controllers: [HealthController, AuthController, TrustbridgeController, DemoController, PilotController, RegistrationController]
})
export class AppModule {}

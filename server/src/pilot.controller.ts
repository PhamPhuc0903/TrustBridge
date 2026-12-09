import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { AuthGuard, CurrentUser } from './auth';
import { PilotService } from './pilot.service';
import { RegisterDto, ProfileDto, PasswordDto, TicketDto, TicketDecisionDto, HoldingsDto, VerificationDto } from './pilot.dto';

@ApiTags('Account') @Controller('api/v1')
export class RegistrationController {
 constructor(private readonly service:PilotService){}
 @Post('auth/register') register(@Body() body:RegisterDto){return this.service.register(body);}
}

@ApiTags('Pilot workflows') @ApiBearerAuth() @UseGuards(AuthGuard) @Controller('api/v1')
export class PilotController {
 constructor(private readonly service:PilotService){}
 @Patch('me/profile') profile(@CurrentUser() u:User,@Body() d:ProfileDto){return this.service.profile(u,d);}
 @Post('me/change-password') password(@CurrentUser() u:User,@Body() d:PasswordDto){return this.service.password(u,d);}
 @Post('investors/me/holdings') holdings(@CurrentUser() u:User,@Body() d:HoldingsDto){return this.service.holdings(u,d);}
 @Get('investors/me/saved') saved(@CurrentUser() u:User){return this.service.saved(u);}
 @Post('pitches/:id/save') save(@CurrentUser() u:User,@Param('id') id:string){return this.service.save(u,id);}
 @Delete('pitches/:id/save') unsave(@CurrentUser() u:User,@Param('id') id:string){return this.service.unsave(u,id);}
 @Get('notifications') notifications(@CurrentUser() u:User){return this.service.notifications(u);}
 @Get('notifications/unread') unread(@CurrentUser() u:User){return this.service.unread(u);}
 @Patch('notifications/read-all') readAll(@CurrentUser() u:User){return this.service.readAll(u);}
 @Patch('notifications/:id/read') markRead(@CurrentUser() u:User,@Param('id',ParseIntPipe) id:number){return this.service.markRead(u,id);}
 @Post('support/tickets') createTicket(@CurrentUser() u:User,@Body() d:TicketDto){return this.service.createTicket(u,d);}
 @Get('support/tickets') tickets(@CurrentUser() u:User){return this.service.tickets(u);}
 @Get('support/tickets/:id') ticket(@CurrentUser() u:User,@Param('id',ParseIntPipe) id:number){return this.service.ticket(u,id);}
 @Patch('support/tickets/:id') handleTicket(@CurrentUser() u:User,@Param('id',ParseIntPipe) id:number,@Body() d:TicketDecisionDto){return this.service.handleTicket(u,id,d);}
 @Get('investors/me/access-requests') requests(@CurrentUser() u:User){return this.service.myRequests(u);}
 @Post('access-requests/:id/withdraw') withdraw(@CurrentUser() u:User,@Param('id',ParseIntPipe) id:number){return this.service.withdrawRequest(u,id);}
 @Post('access-requests/:id/revoke-grant') revoke(@CurrentUser() u:User,@Param('id',ParseIntPipe) id:number){return this.service.revokeAccess(u,id);}
 @Get('pitches/:id/ai-reviews') reviews(@CurrentUser() u:User,@Param('id') id:string){return this.service.reviews(u,id);}
 @Post('pitches/:id/nda/accept') nda(@CurrentUser() u:User,@Param('id') id:string){return this.service.nda(u,id);}
 @Get('pitches/:id/nda') ndaStatus(@CurrentUser() u:User,@Param('id') id:string){return this.service.ndaStatus(u,id);}
 @Get('deals/:id/ledger') ledger(@CurrentUser() u:User,@Param('id') id:string){return this.service.ledger(u,id);}
 @Get('dashboard/summary') dashboard(@CurrentUser() u:User){return this.service.dashboard(u);}
 @Get('admin/stats') stats(@CurrentUser() u:User){return this.service.adminStats(u);}
 @Get('admin/users') users(@CurrentUser() u:User){return this.service.adminUsers(u);}
 @Patch('admin/investors/:id/verification') verify(@CurrentUser() u:User,@Param('id',ParseIntPipe) id:number,@Body() d:VerificationDto){return this.service.verifyInvestor(u,id,d.verified);}
}

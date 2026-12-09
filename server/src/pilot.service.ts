import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import { PrismaService } from './prisma.service';
import { publicUser } from './auth';
import * as bcrypt from 'bcryptjs';
import { validInvite, NDA_TEXT, NDA_VERSION } from './runtime';
import { randomUUID } from 'crypto';
import { RegisterDto, ProfileDto, PasswordDto, TicketDto, TicketDecisionDto, HoldingsDto } from './pilot.dto';

@Injectable()
export class PilotService {
 constructor(private readonly db:PrismaService){}
 private require(user:User,role:string){if(user.role!==role)throw new ForbiddenException(`Chỉ ${role} được thao tác`);}
 private async log(user:User|null,action:string,subject:string,detail=''){
  await this.db.auditLog.create({data:{actorId:user?.id??null,action,subject,detail}});
 }
 async register(d:RegisterDto){
  if (!validInvite(d.invite_code)) throw new ForbiddenException('Cần mã mời hợp lệ để đăng ký pilot');
  if (Buffer.byteLength(d.password,'utf8')>72 || d.name.trim().length<2) throw new BadRequestException('Tên hoặc mật khẩu không hợp lệ (tối đa 72 byte UTF-8)');
  const email=d.email.trim().toLowerCase();
  if(await this.db.user.findUnique({where:{email}}))throw new ConflictException('Email đã được sử dụng');
  const user=await this.db.user.create({data:{email,displayName:d.name.trim(),passwordHash:await bcrypt.hash(d.password,12),role:d.role,ekycVerified:false,holdings:[]}});
  await this.log(user,'REGISTER_ACCOUNT',String(user.id));
  return {user:publicUser(user),message:'Đã tạo tài khoản. Nhà đầu tư cần được quản trị viên xác minh trước khi xem bảng tin.'};
 }
 async profile(user:User,d:ProfileDto){
  const updated=await this.db.user.update({where:{id:user.id},data:{displayName:d.name.trim()}});
  await this.log(user,'UPDATE_PROFILE',String(user.id)); return publicUser(updated);
 }
 async password(user:User,d:PasswordDto){
  if(Buffer.byteLength(d.new_password,'utf8')>72)throw new BadRequestException('Mật khẩu tối đa 72 byte UTF-8');
  if(!await bcrypt.compare(d.current_password,user.passwordHash))throw new UnauthorizedException('Mật khẩu hiện tại không đúng');
  await this.db.user.update({where:{id:user.id},data:{passwordHash:await bcrypt.hash(d.new_password,12),authVersion:randomUUID()}});
  await this.log(user,'CHANGE_PASSWORD',String(user.id));return {ok:true,reauth_required:true};
 }
 async holdings(user:User,d:HoldingsDto){
  this.require(user,'INVESTOR');
  const list=Array.isArray(user.holdings)?user.holdings as any[]:[];
  if(list.length>=20)throw new BadRequestException('Tối đa 20 doanh nghiệp sở hữu');
  const normalized=d.industry.trim().toLowerCase();
  const tags=[...new Set(normalized.split(/[\s,;\/\-|]+/g).filter(Boolean).concat(normalized.includes('đồ uống')||normalized.includes('beverage')?['beverage','fnb']:[],normalized.includes('ẩm thực')||normalized.includes('f&b')?['fnb']:[],normalized.includes('giáo dục')||normalized.includes('edtech')?['edtech']:[],normalized.includes('saas')?['saas']:[]))];
  const next=[...list,{company:d.company.trim(),industry:d.industry.trim(),tags}];
  await this.db.user.update({where:{id:user.id},data:{holdings:next}});
  await this.log(user,'DECLARE_HOLDINGS',String(user.id)); return next;
 }
 async saved(user:User){this.require(user,'INVESTOR');if(!user.ekycVerified)throw new ForbiddenException('Cần xác minh tài khoản trước');const rows=await this.db.savedPitch.findMany({where:{userId:user.id,pitch:{status:'PUBLISHED'}},include:{pitch:true},orderBy:{id:'desc'}});return rows.map(r=>({pitch_id:r.pitchId,industry:r.pitch.industry,ai_trust_score:r.pitch.aiScore,funding_target:{amount_minor:Number(r.pitch.targetCents),currency:'USD'},saved_at:r.createdAt}));}
 async save(user:User,id:string){this.require(user,'INVESTOR');if(!user.ekycVerified)throw new ForbiddenException('Cần xác minh tài khoản trước');const p=await this.db.pitch.findUnique({where:{id}});if(!p||p.status!=='PUBLISHED')throw new NotFoundException('Không tìm thấy hồ sơ công khai');await this.db.savedPitch.upsert({where:{userId_pitchId:{userId:user.id,pitchId:id}},create:{userId:user.id,pitchId:id},update:{}});return {saved:true,pitch_id:id};}
 async unsave(user:User,id:string){this.require(user,'INVESTOR');await this.db.savedPitch.deleteMany({where:{userId:user.id,pitchId:id}});return {saved:false,pitch_id:id};}
 async notifications(user:User){return this.db.notification.findMany({where:{userId:user.id},orderBy:{id:'desc'},take:50});}
 async unread(user:User){return {unread:await this.db.notification.count({where:{userId:user.id,readAt:null}})};}
 async markRead(user:User,id:number){const result=await this.db.notification.updateMany({where:{id,userId:user.id},data:{readAt:new Date()}});if(!result.count)throw new NotFoundException('Không tìm thấy thông báo');return {ok:true};}
 async readAll(user:User){const result=await this.db.notification.updateMany({where:{userId:user.id,readAt:null},data:{readAt:new Date()}});return {updated:result.count};}
 async createTicket(user:User,d:TicketDto){const ticket=await this.db.supportTicket.create({data:{userId:user.id,subject:d.subject.trim(),description:d.description.trim()}});await this.log(user,'CREATE_SUPPORT_TICKET',String(ticket.id));return ticket;}
 async tickets(user:User){return this.db.supportTicket.findMany({where:user.role==='ADMIN'?{}:{userId:user.id},include:{user:{select:{displayName:true,email:true}}},orderBy:{id:'desc'},take:100});}
 async ticket(user:User,id:number){const t=await this.db.supportTicket.findUnique({where:{id}});if(!t)throw new NotFoundException('Không tìm thấy yêu cầu hỗ trợ');if(user.role!=='ADMIN'&&t.userId!==user.id)throw new ForbiddenException('Không có quyền xem');return t;}
 async handleTicket(user:User,id:number,d:TicketDecisionDto){this.require(user,'ADMIN');const t=await this.db.supportTicket.update({where:{id},data:{status:d.status,adminNote:d.note??''}});await this.log(user,'HANDLE_SUPPORT_TICKET',String(id));await this.db.notification.create({data:{userId:t.userId,title:'Cập nhật yêu cầu hỗ trợ',message:`Yêu cầu #${id}: ${d.status}. ${d.note??''}`}});return t;}
 async myRequests(user:User){this.require(user,'INVESTOR');return this.db.accessRequest.findMany({where:{investorId:user.id},select:{id:true,pitchId:true,status:true,riskLevel:true,createdAt:true,decidedAt:true},orderBy:{id:'desc'}});}
 async withdrawRequest(user:User,id:number){this.require(user,'INVESTOR');const changed=await this.db.accessRequest.updateMany({where:{id,investorId:user.id,status:'PENDING'},data:{status:'WITHDRAWN',decidedAt:new Date()}});if(!changed.count)throw new ConflictException('Chỉ được rút yêu cầu đang chờ duyệt');await this.log(user,'WITHDRAW_ACCESS_REQUEST',String(id));return {ok:true};}

 async revokeAccess(user:User,id:number){
  this.require(user,'STARTUP');
  const req=await this.db.accessRequest.findUnique({where:{id},include:{pitch:true}});
  if(!req)throw new NotFoundException('Không tìm thấy quyền truy cập');
  if(req.pitch.startupId!==user.id)throw new ForbiddenException('Không sở hữu hồ sơ');
  if(req.status!=='APPROVED')throw new ConflictException('Chỉ quyền đã cấp mới được thu hồi');
  await this.db.$transaction(async tx=>{
   const changed=await tx.accessRequest.updateMany({where:{id,status:'APPROVED'},data:{status:'REVOKED',decidedAt:new Date()}});
   if(!changed.count)throw new ConflictException('Quyền đã thay đổi');
   await tx.accessGrant.updateMany({where:{pitchId:req.pitchId,investorId:req.investorId,revoked:false},data:{revoked:true}});
   await tx.auditLog.create({data:{actorId:user.id,action:'REVOKE_ACCESS',subject:req.pitchId,detail:`investor=${req.investorId}`}});
   await tx.notification.create({data:{userId:req.investorId,title:'Quyền xem hồ sơ đã thu hồi',message:`Startup đã thu hồi quyền xem ${req.pitchId}.`}});
  });return {revoked:true,pitch_id:req.pitchId};
 }
 async reviews(user:User,pitchId:string){const p=await this.db.pitch.findUnique({where:{id:pitchId}});if(!p)throw new NotFoundException('Hồ sơ không tồn tại');if(user.role!=='ADMIN'&&p.startupId!==user.id)throw new ForbiddenException('Không có quyền xem lịch sử AI');return this.db.aiReview.findMany({where:{pitchId},orderBy:{id:'desc'},take:20});}
 async nda(user:User,pitchId:string){this.require(user,'INVESTOR');if(!user.ekycVerified)throw new ForbiddenException('Chưa xác minh danh tính');const p=await this.db.pitch.findUnique({where:{id:pitchId}});if(!p||p.status!=='PUBLISHED')throw new NotFoundException('Hồ sơ không được công khai');const grant=await this.db.accessGrant.findUnique({where:{pitchId_investorId:{pitchId,investorId:user.id}}});if(!grant||grant.revoked)throw new ForbiddenException('Startup chưa cấp quyền xem hồ sơ');const accepted=await this.db.ndaAcceptance.upsert({where:{userId_pitchId_pitchVersion:{userId:user.id,pitchId,pitchVersion:p.version}},create:{userId:user.id,pitchId,pitchVersion:p.version,textVersion:NDA_VERSION},update:{textVersion:NDA_VERSION}});await this.log(user,'ACKNOWLEDGE_DEMO_NDA',pitchId);return {accepted_at:accepted.acceptedAt,mode:'ELECTRONIC_ACKNOWLEDGMENT_ONLY',legal_signature:false};}
 async ndaStatus(user:User,pitchId:string){this.require(user,'INVESTOR');if(!user.ekycVerified)throw new ForbiddenException('Chưa xác minh danh tính');const p=await this.db.pitch.findUnique({where:{id:pitchId}});if(!p)throw new NotFoundException('Hồ sơ không tồn tại');const grant=await this.db.accessGrant.findUnique({where:{pitchId_investorId:{pitchId,investorId:user.id}}});if(!grant||grant.revoked||p.status!=='PUBLISHED')throw new ForbiddenException('Startup chưa cấp quyền xem hồ sơ');const acceptance=await this.db.ndaAcceptance.findUnique({where:{userId_pitchId_pitchVersion:{userId:user.id,pitchId,pitchVersion:p.version}}});return {accepted:acceptance?.textVersion===NDA_VERSION,pitch_version:p.version,text_version:NDA_VERSION,terms:NDA_TEXT,legal_signature:false};}
 async adminStats(user:User){this.require(user,'ADMIN');const [users,pitches,deals,tickets,payouts,requests]=await Promise.all([this.db.user.count(),this.db.pitch.count(),this.db.deal.count(),this.db.supportTicket.count({where:{status:{not:'CLOSED'}}}),this.db.payout.aggregate({_sum:{grossCents:true,feeCents:true}}),this.db.accessRequest.count({where:{status:'PENDING'}})]);return {users,pitches,deals,open_tickets:tickets,pending_requests:requests,simulated_gross_minor:Number(payouts._sum.grossCents??0n),simulated_fee_minor:Number(payouts._sum.feeCents??0n),money_mode:'SIMULATION_ONLY'};}
 async adminUsers(user:User){this.require(user,'ADMIN');const all=await this.db.user.findMany({orderBy:{id:'asc'},take:100});return all.map(publicUser);}
 async verifyInvestor(user:User,id:number,verified:boolean){this.require(user,'ADMIN');const subject=await this.db.user.findUnique({where:{id}});if(!subject||subject.role!=='INVESTOR')throw new NotFoundException('Không tìm thấy Investor');const updated=await this.db.user.update({where:{id},data:{ekycVerified:verified}});await this.log(user,'ADMIN_MARK_VERIFICATION',String(id),String(verified));await this.db.notification.create({data:{userId:id,title:'Trạng thái xác minh',message:verified?'Quản trị viên đã đánh dấu xác minh thử nghiệm. Đây không phải eKYC thật.':'Quản trị viên đã thu hồi trạng thái xác minh.'}});return publicUser(updated);}
 async ledger(user:User,dealId:string){const deal=await this.db.deal.findUnique({where:{id:dealId},include:{pitch:true}});if(!deal)throw new NotFoundException('Không tìm thấy thương vụ');if(user.role!=='ADMIN'&&deal.investorId!==user.id&&deal.pitch.startupId!==user.id)throw new ForbiddenException('Không tham gia thương vụ');const payouts=await this.db.payout.findMany({where:{milestone:{dealId}},include:{ledger:true,milestone:true},orderBy:{id:'asc'}});return payouts.map(p=>({id:p.id,milestone:p.milestone.sequence,created_at:p.createdAt,provider:p.provider,status:p.status,gross_minor:Number(p.grossCents),fee_minor:Number(p.feeCents),net_minor:Number(p.netCents),entries:p.ledger.map(l=>({account:l.account,signed_minor:Number(l.signedCents)}))}));}
 async dashboard(user:User){if(user.role==='ADMIN')return this.adminStats(user);if(user.role==='STARTUP'){const [p,requests,deals]=await Promise.all([this.db.pitch.findUnique({where:{startupId:user.id}}),this.db.accessRequest.count({where:{pitch:{startupId:user.id},status:'PENDING'}}),this.db.deal.count({where:{pitch:{startupId:user.id}}})]);return {role:user.role,pitch_count:p?1:0,pitch_status:p?.status??'NONE',ai_score:p?.aiScore??null,pending_requests:requests,deals};}const [requests,deals,saved]=await Promise.all([this.db.accessRequest.count({where:{investorId:user.id}}),this.db.deal.count({where:{investorId:user.id}}),this.db.savedPitch.count({where:{userId:user.id}})]);return {role:user.role,requests,deals,saved,ekyc_verified:user.ekycVerified};}
}

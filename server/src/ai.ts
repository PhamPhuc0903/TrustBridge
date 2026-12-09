import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { Pitch, User } from '@prisma/client';
export type AiScore = {
  pitch_id: string; status: 'APPROVED'|'REJECTED'; ai_trust_score: number;
  agent_breakdown: {feasibility_score:number; financial_score:number; risk_spam_score:number};
  public_ai_summary: string; is_spam_or_violated:boolean; model_version:string;
};
export type ConflictScore = { has_conflict:boolean; risk_level:'RED_ALERT'|'LOW'; similarity_percent:number; warning_message:string; model_version:string; };
const isScore = (n:unknown):n is number => typeof n==='number' && Number.isInteger(n) && n>=0 && n<=100;
@Injectable()
export class AiAdapter {
  get provider() {return process.env.AI_MODE === 'http' ? 'HTTP_AI' : process.env.AI_MODE==='rules' ? 'RULES' : 'MOCK';}
  private async call<T>(endpoint:string, input:unknown): Promise<T> {
    if (!process.env.AI_BASE_URL) throw new ServiceUnavailableException('Thiếu AI_BASE_URL');
    try {
      const base = process.env.AI_BASE_URL.replace(/\/$/, '');
      const res = await fetch(base + endpoint, {method:'POST', headers:{'Content-Type':'application/json',
        'Authorization':`Bearer ${process.env.AI_SERVICE_TOKEN || ''}`},
        body:JSON.stringify(input), signal:AbortSignal.timeout(5000)});
      if (!res.ok) throw new Error('AI service rejected: ' + res.status);
      return await res.json() as T;
    } catch { throw new ServiceUnavailableException('AI service đang không sẵn sàng'); }
  }
  async review(pitch:Pitch):Promise<AiScore> {
    let result:AiScore;
    if (this.provider === 'HTTP_AI') {
      // Pass only necessary private pitch fields, over a trusted local/service network.
      result = await this.call<AiScore>('/review-pitch', {pitch_id:pitch.id, industry:pitch.industry,
        brand_name:pitch.brandName, private_details:pitch.privateDetails,
        target_usd:Number(pitch.targetCents)/100, equity_percent:pitch.equityPercent});
    } else if(this.provider==='RULES') {
      const details=pitch.privateDetails.trim();
      const tags=Array.isArray(pitch.industryTags)?pitch.industryTags:[];
      const f=Math.min(100,30+(details.length>=80?25:0)+(details.length>=250?15:0)+(tags.length>0?15:0)+(/mvp|pilot|khách hàng|user|sản phẩm/i.test(details)?15:0));
      const fin=Math.min(100,30+(pitch.targetCents>=5000000n&&pitch.targetCents<=50000000n?25:0)+(pitch.equityPercent>=5&&pitch.equityPercent<=35?20:0)+(/doanh thu|revenue|mrr|chi phí|cost/i.test(details)?25:0));
      const spam=/https?:\/\//i.test(pitch.brandName)||/(.)\1{9,}/u.test(details);
      const r=spam?10:Math.min(100,45+(details.length>=80?20:0)+(pitch.brandName.trim().length>=3?15:0)+(pitch.founderName.trim().length>=3?10:0));
      result={pitch_id:pitch.id,status:spam?'REJECTED':'APPROVED',ai_trust_score:Math.round((f+fin+r)/3),agent_breakdown:{feasibility_score:f,financial_score:fin,risk_spam_score:r},public_ai_summary:'Điểm kiểm tra mức độ đầy đủ của hồ sơ theo quy tắc; dữ liệu tự khai chưa được xác minh.',is_spam_or_violated:spam,model_version:'rules-v1'};
    } else {
      const [f,fin,r] = pitch.id==='ST-8821'?[90,85,89]:pitch.id==='ST-9002'?[95,90,91]:[80,75,79];
      result={pitch_id:pitch.id, status:'APPROVED', ai_trust_score:Math.round((f+fin+r)/3),
        agent_breakdown:{feasibility_score:f,financial_score:fin,risk_spam_score:r},
        public_ai_summary:`Demo AI: hồ sơ ngành ${pitch.industry} có điểm minh họa, chưa được kiểm chứng độc lập.`,
        is_spam_or_violated:false, model_version:'mock-v1'};
    }
    const b = result?.agent_breakdown;
    if (result?.pitch_id !== pitch.id || !isScore(result.ai_trust_score) || !b ||
      !isScore(b.feasibility_score) || !isScore(b.financial_score) || !isScore(b.risk_spam_score) ||
      !['APPROVED','REJECTED'].includes(result.status) || typeof result.public_ai_summary !== 'string' ||
      typeof result.is_spam_or_violated !== 'boolean' || typeof result.model_version !== 'string')
      throw new ServiceUnavailableException('AI trả cấu trúc đánh giá không hợp lệ');
    return result;
  }
  async conflict(pitch:Pitch, investor:User):Promise<ConflictScore> {
    let result:ConflictScore;
    if (this.provider==='HTTP_AI') {
      result = await this.call<ConflictScore>('/conflict-check', {pitch_id:pitch.id,
        pitch_industry_tags:pitch.industryTags, investor_id:investor.id, investor_holdings:investor.holdings});
    } else {
      const tags = Array.isArray(pitch.industryTags)?pitch.industryTags.map(String):[];
      const owned = Array.isArray(investor.holdings)?investor.holdings as any[]:[];
      const overlap = owned.some(h=>Array.isArray(h.tags) && h.tags.some((tag:unknown)=>tags.includes(String(tag))));
      result = {has_conflict:overlap,risk_level:overlap?'RED_ALERT':'LOW',similarity_percent:overlap?(this.provider==='RULES'?Math.round(100*tags.filter(t=>owned.some(h=>Array.isArray(h.tags)&&h.tags.includes(t))).length/Math.max(1,tags.length)):92):0,
        warning_message:overlap?'Có nhãn ngành trùng trong danh mục tự khai; cần rà soát xung đột.':'Chưa phát hiện nhãn ngành trùng trong danh mục tự khai; không bảo đảm không có xung đột.',model_version:this.provider==='RULES'?'rules-v1':'mock-v1'};
    }
    if (!result || typeof result.has_conflict!=='boolean' ||
      !['RED_ALERT','LOW'].includes(result.risk_level) || !isScore(result.similarity_percent) ||
      typeof result.warning_message!=='string' || typeof result.model_version!=='string')
      throw new ServiceUnavailableException('AI trả cấu trúc kiểm tra xung đột không hợp lệ');
    return result;
  }
}

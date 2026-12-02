export type Capability='reasoning'|'documents'|'quantitative'|'multilingual';
export type Classification='Public'|'Internal'|'Confidential'|'Restricted';
export interface ModelProfile {id:string;family:string;provider:string;enabled:boolean;capabilities:Capability[];classifications:Classification[];regions:string[];evaluationScore:number;estimatedCostMicros:number;}
export interface CognitiveMission {capabilities:Capability[];classification:Classification;region:string;allowedProviders:string[];minEvaluationScore:number;budgetMicros:number;}
export function planCognitiveRoute(m:CognitiveMission,models:readonly ModelProfile[]){
 const denied={pass:false as const,reason:'NO_QUALIFIED_INDEPENDENT_PAIR'};
 if(!Number.isSafeInteger(m.budgetMicros)||m.budgetMicros<0||!Number.isFinite(m.minEvaluationScore)||m.minEvaluationScore<0||m.minEvaluationScore>100||!m.region||!m.capabilities.length)return denied;
 const eligible=models.filter(x=>x.enabled===true&&x.id&&x.family&&x.provider&&m.allowedProviders.includes(x.provider)&&x.regions.includes(m.region)&&x.classifications.includes(m.classification)&&m.capabilities.every(c=>x.capabilities.includes(c))&&Number.isFinite(x.evaluationScore)&&x.evaluationScore>=m.minEvaluationScore&&x.evaluationScore<=100&&Number.isSafeInteger(x.estimatedCostMicros)&&x.estimatedCostMicros>=0);
 const pairs=eligible.flatMap(a=>eligible.filter(b=>a.id!==b.id&&a.family!==b.family&&a.provider!==b.provider&&a.estimatedCostMicros<=m.budgetMicros-b.estimatedCostMicros).map(b=>({primary:a,reviewer:b,score:Math.min(a.evaluationScore,b.evaluationScore),costMicros:a.estimatedCostMicros+b.estimatedCostMicros})));
 pairs.sort((a,b)=>b.score-a.score||a.costMicros-b.costMicros||b.primary.evaluationScore-a.primary.evaluationScore||a.primary.id.localeCompare(b.primary.id)||a.reviewer.id.localeCompare(b.reviewer.id));
 return pairs.length?{pass:true as const,...pairs[0]}:denied;
}
// Profiles must be authenticated, evaluated server-side records. Estimates are
// not spending enforcement; provider invocation requires separate budget reservation.

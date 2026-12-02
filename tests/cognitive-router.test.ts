import {describe,it,expect} from 'vitest';
import {planCognitiveRoute,type CognitiveMission,type ModelProfile} from '../lib/cognitive-router';
const m:CognitiveMission={capabilities:['reasoning'],classification:'Confidential',region:'AE',allowedProviders:['a','b'],minEvaluationScore:90,budgetMicros:100};
const a:ModelProfile={id:'a',family:'a',provider:'a',enabled:true,capabilities:['reasoning'],classifications:['Confidential'],regions:['AE'],evaluationScore:95,estimatedCostMicros:50};
const b:ModelProfile={...a,id:'b',family:'b',provider:'b'};
describe('cognitive router',()=>{
 it('selects independent qualified pair',()=>expect(planCognitiveRoute(m,[a,b]).pass).toBe(true));
 it('rejects same family',()=>expect(planCognitiveRoute(m,[a,{...b,family:'a'}]).pass).toBe(false));
 it('rejects same provider',()=>expect(planCognitiveRoute(m,[a,{...b,provider:'a'}]).pass).toBe(false));
 it('rejects excessive cost',()=>expect(planCognitiveRoute({...m,budgetMicros:99},[a,b]).pass).toBe(false));
 it('rejects unauthorized data classification',()=>expect(planCognitiveRoute({...m,classification:'Restricted'},[a,b]).pass).toBe(false));
 it('rejects unauthorized region',()=>expect(planCognitiveRoute({...m,region:'US'},[a,b]).pass).toBe(false));
 it('rejects disabled model',()=>expect(planCognitiveRoute(m,[a,{...b,enabled:false}]).pass).toBe(false));
 it('rejects unqualified model',()=>expect(planCognitiveRoute(m,[a,{...b,evaluationScore:89}]).pass).toBe(false));
 it('rejects invalid cost',()=>expect(planCognitiveRoute(m,[a,{...b,estimatedCostMicros:-1}]).pass).toBe(false));
});

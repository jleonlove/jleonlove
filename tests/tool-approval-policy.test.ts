import {describe,it,expect} from 'vitest';
import {evaluateToolPolicy} from '../lib/tool-gateway';
describe('P0 tool approval policy',()=>{
 for(const release of [false,true]) for(const declared of [false,true]) for(const approval of [false,true]){
  it(`release=${release} declared=${declared} approvalRequired=${approval}`,()=>{
   expect(evaluateToolPolicy(release,declared,approval)).toEqual({allowed:release&&declared&&!approval,awaitingApproval:release&&declared&&approval});
  });
 }
});

import {MoldAtelier} from "../atelier.js";
import {VERSION,makeRecipe,snapshot} from "./studio-cure.mjs";
import {validatePressing,equivalent} from "./recovery.mjs";
import {freezeRecord,completeRelease} from "./release.mjs";
const ctx={molds:MoldAtelier.names,validShape:MoldAtelier.validShape,getSupply:()=>true,parseModel:()=>true};
const assert=(v,m)=>{if(!v)throw Error(m)};
const fixture={id:"P-ABC-1234",title:"Fixture",mold:"Tag",material:"Clear",version:"matter-001-dimensionless",started:1000000,released:1300000,duration:300000,fill:1,seed:42,density:.24,sparkle:.15,bubbles:.25,stir:0,pigment:"#d5d3c8",objects:[{kind:"remy",x:0,y:0,size:1,rot:0,depth:.06}],finalState:{f:1,alpha:1,mobility:0,travel:1}};
let cases=0;for(const renderer of [undefined,"press-004","press-006","press-007","press-008"]){let c={...fixture,...(renderer?{renderer}:{})};assert(validatePressing(c,ctx)===c&&equivalent(c,JSON.parse(JSON.stringify(c))),"legacy");cases++}
const c={...fixture,renderer:"press-008",version:VERSION,layers:[{end:.34,pigment:fixture.pigment,pouredAt:900000},{end:1,pigment:fixture.pigment,pouredAt:1000000}]};delete c.released;delete c.finalState;c.cureRecipe=makeRecipe(c);
assert(freezeRecord(c,snapshot(c,1000000))===null,"early gate");const frozen=freezeRecord(c,snapshot(c,1300000));assert(frozen&&frozen.demoldSnapshot.ready,"freeze");const reloaded=JSON.parse(JSON.stringify(frozen));const kept=completeRelease(reloaded,1400000);assert(equivalent(kept.finalState,frozen.demoldSnapshot),"exact frozen state");assert(completeRelease(kept,1500000)===null,"duplicate");assert(!("demoldSnapshot" in kept),"no duplicate state");assert(equivalent(validatePressing(JSON.parse(JSON.stringify(kept)),ctx),kept),"009 round trip");cases++;assert(!equivalent(kept,{...kept,title:"conflict"}),"identity conflict");
console.log({recoveryCases:cases,transactionChecks:7,sourceUnchanged:equivalent(kept.objects,c.objects),finalStateUnchanged:equivalent(kept.finalState,frozen.demoldSnapshot)});
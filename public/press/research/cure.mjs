/* Reduced-order digital epoxy research; uncalibrated. Hours, Celsius, millimeters. Recompute from immutable recipe. */
export function simulate(recipe, hours) {
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const ambient=recipe.ambient??23, depth=recipe.depthMm??18, dt=1/120, gel=.58;
 if(!Number.isFinite(hours)||hours<0||hours>336||!Number.isFinite(ambient)||ambient<10||ambient>40||!Number.isFinite(depth)||depth<2||depth>60)throw Error("Unsupported simulation range");
 if(!Array.isArray(recipe.pours)||recipe.pours.length<1||recipe.pours.length>8)throw Error("Invalid pours");
 const pours=recipe.pours.map((p,i)=>{
  if(!Number.isFinite(p.at)||p.at<0||p.at>336||!Number.isFinite(p.fraction)||p.fraction<=0|| (i&&p.at<recipe.pours[i-1].at))throw Error("Invalid pour");
  return {at:p.at,fraction:p.fraction,a:0,T:ambient,mobility:1,gelAt:null,travel:0,particles:(p.particles??[]).map(q=>{if(!Number.isFinite(q.z)||q.z<0||q.z>1||!Number.isFinite(q.radiusMm)||q.radiusMm<=0||q.radiusMm>5||!Number.isFinite(q.density)||q.density<0||q.density>20000)throw Error("Invalid particle");return {...q,escaped:false}})};
 });
 if(pours.reduce((s,p)=>s+p.fraction,0)>1.000001)throw Error("Overfilled mold");
 let time=0;
 const events=[...new Set(pours.map(p=>p.at))].filter(t=>t>0&&t<hours).sort((a,b)=>a-b);let event=0;
 while(time<hours-1e-10){
  while(event<events.length&&events[event]<=time+1e-10)event++;
  const h=Math.min(dt,hours-time,event<events.length?events[event]-time:Infinity);
  const old=pours.map(p=>({a:p.a,T:p.T}));
  for(let i=0;i<pours.length;i++){
   const p=pours[i];if(p.at>time+1e-10)continue;
   const {a,T}=old[i], tempFactor=Math.exp(3800*(1/296.15-1/(T+273.15)));
   const rate=tempFactor*(.045+.23*Math.pow(a,.8))*Math.pow(1-a,1.35)/(1+Math.exp(18*(a-.91)));
   const da=Math.min(1-a,h*rate);
   let exchange=0;for(const j of [i-1,i+1])if(pours[j]&&pours[j].at<=time+1e-10)exchange+=.12*(old[j].T-T);
   const thickness=Math.max(2,depth*p.fraction),cooling=1.6/(1+thickness/10);
   p.a=a+da;p.T=clamp(T+42*da+h*(cooling*(ambient-T)+exchange),ambient-5,100);
   if(p.gelAt===null&&p.a>=gel)p.gelAt=time+h*(gel-a)/da;
   const mid=(a+p.a)/2, m=Math.pow(Math.max(0,1-mid/gel),2.5);
   p.mobility=Math.pow(Math.max(0,1-p.a/gel),2.5);p.travel+=h*m;
   for(const q of p.particles){
    if(q.escaped||q.anchored||a>=gel)continue;
    const radius=q.radiusMm/1000, viscosity=.85*Math.exp(-.022*(T-23))/Math.max(m,1e-8);
    const velocity=2*(1150-q.density)*9.81*radius*radius/(9*viscosity);
    const displacement=clamp(velocity*3600*h/(thickness/1000),-.25,.25);
    q.z=clamp(q.z+displacement,0,1);
    if(q.kind==="bubble"&&q.z>=1&&!pours.slice(i+1).some(next=>next.at<=time+1e-10))q.escaped=true;
   }
  }
  time+=h;
 }
 const layers=pours.filter(p=>p.at<=hours).map(p=>({...p,viscosity:p.a>=gel?null:.85*Math.exp(-.022*(p.T-23))/Math.max(p.mobility,1e-8),rigidity:Math.pow(clamp((p.a-gel)/(.96-gel),0,1),1.7),shrinkageProxy:.025*p.a,phase:p.a<.28?"liquid":p.a<gel?"viscous":p.a<.86?"gelled":p.a<.96?"hardening":"cured"}));
 return {version:"matter-cure-009-research",hours,layers,demoldReady:layers.length===pours.length&&layers.every(p=>p.a>=.86&&p.T<=ambient+4)};
}
export const specimen = {
  "ambient": 23,
  "depthMm": 18,
  "pours": [
    {
      "at": 0,
      "fraction": 0.5,
      "particles": [
        {
          "kind": "bubble",
          "z": 0.1,
          "radiusMm": 0.04,
          "density": 1
        },
        {
          "kind": "inclusion",
          "z": 0.8,
          "radiusMm": 0.03,
          "density": 1800
        }
      ]
    },
    {
      "at": 8,
      "fraction": 0.5,
      "particles": [
        {
          "kind": "bubble",
          "z": 0.2,
          "radiusMm": 0.04,
          "density": 1
        }
      ]
    }
  ]
};

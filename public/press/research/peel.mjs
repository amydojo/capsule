// Radial contact coordinates; bounded scalar elastic model, not calibrated PBD/XPBD.
export class Peel {
 constructor(points,profile=1){this.points=points.map(p=>p.slice());this.n=points.length;this.profile=profile;this.gap=new Float64Array(this.n);this.detached=new Uint8Array(this.n);this.active=-1;this.origin=0;this.pull=0;this.ready=false;this.done=false;this.coverage=0;this.weight=points.map((p,i)=>{const q=points[(i+1)%this.n];return Math.hypot(p[0]-q[0],p[1]-q[1])});}
 nearest(x,y){let best=-1,d=.58;for(let i=0;i<this.n;i++){const p=this.points[i],v=Math.hypot(x-1.08*p[0],y-1.08*p[1]);if(v<d){d=v;best=i}}return best}
 begin(x,y){if(this.done)return false;const i=this.nearest(x,y);if(i<0)return false;this.active=i;const p=this.points[i],r=Math.hypot(...p);this.origin=(x*p[0]+y*p[1])/r;this.pull=0;return true}
 move(x,y){if(this.active<0||this.done)return;const p=this.points[this.active],r=Math.hypot(...p);this.pull=Math.max(0,Math.min(.8,(x*p[0]+y*p[1])/r-this.origin));}
 end(){this.active=-1;this.pull=0}
 step(){const n=this.n,a=this.active,u=this.pull,threshold=.15*this.profile;
 for(let i=0;i<n;i++){const d=a<0?n:Math.min(Math.abs(i-a),n-Math.abs(i-a)),w=Math.exp(-.5*(d/(n*.15))**2),load=a<0?0:u*w;const target=this.done?0:Math.max(this.detached[i]?.12:0,load/(1+.28*this.profile));this.gap[i]+=(target-this.gap[i])*.34;if(!this.done&&a>=0&&load>threshold&&this.gap[i]>threshold)this.detached[i]=1;if(!this.done&&a>=0&&d<n*.08&&u<.035&&this.gap[i]<.14)this.detached[i]=0;}
 const total=this.weight.reduce((s,w)=>s+w,0);this.coverage=this.weight.reduce((s,w,i)=>s+w*this.detached[i],0)/total;
 this.ready=!this.done&&a>=0&&u>.36*this.profile&&this.coverage>=.82;return this.ready}
 finish(){this.done=true;this.ready=false;this.end()}
 offset(i,row){const taper=[.08,.14,.68,.84,.95,1,1,.96,.87,.05][row]??0;return this.gap[i]*taper}
}

function atelier(){
 const names=["Tag","Card","Orb","Droplet","Heart","Pebble","Petal","Shield","Capsule","Custom"],steps=16,profiles={Thin:.68,Classic:1,Chunky:1.42};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function validShape(s){return Array.isArray(s)&&s.length===steps&&s.every(x=>typeof x==="number"&&Number.isFinite(x)&&x>=.35&&x<=1.05)}
 function radii(name){if(name==="Heart")return [.90,.99,1.04,.85,.48,.85,1.04,.99,.90,.78,.65,.72,1.02,.72,.65,.78];return Array.from({length:steps},(_,i)=>{let a=i*Math.PI*2/steps,s=Math.sin(a),c=Math.cos(a);switch(name){case "Pebble":return .79+.10*Math.cos(a+.7)+.10*Math.sin(2*a+.45)+.06*Math.cos(3*a);case "Petal":return .76+.15*Math.cos(5*a+.5);case "Shield":return .84+.11*Math.sin(a)+.08*Math.cos(3*a+.2);case "Capsule":return .85/Math.sqrt(c*c/.62+s*s/1.27);default:return .82+.07*Math.cos(3*a+.3)}}).map(x=>clamp(x,.35,1.05))}
 function contour(name,custom){let r=name==="Custom"&&validShape(custom)?custom:radii(name),p=[];for(let i=0;i<128;i++){let k=i/8,j=Math.floor(k),t=k-j,u=t*t*(3-2*t),a=-i*Math.PI*2/128,rad=r[(steps-j)%steps]*(1-u)+r[(steps-j-1+steps)%steps]*u;p.push([rad*Math.cos(a),rad*Math.sin(a)])}return p}
 function signedDistance(p,x,y){let inside=false,d=Infinity;for(let i=0,j=p.length-1;i<p.length;j=i++){let [ax,ay]=p[j],[bx,by]=p[i],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);d=Math.min(d,Math.hypot(x-ax-t*dx,y-ay-t*dy));if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside}return inside?d:-d}
 function fit(p,x,y,r,z,h,tag=false){const gap=.032;let s=1;const clearance=(x,y)=>Math.min(signedDistance(p,x,y),tag?Math.hypot(x,y-.805)-.072:Infinity)-gap;
  const center=clearance(0,0);if(center<=0)return {x:0,y:0,z:0,scale:.01};r=Math.max(r,1e-8);h=Math.max(h,1e-8);
  s=Math.min(1,center/r,.151/h);let need=r*s;let xx=x,yy=y;if(clearance(xx,yy)<need){let found=false;for(let i=1;i<=48;i++){let t=1-i/48,tx=x*t,ty=y*t;if(clearance(tx,ty)>=need-1e-8){xx=tx;yy=ty;found=true;break}}if(!found){xx=0;yy=0}}
  return {x:xx,y:yy,z:clamp(z,-.16+h*s,.16-h*s),scale:s}
 }
 return {names,steps,profiles,validShape,radii,contour,signedDistance,fit};
}
export const MoldAtelier=atelier();

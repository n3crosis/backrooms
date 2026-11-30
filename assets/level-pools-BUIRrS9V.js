import{C as b,j as pe,d as de,p as uo,o as ge,r as J,q as It,t as me,z as it,A as Rt,x as ve,w as xe}from"./models-YXegPw2w.js";import{i as Me}from"./world-layout-DUmhuJ48.js";import{b as C,k as to,a as xo,V as Zo,Z as Yo,S as ye,U as we,_ as Se,$ as Pe,P as Ko,v as no,c as Eo,a0 as At,z as _t,E as Ft,a1 as be,a2 as Ce,M as Dt,B as Nt,F as U,a3 as ho,a4 as Ao,Y as Ot,x as Wt,X as Ee,Q as kt,m as Le,I as ze,p as Te,W as Ut,H as Ie,a5 as Re,O as Ae,a6 as _e,a7 as at}from"./three-BYXXdaid.js";import"./index-DqRiVjv5.js";const y=b,B=-.06,Fe=.6,To=-.6,De=.42,P=y-1,x=b/2,$=y*y,Ne=512,po=4,d={column:.9,radius:2.8,riser:.2,slab:.32,turn:Math.PI*1.5,hole:3.3,rise:3.5,block:4},D={column:1.3,radius:1.85,tube:.5,pitch:1.08,reach:2.45},No=30,Oe=[[3,3],[11,3],[19,3],[3,11],[11,11],[19,11],[3,19],[11,19],[19,19]],co=[3,7,2,12],fo=[7,3,12,2],ct=[co,fo,[19,3],[11,11],[19,11],[3,19],[11,19],[19,19]];function N(o,t,e=0){let n=Math.imul(o,668265261)^Math.imul(t,374761393)^Math.imul(e,2654435761);return n=Math.imul(n^n>>>15,2246822507),n=Math.imul(n^n>>>13,3266489909),((n^n>>>16)>>>0)/4294967296}function m(o,t){return t*y+o}function z(o,t,e,n={}){return{from:o,to:t,top:e,arch:!1,floor:0,ledge:0,...n}}const Gt=[z(1,3,3.3,{arch:!0}),z(5,8,3.8,{arch:!0}),z(10,13,3.8,{arch:!0}),z(15,18,3.8,{arch:!0}),z(20,22,3.3,{arch:!0})],We=[z(1,3,3.4),z(5,8,3.4),z(10,13,3.4),z(15,18,3.4),z(20,22,3.4)];function ft(o,t){if(o<.16)return{type:"arcade",openings:Gt};if(o<.25)return{type:"colonnade",openings:We};if(o<.4)return{type:"twin",openings:[z(5,8,3.8,{arch:!0}),z(15,18,3.8,{arch:!0})]};if(o<.53)return{type:"portal",openings:[z(10,13,3.8,{arch:!0})]};if(o<.61)return{type:"gate",openings:[z(8,15,4.4)]};if(o<.76){let e=11;return t<.3?e=4:t>.7&&(e=18),{type:"door",openings:[z(e,e+1,2.6)]}}return t<.6?{type:"canal",openings:[z(9,14,4,{arch:!0,floor:To,ledge:1})]}:{type:"canal",openings:[z(10,13,3.4,{arch:!0,floor:To})]}}function yo(o,t,e){if(e==="z"&&o===0&&t===-1)return{type:"arcade",openings:Gt};if(e==="x"&&t===0&&(o===0||o===-1))return ft(.3,0);const n=e==="x"?11:29;return ft(N(o,t,n),N(o,t,n+1))}function ke(o,t){return o.floor>=0?o.floor:t<o.from+o.ledge||t>o.to-o.ledge?0:o.floor}const _o=[{name:"north",edge:(o,t)=>yo(o,t-1,"z"),cell:(o,t)=>[o,t]},{name:"south",edge:(o,t)=>yo(o,t,"z"),cell:(o,t)=>[o,P-t]},{name:"west",edge:(o,t)=>yo(o-1,t,"x"),cell:(o,t)=>[t,o]},{name:"east",edge:(o,t)=>yo(o,t,"x"),cell:(o,t)=>[P-t,o]}];function R(o,t,e,n,s,r){for(let l=e;l<=s;l++)for(let i=t;i<=n;i++)r(m(i,l),i,l)}function q(o,t,e,n,s,r){R(o,t,e,n,s,(l,i,a)=>{const u=Math.min(i-t,n-i,a-e,s-a);o.floor[l]=Math.min(o.floor[l],-r[Math.min(u,r.length-1)])})}function Oo(o,t,e,n,s){R(o,t,e,n,s,r=>{o.solid[r]=1})}function so(o,t,e,n,s){R(o,t,e,n,s,r=>{o.floor[r]=0})}function Ue(o,t,e){for(const[s,r,l,i]of[[t,0,.25,12.5],[t,-6.25,1,.25],[t,6.25,1,.25]])o.lines.push(e?{x:s,z:r,sx:l,sz:i,y:-.9}:{x:r,z:s,sx:i,sz:l,y:-.9})}function ro(o,t){for(const[e,n]of t)o.columns.push({x:e,z:n,radius:De})}function Wo(o,t){for(const[e,n,s]of t)o.drums.push({x:e,z:n,radius:s})}function Ge(o,t,e,n){const s=o.floor[m(t+x,e+x)],r=Math.ceil((o.height-.8-s)/d.riser);o.stair={x:t,z:e,start:n*Math.PI/2,steps:r,base:s,angle:d.turn/(r+1),powered:!1},o.drums.push({x:t,z:e,radius:d.column,top:o.height+d.rise})}function ut(o,t,e,n){o.coil={x:t,z:e,start:n*Math.PI/2},o.drums.push({x:t,z:e,radius:D.column,tall:!0})}function He(o){const t=[];for(const e of o)for(const n of o)t.push([e,n]);return t}const Be={arrival:{height:6,canal:6,light:1.25,lights:ct,build(o){q(o,5,2,18,9,[.2,.4,.6,.8]),Wo(o,[[-5,-4.6,1.7],[5,-4.6,1.7]])}},grand:{height:7,canal:3,light:1.6,shaft:{from:8,to:15,rise:7},lights:[co,fo,[19,3],[19,11],[3,19],[11,19],[19,19],[10,10,4,4,2.6]],build(o,t){q(o,4,4,19,19,[.2,.4,.6,.8,1,1.1]),ro(o,[[-10,-10],[10,-10],[-10,10],[10,10]]),t<.4&&ro(o,[[-5,-5],[5,-5],[-5,5],[5,5]]),t>.25&&ut(o,0,0,Math.floor(t*40)%4)}},lanes:{height:4.6,canal:2,light:.85,lights:ct,build(o,t){for(const e of[3,10,17])t<.5?q(o,e,3,e+3,20,[.5,.9]):q(o,3,e,20,e+3,[.5,.9]),Ue(o,e+2-x,t<.5)}},flooded:{height:3.3,canal:11,light:.42,lights:[[3,3],[19,3],[11,11],[3,19],[19,19]],build(o){R(o,1,1,22,22,t=>{o.floor[t]=-.3}),ro(o,He([-10,-6,-2,2,6,10]))}},island:{height:5.6,canal:7,light:1.1,shaft:{from:8,to:15,rise:6},lights:[co,fo,[19,3],[19,11],[3,19],[11,19],[19,19],[8,8,2,2,2.4],[14,8,2,2,2.4],[8,14,2,2,2.4],[14,14,2,2,2.4]],build(o){q(o,2,2,21,21,[.4,.8]),so(o,8,8,15,15),so(o,11,2,12,7),so(o,11,16,12,21),so(o,2,11,7,12),so(o,16,11,21,12),Oo(o,11,11,12,12)}},cross:{height:4.2,canal:11,light:.75,build(o,t){if(R(o,10,1,13,22,e=>{o.floor[e]=To}),R(o,1,10,22,13,e=>{o.floor[e]=To}),q(o,7,7,16,16,[.6,.9,1.1]),t<.5)for(const[e,n]of[[4,4],[17,4],[4,17],[17,17]])Oo(o,e,n,e+2,n+2);else ro(o,[[-7,-7],[7,-7],[-7,7],[7,7]])}},piers:{height:3.4,canal:9,light:.45,lights:[[11,11],[11,1],[11,21],[1,11],[21,11]],build(o,t){if(t<.5)Wo(o,[[-5.5,-5.5,2.7],[5.5,-5.5,2.7],[-5.5,5.5,2.7],[5.5,5.5,2.7]]);else for(const[e,n]of[[4,4],[15,4],[4,15],[15,15]])Oo(o,e,n,e+4,n+4);q(o,10,10,13,13,[.4,.8])}},plunge:{height:5,canal:7,light:1,lights:[co,fo,[19,3],[19,11],[3,19],[11,19],[19,19]],build(o,t){q(o,8,8,15,15,[.3,.6,.9]),ro(o,[[-6,-6],[0,-6],[6,-6],[-6,0],[6,0],[-6,6],[0,6],[6,6]]),t<.6&&ut(o,0,0,Math.floor(t*40)%4)}},spiral:{height:4.4,canal:5,light:1,lights:[co,fo,[19,3],[3,19],[19,19],[19,11],[11,19]],build(o,t){R(o,1,1,22,22,e=>{o.floor[e]=-.25}),Ge(o,0,0,Math.floor(t*4))}},bends:{height:4.4,canal:3,light:.7,lights:[[11,11],[1,11],[21,11],[11,1],[11,21],[1,1,3,3],[20,20,3,3]],build(o){R(o,1,1,22,22,t=>{o.floor[t]=-.35}),Wo(o,[[-5,-5,4.2],[5,5,4.2],[7,-7,2.4],[-7,7,2.4]])}}},$o=[["grand",15],["lanes",13],["flooded",11],["island",11],["cross",10],["piers",10],["plunge",10],["bends",13],["spiral",9]],qe=$o.reduce((o,[,t])=>o+t,0);function je(o,t){if(o===0&&t===0)return"arrival";let e=N(o,t,101)*qe;for(const[n,s]of $o)if(e-=s,e<0)return n;return $o[0][0]}function $e(o,t){R(o,0,0,P,P,(e,n,s)=>{(n===0||s===0||n===P||s===P)&&(o.solid[e]=1)});for(const e of _o){const n=e.edge(o.cx,o.cz);for(const s of n.openings)Ve(o,e,s,t)}}function Ve(o,t,e,n){for(let s=e.from;s<=e.to;s++){const[r,l]=t.cell(s,0),i=m(r,l);o.solid[i]=0,o.floor[i]=ke(e,s),o.ceil[i]=e.top,o.arched[i]=e.arch?1:0;for(let a=1;a<=2;a++){const[u,c]=t.cell(s,a);o.solid[m(u,c)]=0,o.clear[m(u,c)]=1}}e.arch&&o.arches.push({side:t.name,from:e.from,to:e.to,top:e.top}),e.floor<0&&Xe(o,t,e,n)}function Xe(o,t,e,n){for(let s=1;s<=n;s++)for(let r=e.from+e.ledge;r<=e.to-e.ledge;r++){const[l,i]=t.cell(r,s),a=m(l,i);o.solid[a]=0,o.clear[a]=1,o.floor[a]=Math.min(o.floor[a],e.floor)}}function Ze(o,t){for(let e=t.x-t.sx/2+.01;e<t.x+t.sx/2;e+=.5)for(let n=t.z-t.sz/2+.01;n<t.z+t.sz/2;n+=.5)if(o.floor[m(Math.floor(e+x),Math.floor(n+x))]!==t.y)return!1;return!0}function Ye(o,t){const e=t.x+x,n=t.z+x;for(const[s,r]of[[e-1,n-1],[e,n-1],[e-1,n],[e,n]]){const l=m(s,r);if(o.solid[l]||o.clear[l])return!1}return!0}function Ke(o,t,e){t.forEach(([n,s,r=2,l=2,i=1],a)=>{let u=!0;if(R(o,n,s,n+r-1,s+l-1,g=>{o.solid[g]&&(u=!1)}),!u)return;const c=Xt(o.cx,o.cz,a);let f=0;R(o,n,s,n+r-1,s+l-1,g=>{o.ceil[g]+=Fe,o.skylight[g]=c?1:0,f=Math.max(f,o.ceil[g])});const h={x:n+r/2-x,z:s+l/2-x,y:f-.02,sx:r,sz:l,group:a,powered:c};o.wells.push(h);const p=Math.max(1,Math.round(Math.max(r,l)/3.5));for(let g=0;g<p;g++){const M=(g+.5)/p-.5;o.fixtures.push({x:h.x+(r>l?M*r:0),z:h.z+(l>r?M*l:0),y:h.y,light:e*i*(p>1?.62:1),group:a,powered:c})}})}function Qe(o,t){const e=o.stair,n=e.x+x,s=e.z+x;R(o,n-d.block,s-d.block,n+d.block-1,s+d.block-1,l=>{o.hole[l]=1}),e.powered=Xt(o.cx,o.cz,No);const r=o.height+d.rise-.02;o.wells.push({x:e.x,z:e.z,y:r,sx:d.hole*2,sz:d.hole*2,group:No,powered:e.powered}),o.fixtures.push({x:e.x,z:e.z,y:r,light:t*2.6,group:No,powered:e.powered})}function Je(o,t,e){const n=o.stair,s=t-n.x,r=e-n.z,l=s*s+r*r;if(l>d.radius**2||l<(d.column-.1)**2)return null;const i=((Math.atan2(r,s)-n.start)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);return i>=d.turn?null:n.base+(Math.min(n.steps-1,Math.floor(i/n.angle))+1)*d.riser}function on(o,t){const e=d.radius+.8;for(let s=2;s<=o.steps;s++){const r=o.start+(s+.5)*o.angle;t.push({x:o.x+Math.cos(r)*e,z:o.z+Math.sin(r)*e,sx:.95,sz:.95})}const n=o.start+d.turn+.2;for(const s of[1.3,2,2.7])t.push({x:o.x+Math.cos(n)*s,z:o.z+Math.sin(n)*s,sx:.7,sz:.7})}function ht(o,t){return o.openings.some(e=>t?e.from<=po:e.to>=P-po)}function tn(o){const t=Object.fromEntries(_o.map(e=>[e.name,e.edge(o.cx,o.cz)]));for(const[e,n]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const s=e<0?t.west:t.east,r=n<0?t.north:t.south;ht(s,n<0)||ht(r,e<0)||en(o,e,n)&&o.fillets.push({sx:e,sz:n,radius:po})}}function Ht(o,t){const e=[];for(let n=1;n<=po;n++)for(let s=1;s<=po;s++)e.push([o<0?s:P-s,t<0?n:P-n]);return e}function en(o,t,e){return Ht(t,e).every(([n,s])=>!o.solid[m(n,s)])}function Bt(o,t,e,n){n.x=t,n.z=e;for(const r of o.drums){const l=Math.hypot(t-r.x,e-r.z);if(l>=r.radius+.25)continue;const i=(r.radius+.25)/Math.max(l,.001);return n.x=r.x+(l<.001?r.radius+.25:(t-r.x)*i),n.z=r.z+(e-r.z)*i,n}const s=x-1;for(const r of o.fillets){const l=r.sx*(s-r.radius),i=r.sz*(s-r.radius),a=Math.hypot(t-l,e-i);if((t-l)*r.sx<=0||(e-i)*r.sz<=0||a<=r.radius-.25)continue;const u=(r.radius-.25)/a;return n.x=l+(t-l)*u,n.z=i+(e-i)*u,n}return n}function nn(o){for(const t of o.fillets)for(const[e,n]of Ht(t.sx,t.sz))o.clear[m(e,n)]=1;R(o,1,1,P-1,P-1,(t,e,n)=>{const s=e+.5-x,r=n+.5-x;o.drums.some(l=>Math.hypot(s-l.x,r-l.z)<l.radius+.9)&&(o.clear[t]=1);for(const[l,i]of[[o.stair,d.radius+1.6],[o.coil,D.reach+3]])l&&Math.hypot(s-l.x,r-l.z)<i&&(o.clear[t]=1)})}function pt(o,t,e,n){const s=Math.ceil(e*2/.7),r=e*2/s;for(let l=0;l<s;l++){const i=-e+(l+.5)*r,a=Math.sqrt(e*e-i*i);n.push({x:o,z:t+i,sx:a*2,sz:r})}}function sn(o,t,e){const n=x-1,s=Math.ceil(o.radius/.5),r=o.radius/s;for(let l=0;l<s;l++){const i=(l+.5)*r,a=o.radius-Math.sqrt(o.radius**2-(o.radius-i)**2)-e;a<.05||t.push({x:o.sx*(n-a/2),z:o.sz*(n-i),sx:a,sz:r})}}function qt(o,t=0){const e=[];for(const n of o.drums)pt(n.x,n.z,n.radius-t,e);for(const n of o.fillets)sn(n,e,t);return t===0&&o.stair&&on(o.stair,e),t===0&&o.coil&&pt(o.coil.x,o.coil.z,D.reach,e),e}function rn(o,t){R(o,t.from,t.from,t.to,t.to,e=>{o.ceil[e]+=t.rise})}function ln(o,t){const e=je(o,t),n=Be[e],s={cx:o,cz:t,archetype:e,height:n.height,solid:new Uint8Array($),clear:new Uint8Array($),arched:new Uint8Array($),floor:new Float64Array($),ceil:new Float64Array($).fill(n.height),skylight:new Uint8Array($),hole:new Uint8Array($),stair:null,coil:null,columns:[],drums:[],fillets:[],wells:[],fixtures:[],arches:[],lines:[],slide:null};return n.build(s,N(o,t,211)),$e(s,n.canal),tn(s),nn(s),s.columns=s.columns.filter(r=>Ye(s,r)),s.lines=s.lines.filter(r=>Ze(s,r)),n.shaft&&rn(s,n.shaft),Ke(s,n.lights??Oe,n.light),s.stair&&Qe(s,n.light),s.slide=xn(s),s.slide&&Mn(s,s.slide),s.power=s.wells.length>0?s.wells.filter(r=>r.powered).length/s.wells.length:0,s}const wo=new Map;let lo=null;function Mo(o,t){if(lo&&lo.cx===o&&lo.cz===t)return lo;const e=`${o},${t}`;let n=wo.get(e);return n||(wo.size>=Ne&&wo.clear(),n=ln(o,t),wo.set(e,n)),lo=n,n}function W(o,t,e){return t>=0&&e>=0&&t<y&&e<y&&o.solid[m(t,e)]===0}function Qo(o,t,e){return W(o,t,e)&&o.floor[m(t,e)]<B}function an(o,t){return Mo(Math.floor((o+x)/b),Math.floor((t+x)/b)).power}function jt(o,t){const e=Math.floor((o+x)/b),n=Math.floor((t+x)/b),s=Mo(e,n),r=Math.min(P,Math.max(0,Math.floor(o-e*b+x))),l=Math.min(P,Math.max(0,Math.floor(t-n*b+x))),i=m(r,l);if(s.solid[i])return 0;if(s.stair){const a=Je(s,o-e*b,t-n*b);if(a!==null)return a}return s.floor[i]}function go(o){const t=[],e=new Uint8Array($);for(let n=0;n<y;n++)for(let s=0;s<y;s++){const r=o(s,n);if(e[m(s,n)]||r===null)continue;let l=1;for(;s+l<y&&dt(o,e,s+l,n,1,r);)l++;let i=1;for(;n+i<y&&dt(o,e,s,n+i,l,r);)i++;cn(e,s,n,l,i),t.push({i:s,j:n,w:l,h:i,key:r})}return t}function cn(o,t,e,n,s){for(let r=0;r<s;r++)for(let l=0;l<n;l++)o[m(t+l,e+r)]=1}function dt(o,t,e,n,s,r){for(let l=0;l<s;l++)if(t[m(e+l,n)]||o(e+l,n)!==r)return!1;return!0}function $t(o){return go((t,e)=>o.solid[m(t,e)]?1:null).map(t=>({x:t.i+t.w/2-x,z:t.j+t.h/2-x,sx:t.w,sz:t.h}))}function fn(o){return[...$t(o),...qt(o)]}function un(o){return[...$t(o),...qt(o,.35)]}const Jo=[[1,0],[-1,0],[0,1],[0,-1]];function ot(o,t,e,n){return o.columns.some(s=>Math.hypot(s.x-t,s.z-e)<n)}function hn(o){const t=[];for(let e=1;e<P;e++)for(let n=1;n<P;n++)for(const[s,r]of Jo){const l=pn(o,n,e,s,r);l&&t.push(l)}return t}function pn(o,t,e,n,s){if(W(o,t+n,e+s))return null;const r=o.floor[m(t,e)];for(let a=0;a<=2;a++){const u=t-n*a,c=e-s*a;if(u<1||c<1||u>=P||c>=P||!W(o,u,c))return null;const f=m(u,c);if(o.clear[f]||o.floor[f]<-.35||Math.abs(o.floor[f]-r)>.35)return null}const l=t+.5-x+n*.5,i=e+.5-x+s*.5;return ot(o,l-n*1.5,i-s*1.5,2.2)?null:{x:l,z:i,nx:-n,nz:-s,floor:r}}function Io(o,t,e){return t>=1&&e>=1&&t<P&&e<P&&W(o,t,e)&&o.floor[m(t,e)]===0&&!o.clear[m(t,e)]}function Vt(o,t,e){return o.some(n=>Math.hypot(n.x-t.x,n.z-t.z)<e)}function dn(o){const t=[];for(let e=1;e<P;e++)for(let n=1;n<P;n++)if(!(!Io(o,n,e)||N(o.cx*y+n,o.cz*y+e,503)>.08))for(const[s,r]of Jo){const l=-o.floor[m(n+s,e+r)];if(!W(o,n+s,e+r)||l<.45)continue;const i={x:n+.5-x+s*.5,z:e+.5-x+r*.5,dx:s,dz:r,depth:l};!Vt(t,i,7)&&!ot(o,i.x,i.z,1.2)&&t.push(i)}return t}function gn(o,t){const e=[];for(let n=1;n<P;n++)for(let s=1;s<P;s++)if(Io(o,s,n))for(const[r,l]of Jo){const i=N(o.cx*y+s+r*7,o.cz*y+n+l*13,601);if(i>.014||W(o,s+r,n+l)||!Io(o,s-r,n-l))continue;const a={x:s+.5-x+r*.5,z:n+.5-x+l*.5,nx:-r,nz:-l,text:mn(i/.014,t)};Vt(e,a,6)||e.push(a)}return e}function mn(o,t){const e=Math.ceil(t*2/3);return o<.8?Math.floor(o/.8*e):e+Math.floor((o-.8)/.2*(t-e))}const X=.7;function vn(o,t,e){for(let n=-1;n<=2;n++){const[s,r]=t.cell(e+n,0);if(!o.solid[m(s,r)])return null}for(let n=1;n<=8;n++){const s=[t.cell(e,n),t.cell(e+1,n)];if(s.every(([r,l])=>Qo(o,r,l)))return n>=3?{side:t.name,t:e,run:n}:null;if(!s.every(([r,l])=>Io(o,r,l)))return null}return null}function xn(o){if(o.height<4.4||N(o.cx,o.cz,701)>.5)return null;const t=[];for(const n of _o)for(let s=3;s<=y-5;s++){const r=vn(o,n,s);if(!r)continue;const l=n.cell(s+1,r.run/2);ot(o,l[0]-x,l[1]-x,r.run/2+1.5)||t.push(r)}return t.length===0?null:{...t[Math.floor(N(o.cx,o.cz,709)*t.length)],top:Math.min(o.height-1.5,3.7)}}function Mn(o,t){const e=_o.find(n=>n.name===t.side);for(let n=1;n<=t.run;n++)for(let s=-1;s<=2;s++){const[r,l]=e.cell(t.t+s,n);o.clear[m(r,l)]=1}}function yn(o){return o.slide}function Xt(o,t,e){return Math.abs(o)<=1&&Math.abs(t)<=1?!0:!(N(o,t,307)<.11)&&N(o*31+e,t*17-e,401)>.04}const S={poolTime:{value:0},poolWaterLevel:{value:B},poolPlayer:{value:new C},poolUnease:{value:0},poolReflection:{value:null},poolReflectionMatrix:{value:new to},poolReflectionOn:{value:0},poolShade:{value:new Yo(0,0,1,0)},poolShadeHeading:{value:new Zo(1,0)},poolDetail:{value:1},poolSunMap:{value:null},poolSunMatrix:{value:new to},poolSunTexel:{value:1/2048},poolSunOn:{value:0},poolSunDirection:{value:new C(.527,.766,.369).normalize()},poolSunColor:{value:new xo(3.7,3.25,2.25)}},Zt=`
    uniform float poolTime;
    uniform float poolWaterLevel;
    uniform vec3 poolPlayer;
    uniform float poolUnease;
    uniform sampler2D poolReflection;
    uniform mat4 poolReflectionMatrix;
    uniform float poolReflectionOn;
    uniform vec4 poolShade;
    uniform vec2 poolShadeHeading;
    uniform float poolDetail;
    uniform sampler2D poolSunMap;
    uniform mat4 poolSunMatrix;
    uniform float poolSunTexel;
    uniform float poolSunOn;
    uniform vec3 poolSunDirection;
    uniform vec3 poolSunColor;
`,tt=`
    float poolSunTap(vec3 coord, vec2 offset) {
        return step(coord.z, texture2D(poolSunMap, coord.xy + offset * poolSunTexel).r);
    }

    float poolSunlight(vec3 world, vec3 facing) {
        if (poolSunOn < 0.5) return 0.0;
        float angle = dot(facing, poolSunDirection);
        float reach = 1.0 - smoothstep(20.0, 28.0, distance(world.xz, poolPlayer.xy));
        if (angle <= 0.0 || reach <= 0.0) return 0.0;
        vec4 projected = poolSunMatrix * vec4(world + facing * 0.02, 1.0);
        vec3 coord = projected.xyz / projected.w;
        // The depth image holds only surfaces turned away from the sun, never the
        // sunlit surface itself, so the comparison can lean towards shadow: no
        // sliver of light where a wall meets the ceiling that shades it.
        coord.z += 0.00025;
        float lit = poolSunTap(coord, vec2(0.0)) * 0.36
            + poolSunTap(coord, vec2(0.7, 0.3)) * 0.16
            + poolSunTap(coord, vec2(-0.3, 0.7)) * 0.16
            + poolSunTap(coord, vec2(-0.7, -0.3)) * 0.16
            + poolSunTap(coord, vec2(0.3, -0.7)) * 0.16;
        return lit * angle * reach;
    }
`,Yt=`
    vec2 poolRipple(vec2 p, float t) {
        vec2 q = p + 0.35 * vec2(sin(p.y * 0.61 + t * 0.21), cos(p.x * 0.53 - t * 0.17));
        float restless = 1.0 + poolUnease * 2.2;
        vec2 slope = vec2(0.0);
        slope += vec2(0.80, 0.60) * cos(dot(q, vec2(0.80, 0.60)) * 2.3 + t * 0.95) * 0.034;
        slope += vec2(-0.50, 0.87) * cos(dot(q, vec2(-0.50, 0.87)) * 3.7 - t * 1.25) * 0.027;
        slope += vec2(0.26, -0.97) * cos(dot(q, vec2(0.26, -0.97)) * 6.1 + t * 1.70) * 0.020;
        slope += vec2(-0.94, -0.34) * cos(dot(q, vec2(-0.94, -0.34)) * 9.7 - t * 2.20) * 0.013;
        slope += vec2(0.64, -0.77) * cos(dot(q, vec2(0.64, -0.77)) * 15.1 + t * 2.90) * 0.008;
        slope *= restless;
        vec2 away = p - poolPlayer.xy;
        float ring = length(away);
        slope += (away / max(ring, 0.05)) * sin(ring * 6.5 - t * 6.0) * exp(-ring * 0.5) * poolPlayer.z * 0.16;
        // Whatever moves under the surface lifts it as it passes.
        vec2 over = p - poolShade.xy;
        float span = length(over);
        slope += (over / max(span, 0.05)) * sin(span * 4.2 - t * 2.6) * exp(-span * 0.65) * poolShade.w * 0.09;
        return slope;
    }
`,wn=`
    vec2 poolCellPoint(vec2 cell) {
        vec2 hashed = vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)));
        return fract(sin(hashed) * 43758.5453);
    }

    // Distance to the nearest cell edge of the drifting net.
    float poolCellEdge(vec2 p, float t) {
        p += 0.21 * vec2(sin(p.y * 1.7 + t * 0.9), cos(p.x * 1.9 - t * 0.8));
        vec2 cell = floor(p);
        vec2 local = fract(p);
        float nearest = 8.0;
        float second = 8.0;
        for (int j = -1; j <= 1; j++) {
            for (int i = -1; i <= 1; i++) {
                vec2 offset = vec2(float(i), float(j));
                vec2 seed = poolCellPoint(cell + offset);
                vec2 point = offset + 0.5 + 0.4 * sin(t * (0.5 + seed.yx * 0.5) + seed * 6.2831853) - local;
                float distanceSquared = dot(point, point);
                if (distanceSquared < nearest) {
                    second = nearest;
                    nearest = distanceSquared;
                } else if (distanceSquared < second) {
                    second = distanceSquared;
                }
            }
        }
        return sqrt(second) - sqrt(nearest);
    }

    // On a pool floor: a thin bright filament inside a soft glow.
    float poolCausticNet(vec2 p, float t) {
        float line = 1.0 - smoothstep(0.0, 0.3, poolCellEdge(p, t));
        return line * line * 0.42 + pow(line, 7.0) * 1.25;
    }

    // Thrown back onto walls and ceilings the same net arrives blurred.
    float poolCausticSoft(vec2 p, float t) {
        float line = 1.0 - smoothstep(0.0, 0.62, poolCellEdge(p, t));
        return line * line;
    }

    float poolCaustic(vec2 p, float t) {
        float fine = poolCausticNet(p * 3.1, t);
        if (poolDetail < 0.5) return fine * 1.7;
        float broad = poolCausticNet(p * 1.55 + vec2(4.2, -1.7), t * 0.8 + 2.0);
        // The light gathers and thins out in slow patches across the pool.
        float gather = sin(p.x * 0.9 + sin(p.y * 0.7 + t * 0.2) * 1.4 + t * 0.15) * sin(p.y * 1.1 - t * 0.12);
        return (fine + broad * 0.6 + fine * broad * 1.2) * (1.0 + 0.4 * gather);
    }
`,Sn=`
    attribute float poolAqua;
    attribute float poolFill;
    attribute float poolPlain;
    varying float vPoolAqua;
    varying float vPoolFill;
    varying float vPoolPlain;
    varying vec3 vPoolWorld;
    varying vec3 vPoolNormal;
`,Pn=`
    ${Zt}
    uniform vec3 entityWorldPos;
    uniform float entityVisible;
    uniform float darknessRadius;
    uniform float darknessIntensity;
    varying float vPoolAqua;
    varying float vPoolFill;
    varying float vPoolPlain;
    varying vec3 vPoolWorld;
    varying vec3 vPoolNormal;
    // Ceilings are smooth olive plaster, not tile.
    const vec3 poolPlaster = vec3(0.68, 0.67, 0.44);
    vec2 poolUv;
    vec2 poolSurface;
    float poolDepth;
    float poolLight;
    float poolSun;
    ${Yt}
    ${wn}
    ${tt}
`,bn=`
    poolDepth = poolWaterLevel - vPoolWorld.y;
    poolSurface = vPoolWorld.xz;
    poolLight = 0.0;
    vec2 poolBend = vec2(0.0);
    if (poolDepth > 0.0) {
        vec3 poolRay = vPoolWorld - cameraPosition;
        float poolEntry = (poolWaterLevel - cameraPosition.y) / min(poolRay.y, -0.0001);
        poolSurface = cameraPosition.xz + poolRay.xz * clamp(poolEntry, 0.0, 1.0);
        poolBend = poolRipple(poolSurface, poolTime) * (0.45 + poolDepth * 2.1);
    }
    vec3 poolFacing = abs(vPoolNormal);
    if (poolFacing.y > 0.5) poolUv = vMapUv + poolBend;
    else poolUv = vMapUv + vec2(poolFacing.x > 0.5 ? poolBend.y : poolBend.x, (poolBend.x + poolBend.y) * 0.5);
`,Cn=`
    // Direct sun through the skylights, on top of the soft light baked into the halls.
    poolSun = poolSunlight(vPoolWorld, normalize(vPoolNormal));
    reflectedLight.directDiffuse += diffuseColor.rgb * poolSunColor * poolSun * RECIPROCAL_PI;
    poolLight = vFixtureIrradiance + vPoolFill + poolSun * 2.5;
    // Light scattered around the room reaches surfaces that face away from the skylights.
    reflectedLight.indirectDiffuse += diffuseColor.rgb * fixtureLightColor * vPoolFill * RECIPROCAL_PI;
    if (poolDepth > 0.0) {
        float poolFloorFacing = 0.35 + 0.65 * smoothstep(0.2, 0.8, vPoolNormal.y);
        float poolFocus = 0.45 + 0.55 * smoothstep(0.0, 0.6, poolDepth);
        float poolWeb = poolCaustic(poolSurface + poolBend, poolTime) * poolFloorFacing * poolFocus;
        reflectedLight.indirectDiffuse += diffuseColor.rgb * fixtureLightColor * poolLight * poolWeb * 0.1 * (1.0 - poolUnease * 0.6);
    } else if (poolDetail > 0.5 && vPoolAqua > 0.004) {
        // Light thrown back off the water crawls over nearby walls and ceilings.
        vec2 poolThrow = abs(vPoolNormal.y) > 0.5 ? vPoolWorld.xz : vec2(vPoolWorld.x + vPoolWorld.z, vPoolWorld.y * 1.3);
        float poolWeb = poolCausticSoft(poolThrow * 0.85, poolTime * 0.7 + 7.0);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * fixtureLightColor * poolLight * poolWeb * vPoolAqua * 0.07;
    }
`,En=`
    float poolFacingView = saturate(dot(normal, normalize(vViewPosition)));
    float poolGloss = 1.0 - roughnessFactor;
    // Glazed ceramic picks up the lit room at grazing angles.
    outgoingLight += fixtureLightColor * poolLight * RECIPROCAL_PI * pow(1.0 - poolFacingView, 3.0) * poolGloss * 0.3;
    if (poolReflectionOn > 0.5 && vPoolNormal.y > 0.9 && poolDepth < 0.0 && vPoolWorld.y < 0.3) {
        // The deck is wet: it mirrors the hall, broken up by the grout.
        vec4 poolMirror = poolReflectionMatrix * vec4(vPoolWorld, 1.0);
        vec2 poolMirrorUv = poolMirror.xy / poolMirror.w + (normal.xy - nonPerturbedNormal.xy) * 0.05;
        float poolFresnel = 0.035 + 0.965 * pow(1.0 - poolFacingView, 5.0);
        outgoingLight = mix(outgoingLight, texture2D(poolReflection, poolMirrorUv).rgb, poolFresnel * poolGloss * 0.8);
    }
    if (poolDepth > 0.0) {
        // Water takes the red out of the light, on the way down and on the way back to the eye.
        vec3 poolToEye = cameraPosition - vPoolWorld;
        float poolSlant = max(poolToEye.y / length(poolToEye), 0.07);
        float poolPath = min(poolDepth / poolSlant, 16.0) + poolDepth;
        vec3 poolAbsorb = vec3(0.62, 0.06, 0.1) * (1.0 + poolUnease * 1.6);
        vec3 poolClear = exp(-poolAbsorb * poolPath);
        vec3 poolBody = vec3(0.04, 0.5, 0.43) * mix(1.0, 0.35, poolUnease) * fixtureLightColor * poolLight * RECIPROCAL_PI;
        outgoingLight = outgoingLight * poolClear + poolBody * (1.0 - exp(-0.16 * poolPath));
        // Something long passes between the light and the tiles.
        vec2 poolShadeOffset = vPoolWorld.xz - poolShade.xy;
        float poolShadeAlong = dot(poolShadeOffset, poolShadeHeading);
        float poolShadeAcross = dot(poolShadeOffset, vec2(-poolShadeHeading.y, poolShadeHeading.x));
        float poolShadow = smoothstep(poolShade.z, poolShade.z * 0.2, length(vec2(poolShadeAlong * 0.42, poolShadeAcross)));
        outgoingLight *= 1.0 - poolShadow * poolShade.w;
    }
`,Ln=`
    #ifdef USE_FOG
        float poolFogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        float poolFogLight = mix(0.07, 1.0, saturate(poolLight * 0.45));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * poolFogLight, poolFogFactor);
    #endif
`,zn=`
    if (entityVisible > 0.5) {
        float poolEntityDistance = distance(vPoolWorld, entityWorldPos);
        gl_FragColor.rgb *= mix(1.0 - darknessIntensity, 1.0, smoothstep(0.0, darknessRadius, poolEntityDistance));
    }
`;function Kt(){return{entityWorldPos:{value:new C},entityVisible:{value:0},darknessRadius:{value:5},darknessIntensity:{value:0}}}function A(o,t,e){return o.replace(`#include <${t}>`,`#include <${t}>
${e}`)}const Tn={map_fragment:"diffuseColor.rgb = mix(diffuseColor.rgb, poolPlaster, vPoolPlain);",normal_fragment_maps:"normal = normalize(mix(normal, nonPerturbedNormal, vPoolPlain));",roughnessmap_fragment:"roughnessFactor = mix(roughnessFactor, 0.96, vPoolPlain);"};function In(o,t){const e=Pe[t].replaceAll(/v(?:Map|NormalMap|RoughnessMap)Uv/g,"poolUv");return o.replace(`#include <${t}>`,`${e}
${Tn[t]??""}`)}function gt(o){return o.userData.darknessUniforms=Kt(),o.onBeforeCompile=t=>{Object.assign(t.uniforms,S,o.userData.darknessUniforms);let e=A(t.vertexShader,"common",Sn);e=A(e,"beginnormal_vertex","vPoolNormal = objectNormal;"),e=A(e,"begin_vertex",`
            vPoolWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
            vPoolAqua = poolAqua;
            vPoolFill = poolFill;
            vPoolPlain = poolPlain;
        `),t.vertexShader=e;let n=A(t.fragmentShader,"common",Pn);n=A(n,"clipping_planes_fragment",bn);for(const s of["map_fragment","normal_fragment_begin","normal_fragment_maps","roughnessmap_fragment"])n=In(n,s);n=A(n,"lights_fragment_end",Cn),n=n.replace("#include <opaque_fragment>",`${En}
#include <opaque_fragment>`),n=n.replace("#include <fog_fragment>",Ln),n=A(n,"dithering_fragment",zn),t.fragmentShader=n},o.customProgramCacheKey=()=>"pool-tile-v3",o}const Rn=["poolPlayer","poolSunMap","poolSunMatrix","poolSunTexel","poolSunOn","poolSunDirection","poolSunColor"];function ko(o){return o.onBeforeCompile=t=>{for(const s of Rn)t.uniforms[s]=S[s];let e=A(t.vertexShader,"common",`varying vec3 vPoolWorld;
varying vec3 vPoolNormal;`);e=A(e,"beginnormal_vertex","vPoolNormal = normalize(mat3(modelMatrix) * objectNormal);"),t.vertexShader=A(e,"begin_vertex","vPoolWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;");const n=A(t.fragmentShader,"common",`
            uniform vec3 poolPlayer;
            uniform sampler2D poolSunMap;
            uniform mat4 poolSunMatrix;
            uniform float poolSunTexel;
            uniform float poolSunOn;
            uniform vec3 poolSunDirection;
            uniform vec3 poolSunColor;
            varying vec3 vPoolWorld;
            varying vec3 vPoolNormal;
            ${tt}
        `);t.fragmentShader=A(n,"lights_fragment_end","reflectedLight.directDiffuse += diffuseColor.rgb * poolSunColor * poolSunlight(vPoolWorld, normalize(vPoolNormal)) * RECIPROCAL_PI;")},o.customProgramCacheKey=()=>"pool-sun-v1",o}const An=`
    attribute float poolLight;
    varying vec3 vPoolWorld;
    varying float vPoolLight;
    #include <fog_pars_vertex>

    void main() {
        vec4 poolWorld = modelMatrix * vec4(position, 1.0);
        vPoolWorld = poolWorld.xyz;
        vPoolLight = poolLight;
        vec4 mvPosition = viewMatrix * poolWorld;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
    }
`,_n=`
    ${Zt}
    uniform vec3 poolSky;
    uniform vec3 entityWorldPos;
    uniform float entityVisible;
    uniform float darknessRadius;
    uniform float darknessIntensity;
    varying vec3 vPoolWorld;
    varying float vPoolLight;
    #include <common>
    #include <fog_pars_fragment>
    ${Yt}
    ${tt}

    void main() {
        vec3 toEye = cameraPosition - vPoolWorld;
        float range = length(toEye);
        vec3 view = toEye / range;
        vec2 slope = poolRipple(vPoolWorld.xz, poolTime) / (1.0 + range * 0.05);
        vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
        float facing = max(dot(normal, view), 0.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - facing, 5.0);

        vec3 mirrored = poolSky * (0.04 + vPoolLight * 0.16);
        if (poolReflectionOn > 0.5) {
            vec4 mirror = poolReflectionMatrix * vec4(vPoolWorld, 1.0);
            mirrored = texture2D(poolReflection, mirror.xy / mirror.w + slope * 0.55).rgb;
        }
        mirrored *= mix(1.0, 0.5, poolUnease);

        // A faint milky body keeps the surface readable where it reflects nothing.
        vec3 body = vec3(0.4, 0.8, 0.62) * vPoolLight * 0.006;
        float alpha = min(fresnel + 0.03, 1.0);
        gl_FragColor = vec4(mirrored * fresnel + body, alpha);

        // Where the sun reaches the surface, the ripples flash it back.
        float sun = poolSunlight(vPoolWorld, vec3(0.0, 1.0, 0.0));
        float glint = pow(max(dot(normal, normalize(poolSunDirection + view)), 0.0), 900.0) * sun;
        gl_FragColor.rgb += poolSunColor * glint * 6.0;

        if (entityVisible > 0.5) {
            gl_FragColor.rgb *= mix(1.0 - darknessIntensity, 1.0, smoothstep(0.0, darknessRadius, distance(vPoolWorld, entityWorldPos)));
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #ifdef USE_FOG
            float fogFactor = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
            float fogLight = mix(0.07, 1.0, saturate((vPoolLight + sun * 2.5) * 0.45));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * fogLight * gl_FragColor.a, fogFactor);
        #endif
    }
`;function Fn(){const o=Kt(),t=new ye({uniforms:{...we.clone(Se.fog),...S,...o,poolSky:{value:new xo(15986642)}},vertexShader:An,fragmentShader:_n,transparent:!0,premultipliedAlpha:!0,depthWrite:!1,fog:!0});return t.userData.darknessUniforms=o,t}const G=8,Qt=["NO DIVING","NO RUNNING","SHALLOW END","DEEP END","DEPTH 0.8 m","DEPTH 1.1 m","NO LIFEGUARD ON DUTY","SHOWER BEFORE ENTERING","POOL 37","CHANGING ROOMS","TOWELS","CAPACITY 1","DEPTH ∞","← EXIT →","PLEASE REMAIN CALM","YOU ARE NOT SWIMMING ALONE"],oo=2,Jt=8,w=1024,V=w/G,Lo=6,Dn=5;let oe=null,mt=null;const te=[];function Nn(o){let t=o>>>0;return()=>(t=t*1664525+1013904223>>>0,t/4294967296)}function zo(){const o=document.createElement("canvas");return o.width=w,o.height=w,o}function Uo(o,t){const e=new _t(o);return e.wrapS=e.wrapT=be,e.colorSpace=t?Ft:Ce,e.anisotropy=8,e}function On(o,t){const e=o%V,n=t%V,s=Math.min(e,V-1-e,n,V-1-n)-Lo/2;if(s<=0)return 0;const r=Math.min(1,s/Dn);return r*r*(3-2*r)}function Wn(){const o=Nn(37),t=zo(),e=t.getContext("2d");e.fillStyle="#5b5846",e.fillRect(0,0,w,w);for(let f=0;f<G;f++)for(let h=0;h<G;h++){const p=Math.round((o()-.5)*8),g=Math.round(o()*4);e.fillStyle=`rgb(${238+p}, ${232+p-g}, ${202+p-g*2})`;const M=Lo/2;e.beginPath(),e.roundRect(h*V+M,f*V+M,V-Lo,V-Lo,3),e.fill()}for(let f=0;f<5200;f++)e.fillStyle=`rgba(96, 90, 62, ${.05+o()*.16})`,e.fillRect(o()*w,o()*w,1+o()*1.4,1+o()*1.4);const n=new Float32Array(w*w);for(let f=0;f<w;f++)for(let h=0;h<w;h++)n[f*w+h]=On(h,f);const s=(f,h)=>n[(h+w)%w*w+(f+w)%w],r=zo(),l=r.getContext("2d"),i=l.createImageData(w,w),a=zo(),u=a.getContext("2d"),c=u.createImageData(w,w);for(let f=0;f<w;f++)for(let h=0;h<w;h++){const p=(f*w+h)*4,g=(s(h+1,f)-s(h-1,f))*2.2,M=(s(h,f+1)-s(h,f-1))*2.2,E=Math.hypot(g,M,1);i.data[p]=(-g/E*.5+.5)*255,i.data[p+1]=(M/E*.5+.5)*255,i.data[p+2]=(1/E*.5+.5)*255,i.data[p+3]=255;const T=.92-n[f*w+h]*.5;c.data[p]=255,c.data[p+1]=T*255,c.data[p+2]=0,c.data[p+3]=255}return l.putImageData(i,0,0),u.putImageData(c,0,0),{map:Uo(t,!0),normalMap:Uo(r,!1),roughnessMap:Uo(a,!1)}}function kn(){const o=zo(),t=o.getContext("2d"),e=w/oo,n=w/Jt;t.textAlign="center",t.textBaseline="middle",Qt.forEach((r,l)=>{const i=l%oo*e,a=Math.floor(l/oo)*n;t.fillStyle="#f4f0dc",t.fillRect(i,a,e,n),t.strokeStyle="#27493f",t.lineWidth=5,t.strokeRect(i+9,a+9,e-18,n-18),t.fillStyle="#27493f";let u=54;do u-=2,t.font=`bold ${u}px "Helvetica Neue", Helvetica, Arial, sans-serif`;while(t.measureText(r).width>e-56);t.fillText(r,i+e/2,a+n/2+3)});const s=new _t(o);return s.colorSpace=Ft,s.anisotropy=8,s}function Un(){const t={...Wn(),metalness:0,normalScale:new Zo(.7,.7),roughness:1},e=gt(new no({...t,color:16777215})),n=gt(new no({...t,color:1919550,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2})),s=Fn(),r=new Eo({color:16777215,fog:!1}),l=ko(new no({color:15328982,metalness:.35,roughness:.26})),i=ko(new no({map:kn(),roughness:.3})),a=ko(new no({color:15088164,roughness:.24})),u=new Eo({color:132101,side:At,fog:!1}),c=new Eo({visible:!1});return te.push(e,n,s),{tile:e,line:n,water:s,panel:r,steel:l,sign:i,slide:a,hollow:u,roof:c}}function Gn(){return{panel:new Ko(1,1).rotateX(Math.PI/2)}}async function Hn(){const o=await pe("/models/corded_public_phone_-_low_poly.glb");if(!o)return null;const t=o.clone();return t.scale.setScalar(.05),t.traverse(e=>{e.isMesh&&(e.castShadow=!0,e.receiveShadow=!0,e.material.map&&(e.material.metalness=0,e.material.roughness=.5,e.material.emissive=new xo(2236962),e.material.needsUpdate=!0))}),t}function Bn(){return mt??=Hn().then(o=>{oe={materials:Un(),geometry:Gn(),models:{phone:o}}}),mt}function ee(){return oe}function qn(){return te}const vt={range:15,intensity:11.5,drop:1.2,upward:.12},jn=.85,$n=.42,Vn=.08,Xn={x:0,y:1,z:0},Ro=-1.5,mo=16,v=b/2,vo=7,L=y+vo*2,Zn=20,xt=16,Mt=18,ne=[[1,0],[-1,0],[0,1],[0,-1]],yt=new to,Yn=new C,Kn=new C,Qn=new kt,Jn={x:0,z:0},os=new xo(1.95,1.82,1.5),ts=new xo(.05,.05,.04),se={north:{point:(o,t,e)=>[o,t,-v+e],inward:[0,0,1],along:[1,0,0]},south:{point:(o,t,e)=>[o,t,v-e],inward:[0,0,-1],along:[1,0,0]},west:{point:(o,t,e)=>[-v+e,t,o],inward:[1,0,0],along:[0,0,1]},east:{point:(o,t,e)=>[v-e,t,o],inward:[-1,0,0],along:[0,0,1]}};function es(o,t){const e=new Float32Array(L*L).fill(1e6);for(let s=0;s<L;s++)for(let r=0;r<L;r++){const l=r-vo,i=s-vo,a=Mo(o+Math.floor(l/y),t+Math.floor(i/y));Qo(a,(l%y+y)%y,(i%y+y)%y)&&(e[s*L+r]=0)}const n=(s,r,l,i,a,u)=>{const c=r+i,f=l+a;c<0||f<0||c>=L||f>=L||(e[s]=Math.min(e[s],e[f*L+c]+u))};for(let s=0;s<L;s++)for(let r=0;r<L;r++){const l=s*L+r;n(l,r,s,-1,0,1),n(l,r,s,0,-1,1),n(l,r,s,-1,-1,1.414),n(l,r,s,1,-1,1.414)}for(let s=L-1;s>=0;s--)for(let r=L-1;r>=0;r--){const l=s*L+r;n(l,r,s,1,0,1),n(l,r,s,0,1,1),n(l,r,s,1,1,1.414),n(l,r,s,-1,1,1.414)}return e}function ns(o,t,e){let n=1e6;for(const[s,r]of[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){const l=Math.min(L-1,Math.max(0,Math.floor(t+s+v)+vo)),i=Math.min(L-1,Math.max(0,Math.floor(e+r+v)+vo));n=Math.min(n,o[i*L+l])}return n}class ss{constructor(t,e,n){this.plan=t,this.originX=t.cx*b,this.originZ=t.cz*b,this.field=e,this.lighting=n,this.positions=[],this.normals=[],this.uvs=[],this.aqua=[],this.fill=[],this.plain=[],this.irradiance=[],this.indices=[],this.sample={x:0,y:0,z:0},this.normal={x:0,y:0,z:0},this.lit={x:0,z:0}}get count(){return this.positions.length/3}aquaAt(t,e,n,s){if(e<B)return 1;if(s>.5)return 0;const r=Math.max(0,1-ns(this.field,t,n)/7);return r*Math.sqrt(r)*(1-.55*Math.min(1,e/8))}vertex(t,e,n,s,r,l,i,a,u){this.plain.push(u),this.positions.push(t,e,n),this.normals.push(s,r,l),this.uvs.push(i,a),this.aqua.push(this.aquaAt(t,e,n,r));const c=r===0?this.lit:Bt(this.plan,t,n,this.lit);r===0&&(c.x=t,c.z=n);const f=this.originX+c.x,h=this.originZ+c.z;this.sample.x=f,this.sample.y=e,this.sample.z=h,this.normal.x=s,this.normal.y=r,this.normal.z=l,this.irradiance.push(it(this.sample,this.normal,this.lighting)),this.fill.push(this.fillAt(f,e,h,s,r,l))}fillAt(t,e,n,s,r,l){if(r<-.5)return this.floorLight(t,n)*jn;const i=Rt(t+s*.02,e+r*.02,n+l*.02,this.lighting)*Vn;return r>.5?i:i+this.floorLight(t+s*1.2,n+l*1.2)*$n*(1-.4*Math.min(1,Math.max(0,e)/8))}floorLight(t,e){return this.sample.x=t,this.sample.y=.02,this.sample.z=e,it(this.sample,Xn,this.lighting)}patch(t,e,n,s,r,l=0){const i=this.count;for(const u of e)for(const c of t){const[f,h,p]=n(c,u),[g,M,E]=typeof s=="function"?s(c,u):s,[T,K]=r(c,u);this.vertex(f,h,p,g,M,E,T,K,l)}const a=this.windsAgainstNormal(i,t.length);for(let u=0;u<e.length-1;u++)for(let c=0;c<t.length-1;c++){const f=i+u*t.length+c,h=f+1,p=f+t.length,g=p+1;a?this.indices.push(f,p,h,h,p,g):this.indices.push(f,h,p,h,g,p)}}windsAgainstNormal(t,e){const n=this.positions,s=t*3,r=(t+1)*3,l=(t+e)*3,i=n[r]-n[s],a=n[r+1]-n[s+1],u=n[r+2]-n[s+2],c=n[l]-n[s],f=n[l+1]-n[s+1],h=n[l+2]-n[s+2],p=this.normals;return(a*h-u*f)*p[s]+(u*c-i*h)*p[s+1]+(i*f-a*c)*p[s+2]<0}toGeometry(){const t=new Nt;return t.setAttribute("position",new U(this.positions,3)),t.setAttribute("normal",new U(this.normals,3)),t.setAttribute("uv",new U(this.uvs,2)),t.setAttribute("poolAqua",new U(this.aqua,1)),t.setAttribute("poolFill",new U(this.fill,1)),t.setAttribute("poolPlain",new U(this.plain,1)),t.setAttribute("fixtureIrradiance",new U(this.irradiance,1)),t.setIndex(this.indices),t}}function _(o,t){const e=[];for(let n=o;n<=t;n++)e.push(n);return e}function Fo(o,t){const e=[o];for(let n=Math.floor(o)+1;n<t;n++)e.push(n);return e.push(t),e}function rs(o,t){const e=go((r,l)=>W(t,r,l)?t.floor[m(r,l)]:null);for(const r of e)o.patch(_(r.i-v,r.i+r.w-v),_(r.j-v,r.j+r.h-v),(l,i)=>[l,r.key,i],[0,1,0],(l,i)=>[l,i]);const n=(r,l)=>W(t,r,l)&&!t.arched[m(r,l)]&&!t.skylight[m(r,l)]&&!t.hole[m(r,l)],s=go((r,l)=>n(r,l)?t.ceil[m(r,l)]:null);for(const r of s)o.patch(_(r.i-v,r.i+r.w-v),_(r.j-v,r.j+r.h-v),(l,i)=>[l,r.key,i],[0,-1,0],(l,i)=>[l,i],1)}function ls(o,t,e,n,s){const r=t+n,l=e+s;if(r<0||l<0||r>=y||l>=y)return[];const i=m(t,e),a=o.floor[i],u=o.ceil[i],c=m(r,l);if(o.solid[c])return[[a,u]];const f=[];return o.floor[c]>a&&f.push([a,Math.min(o.floor[c],u)]),o.ceil[c]<u&&f.push([Math.max(o.ceil[c],a),u]),f}function is(o,t,e,n){return e===0?{line:t+Math.max(0,n),along:o}:{line:o+Math.max(0,e),along:t}}function as(o,t){for(let e=0;e<y;e++)for(let n=0;n<y;n++)W(o,n,e)&&t(n,e)}function cs(o){const t=[];return ne.forEach(([e,n],s)=>{as(o,(r,l)=>{const{line:i,along:a}=is(r,l,e,n);for(const[u,c]of ls(o,r,l,e,n))t.push({direction:s,line:i,along:a,bottom:u,top:c})})}),t.sort((e,n)=>e.direction-n.direction||e.line-n.line||e.bottom-n.bottom||e.top-n.top||e.along-n.along)}function fs(o,t){const e=cs(t);let n=0;for(;n<e.length;){const s=e[n];let r=n;for(;r+1<e.length&&us(e[r],e[r+1]);)r++;const[l,i]=ne[s.direction],a=s.line-v,u=_(s.along-v,e[r].along+1-v),c=l===0?(h,p)=>[h,p,a]:(h,p)=>[a,p,h],f=s.bottom>=t.height&&s.top-s.bottom<=.75?1:0;o.patch(u,Fo(s.bottom,s.top),c,[-l,0,-i],(h,p)=>[h,p],f),n=r+1}}function us(o,t){return t.direction===o.direction&&t.line===o.line&&t.bottom===o.bottom&&t.top===o.top&&t.along===o.along+1}function re(o,t,e,n){let s=0;for(let r=Math.floor(e-n+v);r<=Math.floor(e+n+v);r++)for(let l=Math.floor(t-n+v);l<=Math.floor(t+n+v);l++)W(o,l,r)&&(s=Math.min(s,o.floor[m(l,r)]));return s}function hs(o,t){for(const e of[...t.columns,...t.drums]){const n=Math.max(Zn,Math.round(e.radius*14)),s=_(0,n).map(i=>i/n*Math.PI*2),r=Math.round(Math.PI*2*e.radius*G)/G,l=e.top??(e.tall?t.ceil[m(Math.floor(e.x+v),Math.floor(e.z+v))]:t.height+.02);o.patch(s,Fo(re(t,e.x,e.z,e.radius),l),(i,a)=>[e.x+Math.cos(i)*e.radius,a,e.z+Math.sin(i)*e.radius],i=>[Math.cos(i),0,Math.sin(i)],(i,a)=>[i/(Math.PI*2)*r,a])}}function ps(o,t){const e=v-1,n=_(0,Mt).map(s=>s/Mt*Math.PI/2);for(const s of t.fillets){const r=s.sx*(e-s.radius),l=s.sz*(e-s.radius),i=re(t,s.sx*(e-1),s.sz*(e-1),s.radius);o.patch(n,Fo(i,t.height+.02),(a,u)=>[r+s.sx*Math.cos(a)*s.radius,u,l+s.sz*Math.sin(a)*s.radius],a=>[-s.sx*Math.cos(a),0,-s.sz*Math.sin(a)],(a,u)=>[a*s.radius,u])}}const H=[];for(let o=-4;o<d.block;o++)H.push([o,-4]);for(let o=-4;o<d.block;o++)H.push([d.block,o]);for(let o=d.block;o>-4;o--)H.push([o,d.block]);for(let o=d.block;o>-4;o--)H.push([-4,o]);H.push(H[0]);function ds(o,t){const e=(r,l,i)=>[t.x+Math.cos(r)*l,i,t.z+Math.sin(r)*l],n=(r,l)=>[t.x+Math.cos(r)*l,t.z+Math.sin(r)*l],s=[d.column,(d.column+d.radius)/2,d.radius];for(let r=0;r<t.steps;r++){const l=t.start+r*t.angle,i=l+t.angle*(r===t.steps-1?2:1),a=t.base+(r+1)*d.riser,u=[l,(l+i)/2,i],c=[a-d.slab,a];o.patch(u,s,(f,h)=>e(f,h,a),[0,1,0],n),o.patch(u,s,(f,h)=>e(f,h,a-d.slab),[0,-1,0],n,1),o.patch(s,c,(f,h)=>e(l,f,h),[Math.sin(l),0,-Math.cos(l)],(f,h)=>[f,h]),o.patch(s,c,(f,h)=>e(i,f,h),[-Math.sin(i),0,Math.cos(i)],(f,h)=>[f,h]),o.patch(u,c,(f,h)=>e(f,d.radius,h),f=>[Math.cos(f),0,Math.sin(f)],(f,h)=>[f*d.radius,h])}}function gs(o,t,e){const n=_(0,36).map(s=>s/36*Math.PI*2);o.patch(_(0,H.length-1),[0,1],(s,r)=>{const[l,i]=H[s],a=r?d.hole/Math.hypot(l,i):1;return[e.x+l*a,t.height,e.z+i*a]},[0,-1,0],(s,r)=>{const[l,i]=H[s],a=r?d.hole/Math.hypot(l,i):1;return[e.x+l*a,e.z+i*a]},1),o.patch(n,Fo(t.height,t.height+d.rise),(s,r)=>[e.x+Math.cos(s)*d.hole,r,e.z+Math.sin(s)*d.hole],s=>[-Math.cos(s),0,-Math.sin(s)],(s,r)=>[s*d.hole,r])}function ms(o,t){const e=d.radius-.06,n=i=>t.base+((i-t.start)/t.angle+1)*d.riser+.95,s=t.start+d.turn,r=t.base+t.steps*d.riser+.95,l=[];for(let i=2;i<=t.steps+1;i+=.5){const a=t.start+i*t.angle,u=Math.min(n(a),r);l.push(new C(t.x+Math.cos(a)*e,u,t.z+Math.sin(a)*e)),i%1===0&&o.push(new Ot(.012,.012,.95,6).translate(l.at(-1).x,u-.475,l.at(-1).z))}l.push(new C(t.x+Math.cos(s)*d.column,r,t.z+Math.sin(s)*d.column)),o.push(new ho(new Ao(l,!1,"centripetal",.2),l.length*4,.02,6))}function vs(o,t,e){t.stair&&(ds(o,t.stair),gs(o,t,t.stair),ms(e,t.stair))}function xs(o){const t=o.coil;if(!t)return null;const e=Math.min(o.height-1,4.5),n=Math.max(1,Math.floor((e-.7)/D.pitch)),s=n*24,r=[];for(let c=0;c<=s;c++){const f=t.start+c/24*Math.PI*2,h=D.radius-Math.max(0,1-c/6)*(D.radius-D.column+.3);r.push(new C(t.x+Math.cos(f)*h,e-c/24*D.pitch,t.z+Math.sin(f)*h))}const l=r.at(-1),i=t.start+n*Math.PI*2,a=B+D.tube-.04;for(const[c,f]of[[.9,.45],[1.8,.85],[2.6,1]])r.push(new C(l.x-Math.sin(i)*c,l.y+(a-l.y)*f,l.z+Math.cos(i)*c));const u=new Ao(r,!1,"centripetal");return{shell:new ho(u,s*2+24,D.tube,14),lining:new ho(u,s*2+24,D.tube-.035,14),mouth:r.at(-1)}}function Ms(o,t){for(const e of t.arches){const n=se[e.side],s=(e.to+1-e.from)/2,r=e.from+s-v,l=e.top-s,i=_(0,xt).map(c=>c/xt*Math.PI),a=c=>r-Math.cos(c)*s,u=c=>l+Math.sin(c)*s;o.patch(i,[0,1],(c,f)=>n.point(a(c),f?e.top:u(c),1),n.inward,(c,f)=>[a(c),f?e.top:u(c)]),o.patch(i,[0,1],(c,f)=>n.point(a(c),u(c),f),c=>[n.along[0]*Math.cos(c),-Math.sin(c),n.along[2]*Math.cos(c)],(c,f)=>[c*s,f])}}function ys(o,t,e,n,s,r){const l=go((h,p)=>Qo(t,h,p)?1:null);if(l.length===0)return;const i=[],a=[],u=[];for(const h of l){const p=i.length/3,g=h.w+1;for(let M=0;M<=h.h;M++)for(let E=0;E<=h.w;E++){const T=h.i+E-v,K=h.j+M-v;i.push(T,B,K);const eo=Bt(t,T,K,Jn);a.push(Rt(e*b+eo.x,B+.05,n*b+eo.z,s))}for(let M=0;M<h.h;M++)for(let E=0;E<h.w;E++){const T=p+M*g+E;u.push(T,T+g,T+1,T+1,T+g,T+g+1)}}const c=new Nt;c.setAttribute("position",new U(i,3)),c.setAttribute("poolLight",new U(a,1)),c.setIndex(u);const f=new Dt(c,r);f.userData.ownsGeometry=!0,It(o,f)}function ws(o,t,e){const n=r=>t.solid[r]||t.arched[r]||t.hole[r]&&!t.stair.powered,s=go((r,l)=>n(m(r,l))?1:null).map(r=>new Ko(r.w,r.h).rotateX(Math.PI/2).translate(r.i+r.w/2-v,mo,r.j+r.h/2-v));J(o,s,e)}function Ss(o,t,e,n,s,r){if(e.wells.length===0)return;const l=new ze(r.geometry.panel,r.materials.panel,e.wells.length);l.matrixAutoUpdate=!1,l.frustumCulled=!1,e.wells.forEach((i,a)=>{yt.compose(Kn.set(i.x,i.y,i.z),Qn,Yn.set(i.sx,1,i.sz)),l.setMatrixAt(a,yt),l.setColorAt(a,i.powered?os:ts)}),l.instanceMatrix.needsUpdate=!0,o.add(l);for(const i of e.fixtures)t.lightPanels.push(le(n,s,i))}function le(o,t,e){const n=me(o*b+e.x,e.y,t*b+e.z,e.powered);return n.userData.intensity=e.light,n}function Ps(o,t,e,n){for(const s of fn(t))o.walls.push(uo(e,n,s.x,(mo+Ro)/2,s.z,s.sx,mo-Ro,s.sz));for(const s of t.columns){const r=s.radius*1.75;o.walls.push(uo(e,n,s.x,1.5,s.z,r,3,r))}}function bs(o,t,e){o.rotation.z=-Math.PI/2,t>.5?o.rotation.y=0:t<-.5?o.rotation.y=Math.PI:o.rotation.y=e>.5?-Math.PI/2:Math.PI/2}const Cs=[[-.42,0],[-.42,.35],[-.42,.62],[-.347,.797],[-.17,.87],[.007,.797],[.08,.62],[.08,.2]];function Es(o){const t=[];for(const e of dn(o)){const n=(r,l,i)=>new C(e.x-e.dz*r+e.dx*i,l,e.z+e.dx*r+e.dz*i),s=Math.max(.3,e.depth-.12);for(const r of[-.26,.26]){const l=[...Cs,[.08,-s]].map(([i,a])=>n(r,a,i));t.push(new ho(new Ao(l,!1,"centripetal"),30,.022,8),new Ot(.05,.05,.014,12).translate(l[0].x,.007,l[0].z))}for(let r=-.2;r>-s+.05;r-=.25){const l=n(0,r,.1);t.push(new Wt(e.dx===0?.52:.1,.025,e.dx===0?.1:.52).translate(l.x,l.y,l.z))}}return t}const io=22,Go=18;function Ls(o,t,e,n,s,r){const l=yn(t);if(!l)return[];const i=se[l.side],a=l.t+1-v,u=l.run+.75,c=l.top-.78,f=u-1,h=[[.5,l.top],[1,l.top],[1+f*.3,l.top-c*.16],[1+f*.72,l.top-c*.82],[u-.25,.8],[u,.78]],p=new Ao(h.map(([I,O])=>new C(...i.point(a,O,I))),!1,"centripetal"),g=p.getSpacedPoints(io),M=p.computeFrenetFrames(io,!1),E=p.getLength(),T=Math.round(Math.PI*2*X*G)/G,K=_(0,Go).map(I=>I/Go*Math.PI*2),eo=(I,O)=>M.normals[I].clone().multiplyScalar(Math.cos(O)).addScaledVector(M.binormals[I],Math.sin(O));o.patch(_(0,io),K,(I,O)=>g[I].clone().addScaledVector(eo(I,O),X).toArray(),(I,O)=>eo(I,O).toArray(),(I,O)=>[Math.round(I/io*E*G)/G,O/(Math.PI*2)*T]);const Do=g.at(-1),nt=new Ee(X-.01,.035,8,28);nt.applyQuaternion(new kt().setFromUnitVectors(new C(0,0,1),M.tangents.at(-1))),e.push(nt.translate(Do.x,Do.y,Do.z));const he=g.filter(I=>I.y-X<1.95),st=new Le().setFromPoints(he).expandByVector(new C(X,0,X)),rt=st.getCenter(new C),lt=st.getSize(new C);return n.walls.push(uo(s,r,rt.x,1.5,rt.z,lt.x,3,lt.z)),[new ho(p,io,X-.035,Go)]}function zs(o,t,e,n){const s=[];for(const r of gn(t,Qt.length)){if(e&&Math.hypot(e.x-r.x,e.z-r.z)<2)continue;const l=new Wt(.84,.21,.012),i=r.text%oo,a=Math.floor(r.text/oo),u=l.attributes.uv;for(let c=0;c<u.count;c++)u.setXY(c,(i+u.getX(c))/oo,1-(a+1-u.getY(c))/Jt);l.rotateY(Math.atan2(r.nx,r.nz)).translate(r.x+r.nx*.007,1.72,r.z+r.nz*.007),s.push(l)}J(o,s,n)}function Ts(o,t,e){const n=t.lines.map(s=>{const r=new Ko(s.sx,s.sz,Math.ceil(s.sx),Math.ceil(s.sz));r.rotateX(-Math.PI/2).translate(s.x,s.y+.004,s.z);const l=r.attributes.position;for(let i=0;i<l.count;i++)r.attributes.uv.setXY(i,l.getX(i),l.getZ(i));return r});J(o,n,e)}function Is(o,t,e,n){if(!Me(t,e,n))return null;const s=hn(o);return s.length>0?s[Math.floor(N(t,e,n)*s.length)]:null}function Rs(o,t,e,n,s){const{cx:r,cz:l,debugNormals:i,debugMode:a}=n,u=s.models.phone;if(!u||!e)return;const c=u.clone(),f=e.x+e.nx*.08,h=e.z+e.nz*.08;c.position.set(f,1.6,h),bs(c,e.nx,e.nz),ve(o,t,c,r,l,f,h,1.6),xe(c,o,i,a,65535,.5)}function As({cx:o,cz:t,group:e,state:n,debugMode:s,debugNormals:r,phoneSeed:l}){const i=ee(),a=Mo(o,t),u=ie(o,t),c=new ss(a,es(o,t),u);rs(c,a),fs(c,a),hs(c,a),ps(c,a),Ms(c,a);const f=Es(a),h=Ls(c,a,f,n,o,t);vs(c,a,f);const p=xs(a);p&&(h.push(p.lining),J(e,[p.shell],i.materials.slide,{castShadow:!0}),n.walls.push(uo(o,t,p.mouth.x,1.5,p.mouth.z,1.3,3,1.3)));const g=new Dt(c.toGeometry(),i.materials.tile);g.userData.ownsGeometry=!0,g.userData.ownsFixtureLighting=!0,It(e,g,{castShadow:!0,receiveShadow:!0});const M=Is(a,o,t,l);Ts(e,a,i.materials.line),J(e,f,i.materials.steel,{castShadow:!0}),J(e,h,i.materials.hollow),zs(e,a,M,i.materials.sign),ws(e,a,i.materials.roof),ys(e,a,o,t,u,i.materials.water),Ss(e,n,a,o,t,i),Ps(n,a,o,t),Rs(e,n,M,{cx:o,cz:t,debugNormals:r,debugMode:s},i)}let So=null;function ie(o,t){if(So?.cx===o&&So.cz===t)return So.context;const e=de(),n=v+vt.range;for(let r=o-1;r<=o+1;r++)for(let l=t-1;l<=t+1;l++){const i=Mo(r,l);for(const a of un(i))e.walls.push(uo(r,l,a.x,(mo+Ro)/2,a.z,a.sx,mo-Ro,a.sz));for(const a of i.fixtures){const u=Math.abs(r*b+a.x-o*b),c=Math.abs(l*b+a.z-t*b);u<=n&&c<=n&&e.lightPanels.push(le(r,l,a))}}const s=ge(e.lightPanels,e.walls,vt);return So={cx:o,cz:t,context:s},s}const et=B+.03,wt=.5,_s=.003,F=new Te,St=new C(0,1,0),Fs=new C(0,et,0),ao=new Re,k=new Yo,Pt=new Yo,Ho=new C,bt=new C,Bo=new to,qo=new Zo,Ds=new to().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);let Z=null;function Ct(o){return o.y=2*et-o.y,o}function Ns(o){o.getDrawingBufferSize(qo);const t=Math.max(2,Math.round(qo.x*wt)),e=Math.max(2,Math.round(qo.y*wt));return Z?(Z.width!==t||Z.height!==e)&&Z.setSize(t,e):(Z=new Ut(t,e,{type:Ie,samples:0}),Z.texture.generateMipmaps=!1),Z}function Os(o){o.updateMatrixWorld(),Ho.setFromMatrixPosition(o.matrixWorld),Bo.extractRotation(o.matrixWorld),bt.set(0,0,-1).applyMatrix4(Bo).add(Ho),F.position.copy(Ct(Ho)),F.up.set(0,1,0).applyMatrix4(Bo).reflect(St),F.lookAt(Ct(bt)),F.far=o.far,F.updateMatrixWorld(),F.projectionMatrix.copy(o.projectionMatrix),S.poolReflectionMatrix.value.copy(Ds).multiply(F.projectionMatrix).multiply(F.matrixWorldInverse),ao.setFromNormalAndCoplanarPoint(St,Fs).applyMatrix4(F.matrixWorldInverse),k.set(ao.normal.x,ao.normal.y,ao.normal.z,ao.constant);const t=F.projectionMatrix.elements;Pt.set((Math.sign(k.x)+t[8])/t[0],(Math.sign(k.y)+t[9])/t[5],-1,(1+t[10])/t[14]),k.multiplyScalar(2/k.dot(Pt)),t[2]=k.x,t[6]=k.y,t[10]=k.z+1-_s,t[14]=k.w}function ae(){S.poolReflectionOn.value=0,S.poolReflection.value=null}function Ws(o,t,e,n){if(e.position.y<=et+.05){ae();return}const s=Ns(o);Os(e);const r=o.getRenderTarget();S.poolReflectionOn.value=0,S.poolReflection.value=null,n.visible=!1,o.setRenderTarget(s),o.clear(),o.render(t,F),o.setRenderTarget(r),n.visible=!0,S.poolReflection.value=s.texture,S.poolReflectionOn.value=1}const ce=new C(.527,.766,.369).normalize(),ks=28,Po=ks+6,bo=4,fe=90,Us=.6,Q=new Ae(-Po,Po,Po,-Po,1,fe*2),Gs=new Eo({side:At,colorWrite:!1}),jo=new C,Hs=new to().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);S.poolSunDirection.value.copy(ce);let j=null,Et=Number.NaN,Lt=Number.NaN,Vo=-1/0;function Bs(o){return j&&j.width===o||(j?.dispose(),j=new Ut(o,o,{depthTexture:new _e(o,o)}),j.depthTexture.minFilter=at,j.depthTexture.magFilter=at,Vo=-1/0),j}function qs(){S.poolSunOn.value=0}function js(o,t,e,n,s,r){const l=Math.round(e.position.x/bo)*bo,i=Math.round(e.position.z/bo)*bo,a=performance.now()/1e3,u=Bs(r);if(S.poolSunOn.value=1,l===Et&&i===Lt&&a-Vo<Us)return;Et=l,Lt=i,Vo=a,jo.set(l,0,i),Q.position.copy(jo).addScaledVector(ce,fe),Q.lookAt(jo),Q.updateMatrixWorld(),S.poolSunMatrix.value.copy(Hs).multiply(Q.projectionMatrix).multiply(Q.matrixWorldInverse),S.poolSunTexel.value=1/r,S.poolSunMap.value=null;const c=o.getRenderTarget(),f=t.overrideMaterial;for(const h of n)h.visible=!1;for(const h of s)h.visible=!0;t.overrideMaterial=Gs,o.setRenderTarget(u),o.clear(),o.render(t,Q),o.setRenderTarget(c),t.overrideMaterial=f;for(const h of n)h.visible=!0;for(const h of s)h.visible=!1;S.poolSunMap.value=u.depthTexture}const ue=1.3,zt=9,Xo={ambientColor:14672806,ambientIntensity:.1,background:13223837,exposure:1.05,fixtureLight:{color:16315334},fogColor:13223837,fogDensity:.01,torchColor:16774106,torchIntensity:ue};let Tt=0,Co=!0;function Y(o,t){return 1-Math.exp(-o*t)}function $s(o,t,e,n,s){const r=S.poolShade.value,l=S.poolShadeHeading.value,i=o>0?Math.min(.78,.3+o*.6):0;if(r.w+=(i-r.w)*Y(.6,e),r.w<.003){Co=!0;return}const a=(s>.05?3.2:8)-o*2+Math.sin(t*.13)*2.4,u=t*(.17+o*.1)+Math.sin(t*.07)*1.8,c=n.position.x+Math.cos(u)*a,f=n.position.z+Math.sin(u)*a,h=Co?c:r.x,p=Co?f:r.y;Co=!1,jt(c,f)<B?(r.x=h+(c-h)*Y(.9,e),r.y=p+(f-p)*Y(.9,e)):(r.x=h,r.y=p),r.z=1.5+o*.7;const g=r.x-h,M=r.y-p,E=Math.hypot(g,M);E>5e-4&&(l.x+=(g/E-l.x)*Y(3,e),l.y+=(M/E-l.y)*Y(3,e),l.normalize())}function Vs({sanity:o,elapsed:t,camera:e,waterDepth:n,speed:s}){const r=Math.min(.1,Math.max(0,t-Tt));Tt=t;const l=o>=50?0:1-o/50;S.poolTime.value=t,S.poolUnease.value=l;const i=S.poolPlayer.value,a=n>.05?Math.min(1,s/3.6)*Math.min(1,.4+n):0;i.z+=(a-i.z)*Y(a>i.z?7:1.2,r),i.x=e.position.x,i.y=e.position.z,$s(l,t,r,e,n);const u=zt+(ue-zt)*an(e.position.x,e.position.z);Xo.torchIntensity+=(u-Xo.torchIntensity)*Y(1.6,r)}function Xs(o,t,e,n){const{water:s,panel:r,roof:l}=ee().materials;S.poolDetail.value=n.reflections?1:0,n.postEffects?js(o,t,e,[s,r],[l],n.reflections?2048:1024):qs(),n.reflections?Ws(o,t,e,s):ae()}const Js={id:"pools",environment:Xo,ground:{heightAt:jt,waterLevel:B},audio:{ambientDoor:!1,ambientSteps:!1,humGain:0,lowSanityVoice:"none",reverb:{seconds:1.9,gain:.24},steps:"barefoot",stepSprite:{url:"/sounds/pools/barefoot-wet-tile.mp3",count:8,slot:.4},stride:{walk:.78,sprint:1.15},water:!0},copy:{archiveLabel:"ARCHIVE 037 / LEVEL 37",readyEyebrow:"RECORDING 037 / THE POOLROOMS",readyCopy:"Click Begin exploration to enter Level 37. Use WASD to move and your mouse to look. Wade where you must. Follow the ringing to the poolside phones and press E to answer three different lines.",arrival:"The water is warm and perfectly still. A phone is ringing somewhere across it. Connect three different lines.",objective:"Connect three poolside phones",finalObjective:"One line left. Do not watch the water.",transmissions:["“Lifeguard station. Nobody is on duty. Nobody has ever been on duty. Try another line.”","“You are leaving ripples. It follows ripples. Keep to the tiles where you can.”","“We can see the light moving on your water. Stand still. Let it settle.”"],escapedTitle:"The water went still.",escapedCopy:"A hand finds yours and lifts you into air that smells of nothing at all.",lostTitle:"Still swimming.",lostCopy:"The surface closes without a sound. Follow the ringing. Each new line restores your sanity."},loadAssets:Bn,getDarkenableMaterials:qn,buildChunk:As,createLightingContext:ie,update:Vs,beforeRender:Xs};export{Js as default};

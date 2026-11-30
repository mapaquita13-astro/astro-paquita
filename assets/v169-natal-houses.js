/* Astro Paquita V169 — Maisons natales fidèles au moteur V121.
   Aucun calcul astrologique n'est remplacé : ce raccord expose les numéros de
   maisons déjà déterminables par V121 et redessine la roue avec les vraies
   cuspides retournées par AstroTruth.natal(). */
(function(){
'use strict';
if(window.__AP_V169_NATAL_HOUSES__)return;
window.__AP_V169_NATAL_HOUSES__=true;

const GLYPHS={Soleil:'☉',Lune:'☽',Mercure:'☿','Vénus':'♀',Venus:'♀',Mars:'♂',Jupiter:'♃',Saturne:'♄',Uranus:'♅',Neptune:'♆',Pluton:'♇',Noeud:'☊'};
const SVG_NS='http://www.w3.org/2000/svg';

function norm(v){
  v=Number(v);
  return Number.isFinite(v)?((v%360)+360)%360:null;
}
function v121House(lon,cusps){
  if(typeof window.prevHouseNumberFromCuspsV88!=='function')return null;
  try{return window.prevHouseNumberFromCuspsV88(Number(lon),cusps);}catch(e){return null;}
}
function enrichNatal(t){
  if(!t||!t.positions||!t.houses)return t;
  const planetHouses={};
  Object.entries(t.positions).forEach(([name,lon])=>{
    if(!Number.isFinite(Number(lon)))return;
    const h=v121House(lon,t.houses);
    if(h)planetHouses[name]=h;
  });
  // On ajoute seulement une donnée dérivée par LA fonction V121 existante.
  // Les positions, angles et cuspides ne sont jamais modifiés.
  t.planetHouses=planetHouses;
  return t;
}

function installTruthBridge(){
  if(!window.AstroTruth||window.AstroTruth.__v169NatalWrapped)return false;
  const original=window.AstroTruth.natal;
  if(typeof original!=='function')return false;
  window.AstroTruth.natal=function(profile){return enrichNatal(original.call(window.AstroTruth,profile));};
  window.AstroTruth.__v169NatalWrapped=true;
  return true;
}

function add(svg,tag,attrs,text){
  const el=document.createElementNS(SVG_NS,tag);
  Object.entries(attrs||{}).forEach(([k,v])=>el.setAttribute(k,String(v)));
  if(text!==undefined)el.textContent=String(text);
  svg.appendChild(el);
  return el;
}
function point(deg,r,cx,cy){
  const a=(norm(deg)-90)*Math.PI/180;
  return [cx+r*Math.cos(a),cy+r*Math.sin(a)];
}
function houseMid(a,b){
  a=norm(a);b=norm(b);
  if(a===null||b===null)return null;
  const span=((b-a)%360+360)%360;
  return norm(a+span/2);
}
function buildWheel(t){
  /* Roue natale « Nuit dorée » : orientation professionnelle (Ascendant à gauche,
     zodiaque dans le sens inverse des aiguilles d'une montre), signes colorés par
     élément, graduations au degré, angles, maisons V121 et aspects majeurs.
     Les positions, cuspides et angles viennent tels quels d'AstroTruth.natal(). */
  const positions=t.positions||{},cusps=t.houses||{},angles=t.angles||{};
  const C=250,R0=238,R1=206,R2=184,RH=162,RP=152,RA=86;
  const VS='︎';
  const asc=Number(angles.ascendant),mc=Number(angles.mc);
  const hasAsc=Number.isFinite(asc);
  const ref=hasAsc?asc:0;
  const ang=lon=>(180+(norm(lon)-ref))*Math.PI/180;
  const P=(lon,r)=>[C+r*Math.cos(ang(lon)),C-r*Math.sin(ang(lon))];
  const f=n=>n.toFixed(2);
  const svg=document.createElementNS(SVG_NS,'svg');
  svg.setAttribute('class','ap-wheel ap-wheel-pro');
  svg.setAttribute('viewBox','-22 -22 544 544');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label','Roue du thème natal : signes, maisons, planètes et aspects');
  svg.dataset.v169='1';
  const defs=add(svg,'defs',{});
  const rg=document.createElementNS(SVG_NS,'radialGradient');rg.setAttribute('id','apwBg');
  [['0%','#3a1d47'],['70%','#24122f'],['100%','#1b0f24']].forEach(([o,c])=>{const st=document.createElementNS(SVG_NS,'stop');st.setAttribute('offset',o);st.setAttribute('stop-color',c);rg.appendChild(st);});
  defs.appendChild(rg);
  const GOLD='#e3c88f',GOLD2='#b9975a',INK='#f4ece0',MUTED='rgba(244,236,224,.45)';
  add(svg,'circle',{cx:C,cy:C,r:R0+8,fill:'#1b0f24'});
  add(svg,'circle',{cx:C,cy:C,r:R0,fill:'url(#apwBg)',stroke:GOLD,'stroke-width':1.4});
  // Couronne zodiacale : 12 secteurs teintés par élément
  const SIGNS=['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
  const EL=['rgba(240,120,90,.26)','rgba(150,200,110,.22)','rgba(160,200,240,.22)','rgba(110,150,230,.26)'];
  const ELG=['#f0a58a','#bcd39a','#b9d4ef','#a9c3ee'];
  for(let i=0;i<12;i++){
    const a1=i*30,a2=a1+30;
    const ring=[];for(let k=0;k<=30;k+=2)ring.push(P(a1+k,R0));for(let k=30;k>=0;k-=2)ring.push(P(a1+k,R1));
    add(svg,'path',{d:'M'+ring.map(q=>f(q[0])+' '+f(q[1])).join('L')+'Z',fill:EL[i%4],stroke:'rgba(227,200,143,.55)','stroke-width':.8});
    const [gx,gy]=P(a1+15,(R0+R1)/2);
    add(svg,'text',{x:f(gx),y:f(gy),'text-anchor':'middle','dominant-baseline':'central','font-size':19,'font-family':'"Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",serif',fill:ELG[i%4]},SIGNS[i]+VS);
  }
  // Graduations au degré
  for(let d=0;d<360;d++){
    const len=d%10===0?9:d%5===0?6:3;
    const [x1,y1]=P(d,R1),[x2,y2]=P(d,R1-len);
    add(svg,'line',{x1:f(x1),y1:f(y1),x2:f(x2),y2:f(y2),stroke:d%10===0?GOLD:'rgba(227,200,143,.45)','stroke-width':d%10===0?.9:.6});
  }
  add(svg,'circle',{cx:C,cy:C,r:R1,fill:'none',stroke:GOLD,'stroke-width':1});
  add(svg,'circle',{cx:C,cy:C,r:R2,fill:'none',stroke:'rgba(227,200,143,.35)','stroke-width':.8});
  add(svg,'circle',{cx:C,cy:C,r:RA,fill:'rgba(27,15,36,.65)',stroke:'rgba(227,200,143,.5)','stroke-width':.9});
  // Maisons V121
  const cuspList=[];
  for(let h=1;h<=12;h++){const c=Number(cusps['H'+h]);if(Number.isFinite(c))cuspList[h]=c;}
  for(let h=1;h<=12;h++){
    const c=cuspList[h];if(c===undefined)continue;
    const strong=h===1||h===4||h===7||h===10;
    const [x1,y1]=P(c,R2),[x2,y2]=P(c,RA);
    add(svg,'line',{x1:f(x1),y1:f(y1),x2:f(x2),y2:f(y2),stroke:strong?GOLD:'rgba(244,236,224,.22)','stroke-width':strong?1.4:.8});
    const nx=cuspList[h===12?1:h+1],mid=nx===undefined?null:houseMid(c,nx);
    if(mid!==null){const [tx,ty]=P(mid,RA-11);add(svg,'text',{x:f(tx),y:f(ty),'text-anchor':'middle','dominant-baseline':'central','font-size':9,'font-family':'Inter, Lato, Arial, sans-serif',fill:MUTED},h);}
  }
  // Angles ASC / DSC / MC / IC
  function axis(lon,label,opp){
    if(!Number.isFinite(lon))return;
    const [x1,y1]=P(lon,R0+2),[x2,y2]=P(lon,RA);
    add(svg,'line',{x1:f(x1),y1:f(y1),x2:f(x2),y2:f(y2),stroke:GOLD,'stroke-width':1.8});
    const [lx,ly]=P(lon,R0+16);
    add(svg,'text',{x:f(lx),y:f(ly),'text-anchor':'middle','dominant-baseline':'central','font-size':10,'font-weight':700,'letter-spacing':.5,'font-family':'Inter, Lato, Arial, sans-serif',fill:GOLD},label);
    if(opp){const [ox,oy]=P(lon+180,R0+16);add(svg,'text',{x:f(ox),y:f(oy),'text-anchor':'middle','dominant-baseline':'central','font-size':10,'font-weight':700,'font-family':'Inter, Lato, Arial, sans-serif',fill:'rgba(227,200,143,.7)'},opp);
      const [a1,b1]=P(lon+180,R0+2),[a2,b2]=P(lon+180,RA);add(svg,'line',{x1:f(a1),y1:f(b1),x2:f(a2),y2:f(b2),stroke:'rgba(227,200,143,.6)','stroke-width':1.1});}
  }
  if(hasAsc)axis(asc,'ASC','DSC');
  if(Number.isFinite(mc))axis(mc,'MC','IC');
  // Planètes avec anti-chevauchement
  const list=Object.entries(positions).filter(([n,l])=>GLYPHS[n]&&Number.isFinite(Number(l))).map(([n,l])=>({n,l:norm(l),d:norm(l)})).sort((a,b)=>a.l-b.l);
  for(let pass=0;pass<12;pass++){for(let i=0;i<list.length;i++){const a=list[i],b=list[(i+1)%list.length];if(a===b)continue;let gap=((b.d-a.d)%360+360)%360;if(gap<7){const push=(7-gap)/2;a.d=norm(a.d-push);b.d=norm(b.d+push);}}}
  const zsign=lon=>Math.floor(norm(lon)/30);
  let prev=null;
  list.forEach(p=>{let g=prev?((p.d-prev.d)%360+360)%360:99;p.tier=(prev&&g<13&&prev.tier===0)?1:0;prev=p;});
  if(list.length>1){const a=list[0],z=list[list.length-1];const g=((a.d-z.d)%360+360)%360;if(g<13&&a.tier===0&&z.tier===0)a.tier=1;}
  list.forEach(p=>{
    const rp=p.tier?RP-40:RP;
    const lum=p.n==='Soleil'||p.n==='Lune';
    const [tx,ty]=P(p.l,R2),[tx2,ty2]=P(p.l,R2-7);
    add(svg,'line',{x1:f(tx),y1:f(ty),x2:f(tx2),y2:f(ty2),stroke:GOLD,'stroke-width':1.2});
    const [lx,ly]=P(p.l,R2-8),[mx,my]=P(p.d,rp+12);
    add(svg,'line',{x1:f(lx),y1:f(ly),x2:f(mx),y2:f(my),stroke:'rgba(227,200,143,.3)','stroke-width':.6});
    const [gx,gy]=P(p.d,rp),[dx,dy]=P(p.d,rp-18);
    if(lum)add(svg,'circle',{cx:f(gx),cy:f(gy),r:13,fill:'rgba(227,200,143,.16)',stroke:'rgba(227,200,143,.55)','stroke-width':.8});
    add(svg,'text',{x:f(gx),y:f(gy),'text-anchor':'middle','dominant-baseline':'central','font-size':lum?19:17,'font-family':'"Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",serif',fill:lum?GOLD:INK},GLYPHS[p.n]+VS);
    const deg=Math.floor(p.l%30),min=Math.floor(((p.l%30)-deg)*60);
    add(svg,'text',{x:f(dx),y:f(dy),'text-anchor':'middle','dominant-baseline':'central','font-size':8,'font-family':'Inter, Lato, Arial, sans-serif',fill:'rgba(227,200,143,.85)'},deg+'°'+String(min).padStart(2,'0'));
  });
  // Aspects majeurs (au centre)
  const ASP=[[180,8,'#ff8fa8',1.4,''],[90,7,'#ff8fa8',1.3,'5 3'],[120,7,'#7fd6c4',1.4,''],[60,5,'#7fd6c4',1.1,'3 3']];
  const pts=list.filter(p=>p.n!=='Noeud');
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
    let d=Math.abs(pts[i].l-pts[j].l);if(d>180)d=360-d;
    for(const [a,orb,col,w,dash] of ASP){
      if(Math.abs(d-a)<=orb){
        const [x1,y1]=P(pts[i].l,RA-3),[x2,y2]=P(pts[j].l,RA-3);
        const attrs={x1:f(x1),y1:f(y1),x2:f(x2),y2:f(y2),stroke:col,'stroke-width':w,opacity:(1-Math.abs(d-a)/orb*0.6).toFixed(2)};
        if(dash)attrs['stroke-dasharray']=dash;
        add(svg,'line',attrs);break;
      }
    }
  }
  add(svg,'circle',{cx:C,cy:C,r:2.6,fill:GOLD});
  if(!hasAsc){add(svg,'text',{x:C,y:C+RA+28,'text-anchor':'middle','font-size':9,'font-family':'Inter, Lato, Arial, sans-serif',fill:MUTED},'Heure inconnue : maisons et angles non affichés');}
  return svg;
}

function annotatePlanetRows(t,root){
  const houses=t&&t.planetHouses||{};
  root.querySelectorAll('.ap-planet-row').forEach(row=>{
    if(row.querySelector('.ap-v169-house'))return;
    const left=row.querySelector('span');
    if(!left)return;
    const label=(left.textContent||'').trim();
    const name=Object.keys(GLYPHS).find(k=>label.includes(k));
    const h=name&&houses[name];
    if(!h)return;
    const badge=document.createElement('small');
    badge.className='ap-v169-house';
    badge.textContent='Maison '+h;
    badge.style.cssText='display:inline-block;margin-left:8px;padding:2px 7px;border:1px solid #d9c6b2;border-radius:999px;color:#755b69;font-size:11px;font-weight:700;white-space:nowrap;';
    left.appendChild(badge);
  });
}

function patchNatalDom(){
  const root=document.getElementById('ap-final-root');
  if(!root)return;
  const oldWheel=root.querySelector('svg.ap-wheel');
  if(!oldWheel||oldWheel.dataset.v169==='1')return;
  let t;
  try{t=enrichNatal(window.AstroTruth&&window.AstroTruth.natal?window.AstroTruth.natal():null);}catch(e){return;}
  if(!t||!t.houses)return;
  oldWheel.replaceWith(buildWheel(t));
  annotatePlanetRows(t,root);
}

function start(){
  installTruthBridge();
  patchNatalDom();
  const root=document.getElementById('ap-final-root');
  if(root){
    const obs=new MutationObserver(()=>{installTruthBridge();patchNatalDom();});
    obs.observe(root,{childList:true,subtree:true});
  }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
})();

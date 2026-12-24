/* Bericht: liest alle Werte aus D (von laufanalyse/report.py erzeugt). Keine Zahl einer Person steht hier fest. */
const unpack=(b,n,pre)=>{const r=atob(b),u=Uint8Array.from(r,c=>c.charCodeAt(0)),a=new Int16Array(u.buffer),out=[];for(let f=0;f<a.length/(2*n);f++){const fr=pre?[[0,0]]:[];for(let k=0;k<n;k++)fr.push([a[2*(f*n+k)],a[2*(f*n+k)+1]]);out.push(fr)}return out};
const interp=(fr,n)=>Array.from({length:n},(_,f)=>{const i=Math.min(fr.length-1,f>>1),a=fr[i],b=fr[Math.min(fr.length-1,i+1)];return f&1?a.map((p,k)=>[(p[0]+b[k][0])/2,(p[1]+b[k][1])/2]):a});
D.ov.forEach(o=>{o.R=unpack(o.R,5,true);o.U=interp(unpack(o.U,5,false),o.n)});
const REAR=D.hinten;if(REAR)REAR.ov.forEach(o=>{o.P=interp(unpack(o.P,10,false),o.n).map(q=>({L:q.slice(0,4),R:q.slice(4,8),sho:q.slice(8,10)}))});
/* iPhones spielen lange data:-Adressen nicht zuverlässig ab, Blob-Adressen schon */
const blob=u=>{try{const [k,b]=u.split(','),r=Uint8Array.from(atob(b),c=>c.charCodeAt(0));return URL.createObjectURL(new Blob([r],{type:k.slice(5,k.indexOf(';'))}))}catch(_){return u}};
const IMG=D.bilder,VID=D.videos.map(blob),RVID=D.videosHinten.map(blob),REFS=D.studien;
let INK='245,236,232', WINE='#F0808F', WR='240,128,143', BLUE='#8FB0D9', BR='143,176,217', GREEN='#9CC5A1', BG='#1B0D10', FG='#F5ECE8';const MONO='"GMono",ui-monospace,monospace';
const fx=(v,d=1)=>v.toLocaleString('de-AT',{minimumFractionDigits:d,maximumFractionDigits:d});
const sg=(v,d=0)=>(v>0?'+':v<0?'−':'')+fx(Math.abs(v),d);
const $=id=>document.getElementById(id);
const med=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y);return s.length?s[s.length>>1]:null};

/* ================= Person und Werte ================= */
const PERSON=D.person,RE=PERSON.seite==='R',SEITE=RE?'rechte':'linke',SEITEN=RE?'rechten':'linken',BODEN=PERSON.band?'Band':'Boden';
/* Mittel von Elite-Läufern aus MotionMetrix-Laufanalysen bei 10 und 12 km/h (Winkel in Grad) */
const ELITE0={10.7:{thigh:28.2,hip:22.8,shank:-2.2,knee:16.9,kst:36.7,ksw:97.3},12:{thigh:31.2,hip:25.6,shank:-0.6,knee:16.9,kst:37.1,ksw:103.1}};
const ER=s=>{const v=parseFloat(s.replace(',','.')),k=Object.keys(ELITE0).sort((a,b)=>Math.abs(a-v)-Math.abs(b-v))[0];return Math.abs(k-v)<=1.6?ELITE0[k]:null};
const SP=D.tempi,NS=SP.length,PR=NS-1;   // PR = schnellstes Tempo, Hauptwert
const val=(k,t=PR)=>D.werte[SP[t]][k];
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* Grenze der Schrittfrequenz. Lieberman 2015 maß bei rund 11 km/h, langsamer sind weniger Schritte normal */
const CADL=t=>{const v=parseFloat(SP[t].replace(',','.'));return v<9?160:v<10.5?164:168},CMIN=CADL(PR)-2;
/* Der eine Hebel: erst der Aufsetzpunkt, dann die Frequenz, sonst halten */
const LEVER=val('heel')>9?'fuss':val('cad')<CMIN?'takt':'halten';
const TARGET=Math.max(9,Math.round(val('heel')*.7)),TAKT=Math.round(val('cad')*1.05);
const TYPES=[
 {n:'Cadence Runner',d:'Der Fuß landet nah unter der Hüfte, die Frequenz ist hoch. Wenig Bremswirkung pro Schritt.',r:`Ferse unter 12 cm, ab ${CADL(PR)} pro Minute`,q:[0,1]},
 {n:'Overstrider',d:'Die Frequenz stimmt, doch der Fuß setzt weit vor dem Körper auf. Die Schrittlänge entsteht vor dem Körper.',r:`Ferse ab 12 cm, ab ${CADL(PR)} pro Minute`,q:[1,1]},
 {n:'Bouncer',d:'Der Fuß landet unter der Hüfte, die Frequenz ist niedrig. Lange Flugphasen, viel Bewegung nach oben.',r:`Ferse unter 12 cm, unter ${CADL(PR)} pro Minute`,q:[0,0]},
 {n:'Long Strider',d:'Der Fuß landet weit vorn bei niedriger Frequenz. Jeder Schritt bremst spürbar.',r:`Ferse ab 12 cm, unter ${CADL(PR)} pro Minute`,q:[1,0]}];
const typeOf=t=>TYPES.find(x=>x.q[0]===(val('heel',t)>=12?1:0)&&x.q[1]===(val('cad',t)>=CADL(t)?1:0));
const PT=typeOf(PR);
const F0=`Aus ${PERSON.bilder.toLocaleString('de-DE')} Einzelbildern deines Laufs vermessen und mit Elite-Läufern verglichen. `;
const HEAD={
 fuss:val('cad')>=CMIN?['Ein Hebel trennt dich von einem effizienteren Laufstil',F0+'Hier siehst du, wo du bei jedem Schritt Schwung verlierst, was bereits stimmt und wie du es in sechs Wochen änderst.']
  :['Kürzere Schritte unter dem Körper machen dich effizienter',F0+'Hier siehst du, wo du bei jedem Schritt bremst, was bereits stimmt und wie du es in sechs Wochen änderst.'],
 takt:['Ein schnellerer Takt macht deinen Schritt leichter',F0+'Dein Fuß landet gut, nur die Schrittfrequenz ist niedrig. Hier siehst du, was das bedeutet und wie du es in sechs Wochen änderst.'],
 halten:['Dein Laufstil ist effizient, jetzt geht es um die Details',F0+'Hier siehst du, was bereits stimmt und wie du es auch müde und bei höherem Tempo hältst.']}[LEVER];

/* ================= Helfer ================= */
const PAL_D=[INK,WINE,WR,BLUE,BR,GREEN,BG,FG],PAL_L=['30,18,22','#B3283D','179,40,61','#3F6C9E','63,108,158','#3F7D52','#F2EEEB','#1E1216'];
const setPal=p=>{[INK,WINE,WR,BLUE,BR,GREEN,BG,FG]=p};
const withPal=(id,fn)=>{const L=$(id).closest('.light');if(L)setPal(PAL_L);try{return fn()}finally{setPal(PAL_D)}};
const CF=11;
function setup(cv,h){const r=devicePixelRatio||1,w=cv.clientWidth;cv.width=Math.round(w*r);cv.height=Math.round(h*r);cv.style.height=h+'px';const c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);c.font=CF+'px '+MONO;return [c,w,h]}
function hatch(c,x,y,w,h,col,step=5){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.strokeStyle=col;c.lineWidth=1;for(let k=-h;k<w;k+=step){c.beginPath();c.moveTo(x+k,y+h);c.lineTo(x+k+h,y);c.stroke()}c.restore()}
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const btn=(label,on,cls='')=>`<button class="btn ${cls} ${on?'on':''}" aria-pressed="${!!on}"><s>${label}</s></button>`;
function segBtns(id,labels,cur,cb){const el=$(id);if(labels.length<2){el.style.display='none';return}el.classList.add('seg');el.style.gridTemplateColumns=`repeat(${labels.length},minmax(0,1fr))`;el.innerHTML=labels.map((s,i)=>btn(s,i===cur)).join('');el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=[...el.children].indexOf(b);[...el.children].forEach((x,j)=>{x.classList.toggle('on',j===i);x.setAttribute('aria-pressed',j===i)});cb(i)}}
const tempoBtns=(id,cur,cb)=>segBtns(id,SP.map(s=>PERSON.geschaetzt?'≈ '+s.replace(/,0$/,'')+' km/h':s+' km/h'),cur,cb);
const L=(a,b,st,w=1.2,dash='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${st}" stroke-width="${w}" ${dash?`stroke-dasharray="${dash}"`:''}/>`;
const TX=(x,y,t,o='')=>`<text x="${x}" y="${y}" font-family="${MONO.replace(/"/g,'')}" ${o}>${t}</text>`;
const ang2=(a,b,c)=>{const v1=[a[0]-b[0],a[1]-b[1]],v2=[c[0]-b[0],c[1]-b[1]];return Math.acos(Math.max(-1,Math.min(1,(v1[0]*v2[0]+v1[1]*v2[1])/(Math.hypot(...v1)*Math.hypot(...v2)))))*180/Math.PI};

/* ================= Texte binden ================= */
const kmh=s=>!s?'Ansicht von hinten':(PERSON.geschaetzt?'rund '+s.replace(/,0$/,''):s)+' km/h';
const REARK=REAR&&(()=>{const k=[...REAR.knieL,...REAR.knieR],f=[...REAR.L,...REAR.R];return {ok:Math.min(...k)>-5,k:[Math.min(...k),Math.max(...k)],f:[Math.min(...f),Math.max(...f)]}})();
const inBand=(v,a,b)=>v>=a&&v<=b;
const SUM=(()=>{const v=k=>val(k),bad=[],ok=[],cad=v('cad'),tr=v('trunk'),el=v('elbow');
 const heel=['Ferse vor der Hüfte',fx(v('heel'))+' cm'];
 if(v('heel')>9)bad.push([...heel,`Beim Aufsetzen landet deine Ferse ${fx(v('heel'))} cm vor der Hüfte, bei Elite-Läufern sind es 4 bis 9 cm. Je weiter vorn, desto stärker bremst der Schritt [1].`,'notes']);
 else ok.push([...heel,'Dein Fuß landet nah unter dem Körper, so wie bei Elite-Läufern. Das hält die Bremskraft pro Schritt klein [1].','notes']);
 if(v('shank')>3)bad.push(['Unterschenkel beim Aufsetzen',sg(v('shank'))+'°',`Dein Schienbein zeigt beim Aufsetzen ${fx(v('shank'),0)}° nach vorn. Elite-Läufer landen mit nahezu senkrechtem Unterschenkel.`,'notes']);
 if(v('knee')<15)bad.push(['Knie beim Aufsetzen',fx(v('knee'),0)+'°',`Dein Knie ist beim Aufsetzen ${fx(v('knee'),0)}° gebeugt. Elite-Läufer landen mit rund 17° und federn den Aufprall besser ab.`,'knie']);
 else ok.push(['Knie beim Aufsetzen',fx(v('knee'),0)+'°','Dein Knie ist beim Aufsetzen so weit gebeugt wie bei Elite-Läufern und kann den Aufprall abfedern.','knie']);
 if(cad<CMIN)bad.push(['Schrittfrequenz',cad+'/min',`${cad} Schritte pro Minute sind bei ${kmh(SP[PR])} eher wenig. Um 170 waren die Energiekosten in einer Laborstudie am geringsten [1].`,'werte']);
 else ok.push(['Schrittfrequenz',cad+'/min',cad<=180?`${cad} Schritte pro Minute liegen im günstigen Bereich [1]. Eine pauschale Erhöhung auf 180 bringt dir keinen Vorteil.`:`${cad} Schritte pro Minute sind viel. Bei hohem Tempo ist das normal, es gibt keinen Grund, noch weiter zu erhöhen.`,'werte']);
 (inBand(tr,-3,12)?ok:bad).push(['Rumpfhaltung',inBand(tr,-2,2)?'Aufrecht':sg(tr)+'°',inBand(tr,-3,12)?`Dein Oberkörper ist im Mittel ${fx(Math.abs(tr),1)}° ${tr<0?'nach hinten':'nach vorn'} geneigt${Math.abs(tr)<=2?', also nahezu aufrecht':''}.`:`Dein Oberkörper ist im Mittel ${fx(Math.abs(tr),0)}° ${tr<0?'nach hinten':'nach vorn'} geneigt. Üblich ist eine leichte Neigung nach vorn.`,'notes']);
 if(inBand(el,70,115))ok.push(['Armwinkel',fx(el,0)+'°',`Dein Ellbogen ist im Mittel ${fx(el,0)}° gebeugt. Üblich sind etwa 70 bis 110°.`,'notes']);
 if(REAR&&REARK.ok)ok.push(['Knieachse von hinten','Neutral','Von hinten gesehen knickt dein Knie beim Aufsetzen auf keiner Seite nach innen ein.','vergleich']);
 return [bad,ok]})();
const RET=new Date(Date.now()+42*864e5),RETT=RET.toLocaleDateString('de-AT',{day:'numeric',month:'long'});
const kn=val('knee');
const B={name:esc(PERSON.name)||'Deine Analyse',setup:(PERSON.band==null?'':PERSON.band?'Laufband, ':'Draußen, ')+(NS>1?kmh(SP[0]).replace(' km/h','')+' bis '+kmh(SP[PR]).replace('rund ',''):kmh(SP[0]))+(REAR?', seitlich und hinten':', seitlich'),frames:'Analyse vom '+PERSON.datum,
 headline:HEAD[0],lede:HEAD[1],
 kicknum:fx(val('heel'))+'<small>cm</small>',kicktxt:`So weit vor der Hüfte landet deine Ferse bei ${kmh(SP[PR])}. Elite-Läufer landen 4 bis 9 cm davor.`,
 primary:kmh(SP[PR]),heelcm:fx(val('heel'))+' cm vor der Hüfte',ptype:PT.n,
 noteh:val('heel')>9?'Dein Fuß landet <em>vor</em> dir':'Dein Fuß landet <b>unter dem Körper</b>',
 notelede:`Der Moment, in dem deine ${SEITE} Ferse ${PERSON.band?'das Band':'den Boden'} berührt, als Videobild und als Zeichnung. <span class="b">Blau gestrichelt</span> ist die Haltung von Elite-Läufern, auf deine Beinlänge übertragen.`,
 seitet:(RE?'Rechte':'Linke')+' Körperseite',
 kneelede:`Die Kurve zeigt, wie stark dein Knie während eines Schritts gebeugt ist. Links setzt der Fuß auf, dann trägt das Bein dein Gewicht, danach schwingt es nach vorn. <b>Wichtig ist der erste Punkt:</b> Beim Aufsetzen ist dein Knie ${fx(kn,0)}° gebeugt. ${kn<15?'Elite-Läufer landen mit 17° und federn dadurch mehr ab.':'Das entspricht Elite-Läufern, sie landen mit 17°.'}`,
 ntempi:NS>1?NS+' Tempi':'1 Tempo',ntempiH:['','ein Tempo','zwei Tempi','drei Tempi'][NS],wertbein:`des ${SEITEN} Beins`,
 rearsp:REAR?REAR.tempi.map(kmh).join(' und '):'',vergl:REAR?'Elite-Läufer und Rückansicht':'Elite-Läufer',
 planh:{fuss:SUM[1].length>2?'Vieles stimmt schon, <b>ein Hebel</b> fehlt noch':'Ein Hebel bringt dich <b>am weitesten</b>',takt:'Vieles stimmt schon, dein Hebel ist <b>der Takt</b>',halten:'Dein Laufstil passt, <b>jetzt festigen</b>'}[LEVER],
 planlede2:{fuss:`Um näher an Elite-Läufer heranzukommen, zählt vor allem ein Hebel: Dein Fuß soll näher unter dem Körper aufsetzen. Der Plan hat drei Phasen zu je zwei Wochen. Zwischenziel ist ein Fersenabstand von höchstens ${TARGET} cm bei ${kmh(SP[PR])}, heute sind es ${fx(val('heel'))} cm.`,
  takt:`Dein Fuß landet bereits gut. Der nächste Hebel ist die Schrittfrequenz: Mit etwas kürzeren, schnelleren Schritten sinkt die Belastung pro Schritt. Der Plan hat drei Phasen zu je zwei Wochen, Ziel sind ${TAKT} statt ${val('cad')} Schritte pro Minute bei ${kmh(SP[PR])}.`,
  halten:'Aufsetzpunkt und Schrittfrequenz liegen im günstigen Bereich. Jetzt geht es darum, das auch müde und bei höherem Tempo zu halten. Der Plan hat drei Phasen zu je zwei Wochen und ergänzt dein normales Training.'}[LEVER],
 retestgoal:{fuss:`Ferse bei ${kmh(SP[PR])} höchstens ${TARGET} cm vor der Hüfte. Heute: ${fx(val('heel'))} cm.`,takt:`${TAKT} Schritte pro Minute bei ${kmh(SP[PR])}. Heute: ${val('cad')}.`,halten:`Werte halten: Ferse ${fx(val('heel'))} cm, ${val('cad')} Schritte pro Minute bei ${kmh(SP[PR])}.`}[LEVER],
 cadl:String(CADL(PR)),durT:Math.round(D.ov[PR].n/D.ov[PR].fps)+' Sekunden je Tempo',fpsT:Math.round(D.ov[PR].fps)+' Bilder pro Sekunde',nfT:D.ov[PR].n+' Einzelbilder'};
/* Persönliche Texte von Claude (laufanalyse/ki.py). Fehlen sie, gelten die eingebauten Texte darüber */
const KI=D.ki;
if(KI){B.headline=esc(KI.headline);B.lede=esc(KI.einleitung);B.planh=esc(KI.plan_titel);B.planlede2=esc(KI.plan_einleitung);B.notelede+=' '+esc(KI.aufsetzen);B.kneelede=B.kneelede.replace(/<b>Wichtig.*$/,'')+'<b>'+esc(KI.knie)+'</b>';
 $('kibox').hidden=false;$('kibox').querySelector('.kig').innerHTML=KI.besonders.map((x,i)=>`<div><i>${i+1}</i><h4>${esc(x.titel)}</h4><p>${esc(x.text)}</p></div>`).join('');
 $('kiprofil').textContent=KI.profil;$('kivergl').textContent=KI.vergleich;
 $('kiwoche').hidden=false;$('kiwoche').querySelector('.kig').innerHTML=KI.woche.map(x=>`<div><i>${esc(x.tag)}</i><h4>${esc(x.titel)}</h4><p>${esc(x.text)}</p></div>`).join('')}
document.body.classList.toggle('gut',val('heel')<=9);document.body.classList.toggle('typgut',PT.n==='Cadence Runner');
document.title='Laufanalyse'+(PERSON.name?' '+PERSON.name:'')+', stantioo lab';
if(PERSON.hinweise.length){$('hinweis').hidden=false;$('hinweis').innerHTML='<b>Zur Aufnahme</b>'+PERSON.hinweise.map(h=>`<p>${esc(h)}</p>`).join('')}
document.querySelectorAll('[data-b]').forEach(e=>{const v=B[e.dataset.b];if(v!=null)e.innerHTML=v});
if(NS<2){$('kleg2').style.display='none'}

/* ================= Navigation ================= */
const CH=[['top','Befund'],['notes','Aufsetzen'],['profil','Laufprofil'],['video','Video'],['bahn','Fußbahn'],['knie','Kniewinkel'],['werte','Alle Werte'],['vergleich','Vergleich'],['plan','Plan'],['teilen','App-Beta']];
const nn=i=>String(i+1).padStart(2,'0');
$('steps').innerHTML=CH.map(([id,t],i)=>`<a class="step" href="#${id}" data-id="${id}" title="${t}"><i>${nn(i)}</i><span>${t}</span></a>`).join('');
$('sheet').innerHTML=CH.map(([id,t],i)=>`<a href="#${id}" data-id="${id}"><i>${nn(i)}</i><span>${t}</span><small></small></a>`).join('');
const secs=CH.map(([id])=>$(id));let curIdx=0;
function navUpd(){const y=innerHeight*.4;let k=0;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<y)k=i});curIdx=k;
 const H=document.documentElement.scrollHeight-innerHeight;$('navprog').style.width=(H>0?scrollY/H*100:0)+'%';
 document.querySelectorAll('.step').forEach((a,i)=>{a.classList.toggle('on',i===k);a.classList.toggle('done',i<k)});
 document.querySelectorAll('#sheet a').forEach((a,i)=>{a.classList.toggle('on',i===k);a.classList.toggle('done',i<k)});
 $('menucur').textContent=CH[k][1];const nx=CH[Math.min(k+1,CH.length-1)];
 if(k<CH.length-1){$('navnext').href='#'+nx[0];$('navnextt').textContent=nx[1];$('navnext').firstChild.textContent='Weiter '}else{$('navnext').href='#top';$('navnextt').textContent='Nach oben';$('navnext').firstChild.textContent=''}}
addEventListener('scroll',navUpd,{passive:true});
const sheetT=o=>{$('sheet').classList.toggle('open',o);$('scrim').classList.toggle('open',o)};
$('menubtn').onclick=()=>sheetT(!$('sheet').classList.contains('open'));$('scrim').onclick=()=>sheetT(false);$('sheet').onclick=e=>{if(e.target.closest('a'))sheetT(false)};

/* ================= 00 Einstieg ================= */
function gauge(){const cv=$('gauge'),W=cv.clientWidth,H=96;const [c]=setup(cv,H);const mx=Math.max(30,Math.ceil(Math.max(...SP.map((_,t)=>val('heel',t)))/5)*5+5),X=v=>8+v/mx*(W-16),y=50;
 hatch(c,X(4),y-24,X(9)-X(4),24,`rgba(${BR},.85)`,4);c.fillStyle=BLUE;c.textAlign='center';if(val('heel')>12||val('heel')<1)c.fillText('Ziel',X(6.5),y-29);else{c.textAlign='left';c.fillText('Ziel 4 bis 9 cm',X(9)+8,y-8);c.textAlign='center'}
 for(let v=0;v<=mx;v++){const Lg=v%5===0;c.fillStyle=`rgba(${INK},${Lg?.75:.35})`;c.fillRect(X(v),y,1,Lg?10:5);if(Lg)c.fillText(v,X(v),y+20)}
 c.fillStyle=`rgba(${INK},.5)`;c.fillRect(8,y,W-16,1);
 SP.forEach((s,i)=>{const v=val('heel',i),x=X(v);if(i===PR){c.fillStyle='#C8354A';c.fillRect(x-1,y-28,2,28);c.beginPath();c.moveTo(x-6,y-34);c.lineTo(x+6,y-34);c.lineTo(x,y-26);c.fill();c.fillStyle=WINE;c.fillText(s,x,y-39)}else{c.strokeStyle=`rgba(${INK},.7)`;const dy=(i%2)*13,eng=Math.abs(X(val('heel'))-x)<34;c.strokeRect(x-3.5,y-11-dy,7,7);c.fillStyle=`rgba(${INK},.6)`;if(eng){c.textAlign='right';c.fillText(s,x-8,y-4-dy);c.textAlign='center'}else c.fillText(s,x,y-16-dy)}});
 const h=val('heel');if(h>9){c.strokeStyle=`rgba(${WR},.6)`;c.beginPath();c.moveTo(X(9),y+30);c.lineTo(X(h),y+30);c.moveTo(X(9),y+26);c.lineTo(X(9),y+34);c.moveTo(X(h),y+26);c.lineTo(X(h),y+34);c.stroke();c.fillStyle=WINE;c.fillText('+'+fx(h-9)+' cm über dem Zielbereich',(X(9)+X(h))/2,y+44)}}
function sumRender(){const grp=(title,cls,arr,col)=>`<div><h5 class="${col}"><i style="background:var(--${col==='w'?'wine':'green'})"></i>${title}</h5><div class="sumgrp">${arr.map(([l,b,p,id])=>`<div class="acc ${cls}"><button aria-expanded="false"><span>${l}</span><b>${b}</b><i class="chev"></i></button><div class="body"><div><p>${p}</p><a href="#${id}">Mehr dazu im Abschnitt ↓</a></div></div></div>`).join('')}</div></div>`;
 $('sum').innerHTML=(SUM[0].length?grp(LEVER==='halten'?'Zum Beobachten':'Dein Hebel','bad',SUM[0],'w'):'')+grp('Deine Stärken','ok',SUM[1],'g');$('sum').classList.toggle('eins',!SUM[0].length)}
sumRender();
{const ph={'Ferse vor der Hüfte':'dein Fuß landet nah unter dem Körper','Knie beim Aufsetzen':'dein Knie federt beim Aufsetzen ab','Schrittfrequenz':`deine Schrittfrequenz liegt mit ${val('cad')} pro Minute günstig`,'Rumpfhaltung':'dein Oberkörper ist gut ausgerichtet','Knieachse von hinten':'deine Knieachse bleibt stabil'};
 const g=SUM[1].map(x=>ph[x[0]]).filter(Boolean),j=g.length>1?g.slice(0,-1).join(', ')+' und '+g[g.length-1]:g[0];
 document.querySelector('[data-b=planlede]').innerHTML=g.length?`Du machst schon einiges richtig: ${j}.`:'';
 $('goodrow').innerHTML=SUM[1].map(([l,b])=>`<div class="good"><i></i><span>${l}</span><b>${b}</b></div>`).join('')}
$('sum').onclick=e=>{const b=e.target.closest('.acc>button');if(!b)return;const a=b.parentElement;const o=!a.classList.contains('open');$('sum').querySelectorAll('.acc').forEach(x=>{x.classList.remove('open');x.firstElementChild.setAttribute('aria-expanded',false)});a.classList.toggle('open',o);b.setAttribute('aria-expanded',o)};

/* ================= Foto mit Skelett ================= */
const P=D.pose;
const upAt=(t,f)=>D.ov[t].U[f]||null;
function photoSVG(t,opt={}){const p=P[t],r=p.R,id=p.ideal,[,hip,knee,ank,heel,toe]=r,g=p.ground,on=opt.on,U=upAt(t,p.f);let s='';
 if(opt.ruler){for(let cm=0;cm<=110;cm+=5){const y=g-cm*p.pxcm;s+=`<line x1="14" x2="${cm%10?21:26}" y1="${y}" y2="${y}" stroke="rgba(${INK},.6)"/>`;if(cm%20===0)s+=TX(31,y+3.5,cm,`font-size="10" fill="rgba(${INK},.7)"`)}s+=L([14,g],[14,g-110*p.pxcm],`rgba(${INK},.6)`,1)}
 s+=L([0,g],[540,g],`rgba(${INK},.55)`,1)+L([hip[0],hip[1]-70],[hip[0],g+30],`rgba(${INK},.8)`,1,'3 4');
 [[0,1],[1,2],[2,3]].forEach(([a,b])=>s+=L(id[a],id[b],BLUE,1.6,'6 5'));
 s+=L(hip,knee,'#F5ECE8',1.5)+L(knee,ank,'#F5ECE8',1.5)+L(ank,heel,'#F5ECE8',1.5)+L(heel,toe,'#F5ECE8',1.5);
 if(U){const [ear,sho,elb,wri,h2]=U;s+=L(h2,sho,'#F5ECE8',1.5)+L(sho,ear,'#F5ECE8',1.2,'2 3')+L(sho,elb,'#F5ECE8',1.5)+L(elb,wri,'#F5ECE8',1.5)}
 const yd=g+22;s+=L([hip[0],yd],[heel[0],yd],WINE,1.6)+L([hip[0],yd-6],[hip[0],yd+6],WINE,1.6)+L([heel[0],yd-6],[heel[0],yd+6],WINE,1.6)+L(heel,[heel[0],yd+6],`rgba(${WR},.7)`,1,'2 3');
 s+=TX((hip[0]+heel[0])/2,yd+22,fx(val('heel',t))+' cm',`text-anchor="middle" font-size="15" fill="${WINE}"`);
 if(opt.boxes)opt.boxes.forEach(([pt,n])=>{const a=on===n;s+=`<rect x="${pt[0]-10}" y="${pt[1]-10}" width="20" height="20" fill="${a?'rgba(200,53,74,.92)':'rgba(18,6,9,.6)'}" stroke="${a?WINE:`rgba(${INK},.95)`}" stroke-width="1.3"/>`+TX(pt[0]+15,pt[1]-13,n,`font-size="12" fill="${a?WINE:`rgba(${INK},.95)`}"`)+`<rect class="hit" data-n="${n}" x="${pt[0]-18}" y="${pt[1]-24}" width="48" height="40" fill="transparent"/>`});
 else{[hip,knee,ank,heel].forEach(q=>s+=`<rect x="${q[0]-6}" y="${q[1]-6}" width="12" height="12" fill="rgba(18,6,9,.55)" stroke="#F5ECE8"/>`);if(U)[U[1],U[2]].forEach(q=>s+=`<rect x="${q[0]-6}" y="${q[1]-6}" width="12" height="12" fill="rgba(18,6,9,.55)" stroke="#F5ECE8"/>`)}
 if(opt.label)s+=TX(id[2][0]-12,id[2][1]-24,'Elite',`text-anchor="end" font-size="11" fill="${BLUE}"`);
 return s}
function hero(){$('himg').src=IMG[PR];$('hf').textContent='Einzelbild '+P[PR].f;$('hsvg').innerHTML=photoSVG(PR,{label:true})}

/* ================= 01 Aufsetzen ================= */
let T=PR,hot=null,sel='01';
function notes(t){const v=k=>val(k,t),U=upAt(t,P[t].f),r=P[t].R,er=ER(SP[t]);const ns=[
 {n:'01',st:v('heel')>9?'bad':'ok',h:'Ferse '+fx(v('heel'))+' cm vor der Hüfte',p:v('heel')>9?'Günstig wären 4 bis 9 cm. Je weiter vorn der Fuß aufsetzt, desto stärker bremst jeder Schritt [1].':'Im Bereich von Elite-Läufern (4 bis 9 cm).',pt:r[4]},
 {n:'02',st:v('shank')>3?'bad':'ok',h:'Unterschenkel '+sg(v('shank'))+'° geneigt',p:v('shank')>3?'Das Schienbein zeigt beim Aufsetzen nach vorn. Elite-Läufer landen mit nahezu senkrechtem Unterschenkel (−1°).':'Nahezu senkrecht, so wie bei Elite-Läufern.',pt:r[3]},
 {n:'03',st:v('knee')<15?'bad':'ok',h:'Knie '+fx(v('knee'),0)+'° gebeugt',p:v('knee')<15?'Elite-Läufer landen mit rund 17° und federn den Aufprall dadurch besser ab.':'Ähnlich gebeugt wie bei Elite-Läufern (rund 17°).',pt:r[2]},
 {n:'04',st:er?(v('thigh')>er.thigh+2?'bad':'ok'):'',h:'Oberschenkel '+fx(v('thigh'),0)+'° nach vorn',p:er?`Größter Winkel im Schwung. Elite-Läufer bei ähnlichem Tempo: ${fx(er.thigh,0)}°.`:'Größter Winkel im Schwung. Für dieses Tempo liegt kein Elite-Vergleich vor.',pt:r[1]},
 {n:'05',st:inBand(v('trunk'),-3,12)?'ok':'bad',h:inBand(v('trunk'),-2,2)?'Rumpf aufrecht ('+sg(v('trunk'),1)+'°)':'Rumpf '+fx(Math.abs(v('trunk')),0)+'° '+(v('trunk')<0?'nach hinten':'nach vorn')+' geneigt',p:'Mittel über alle Bilder, gemessen von der Hüfte zur Schulter.',pt:U?U[1]:null}];
 if(U)ns.push({n:'06',st:inBand(v('elbow'),70,115)?'ok':'',h:'Ellbogen '+fx(v('elbow'),0)+'° gebeugt',p:'Mittel über alle Bilder. Üblich sind etwa 70 bis 110°.',pt:U[2]});
 ns.push({n:String(ns.length+1).padStart(2,'0'),st:v('cad')>=CADL(t)-2?'ok':'bad',h:v('cad')+' Schritte pro Minute',p:v('cad')>=CADL(t)-2?'Günstiger Bereich für dieses Tempo. In einer Laborstudie waren die Energiekosten um 170 am geringsten [1].':'Um 170 waren die Energiekosten in einer Laborstudie am geringsten [1].',pt:null});
 return ns}
tempoBtns('tempo',T,i=>{T=i;runNotes()});
function runNotes(){const p=P[T],r=p.R,id=p.ideal,ns=notes(T),[,hip,knee,ank,heel,toe]=r,g=p.ground,U=upAt(T,p.f),on=hot||sel;
 $('pimg').src=IMG[T];$('ptag').innerHTML=kmh(SP[T])+'<br><span class="k2">Bild '+p.f+' von '+D.ov[T].n+'</span>';
 $('psvg').innerHTML=photoSVG(T,{boxes:ns.filter(n=>n.pt).map(n=>[n.pt,n.n]),on,ruler:true});
 let d=L([0,g],[540,g],`rgba(${INK},.7)`,1);for(let x=0;x<540;x+=12)d+=L([x,g],[x-8,g+8],`rgba(${INK},.28)`,1);
 const top=U?Math.min(U[0][1],U[1][1])-40:hip[1]-120;
 d+=L([hip[0],top],[hip[0],g+40],`rgba(${INK},.6)`,1,'3 4')+TX(hip[0]+6,top+12,'Lot durch die Hüfte',`font-size="10" fill="rgba(${INK},.6)"`);
 const rect=(a,b)=>`<rect x="${Math.min(a[0],b[0])}" y="${Math.min(a[1],b[1])}" width="${Math.abs(b[0]-a[0])}" height="${Math.abs(b[1]-a[1])}" fill="none" stroke="rgba(${INK},.3)"/>`;
 d+=rect(hip,knee)+rect(knee,ank);
 [[0,1],[1,2],[2,3],[3,4]].forEach(([a,b])=>d+=L(id[a],id[b],BLUE,1.5,'6 5'));
 if(innerWidth>=1000)d+=TX(id[2][0]-14,id[2][1]-30,'Elite',`text-anchor="end" font-size="10.5" fill="${BLUE}"`);
 d+=L(hip,knee,'#F5ECE8',2)+L(knee,ank,'#F5ECE8',2)+L(ank,heel,'#F5ECE8',2)+L(heel,toe,'#F5ECE8',2);
 if(U){const [ear,sho,elb,wri,h2]=U;d+=L(h2,sho,'#F5ECE8',2)+L(sho,ear,'#F5ECE8',1.4,'3 3')+L(sho,elb,'#F5ECE8',2)+L(elb,wri,'#F5ECE8',2);
  d+=`<circle cx="${ear[0]}" cy="${ear[1]}" r="9" fill="none" stroke="rgba(${INK},.6)"/>`;
  [sho,elb,wri].forEach(q=>d+=`<circle cx="${q[0]}" cy="${q[1]}" r="3.5" fill="${BG}" stroke="#F5ECE8" stroke-width="1.5"/>`);
  // Rumpfwinkel zur Senkrechten
  d+=L(h2,[h2[0],h2[1]-120],`rgba(${INK},.4)`,1,'2 3');
  // Ellbogenwinkel
  const a1=Math.atan2(sho[1]-elb[1],sho[0]-elb[0]),a2=Math.atan2(wri[1]-elb[1],wri[0]-elb[0]),R1=26;let da=a2-a1;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
  d+=`<path d="M ${elb[0]+R1*Math.cos(a1)} ${elb[1]+R1*Math.sin(a1)} A ${R1} ${R1} 0 0 ${da>0?1:0} ${elb[0]+R1*Math.cos(a2)} ${elb[1]+R1*Math.sin(a2)}" fill="none" stroke="${GREEN}" stroke-width="1.4"/>`}
 [hip,knee,ank,heel].forEach(q=>d+=`<circle cx="${q[0]}" cy="${q[1]}" r="3.5" fill="${BG}" stroke="#F5ECE8" stroke-width="1.5"/>`);
 const ang=Math.atan2(ank[0]-knee[0],ank[1]-knee[1]),R0=70;
 d+=L(knee,[knee[0],knee[1]+R0+20],`rgba(${INK},.45)`,1,'2 3')+`<path d="M ${knee[0]} ${knee[1]+R0} A ${R0} ${R0} 0 0 0 ${knee[0]+R0*Math.sin(ang)} ${knee[1]+R0*Math.cos(ang)}" fill="none" stroke="${WINE}" stroke-width="1.4"/>`;
 d+=TX(knee[0]+R0*Math.sin(ang/2)+8,knee[1]+R0*Math.cos(ang/2)+14,sg(val('shank',T))+'°',`font-size="11" fill="${WINE}"`);
 const yd2=g+56;d+=L([hip[0],yd2],[heel[0],yd2],WINE,1.4)+L([hip[0],yd2-7],[hip[0],yd2+7],WINE,1.4)+L([heel[0],yd2-7],[heel[0],yd2+7],WINE,1.4)+L(heel,[heel[0],yd2+7],`rgba(${WR},.6)`,1,'2 3');
 d+=TX((hip[0]+heel[0])/2,yd2-8,fx(val('heel',T))+' cm',`text-anchor="middle" font-size="12" fill="${WINE}"`);
 const K=innerWidth<1000?1.7:1,tag=(pt,dx,dy,n,txt)=>{const x=Math.max(6,pt[0]+dx-(K>1?40:0)),y=pt[1]+dy,a=on===n,tw=txt.length*6.4*K;return L(pt,[Math.min(pt[0]-4,x+28*K+tw+4),y-4*K],a?WINE:`rgba(${INK},.6)`,1)+`<rect x="${x-1}" y="${y-13*K}" width="${22*K}" height="${16*K}" fill="${a?'#C8354A':BG}" stroke="${a?WINE:`rgba(${INK},.8)`}"/>`+TX(x+10*K,y-3*K+2,n,`text-anchor="middle" font-size="10" fill="#F5ECE8"`)+TX(x+28*K,y-3*K+2,txt,`font-size="10.5" fill="${a?WINE:`rgba(${INK},.85)`}"`)+`<rect class="hit" data-n="${n}" x="${x-6}" y="${y-20*K}" width="${(36+txt.length*7)*K}" height="${28*K}" fill="transparent"/>`};
 d+=tag(heel,K>1?-210:-170,K>1?100:44,'01','Ferse')+tag(ank,-200,-30,'02','Schienbein')+tag(knee,-210,-6,'03',fx(val('knee',T),0)+'° Knie')+tag(hip,-200,-24,'04',fx(val('thigh',T),0)+'° vor');
 if(U){d+=tag(U[1],-200,-30,'05','Rumpf '+fx(val('trunk',T),1)+'°');d+=tag(U[2],-180,40,'06',(K>1?'Arm ':'Ellbogen ')+fx(val('elbow',T),0)+'°')}
 else d+=tag(r[0],-200,-20,'05','Rumpf');
 const nar=innerWidth<1000,dv=$('dsvg');dv.setAttribute('viewBox',nar?`0 ${U?60:250} 540 ${U?720:540}`:'0 0 540 760');dv.innerHTML=K>1?d.replace(/font-size="([\d.]+)"/g,(m,v)=>`font-size="${(v*K).toFixed(1)}"`).replace(/stroke-width="([\d.]+)"/g,(m,v)=>`stroke-width="${(v*1.4).toFixed(1)}"`):d;
 $('list').innerHTML=ns.map(nt=>`<div class="note ${nt.st} ${sel===nt.n?'sel open':''} ${hot===nt.n?'on':''}" data-n="${nt.n}"><span class="n">${nt.n}</span><div><h4>${nt.h}</h4><p>${nt.p}</p></div></div>`).join('')}
const pick=n=>{sel=n;hot=null;runNotes()};
$('list').addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const n=e.target.closest('.note');const v=n?n.dataset.n:null;if(v!==hot){hot=v;runNotes()}});
$('list').addEventListener('pointerleave',()=>{hot=null;runNotes()});
$('list').addEventListener('click',e=>{const n=e.target.closest('.note');if(n)pick(n.dataset.n)});
$('notesbox').addEventListener('click',e=>{const h=e.target.closest('.hit');if(!h)return;pick(h.dataset.n);if(innerWidth<1000){const el=$('list').querySelector(`[data-n="${h.dataset.n}"]`);el&&el.scrollIntoView({block:'nearest',behavior:'smooth'})}});
$('notesbox').addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const h=e.target.closest('.hit');const v=h?h.dataset.n:null;if(v!==hot){hot=v;runNotes()}});
$('nview').onclick=e=>{const b=e.target.closest('button');if(!b)return;[...$('nview').children].forEach(x=>x.classList.toggle('on',x===b));$('notesbox').classList.toggle('drawmode',b.dataset.v==='draw')};
$('nview').classList.add('seg2');

/* ================= 02 Laufprofil ================= */
$('plist').innerHTML='<h5>'+(NS>1?'Dein Profil je Tempo':'Dein Profil')+'</h5>'+SP.map((s,t)=>`<div class="row" data-t="${t}"><span class="chip">Bei ${kmh(s)}</span><span class="pn ${typeOf(t).n==='Cadence Runner'?'g':typeOf(t).n===PT.n?'w':''}">${typeOf(t).n}</span></div>`).join('')+(PT.n==='Cadence Runner'?'':`<div class="row goal" data-goal="1"><span class="chip">${(LEVER==='fuss'?TARGET<12&&val('cad')>=CADL(PR):TAKT>=CADL(PR))?'Ziel nach 6 Wochen':'Ziel auf lange Sicht'}</span><span class="pn b">Cadence Runner</span></div>`);
const mine=new Set(SP.map((_,t)=>typeOf(t).n));let qHi=null;
$('types').innerHTML=TYPES.map((x,i)=>{const on=x.n===PT.n,half=!on&&mine.has(x.n),goal=x.n==='Cadence Runner'&&!on;return `<div class="type ${on?'on':''} ${half?'half':''}" data-n="${x.n}"><div class="ph" style="margin:0"><span>0${i+1}</span><span>${on?'<span class="st bad">Dein Profil</span>':half?'<span class="st">Bei '+SP.filter((_,t)=>typeOf(t).n===x.n).map(kmh).join(', ')+'</span>':goal?'<span class="st" style="border-color:var(--blue);color:var(--blue)">Ziel</span>':''}</span></div><h4>${x.n}</h4><p>${x.d}</p><div class="rule2">${x.r}</div></div>`}).join('');
$('tdots').innerHTML=TYPES.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('');
$('types').addEventListener('scroll',()=>{const el=$('types'),mid=el.scrollLeft+el.clientWidth/2;let i=0,bd=1e9;[...el.children].forEach((c,j)=>{const d=Math.abs(c.offsetLeft+c.offsetWidth/2-mid);if(d<bd){bd=d;i=j}});[...$('tdots').children].forEach((d,j)=>d.classList.toggle('on',j===i))},{passive:true});
$('types').onclick=e=>{const t=e.target.closest('.type');if(!t)return;qHi=qHi===t.dataset.n?null:t.dataset.n;document.querySelectorAll('.type').forEach(x=>x.style.outline=x.dataset.n===qHi?'2px solid '+(innerWidth<1000?'transparent':'rgba(30,18,22,.6)'):'');quad()};
$('plist').onclick=e=>{const r=e.target.closest('.row');if(!r)return;qHi=r.dataset.goal?'Cadence Runner':typeOf(+r.dataset.t).n;quad()};
function quad(){return withPal('quad',quad0)}
function quad0(){const cv=$('quad'),W=cv.clientWidth,H=Math.min(440,Math.max(260,W*.5));const [c]=setup(cv,H);
 const Lm=48,B=H-30,X=v=>Lm+v/32*(W-Lm-10),Y=v=>B-(v-150)/40*(B-10);
 const Q=[[Lm,10,X(12)-Lm,Y(CADL(PR))-10,'Cadence Runner'],[X(12),10,W-10-X(12),Y(CADL(PR))-10,'Overstrider'],[Lm,Y(CADL(PR)),X(12)-Lm,B-Y(CADL(PR)),'Bouncer'],[X(12),Y(CADL(PR)),W-10-X(12),B-Y(CADL(PR)),'Long Strider']];
 Q.forEach(([x,y,w,h,n])=>{if(n===PT.n)hatch(c,x,y,w,h,'rgba(200,53,74,.22)',6);if(n==='Cadence Runner'){c.fillStyle=`rgba(${BR},.08)`;c.fillRect(x,y,w,h)}if(qHi===n){c.fillStyle=`rgba(${INK},.08)`;c.fillRect(x,y,w,h);c.strokeStyle=`rgba(${INK},.8)`;c.lineWidth=1.5;c.strokeRect(x+1,y+1,w-2,h-2);c.lineWidth=1}});
 c.strokeStyle=`rgba(${INK},.35)`;c.strokeRect(Lm,10,W-Lm-10,B-10);
 c.setLineDash([3,4]);c.strokeStyle=`rgba(${INK},.5)`;c.beginPath();c.moveTo(X(12),10);c.lineTo(X(12),B);c.moveTo(Lm,Y(CADL(PR)));c.lineTo(W-10,Y(CADL(PR)));c.stroke();c.setLineDash([]);
 c.font='12px '+MONO;[['Cadence Runner',Lm+10,30,BLUE],['Overstrider',X(12)+10,30,PT.n==='Overstrider'?WINE:`rgba(${INK},.6)`],['Bouncer',Lm+10,B-10,`rgba(${INK},.6)`],['Long Strider',X(12)+10,B-10,`rgba(${INK},.6)`]].forEach(([t,x,y,col])=>{c.fillStyle=t===PT.n?WINE:col;c.textAlign='left';c.fillText(t,x,y)});
 c.font=CF+'px '+MONO;c.fillStyle=`rgba(${INK},.5)`;c.textAlign='center';[0,6,12,18,24].forEach(v=>c.fillText(v,X(v),H-8));if(W>520){c.textAlign='right';c.fillText('Ferse vor der Hüfte, cm',W-14,H-8)}
 c.textAlign='right';[150,160,170,180,190].forEach(v=>c.fillText(v,Lm-6,Y(v)+3));
 c.save();c.translate(12,(B+10)/2);c.rotate(-Math.PI/2);c.textAlign='center';c.fillText('Schritte pro Minute',0,0);c.restore();
 const Pp=SP.map((s,i)=>[X(Math.min(31,val('heel',i))),Y(Math.max(151,Math.min(189,val('cad',i))))]);
 const tg=[X(7),Y(Math.max(172,Math.min(185,val('cad'))))];if(PT.n!=='Cadence Runner'){c.strokeStyle=BLUE;c.setLineDash([5,4]);c.lineWidth=1.3;c.beginPath();c.moveTo(Pp[PR][0]-(Pp[PR][0]>tg[0]?6:-6),Pp[PR][1]);c.lineTo(tg[0]+8,tg[1]);c.stroke();c.setLineDash([]);
 c.beginPath();c.moveTo(tg[0]+8,tg[1]);c.lineTo(tg[0]+15,tg[1]-4);c.lineTo(tg[0]+15,tg[1]+4);c.fillStyle=BLUE;c.fill();
 c.strokeStyle=BLUE;c.strokeRect(tg[0]-6,tg[1]-6,12,12);c.fillStyle=BLUE;c.textAlign='center';c.fillText('Ziel',tg[0],tg[1]-12)}
 if(NS>1){c.strokeStyle=`rgba(${WR},.6)`;c.lineWidth=1;c.beginPath();Pp.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()}
 Pp.forEach((p,i)=>{c.fillStyle=i===PR||NS===1?WINE:i?WINE:BG;c.strokeStyle=WINE;c.beginPath();c.arc(p[0],p[1],5,0,7);c.fill();c.stroke();c.fillStyle=`rgba(${INK},.9)`;const eng=Pp.some((q,j)=>j>i&&Math.abs(q[0]-p[0])<80&&Math.abs(q[1]-p[1])<14),re=p[0]+70>W-10;c.textAlign=eng?'center':re?'right':'left';c.fillText(kmh(SP[i]),eng?p[0]-6:re?p[0]-10:p[0]+10,eng?p[1]+20:p[1]+4)})}

/* ================= 03 Video ================= */
const RUHE=matchMedia('(prefers-reduced-motion:reduce)').matches;
const V={view:'side',t:PR,rt:0,rate:1,lay:{skel:true,upper:true,ideal:true,lot:true,trail:true},rlay:{axes:true,mid:true,spur:true},hold:-1,last:null,playing:false};
const vcv=$('vcv');
/* Ersatz, wo Videos gesperrt sind (Vorschau in der Claude-App) oder nicht anlaufen: derselbe Lauf als Einzelbilder, bedient sich wie ein Video */
const FILM={i:null,t:0,seit:0,playbackRate:1,paused:true,fps:30,duration:0,
 laden(o,fps){this.fps=fps/o.schritt;this.i=o.bilder.map(b=>{const m=new Image();m.decoding='async';m.src='data:image/jpeg;base64,'+b;return m});this.duration=this.i.length/this.fps;this.t=0;this.seit=performance.now();this.alt=-1},
 get currentTime(){return this.paused||!this.duration?this.t:(this.t+(performance.now()-this.seit)/1000*this.playbackRate)%this.duration},
 set currentTime(v){this.t=Math.max(0,Math.min(v,this.duration-.001));this.seit=performance.now()},
 play(){if(this.paused){this.seit=performance.now();this.paused=false}return Promise.resolve()},
 pause(){this.t=this.currentTime;this.paused=true},
 tempo(r){this.currentTime=this.currentTime;this.playbackRate=r},
 malen(){const k=Math.min(this.i.length-1,Math.floor(this.currentTime*this.fps+.01)),m=this.i[k];if(k===this.alt||!m.complete||!m.naturalWidth)return;const c=$('vbild');if(c.width!==m.naturalWidth){c.width=m.naturalWidth;c.height=m.naturalHeight}c.getContext('2d').drawImage(m,0,0);this.alt=k}};
const vfilm=$('vid');let vid=vfilm,vuhr=0;
function ersatz(){if(vid===FILM)return;clearTimeout(vuhr);vid=FILM;vfilm.pause();vfilm.style.visibility='hidden';filmLaden();FILM.playbackRate=V.rate;if(V.playing)FILM.play()}
const filmLaden=()=>{const s=V.view==='side';FILM.laden((s?D.filme:D.filmeHinten)[s?V.t:V.rt],curOv().fps)};
const vtempo=r=>{if(vid===FILM)FILM.tempo(r);else vid.playbackRate=r};
/* Kommt nach zwei Sekunden kein Bild, übernimmt der Ersatz. Abgelehntes Abspielen (Stromsparmodus) ebenso. */
const vstart=()=>{if(vid===vfilm&&vfilm.readyState<2){clearTimeout(vuhr);vuhr=setTimeout(()=>{if(vfilm.readyState<2)ersatz()},2000)}vid.play().catch(e=>{if(e.name!=='AbortError')ersatz()})};
vfilm.addEventListener('error',ersatz);
const PLAY='<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',PAUSE='<svg viewBox="0 0 24 24"><path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/></svg>';
const views=[['side','Seitlich']].concat(REAR?[['rear','Von hinten']]:[]);
if(views.length<2)$('vviewwrap').style.display='none';
segBtns('vview',views.map(v=>v[1]),0,i=>{V.view=views[i][0];vTempo();drawLay();loadV()});
function vTempo(){const labs=V.view==='side'?SP:REAR.tempi;$('vtempowrap').style.display=labs.length<2?'none':'';const cur=V.view==='side'?V.t:V.rt;segBtns('vtempo',labs.map(kmh),cur,i=>{if(V.view==='side')V.t=i;else V.rt=i;loadV()})}
vTempo();
const LAYS={side:[['skel','Bein','#F5ECE8'],['upper','Oberkörper und Arm','#F5ECE8'],['ideal','Elite-Bein',BLUE],['lot','Lot durch die Hüfte',`rgba(${INK},.6)`],['trail','Fersenspur',WINE]],rear:[['axes','Beinachsen','#F5ECE8'],['mid','Körpermitte',BLUE],['spur','Fußspur',WINE]]};
function drawLay(){const lay=V.view==='side'?V.lay:V.rlay;$('vlay').innerHTML=LAYS[V.view].map(([k,l,col])=>`<button class="btn sm lay ${lay[k]?'on':''}" data-k="${k}"><span class="sw" style="color:${col}"></span>${l}</button>`).join('')}drawLay();
$('vlay').onclick=e=>{const b=e.target.closest('button');if(!b)return;const lay=V.view==='side'?V.lay:V.rlay;lay[b.dataset.k]=!lay[b.dataset.k];drawLay()};
const setPlay=p=>{V.playing=p;$('vpp').setAttribute('aria-label',p?'Pause':'Abspielen');$('vpp').innerHTML=p?PAUSE:PLAY;$('vwrap').classList.toggle('playing',p);if(p){vtempo(V.rate);vstart()}else vid.pause()};
$('vpp').onclick=()=>setPlay(!V.playing);$('vbig').onclick=()=>setPlay(true);
$('vrate').onclick=()=>{V.rate=V.rate===1?.5:V.rate===.5?.25:1;$('vrate').textContent=fx(V.rate,V.rate===1?0:V.rate===.5?1:2).replace(/,0+$/,'')+'×';vtempo(V.rate)};
$('vbar').onclick=e=>{const b=$('vbar').getBoundingClientRect();vid.currentTime=(e.clientX-b.left)/b.width*(vid.duration||8)};
function curOv(){return V.view==='side'?D.ov[V.t]:REAR.ov[V.rt]}
function loadV(){V.last=null;if(vid===FILM)filmLaden();else vid.src=V.view==='side'?VID[V.t]:RVID[V.rt];vtempo(V.rate);const ov=curOv(),n=(ov.R||ov.P).length;$('vmarks').innerHTML=(ov.ic||[]).map(x=>`<u style="left:${x.f/n*100}%"></u>`).join('');V.hold=-1;if(V.playing)vstart();ro(0)}
function ro(f){if(V.view==='rear'){const r=REAR;$('vro').innerHTML=`<div><div class="k">Einzelbild</div><div class="v">${f}<span class="k3" style="font-size:11px"> / ${curOv().n}</span></div></div><div><div class="k">Tempo</div><div class="v">${REAR.tempi[V.rt]}<span class="k3" style="font-size:11px"> km/h</span></div></div><div><div class="k">Fuß zur Mitte, links</div><div class="v">${fx(r.L[V.rt])}<span class="k3"> cm</span></div></div><div><div class="k">Fuß zur Mitte, rechts</div><div class="v">${fx(r.R[V.rt])}<span class="k3"> cm</span></div></div>`;return}
 $('vro').innerHTML=`<div><div class="k">Einzelbild</div><div class="v">${f}<span class="k3" style="font-size:11px"> / ${curOv().n}</span></div></div><div><div class="k">Letztes Aufsetzen</div><div class="v w">${V.last?fx(V.last.cm)+'<span style="font-size:11px"> cm</span>':'Noch keins'}</div></div><div><div class="k">Median bei ${kmh(SP[V.t])}</div><div class="v">${fx(val('heel',V.t))}<span class="k3" style="font-size:11px"> cm</span></div></div><div><div class="k">Zielbereich</div><div class="v b">4 bis 9<span style="font-size:11px"> cm</span></div></div>`}
let lastF=-1;
function vdraw(){const W=vcv.clientWidth,H=vcv.clientHeight;if(!W||!H)return;const r=devicePixelRatio||1;if(vcv.width!==Math.round(W*r)||vcv.height!==Math.round(H*r)){vcv.width=Math.round(W*r);vcv.height=Math.round(H*r)}
 const ov=curOv(),VW=ov.w||540,VH=ov.h||760;const c=vcv.getContext('2d');c.setTransform(r*W/VW,0,0,r*H/VH,0,0);c.clearRect(0,0,VW,VH);
 const n=(ov.R||ov.P).length,f=Math.min(n-1,Math.max(0,Math.floor(vid.currentTime*ov.fps+.3)));$('vprog').style.width=(vid.duration?vid.currentTime/vid.duration*100:0)+'%';
 if(V.view==='rear'){const q=ov.P[f];if(q){const mid=(q.L[0][0]+q.R[0][0])/2;
   if(V.rlay.mid){c.setLineDash([4,4]);c.strokeStyle=BLUE;c.lineWidth=1.4;c.beginPath();c.moveTo(mid,0);c.lineTo(mid,VH);c.stroke();c.setLineDash([])}
   if(V.rlay.axes){[['L',GREEN],['R',WINE]].forEach(([s,col])=>{const p=q[s];c.strokeStyle=col;c.lineWidth=2;c.beginPath();p.forEach((pt,i)=>i?c.lineTo(pt[0],pt[1]):c.moveTo(pt[0],pt[1]));c.stroke();p.slice(0,3).forEach(pt=>{c.fillStyle='rgba(18,6,9,.6)';c.fillRect(pt[0]-6,pt[1]-6,12,12);c.strokeStyle=col;c.lineWidth=1.3;c.strokeRect(pt[0]-6,pt[1]-6,12,12)})});c.strokeStyle='#F5ECE8';c.lineWidth=1.5;c.beginPath();c.moveTo(...q.L[0]);c.lineTo(...q.R[0]);c.stroke();if(q.sho){c.beginPath();c.moveTo(...q.sho[0]);c.lineTo(...q.sho[1]);c.stroke()}}
   if(V.rlay.spur){(ov.ic||[]).filter(x=>x.f<=f&&f-x.f<.66*ov.fps).forEach(x=>{const qq=ov.P[x.f];if(!qq)return;const h=qq[x.side][3];c.fillStyle=x.side==='L'?GREEN:WINE;c.beginPath();c.arc(h[0],h[1],6,0,7);c.fill()})}}
  if(f!==lastF){lastF=f;ro(f)}return}
 const R=ov.R[f];if(!R)return;const [,hip,knee,ank,heel,toe]=R;const g=ov.ground;
 c.lineWidth=1;c.strokeStyle=`rgba(${INK},.5)`;c.beginPath();c.moveTo(0,g);c.lineTo(540,g);c.stroke();
 if(V.lay.lot){c.setLineDash([3,4]);c.strokeStyle=`rgba(${INK},.7)`;c.beginPath();c.moveTo(hip[0],hip[1]-200);c.lineTo(hip[0],g+20);c.stroke();c.setLineDash([])}
 if(V.lay.trail){for(let k=1;k<36;k++){const q=ov.R[f-k];if(!q)continue;c.fillStyle=`rgba(${WR},${.9-k/40})`;c.fillRect(q[4][0]-1.5,q[4][1]-1.5,3,3)}}
 const ic=ov.ic.filter(x=>x.f<=f).pop();if(ic)V.last=ic;
 if(V.lay.ideal&&ic&&f-ic.f<.4*ov.fps){const id=ic.ideal;c.setLineDash([6,5]);c.strokeStyle=BLUE;c.lineWidth=1.8;c.beginPath();id.slice(0,4).forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.setLineDash([])}
 const U=upAt(V.t,f);
 if(V.lay.upper&&U){const [ear,sho,elb,wri,h2]=U;c.strokeStyle=FG;c.lineWidth=2;c.beginPath();c.moveTo(...h2);c.lineTo(...sho);c.lineTo(...elb);c.lineTo(...wri);c.stroke();c.setLineDash([3,3]);c.beginPath();c.moveTo(...sho);c.lineTo(...ear);c.stroke();c.setLineDash([]);
  [sho,elb].forEach(p=>{c.fillStyle='rgba(18,6,9,.6)';c.lineWidth=1.3;c.fillRect(p[0]-7,p[1]-7,14,14);c.strokeRect(p[0]-7,p[1]-7,14,14)});
  c.font='600 14px '+MONO;c.fillStyle=GREEN;c.textAlign='left';c.fillText(fx(ang2(sho,elb,wri),0)+'°',elb[0]+12,elb[1]+5)}
 if(V.lay.skel){c.strokeStyle=FG;c.lineWidth=2;c.beginPath();[hip,knee,ank,heel,toe].forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();
  [hip,knee,ank].forEach(p=>{c.fillStyle='rgba(18,6,9,.6)';c.strokeStyle='#F5ECE8';c.lineWidth=1.3;c.fillRect(p[0]-7,p[1]-7,14,14);c.strokeRect(p[0]-7,p[1]-7,14,14)})}
 if(ic&&f-ic.f<.4*ov.fps){const y=g+8;c.strokeStyle=WINE;c.lineWidth=1.6;c.beginPath();c.moveTo(R[1][0],y);c.lineTo(R[4][0],y);c.moveTo(R[1][0],y-6);c.lineTo(R[1][0],y+6);c.moveTo(R[4][0],y-6);c.lineTo(R[4][0],y+6);c.stroke();
  c.font='600 16px '+MONO;c.fillStyle=WINE;c.textAlign='left';c.fillText(fx(ic.cm)+' cm',Math.max(R[1][0],R[4][0])+12,y-10)}
 if(f!==lastF){lastF=f;ro(f)}
 if(ic&&f-ic.f<4&&V.hold!==ic.f&&V.playing&&!RUHE){V.hold=ic.f;vid.pause();setTimeout(()=>{if(V.playing)vstart()},650)}}
(function loop(){if(vid===FILM)FILM.malen();vdraw();requestAnimationFrame(loop)})();
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){if(!V.seen){V.seen=1;if(!RUHE)setPlay(true)}else if(V.playing)vstart()}else vid.pause()}),{threshold:.3});io.observe($('vwrap'));
$('vpp').innerHTML=PLAY;

/* ================= 04 Fußbahn ================= */
const LOOPS=D.ov.map(ov=>{const fs=ov.ic.map(x=>x.f),gaps=fs.slice(1).map((b,i)=>b-fs[i]).sort((a,b)=>a-b),mg=gaps[gaps.length>>1];const strides=[];
 for(let i=0;i<fs.length-1;i++){const a=fs[i],b=fs[i+1];if(b-a>1.4*mg)continue;const pts=[];for(let f=a;f<b;f++){const r=ov.R[f];if(r)pts.push([(r[4][0]-r[1][0])/ov.pxcm,Math.max(0,(ov.ground-r[4][1])/ov.pxcm)])}
  if(pts.length<10)continue;strides.push(Array.from({length:60},(_,j)=>pts[Math.round(j*(pts.length-1)/59)]))}
 const loop=Array.from({length:60},(_,j)=>[med(strides.map(s=>s[j][0])),med(strides.map(s=>s[j][1]))]);
 const sm=loop.map((p,j)=>{let sx=0,sy=0;for(let k=-2;k<=2;k++){const q=loop[(j+k+60)%60];sx+=q[0];sy+=q[1]}return [sx/5,sy/5]});
 const raw=[];ov.R.forEach(r=>{if(r)raw.push([(r[4][0]-r[1][0])/ov.pxcm,Math.max(0,(ov.ground-r[4][1])/ov.pxcm)])});return {loop:sm,raw,n:strides.length}});
let BT=PR,lhov=-1,lgeo=null;tempoBtns('btempo',PR,i=>{BT=i;loopChart()});
const phaseOf=(j,lp)=>{const back=lp.indexOf(lp.reduce((m,p)=>p[0]<m[0]?p:m));return j<4?'Aufsetzen':j<back-3?`Stützphase, Fuß am ${BODEN}`:j<=back+2?'Abdruck':'Schwung nach vorn'};
function loopChart(){return withPal('loop',loopChart0)}
function loopChart0(){const cv=$('loop'),W=cv.clientWidth,H=Math.round(Math.min(520,Math.max(300,W*.5)));const [c]=setup(cv,H);
 const LM=l=>Math.max(...LOOPS.flatMap(L=>L.loop.map(l))),y1=Math.max(60,Math.ceil((LM(p=>p[1])+8)/20)*20),x0=-Math.max(60,Math.ceil((LM(p=>-p[0])+6)/10)*10),x1=Math.max(40,Math.ceil((LM(p=>p[0])+14)/10)*10),X=v=>64+(v-x0)/(x1-x0)*(W-90),Y=v=>H-40-v/y1*(H-80);lgeo={X,Y};
 const NW=W<600;for(let v=Math.ceil(x0/20)*20;v<=x1;v+=NW?20:10){c.fillStyle=`rgba(${INK},${v?.3:.6})`;c.textAlign='center';c.fillText((v>0?'+':'')+(v<0?'−'+Math.abs(v):v),X(v),H-14)}
 c.strokeStyle=`rgba(${INK},.6)`;c.beginPath();c.moveTo(X(x0),Y(0));c.lineTo(X(x1),Y(0));c.stroke();for(let x=X(x0);x<X(x1);x+=10){c.beginPath();c.moveTo(x,Y(0));c.lineTo(x-6,Y(0)+6);c.strokeStyle=`rgba(${INK},.2)`;c.stroke()}
 for(let v=20;v<=y1;v+=20){c.fillStyle=`rgba(${INK},.35)`;c.textAlign='right';c.fillText(v+' cm',X(x0)-4,Y(v)+3)}
 hatch(c,X(4),Y(6),X(9)-X(4),Y(0)-Y(6),`rgba(${BR},.9)`,4);c.strokeStyle=BLUE;c.strokeRect(X(4),Y(6),X(9)-X(4),Y(0)-Y(6));c.fillStyle=BLUE;c.textAlign='center';if(!NW)c.fillText('Elite 4 bis 9',(X(4)+X(9))/2,Y(6)-6);
 c.setLineDash([3,4]);c.strokeStyle=`rgba(${INK},.7)`;c.beginPath();c.moveTo(X(0),Y(y1));c.lineTo(X(0),Y(0)+10);c.stroke();c.setLineDash([]);c.fillStyle=`rgba(${INK},.8)`;c.textAlign='left';c.fillText('Hüfte',X(0)+6,Y(y1)+10);
 if(!NW){c.fillStyle=`rgba(${INK},.45)`;c.textAlign='left';c.fillText('← hinter dem Körper',X(x0)+4,Y(y1)+10);c.textAlign='right';c.fillText('vor dem Körper →',X(x1),Y(y1)+10)}
 LOOPS[BT].raw.forEach(([x,y])=>{c.fillStyle=`rgba(${INK},.13)`;c.fillRect(X(x)-1,Y(y)-1,2,2)});
 LOOPS.forEach((L2,t)=>{if(t===BT)return;c.strokeStyle=`rgba(${INK},.25)`;c.lineWidth=1;c.beginPath();L2.loop.forEach(([x,y],j)=>j?c.lineTo(X(x),Y(y)):c.moveTo(X(x),Y(y)));c.closePath();c.stroke()});
 const lp=LOOPS[BT].loop;c.strokeStyle=FG;c.lineWidth=2;c.beginPath();lp.forEach(([x,y],j)=>j?c.lineTo(X(x),Y(y)):c.moveTo(X(x),Y(y)));c.closePath();c.stroke();
 [8,22,36,50].forEach(j=>{const a=lp[j],b=lp[(j+1)%60],an=Math.atan2(Y(b[1])-Y(a[1]),X(b[0])-X(a[0]));c.save();c.translate(X(a[0]),Y(a[1]));c.rotate(an);c.beginPath();c.moveTo(6,0);c.lineTo(-3,-4);c.lineTo(-3,4);c.closePath();c.fillStyle=FG;c.fill();c.restore()});
 const back=lp.reduce((m,p)=>p[0]<m[0]?p:m),top=lp.reduce((m,p)=>p[1]>m[1]?p:m);
 const call=(p,dx,dy,txt,col)=>{c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(X(p[0]),Y(p[1]));c.lineTo(X(p[0])+dx,Y(p[1])+dy);c.stroke();c.fillStyle=col;c.textAlign=dx<0?'right':'left';c.fillText(txt,X(p[0])+dx+(dx<0?-4:4),Y(p[1])+dy+3)};
 if(!NW)call(back,40,26,'Abdruck, '+fx(Math.abs(back[0]),0)+' cm hinter der Hüfte',`rgba(${INK},.8)`);
 if(!NW)call(top,30,-14,'Schwung, höchster Punkt '+fx(top[1],0)+' cm',`rgba(${INK},.8)`);
 const hx=val('heel',BT);c.fillStyle=WINE;c.beginPath();c.arc(X(hx),Y(0),6,0,7);c.fill();
 c.strokeStyle=WINE;c.lineWidth=1.5;const yy=Y(0)+22;c.beginPath();c.moveTo(X(0),yy);c.lineTo(X(hx),yy);c.moveTo(X(0),yy-6);c.lineTo(X(0),yy+6);c.moveTo(X(hx),yy-6);c.lineTo(X(hx),yy+6);c.stroke();
 c.font='13px '+MONO;c.fillStyle=WINE;c.textAlign='left';c.fillText(NW?fx(hx)+' cm':'Aufsetzen '+fx(hx)+' cm',X(hx)+10,Y(0)-10);
 if(lhov>=0){const p=lp[lhov];c.fillStyle=FG;c.beginPath();c.arc(X(p[0]),Y(p[1]),5,0,7);c.fill();c.strokeStyle=`rgba(${INK},.35)`;c.lineWidth=1;c.beginPath();c.moveTo(X(p[0]),Y(p[1]));c.lineTo(X(p[0]),Y(0));c.stroke()}
 $('lside').innerHTML=`<div class="item"><div class="k">Aufsetzen, ${kmh(SP[BT])}</div><div class="v w">${fx(hx)}<small>cm vor der Hüfte</small></div><p>${hx>9?fx(hx-9)+' cm vor dem Zielbereich':'Im Zielbereich'}</p></div>
 <div class="item"><div class="k">Abdruck</div><div class="v">${fx(Math.abs(back[0]),0)}<small>cm hinter der Hüfte</small></div><p>So weit reicht das Bein nach hinten</p></div>
 <div class="item"><div class="k">Höchster Punkt der Ferse</div><div class="v">${fx(top[1],0)}<small>cm über dem ${BODEN}</small></div><p>Im Schwung</p></div>
 <div class="item"><div class="k">Ausgewertete Schritte</div><div class="v">${LOOPS[BT].n}</div><p>Linie: Median, Punkte: Einzelbilder</p></div>`}
$('loop').addEventListener('pointermove',e=>{if(!lgeo)return;const b=$('loop').getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top,lp=LOOPS[BT].loop;let bi=-1,bd=1e9;lp.forEach((p,j)=>{const d=(lgeo.X(p[0])-mx)**2+(lgeo.Y(p[1])-my)**2;if(d<bd){bd=d;bi=j}});
 const t=$('ltip');if(bd>1600){lhov=-1;t.style.display='none'}else{lhov=bi;const p=lp[bi];t.style.display='block';t.innerHTML=`${phaseOf(bi,lp)}<br><span class="w">${p[0]>=0?fx(p[0],0)+' cm vor':fx(-p[0],0)+' cm hinter'} der Hüfte</span><br>${fx(p[1],0)} cm über dem ${BODEN}`;t.style.left=Math.min(b.width-190,mx+16)+'px';t.style.top=(my+14)+'px'}loopChart()});
$('loop').addEventListener('pointerleave',()=>{lhov=-1;$('ltip').style.display='none';loopChart()});

/* ================= 05 Knie ================= */
let KT=PR,khx=-1;tempoBtns('ktempo',PR,i=>{KT=i;kneeChart()});
function kneeChart(){const cv=$('kc'),W=cv.clientWidth,H=Math.round(Math.min(460,Math.max(300,W*.42)));const [c]=setup(cv,H);
 const X=p=>44+p/100*(W-60),Y=v=>H-58-v/120*(H-90);const st=val('stance',KT);
 hatch(c,X(0),Y(120),X(st)-X(0),Y(0)-Y(120),`rgba(${INK},.06)`,7);c.fillStyle=`rgba(${INK},.12)`;c.fillRect(X(st),Y(120),1,Y(0)-Y(120));
 [[0,6,W<520?'':'Landung'],[6,st,'Stützphase'],[st,100,'Schwungphase']].forEach(([a,b,t],i)=>{const y=H-34;c.strokeStyle=i===0?WINE:`rgba(${INK},.5)`;c.lineWidth=i===0?3:1;c.beginPath();c.moveTo(X(a)+1,y);c.lineTo(X(b)-1,y);c.stroke();c.fillStyle=i===0?WINE:`rgba(${INK},.7)`;c.textAlign='left';c.fillText(t,X(a)+2,y+14)});
 c.lineWidth=1;for(let v=0;v<=120;v+=20){c.fillStyle=`rgba(${INK},.35)`;c.textAlign='right';c.fillText(v+'°',X(0)-8,Y(v)+3);for(let x=X(0);x<X(100);x+=4){c.fillStyle=`rgba(${INK},.12)`;c.fillRect(x,Y(v),1,1)}}
 [0,25,50,75,100].forEach(p=>{c.fillStyle=`rgba(${INK},.35)`;c.textAlign='center';c.fillText(p+' %',X(p),Y(0)+14)});
 SP.forEach((s,t)=>{if(t===KT)return;const v=D.kurven[SP[t]];c.strokeStyle=`rgba(${INK},.3)`;c.lineWidth=1.2;c.beginPath();v.forEach((y,i)=>i?c.lineTo(X(i),Y(y)):c.moveTo(X(i),Y(y)));c.stroke()});
 const v=D.kurven[SP[KT]];c.strokeStyle=WINE;c.lineWidth=2.4;c.beginPath();v.forEach((y,i)=>i?c.lineTo(X(i),Y(y)):c.moveTo(X(i),Y(y)));c.stroke();
 const er=ELITE0[12],lg=W>=520;[[0,er.knee,lg?'Elite 17° beim Aufsetzen':'Elite 17°'],[18,er.kst,lg?'Elite 37° in der Stützphase':'Elite 37°'],[72,er.ksw,lg?'Elite 103° im Schwung':'Elite 103°']].forEach(([p,vv,t])=>{c.strokeStyle=BLUE;c.lineWidth=1.5;c.beginPath();c.arc(X(p),Y(vv),5,0,7);c.stroke();c.fillStyle=BLUE;c.textAlign='left';c.fillText(t,X(p)+(p>50?12:10),Y(vv)-(p?10:12))});
 c.fillStyle=WINE;c.beginPath();c.arc(X(0),Y(v[0]),5,0,7);c.fill();c.textAlign='left';c.font='12px '+MONO;c.fillText('Du '+fx(val('knee',KT),0)+'°',X(0)+10,Y(v[0])+16);c.font=CF+'px '+MONO;
 if(khx>=0){const i=Math.round(khx);c.strokeStyle=`rgba(${INK},.5)`;c.beginPath();c.moveTo(X(i),Y(120));c.lineTo(X(i),Y(0));c.stroke();c.fillStyle='#F5ECE8';c.beginPath();c.arc(X(i),Y(v[i]),4,0,7);c.fill()}
 const smax=Math.max(...v.slice(0,Math.round(st))),wmax=Math.max(...v);
 $('kside').innerHTML=`<div class="item"><div class="k">Beim Aufsetzen</div><div class="v ${val('knee',KT)<15?'w':''}">${fx(val('knee',KT),0)}<small>°</small></div><p class="b">Elite-Läufer 17°</p></div><div class="item"><div class="k">Maximal in der Stützphase</div><div class="v">${fx(smax,0)}<small>°</small></div><p class="b">Elite-Läufer 37°</p></div><div class="item"><div class="k">Maximal im Schwung</div><div class="v">${fx(wmax,0)}<small>°</small></div><p class="b">Elite-Läufer 103°</p></div><div class="item"><div class="k">Bodenkontakt</div><div class="v">${fx(st,0)}<small>% des Schritts</small></div><p>Schrittzyklus des ${SEITEN} Beins</p></div>`}
$('kc').addEventListener('pointermove',e=>{const b=$('kc').getBoundingClientRect(),W=b.width,p=Math.max(0,Math.min(100,(e.clientX-b.left-44)/(W-60)*100));khx=p;kneeChart();const v=D.kurven[SP[KT]][Math.round(p)],st=val('stance',KT);const t=$('ktip');t.style.display='block';t.innerHTML=`${fx(p,0)} % des Schritts<br><span class="w">Knie ${fx(v,0)}°</span><br>${p<6?'Landung':p<st?'Stützphase':'Schwungphase'}`;t.style.left=Math.min(W-150,e.clientX-b.left+14)+'px';t.style.top=(e.clientY-b.top+10)+'px'});
$('kc').addEventListener('pointerleave',()=>{khx=-1;$('ktip').style.display='none';kneeChart()});

/* ================= 06 Werte ================= */
const METRICS=[
 {l:'Ferse vor der Hüfte',s:'Beim Aufsetzen',u:'cm',k:'heel',d:1,ref:()=>[4,9],sc:[0,30],bad:(v)=>v>9,c:'[1, 4]'},
 {l:'Neigung des Unterschenkels',s:'Beim Aufsetzen, + = nach vorn',u:'°',k:'shank',d:1,sgn:1,ref:()=>[-2,-1],sc:[-6,16],bad:v=>v>3,c:'[1, 3]'},
 {l:'Kniebeugung',s:'Beim Aufsetzen',u:'°',k:'knee',d:0,ref:()=>[16,18],sc:[0,30],bad:v=>v<15,c:'[2]'},
 {l:'Oberschenkel nach vorn',s:'Maximal im Schwung',u:'°',k:'thigh',d:0,ref:s=>ER(s)?[ER(s).thigh-2,ER(s).thigh+2]:null,sc:[15,50],bad:(v,s)=>ER(s)&&v>ER(s).thigh+2},
 {l:'Hüftstreckung nach hinten',s:'Maximal im Abdruck',u:'°',k:'hip',d:0,ref:s=>ER(s)?[ER(s).hip-2,ER(s).hip+2]:null,sc:[5,35],bad:(v,s)=>ER(s)&&v<ER(s).hip-2},
 {l:'Schrittfrequenz',s:'Schritte pro Minute [1]',u:'/min',k:'cad',d:0,ref:s=>[CADL(SP.indexOf(s))-2,180],sc:[140,200],ok:(v,s)=>v>=CADL(SP.indexOf(s))-2,bad:(v,s)=>v<CADL(SP.indexOf(s))-2},
 {l:'Rumpfneigung',s:'Nach vorn, Median',u:'°',k:'trunk',d:1,sc:[-10,20],ok:v=>v>=-3&&v<=12},
 {l:'Ellbogenwinkel',s:'Median über alle Bilder',u:'°',k:'elbow',d:0,ref:()=>[70,110],sc:[40,160],ok:v=>v>=70&&v<=115},
 {l:'Bodenkontaktzeit',s:'Pro Schritt',u:'s',k:'tc',d:2,sc:[.1,.5]},
 {l:'Schrittlänge',s:'Pro Schritt',u:'m',k:'step',d:2,sc:[0,2]},
 {l:'Vertikale Bewegung',s:'Hüfte auf und ab',u:'cm',k:'vo',d:1,sc:[0,15]}];
let mFocus=-1,mCol=PR;
function stOf(m,t){const v=val(m.k,t),s=SP[t];if(m.bad&&m.bad(v,s))return 'bad';if(m.ok&&m.ok(v,s))return 'ok';if(m.bad&&m.ref&&m.ref(s))return 'ok';return ''}
function mtab(){const pos=(v,sc)=>Math.max(0,Math.min(100,(v-sc[0])/(sc[1]-sc[0])*100));const mob=innerWidth<1000;
 const sel=NS>1?`<span class="spsel"><select id="spsel">${SP.map((s,i)=>`<option value="${i}" ${i===mCol?'selected':''}>${kmh(s)}</option>`).join('')}</select></span>`:'';
 $('mtab').classList.toggle('focus',mFocus>=0);
 $('mtab').innerHTML='<tr><th>Messwert</th>'+SP.map((s,i)=>`<th class="${mob&&i!==mCol?'hide':''}">${mob?sel||kmh(s):kmh(s)}</th>`).join('')+'<th class="hide">Referenz Elite</th></tr>'+METRICS.map((m,mi)=>{const cells=SP.map((s,i)=>{const v=val(m.k,i),ref=m.ref?m.ref(s):null,st=stOf(m,i);
  return `<td class="${mob&&i!==mCol?'hide':''}"><div class="mv ${st}">${m.sgn?sg(v,m.d):fx(v,m.d)}<span class="k3" style="font-size:10.5px"> ${m.u}</span></div><div class="mbar">${ref?`<span class="band" style="left:${pos(ref[0],m.sc)}%;width:${Math.max(1.5,pos(ref[1],m.sc)-pos(ref[0],m.sc))}%"></span>`:''}<span class="pt ${st}" style="left:${pos(v,m.sc)}%"></span></div></td>`}).join('');
  const rr=m.ref?m.ref(SP[PR]):null;const rt=rr?`${m.sgn?sg(rr[0]):fx(rr[0],0)} bis ${m.sgn?sg(rr[1]):fx(rr[1],0)} ${m.u}`:'<span class="k3">Kein Normwert</span>';
  return `<tr data-i="${mi}" class="${mFocus===mi?'on':''}"><td class="lab">${m.l}<span>${m.s}${m.c&&!/\[/.test(m.s)?' '+m.c:''}</span></td>${cells}<td class="hide b" style="font-size:11px">${rt}</td></tr>`}).join('');
 const s=$('spsel');if(s)s.onchange=e=>{mCol=+e.target.value;mtab()}}
$('mtab').addEventListener('click',e=>{if(e.target.closest('select'))return;const tr=e.target.closest('tr[data-i]');if(!tr)return;const i=+tr.dataset.i;mFocus=mFocus===i?-1:i;mtab()});

/* ================= 07 Vergleich ================= */
const ET=(()=>{for(let t=PR;t>=0;t--)if(ER(SP[t]))return t;return -1})();
const ELITE=ET<0?[]:(()=>{const e=ER(SP[ET]),v=k=>val(k,ET);return [['Oberschenkel vorn',v('thigh'),e.thigh],['Hüftstreckung hinten',v('hip'),e.hip],['Unterschenkel beim Aufsetzen',v('shank'),e.shank],['Knie beim Aufsetzen',v('knee'),e.knee],['Knie in der Stützphase',v('kst'),e.kst],['Knie im Schwung',v('ksw'),e.ksw]]})();
if(ET<0)$('elitebox').style.display='none';
else{const big=ELITE.reduce((m,r)=>Math.abs(r[1]-r[2])>Math.abs(m[1]-m[2])?r:m);B.elitetxt=`Der größte Abstand liegt bei „${big[0]}“: ${fx(Math.abs(big[1]-big[2]),0)}° ${big[1]>big[2]?'mehr':'weniger'} als bei Elite-Läufern.`;document.querySelector('[data-b="elitetxt"]').innerHTML=B.elitetxt}
let eHi=-1;
function elite(){if(ET<0)return;const cv=$('elite'),W=cv.clientWidth,rh=W<500?42:36,H=ELITE.length*rh+26;const [c]=setup(cv,H);const lw=W<500?0:200,mx=Math.max(...ELITE.map(r=>Math.max(r[1],r[2])))+8,x0=-5,X=v=>lw+8+(v-x0)/(mx-x0)*(W-lw-28);
 for(let v=0;v<=mx;v+=v<50?10:25){for(let y=4;y<H-18;y+=4){c.fillStyle=`rgba(${INK},.14)`;c.fillRect(X(v),y,1,1)}c.fillStyle=`rgba(${INK},.4)`;c.textAlign='center';c.fillText(v+'°',X(v),H-4)}
 ELITE.forEach(([l,y,e],i)=>{const cy=i*rh+(W<500?26:18);if(eHi===i){c.fillStyle='rgba(245,236,232,.06)';c.fillRect(0,cy-rh/2,W,rh)}c.textAlign='left';c.fillStyle=`rgba(${INK},${eHi<0||eHi===i?.8:.35})`;if(lw)c.fillText(l,0,cy+3);else c.fillText(l,lw+8,cy-13);
  const big=Math.abs(y-e)>5;c.strokeStyle=big?`rgba(${WR},.75)`:`rgba(${INK},.3)`;c.lineWidth=big?2:1;c.beginPath();c.moveTo(X(e),cy);c.lineTo(X(y),cy);c.stroke();c.lineWidth=1.5;c.strokeStyle=BLUE;c.beginPath();c.arc(X(e),cy,4,0,7);c.stroke();
  c.fillStyle=big?WINE:GREEN;c.beginPath();c.arc(X(y),cy,4.2,0,7);c.fill();c.fillStyle=big?WINE:`rgba(${INK},.8)`;c.textAlign=y>e?'left':'right';c.fillText(sg(y-e,1)+'°',X(y)+(y>e?9:-9),cy+3);
  if(eHi===i){c.fillStyle=BLUE;c.textAlign=y>e?'right':'left';c.fillText('Elite '+fx(e,0)+'°',X(e)+(y>e?-9:9),cy+3)}})}
$('elite').addEventListener('pointermove',e=>{const b=$('elite').getBoundingClientRect(),rh=b.width<500?42:36,i=Math.floor((e.clientY-b.top-(b.width<500?26:18)+rh/2)/rh);const n=i>=0&&i<ELITE.length?i:-1;if(n!==eHi){eHi=n;elite()}});
$('elite').addEventListener('pointerleave',()=>{eHi=-1;elite()});
function hist(){const cv=$('hist'),W=cv.clientWidth,H=200;const [c]=setup(cv,H);const all=D.ov.flatMap((o,si)=>o.ic.map(x=>({v:x.cm,si})));const mx=Math.max(36,Math.ceil(Math.max(...all.map(a=>a.v))/6)*6),X=v=>14+v/mx*(W-28),B=H-24;
 hatch(c,X(4),12,X(9)-X(4),B-12,`rgba(${BR},.7)`,4);c.strokeStyle=BLUE;c.strokeRect(X(4),12,X(9)-X(4),B-12);c.fillStyle=BLUE;c.textAlign='center';c.fillText('Ziel',X(6.5),9);
 const bins={};all.sort((a,b)=>a.si-b.si).forEach(o=>{const b=Math.floor(o.v/2);(bins[b]=bins[b]||[]).push(o)});
 const st=Math.min(11,(B-16)/Math.max(...Object.values(bins).map(a=>a.length)));Object.entries(bins).forEach(([b,arr])=>arr.forEach((o,k)=>{const x=X(+b*2+1),y=B-7-k*st;if(o.si===PR){c.fillStyle=WINE;c.fillRect(x-4,y-4,8,8)}else{c.strokeStyle=`rgba(${INK},${.45+.3*o.si/Math.max(1,PR)})`;c.strokeRect(x-3.5,y-3.5,7,7)}}));
 c.strokeStyle=`rgba(${INK},.4)`;c.beginPath();c.moveTo(14,B+.5);c.lineTo(W-14,B+.5);c.stroke();c.fillStyle=`rgba(${INK},.45)`;for(let v=0;v<=mx;v+=6)c.fillText(v,X(v),H-6);
 const inT=all.filter(a=>a.v>=4&&a.v<=9).length;
 $('histtxt').innerHTML=(inT?`<b>${inT} von ${all.length} Schritten ${inT===1?'landet':'landen'} im Zielbereich.</b> `:'<b>Kein einziger Schritt landet im Zielbereich.</b> ')+'Alle '+all.length+' gemessenen Schritte liegen zwischen '+fx(Math.min(...all.map(a=>a.v)))+' und '+fx(Math.max(...all.map(a=>a.v)))+' cm vor der Hüfte.'+(NS>1?' Rot gefüllt: '+kmh(SP[PR])+', umrandet: langsamere Tempi.':'')}
if(!REAR)$('rearbox').style.display='none';
else{const [a,b]=REARK.f,innen=a<1.5;
 $('reartxt').innerHTML=`<b>${innen?'Mindestens ein Fuß landet fast auf der Körpermitte.':`Deine Füße landen ${fx(a,0)===fx(b,0)?'rund '+fx(a,0):fx(a,0)+' bis '+fx(b,0)} cm neben der Körpermitte.`}</b> ${innen?'Eine sehr schmale Spur erhöht im Labor die Biegebelastung des Schienbeins [11].':'Kein Fuß kreuzt die Mitte.'} ${REARK.ok?'Beim Aufsetzen bleibt die Knieachse auf beiden Seiten neutral.':`Beim Aufsetzen knickt ein Knie bis zu ${fx(-REARK.k[0],0)}° nach innen. Lass das von einer Physiotherapeutin oder einem Physiotherapeuten ansehen, wenn du Beschwerden hast.`}`;
 $('rearnote').textContent='Median über alle Schritte je Seite. Wie stark das Becken absinkt, lässt sich mit einer Kamera nicht zuverlässig messen und bleibt deshalb offen.'}
function rear(){if(!REAR)return;const cv=$('rear'),W=cv.clientWidth,H=REAR.tempi.length*84+42;const [c]=setup(cv,H);const cx=W/2,S=Math.min(13,W/34),K=S*1.3;
 c.setLineDash([3,4]);c.strokeStyle=BLUE;c.beginPath();c.moveTo(cx,6);c.lineTo(cx,H-22);c.stroke();c.setLineDash([]);c.fillStyle=BLUE;c.textAlign='center';c.fillText('Körpermitte',cx,H-6);
 REAR.tempi.forEach((s,j)=>{const l=REAR.L[j],r=REAR.R[j],y=54+j*84,xl=cx-l*K;
  c.strokeStyle=GREEN;c.lineWidth=1.5;c.beginPath();c.ellipse(xl-S*.9,y,S*.42,S*1.25,0,0,7);c.stroke();
  c.fillStyle=WINE;c.beginPath();c.ellipse(cx+r*K,y,S*.42,S*1.25,0,0,7);c.fill();
  const sm=W<480;c.textAlign=sm?'center':'right';c.fillStyle=GREEN;c.fillText('Links '+fx(l)+' cm',sm?Math.max(50,xl-S):xl-S*2,sm?y+S*1.25+14:y+4);c.textAlign=sm?'center':'left';c.fillStyle=WINE;c.fillText('Rechts '+fx(r)+' cm',sm?Math.min(W-50,cx+r*K):cx+r*K+S*1.4,sm?y+S*1.25+14:y+4);c.textAlign='left';
  c.fillStyle=`rgba(${INK},.45)`;c.fillText(kmh(s),4,y-24)})}

/* ================= 08 Plan ================= */
const cad=val('cad'),slow=val('heel',0),erP=ER(SP[PR]);
const METRO=(ds,dauer)=>({t:'Metronom mit +5 %',ds,a:`Mit ${TAKT} statt ${cad} Schritten pro Minute laufen, vorgegeben durch ein Metronom oder eine Playlist.${dauer||''}`,why:'Die Flugphase wird kürzer, der Fuß landet näher am Körper. 5 bis 10 % mehr Frequenz senken die Last in Knie und Hüfte [5, 6].',ev:'Labor- und Modellstudie [5, 6].'});
const BERG={t:'Steigerungen bergauf',ds:'6 bis 8 × 20 s, einmal pro Woche',a:'Kurze, zügige Steigerungen bei 4 bis 6 % Steigung, dazwischen vollständig erholen.',why:'Bergauf sinkt der bremsende Anteil der Bodenreaktionskraft [8]. Bei Beschwerden der Achillessehne pausieren, die Wade wird stärker belastet.',ev:'Laborstudie [8].'};
const FLACH={t:'Steigerungen auf flacher Strecke',ds:'4 bis 6 × 20 s nach einem lockeren Lauf',a:'Über 20 Sekunden bis zu einem zügigen, noch lockeren Tempo beschleunigen, dann vollständig erholen.',why:'Übt schnelle, saubere Schritte, ohne viel zu ermüden.',ev:'Trainingspraxis.'};
const TEMPO={t:'Tempo schrittweise steigern',ds:`+0,5 km/h je Block bis ${kmh(SP[PR])}`,a:`Die Blöcke aus Phase 1 stufenweise schneller laufen. Nur so schnell, wie ${LEVER==='takt'?'der neue Takt':'der Aufsetzpunkt'} stabil bleibt.`,why:'Überträgt das neue Muster auf dein schnelleres Tempo.',ev:'Trainingspraxis.'};
const TEST={t:'Nachtest',ds:'Am Ende von Woche 6, '+RETT,a:`${NS>1?'Dieselben '+['','','zwei','drei'][NS]+' Tempi':'Dasselbe Tempo'}, dieselbe Kameraposition. ${LEVER==='halten'?'':'Ziel: '}${B.retestgoal}`,why:'Macht den Fortschritt messbar. Den Umfang während der Umstellung um höchstens 10 % in zwei Wochen steigern, mehr als 30 % ging mit häufigeren Überlastungsverletzungen einher [12].',ev:'Kohortenstudie [12].',cal:1};
const phase=(i,t,d,ex)=>({n:'Phase '+(i+1),w:`Woche ${2*i+1} und ${2*i+2}`,t,d,from:2*i+1,to:2*i+2,ex});
const UMFANG={t:'Umfang stabil halten',n:'Höchstens +10 % in zwei Wochen',from:1,to:6};
const PLAN={
 fuss:{ph:[phase(0,'Gefühl entwickeln','Den neuen Aufsetzpunkt bei ruhigem Tempo erlernen.',[
   {t:'Bein zurückführen an der Wand',ds:'2 × 10 je Bein, vor jedem Lauf',a:'Seitlich an der Wand abstützen, das Knie anheben und den Fuß aktiv nach unten und hinten unter die Hüfte führen.',why:'Schult das Zurückziehen des Beins unmittelbar vor dem Aufsetzen.',ev:'Bewährte Trainingspraxis, nicht gezielt in Studien untersucht.'},
   {t:'Aufsetzen unter dem Knie',ds:'4 × 1 min in zwei lockeren Läufen',a:'Bei ruhigem Tempo den Fuß bewusst unter dem Knie aufsetzen, das Schienbein steht dabei senkrecht.'+(NS>1&&slow<12&&slow<val('heel')-3?` Bei ${kmh(SP[0])} gelingt dir das bereits annähernd.`:''),why:'Weniger Abstand zur Hüfte bedeutet weniger Bremskraft pro Schritt [1].',ev:'Laborstudie [1].'}]),
  phase(1,'Auf das Tempo übertragen','Den Aufsetzpunkt auch bei höherem Tempo halten.',[TEMPO,cad<180?METRO('4 × 1 min in einem lockeren Lauf'):FLACH]),
  phase(2,'Festigen und überprüfen','Das Muster verankern und den Erfolg messen.',[BERG,TEST])],
  g:[{t:'Aufsetzen unter dem Knie',n:'2 Läufe pro Woche, 4 × 1 min',from:1,to:6,main:1},{t:'Bein zurückführen an der Wand',n:'Vor jedem Lauf, 2 × 10 je Bein',from:1,to:4},cad<180?{t:'Metronom mit +5 %',n:'Einmal pro Woche, 4 × 1 min',from:3,to:4}:{t:'Steigerungen, flach',n:'Einmal pro Woche',from:3,to:4},{t:'Steigerungen bergauf',n:'Einmal pro Woche, 6 bis 8 × 20 s',from:5,to:6},UMFANG]},
 takt:{ph:[phase(0,'Den Takt finden','Den schnelleren Schritt bei ruhigem Tempo kennenlernen.',[METRO('4 × 1 min in zwei lockeren Läufen'),
   {t:'Leise laufen',ds:'2 × 5 min pro Woche',a:'So leise wie möglich aufsetzen und die Schritte dabei bewusst kurz halten, ohne schneller zu werden.',why:'Ein leiser Schritt ist meist ein kurzer Schritt nah am Körper.',ev:'Trainingspraxis.'}]),
  phase(1,'Den Takt halten','Die Blöcke werden länger, das Tempo steigt langsam.',[METRO('3 × 5 min in zwei Läufen',' Das Lauftempo bleibt gleich, die Schritte werden kürzer.'),TEMPO]),
  phase(2,'Festigen und überprüfen','Ohne Metronom laufen und den Erfolg messen.',[FLACH,TEST])],
  g:[{t:'Metronom mit +5 %',n:'2 Läufe pro Woche',from:1,to:4,main:1},{t:'Leise laufen',n:'2 × 5 min pro Woche',from:1,to:2},{t:'Tempo schrittweise steigern',n:'Einmal pro Woche',from:3,to:4},{t:'Steigerungen auf flacher Strecke',n:'Einmal pro Woche',from:5,to:6},UMFANG]},
 halten:{ph:[phase(0,'Grundlage sichern','Saubere, schnelle Schritte ohne Ermüdung.',[FLACH,
   {t:'Wadenheben einbeinig',ds:'3 × 12 je Bein, zweimal pro Woche',a:'Auf einer Stufe langsam absenken, zwei Sekunden halten, zügig hochdrücken.',why:'Wer nah unter dem Körper landet, belastet Wade und Achillessehne mehr. Sie sollten dafür kräftig genug sein.',ev:'Trainingspraxis.'}]),
  phase(1,'Reiz erhöhen','Den guten Schritt unter Belastung halten.',[BERG,{...TEMPO,t:'Tempoblöcke',ds:'3 × 5 min, einmal pro Woche',a:`Bei ${kmh(SP[PR])} laufen und dabei auf kurze, leise Schritte achten. Beenden, sobald der Schritt schwer wird.`,why:'Übt den sauberen Schritt, wenn du müde wirst.'}]),
  phase(2,'Festigen und überprüfen','Prüfen, ob der Laufstil stabil bleibt.',[{...FLACH,ds:'6 × 20 s, einmal pro Woche'},TEST])],
  g:[{t:'Steigerungen auf flacher Strecke',n:'Einmal pro Woche',from:1,to:6,main:1},{t:'Wadenheben einbeinig',n:'Zweimal pro Woche, 3 × 12',from:1,to:6},{t:'Steigerungen bergauf',n:'Einmal pro Woche, 6 bis 8 × 20 s',from:3,to:4},{t:'Tempoblöcke',n:'Einmal pro Woche, 3 × 5 min',from:3,to:4},UMFANG]}};
/* Geprüfte Übungen, aus denen Claude den Plan zusammenstellt. IDs müssen zu UEBUNGEN in ki.py passen */
const Ü=(t,a,why,ev='Trainingspraxis.')=>({t,a,why,ev}),FU=PLAN.fuss.ph,HA=PLAN.halten.ph;
const UEBUNGEN={wand:FU[0].ex[0],knie:{...FU[0].ex[1],a:'Bei ruhigem Tempo den Fuß bewusst unter dem Knie aufsetzen, das Schienbein steht dabei senkrecht.'},metronom:METRO(''),leise:PLAN.takt.ph[0].ex[1],waden:HA[0].ex[1],flach:FLACH,berg:BERG,tempo:{...TEMPO,a:'Die Technikblöcke stufenweise schneller laufen. Nur so schnell, wie der saubere Schritt stabil bleibt.'},bloecke:HA[1].ex[1],
 arme:Ü('Arme locker nach hinten','Die Ellbogen etwa rechtwinklig halten und bewusst nach hinten schwingen, die Hände bleiben neben dem Körper.','Arme und Beine laufen im gleichen Takt. Ein ruhiger Armschwung hilft, den Takt zu halten.'),
 rumpf:Ü('Leichte Vorlage aus dem Sprunggelenk','Vor dem Lauf gerade hinstellen und als ganze Linie leicht nach vorn kippen, bis du loslaufen musst. Diese Haltung mitnehmen, ohne in der Hüfte abzuknicken.','Der Körper steht über dem Fuß statt dahinter.'),
 huefte:Ü('Ausfallschritt mit gestrecktem Bein','Großer Schritt nach vorn, langsam absenken. Das hintere Bein bleibt lang und die Gesäßmuskulatur angespannt.','Kräftigt die Hüfte in der gestreckten Stellung, die du im Abdruck brauchst. Kraft allein ändert den Laufstil nicht [13], deshalb steht daneben immer eine Laufübung.'),
 kniebeuge:Ü('Kniebeuge auf einem Bein','Auf einem Bein langsam auf eine Bank absenken und wieder aufstehen. Das Knie zeigt dabei über die Fußspitze.','Kräftigt die Muskeln, die dein Gewicht bei jedem Schritt abfangen.')};
const KIPH=KI&&KI.phasen.map((p,i)=>phase(i,esc(p.titel.replace(/^Woche \d+ und \d+:\s*/,'')),esc(p.satz),[...p.uebungen.map(u=>({...UEBUNGEN[u.id],ds:esc(u.dosis),du:esc(u.fuer_dich)})),...(i===2?[TEST]:[])]));
const KIG=KI&&(()=>{const m=new Map();KI.phasen.forEach((p,i)=>p.uebungen.forEach(u=>{const e=m.get(u.id)||m.set(u.id,{t:UEBUNGEN[u.id].t,n:esc(u.dosis),ph:[]}).get(u.id);e.ph.push(i)}));return [...m.values()].map((g,i)=>({...g,main:!i,on:w=>g.ph.includes((w-1)>>1)})).concat(UMFANG)})();
const PH=KIPH||PLAN[LEVER].ph,GANTT=KIG||PLAN[LEVER].g;
const ICSB=`<a class="btn on icsbtn" href="#"><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg><s>Zum Kalender hinzufügen</s></a>`;
function plan(){
 $('gantt').innerHTML='<div class="gh3 gp"><span></span>'+PH.map(p=>`<span style="grid-column:span 2">${p.n}<em>${p.t}</em></span>`).join('')+'</div><div class="gh3"><span></span>'+[1,2,3,4,5,6].map(w=>`<span>Woche ${w}</span>`).join('')+'</div>'+GANTT.map(g=>`<div class="gr2"><div class="gl">${g.main?'<b>'+g.t+'</b>':g.t}<span>${g.n}</span></div>${[1,2,3,4,5,6].map(w=>`<div class="wkc">${(g.on?g.on(w):w>=g.from&&w<=g.to)?`<b class="${g.main?'act':''}"></b>`:''}</div>`).join('')}</div>`).join('');
 $('stack').innerHTML=PH.map((p,i)=>`<div class="scard" style="--i:${i}"><i class="corner c-tl"></i><i class="corner c-tr"></i><i class="corner c-bl"></i><i class="corner c-br"></i><div class="shd"><div class="sh"><span>${p.n}</span><span>${p.w}</span></div><h3>${p.t}</h3><p class="sd">${p.d}</p><div class="wks">${[1,2,3,4,5,6].map(w=>`<i class="${w>=p.from&&w<=p.to?'on':''}"></i>`).join('')}</div><div class="wkl">${[1,2,3,4,5,6].map(w=>`<span>W${w}</span>`).join('')}</div></div><div class="sexs">${p.ex.map((e,j)=>`<div class="sex"><div class="sxn">${i+1}.${j+1}</div><b>${e.t}</b><div class="ds">${e.ds}</div><dl>${e.du?`<dt>Für dich</dt><dd class="du">${e.du}</dd>`:''}<dt>Ausführung</dt><dd>${e.a}</dd></dl><details class="why" ${innerWidth>=1000?'open':''}><summary>Wirkung und Evidenz</summary><dl><dt>Wirkung</dt><dd>${e.why}</dd><dt>Evidenz</dt><dd>${e.ev}</dd></dl></details>${e.cal?ICSB:''}</div>`).join('')}</div></div>`).join('')}
const AVOID=[
 ['Umstellung auf den Vorfuß','Ein Vorfußlauf verlagert die Last auf Wade und Achillessehne [9, 10]. Entscheidend ist, wie weit der Fuß vor der Hüfte landet, nicht welcher Teil des Fußes zuerst aufsetzt.'],
 ['Ein starres Ziel von 180 Schritten',cad>=CMIN?`Mit ${cad} Schritten pro Minute bei ${kmh(SP[PR])} liegst du bereits im günstigen Bereich [1]. Eine pauschale Zielzahl bringt dir keinen zusätzlichen Nutzen.`:`Ein Sprung von ${cad} auf 180 wäre zu viel auf einmal. Untersucht sind Steigerungen von 5 bis 10 % [5, 6].`],
 erP&&val('thigh')>erP.thigh+2?['Mehr Kniehub','Dein Oberschenkel schwingt schon weiter nach vorn als bei Elite-Läufern. Ein höherer Kniehub würde den Aufsetzpunkt noch weiter vor den Körper verlagern.']
  :['Bewusst längere Schritte','Wer den Schritt nach vorn verlängert, landet weiter vor dem Körper und bremst stärker [1]. Tempo entsteht über den Abdruck nach hinten.'],
 ['Hüftkräftigung als alleinige Maßnahme','Kräftigung allein verändert das Laufmuster nicht [13]. Sie ergänzt das Techniktraining, ersetzt es aber nicht.']];
if(KI)AVOID.splice(0,9,...KI.vermeiden.map(x=>[esc(x.titel),esc(x.text)]));
$('avoidn').textContent=AVOID.length+' Fehler, die bei dir naheliegen';
$('avoid').innerHTML=AVOID.map(([t,p])=>`<div class="av"><span class="x"></span><div><h4>${t}</h4><p>${p}</p></div></div>`).join('');

/* ================= Frage an Claude: öffnet Claude im eigenen Konto mit den Werten im Textfeld ================= */
{const w=SP.map((s,t)=>`${kmh(s)}: Ferse ${fx(val('heel',t))} cm vor der Hüfte, ${val('cad',t)} Schritte pro Minute, Knie beim Aufsetzen ${fx(val('knee',t),0)}°, Schienbein ${sg(val('shank',t))}°, Bodenkontakt ${Math.round(val('tc',t)*1000)} ms`).join('\n');
 const q=`Das sind die Messwerte aus meiner Laufanalyse (Video, automatisch vermessen, etwa ±3 cm und ±5° genau):\n${w}\nZum Vergleich, Elite-Läufer: Ferse 4 bis 9 cm, Knie 17°, Schienbein −1°.\nMein Plan für sechs Wochen: ${PH.map(p=>p.t+' ('+p.ex.filter(e=>!e.cal).map(e=>e.t).join(', ')+')').join('; ')}.\n\nSei mein Laufcoach. Erklär mir kurz, was das für mich bedeutet, und frag mich dann, was ich wissen will.`;
 $('kifrage').href='https://claude.ai/new?q='+encodeURIComponent(q)}

/* ================= Nachtest-Kalender ================= */
document.addEventListener('click',e=>{if(!e.target.closest('.icsbtn'))return;e.preventDefault();const d=RET.toISOString().slice(0,10).replace(/-/g,'');const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//stantioo lab//Laufanalyse//DE','BEGIN:VEVENT','UID:nachtest-'+d+'@stantioo','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART;VALUE=DATE:'+d,'SUMMARY:Laufanalyse Nachtest','DESCRIPTION:'+(B.retestgoal+' Gleiche Tempi, gleiche Kameraposition.').replace(/([,;])/g,'\\$1'),'END:VEVENT','END:VCALENDAR'].join('\r\n');
 if(window.godmode&&godmode.download){godmode.download('nachtest.ics',ics,'text/calendar');return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='nachtest.ics';a.click()});


/* Stapelkarten: hohe Karten erst kleben, wenn ihr Ende sichtbar ist */
document.addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('why'))stackTops()},true);
function stackTops(){const m=innerWidth<1000;document.querySelectorAll('.scard').forEach((c,i)=>{const base=(m?70:84)+i*(m?14:22);c.style.top=Math.min(base,innerHeight-c.offsetHeight-12)+'px'})}

/* ================= 11 Rohdaten ================= */
function raw(){const cv=$('raw'),W=cv.clientWidth,H=Math.min(440,Math.max(280,W*.36));const [c]=setup(cv,H);sd=11;const g=()=>(rnd()+rnd()+rnd()-1.5)*1.1;
 const X=(v,t)=>24+((v+55)/110)*(W-90)+(PR-t)*16,Y=(v,t)=>H-26-(PR-t)*(H*.14)-v*(H*.011);
 SP.forEach((s,t)=>{c.strokeStyle=`rgba(${INK},.18)`;c.beginPath();c.moveTo(X(-55,t),Y(0,t));c.lineTo(X(55,t),Y(0,t));c.stroke();hatch(c,X(4,t),Y(6,t),X(9,t)-X(4,t),Y(0,t)-Y(6,t),`rgba(${BR},.8)`,4);
  c.setLineDash([2,4]);c.strokeStyle=`rgba(${INK},.35)`;c.beginPath();c.moveTo(X(0,t),Y(0,t));c.lineTo(X(0,t),Y(32,t));c.stroke();c.setLineDash([]);
  c.fillStyle=t===PR?WINE:`rgba(${INK},.5)`;c.textAlign='left';c.fillText(s,X(55,t)+6,Y(0,t)+3)});
 D.ov.forEach((ov,t)=>ov.R.forEach((r,f)=>{if(!r||f%2)return;const x=(r[4][0]-r[1][0])/ov.pxcm,y=Math.max(0,(ov.ground-r[4][1])/ov.pxcm);for(let k=0;k<3;k++){c.fillStyle=t===PR?`rgba(${INK},.8)`:`rgba(${INK},${.22+t*.16})`;c.fillRect(X(x+g(),t),Y(Math.max(0,y+g()*.8),t),1,1)}}));
 SP.forEach((s,t)=>{const x=X(val('heel',t),t),y=Y(0,t);c.fillStyle=WINE;c.fillRect(x-3,y-3,6,6)});
 c.fillStyle=`rgba(${INK},.45)`;c.textAlign='center';[-50,-25,0,25,50].forEach(v=>c.fillText(v>0?'+'+v:sg(v),X(v,PR),H-6))}
const METHOD=[
 ['Körperpunkte','RTMPose-m erkennt in jedem Einzelbild 26 Punkte, auch Ferse und Zehen. Jedes Bild wird normal und gespiegelt ausgewertet.'],
 ['Zuordnung','Beide Beine werden von Bild zu Bild verfolgt. Ausgewertet wird das Bein, das der Kamera näher ist.'],
 ['Glättung','Ausreißer werden über Knochenlängen und gleitenden Median ersetzt, danach leichte Glättung über 0,15 Sekunden.'],
 ['Bodenkontakt',`Der Fuß hat Bodenkontakt, sobald er sich mit dem ${BODEN} mitbewegt. Alle Werte sind der Median über alle Schritte.`],
 PERSON.geschaetzt?['Maßstab und Tempo','Der Maßstab kommt aus deiner Körpergröße und der Länge deiner Beine im Bild. Im Kontakt wandert der Fuß genau so schnell nach hinten, wie du läufst. Daraus ist dein Tempo geschätzt, auf etwa 10 % genau.']:['Maßstab','Aus dem Lauftempo: Im Kontakt wandert der Fuß genau so schnell nach hinten, wie du läufst.'+(PERSON.groesse?' Abgeglichen mit der Körpergröße.':'')],
 ['Elite-Werte','Mittel aus MotionMetrix-Laufanalysen von Elite-Läufern bei 10 und 12 km/h. Das ist eine Orientierung, kein Normwert.'],
 ...(KI?[['Texte und Plan','Claude, eine KI von Anthropic, hat aus deinen Messwerten die Einschätzung geschrieben und den Plan aus geprüften Übungen zusammengestellt. '+(PERSON.eigen?'':'Claude hat nur Zahlen, deinen Vornamen und deine Angaben bekommen, nicht das Video. ')+'Die Zahlen im Befund wurden danach automatisch mit der Messung verglichen.']]:[]),
 ['Genauigkeit','Geschätzt: Frequenz ±1 pro Minute, Bodenkontakt ±20 ms, Winkel ±3 bis 5°, Abstände ±3 cm.']];
const LIMITS=['Kräfte lassen sich aus Video nicht messen. Aussagen dazu stammen aus den zitierten Studien.',PERSON.geschaetzt?'Der Maßstab geht von durchschnittlich langen Beinen aus. Sind deine länger oder kürzer, verschieben sich Tempo und Zentimeter um denselben Anteil. Winkel und Schrittfrequenz sind davon nicht betroffen.':'Der Maßstab hängt vom angegebenen Tempo ab. Zeigt das Laufband falsch an, verschieben sich alle Werte in Zentimetern um denselben Anteil.',`Dein ${RE?'linkes':'rechtes'} Bein ist verdeckt und wird nicht ausgewertet.`,'Der Bericht ersetzt keine medizinische Untersuchung. Bei Schmerzen bitte ärztlich abklären lassen.'];
$('meth').innerHTML=METHOD.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
$('lim').innerHTML=LIMITS.map((l,i)=>`<li><span class="k3">${i+1}</span><span>${l}</span></li>`).join('');
$('src').innerHTML=REFS.map(([a,t,typ,pm],i)=>`<li><span class="k3">${i+1}</span><div><span class="a">${a}</span> <span class="t">${t}</span><br><span class="k3">${typ}</span>  <a href="https://pubmed.ncbi.nlm.nih.gov/${pm}/" target="_blank" rel="noreferrer">PMID ${pm}</a></div></li>`).join('');
$('nsrc').textContent=REFS.length;

function all(){stackTops();gauge();hero();runNotes();quad();loopChart();kneeChart();mtab();elite();hist();rear();raw();navUpd()}
plan();loadV();
Promise.all([document.fonts.load('10px "GMono"')]).catch(()=>{}).then(()=>document.fonts.ready).then(all);
let to,lw=innerWidth;addEventListener('resize',()=>{clearTimeout(to);to=setTimeout(()=>{if(innerWidth!==lw){lw=innerWidth;all()}},150)});

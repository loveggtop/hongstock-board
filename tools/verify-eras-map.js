/* 시대 지도(bible-map-eras.html) 핀·라벨 클릭 점검 스크립트.
   사용: npm i leaflet@1.9.4 로 로컬 leaflet을 /tmp/lf 에 설치한 뒤  node tools/verify-eras-map.js [m]  (m=모바일 폭)
   각 시대의 모든 지명 핀/라벨을 실제 마우스 클릭해 팝업이 뜨는지, 가려짐·겹침·화면 밖을 분류해 출력합니다. */
const {chromium}=require('playwright');const fs=require('fs');
const VP=process.argv[2]==='m'?{width:390,height:800}:{width:1100,height:800};
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:VP});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route('**/*',r=>{const u=r.request().url();
 if(u.includes('unpkg.com')&&u.endsWith('.js'))return r.fulfill({body:fs.readFileSync('/tmp/lf/node_modules/leaflet/dist/leaflet.js'),contentType:'text/javascript'});
 if(u.includes('unpkg.com')&&u.endsWith('.css'))return r.fulfill({body:fs.readFileSync('/tmp/lf/node_modules/leaflet/dist/leaflet.css'),contentType:'text/css'});
 if(u.startsWith('file:'))return r.continue(); return r.abort();});
await pg.goto('file:///home/user/hongstock-board/bible-map-eras.html');
await pg.addStyleTag({content:'.leaflet-popup,.leaflet-fade-anim .leaflet-popup{transition:none!important;animation:none!important}'});
await pg.waitForTimeout(1200);
const ids=await pg.evaluate(()=>ERAS.map(e=>e.id));
const rows=[];
const probe=(n,kind)=>pg.evaluate(([n,kind])=>{
  document.querySelectorAll('.leaflet-popup').forEach(x=>x.remove());
  let el;
  if(kind==='pin'){el=[...document.querySelectorAll('.leaflet-marker-icon')].find(x=>x.title===n);}
  else{el=[...document.querySelectorAll('.leaflet-tooltip.pl')].find(x=>x.textContent.replace(/\s*\?$/,'').trim()===n);}
  if(!el)return {why:'요소 없음'};
  const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')return {why:'숨김(줌 단계상 의도)'};
  const r=el.getBoundingClientRect();const cx=r.x+r.width/2,cy=r.y+r.height/2;
  if(cx<0||cy<0||cx>innerWidth||cy>innerHeight)return {why:'화면 밖'};
  const top=document.elementFromPoint(cx,cy);
  if(kind==='label'){const ui2=top&&top.closest('.timeline,.era-card,.fab,.topbar,header,.leaflet-control');return ui2?{why:'UI에 가림('+ui2.className.split(' ')[0]+')'}:{cx,cy};}
  if(top&&(top===el||el.contains(top)))return {cx,cy};
  const ui=top&&top.closest('.timeline,.era-card,.fab,.topbar,header,.leaflet-control');
  if(ui)return {why:'UI에 가림('+(ui.className.split?ui.className.split(' ')[0]:ui.tagName)+')'};
  const o=top&&top.closest('.leaflet-marker-icon,.leaflet-tooltip');
  if(o)return {why:'다른 핀/라벨과 겹침('+(o.title||o.textContent.trim())+')'};
  return {why:'가려짐:'+(top&&top.tagName+'.'+top.className)};
},[n,kind]);
for(let i=0;i<ids.length;i++){
  await pg.evaluate(k=>drawEra(k,false),i);await pg.waitForTimeout(800);
  const names=await pg.evaluate(()=>ERAS[cur].places.map(p=>p[0]));
  const f={pin:[],label:[]};
  for(const n of names)for(const kind of ['pin','label']){
    const p=await probe(n,kind);let why=p.why||'';
    if(!why){await pg.mouse.click(p.cx,p.cy);await pg.waitForTimeout(250);
      const op=await pg.evaluate(()=>{const h=document.querySelector('.leaflet-popup h4');return h?h.textContent:null});
      if(!op||!op.includes(n.split(' ')[0]))why=(kind==='label'&&op?'라벨 위치에 다른 핀이 있어 그 팝업이 열림('+op+')':'클릭해도 팝업 안 뜸');}
    if(why.startsWith('다른 핀')||why.startsWith('UI에')){
      const ll=await pg.evaluate(n=>{const p=ERAS[cur].places.find(q=>q[0]===n);return [p[1],p[2]]},n);
      await pg.evaluate(([la,lo])=>map.setView([la,lo],map.getZoom()+3,{animate:false}),ll);await pg.waitForTimeout(300);
      const p2=await probe(n,kind);
      if(!p2.why){await pg.mouse.click(p2.cx,p2.cy);await pg.waitForTimeout(250);
        const op=await pg.evaluate(()=>{const h=document.querySelector('.leaflet-popup h4');return h?h.textContent:null});
        if(op&&op.includes(n.split(' ')[0]))why=why+' → 확대하면 정상';else why=why+' → 확대해도 실패';}
      else why=why+' → 확대해도 실패('+p2.why+')';
      await pg.evaluate(k=>drawEra(k,false),i);await pg.waitForTimeout(500);
    }
    if(why)f[kind].push(n+'—'+why);
    await pg.evaluate(()=>map.closePopup());
  }
  rows.push({era:ids[i],total:names.length,f});
}
for(const r of rows){console.log(`${r.era} (${r.total}곳) 핀실패 ${r.f.pin.length}, 라벨실패 ${r.f.label.length}`);r.f.pin.forEach(x=>console.log('  핀:',x));r.f.label.forEach(x=>console.log('  라벨:',x));}
console.log(errs);await b.close()})();

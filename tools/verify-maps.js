/* 시대 지도 외 모든 지도 페이지의 지명 핀 클릭 점검 (예수 동선·바울·포로귀환·지명사전 지도·아틀라스).
   사용: (cd /tmp/lf && npm i leaflet@1.9.4 playwright) 후  node tools/verify-maps.js [d|m] [페이지키...]
   d=데스크톱 폭(1100), m=모바일 폭(390). 페이지키: jesus paul exile places atlas (생략하면 전부)
   각 핀 중심을 실제 마우스로 클릭해 카드/패널이 해당 지명으로 바뀌는지 확인하고,
   실패하면 원인(UI에 가림·다른 핀과 겹침·화면 밖)을 분류한 뒤 확대해서 다시 시도합니다. */
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const ROOT=path.resolve(__dirname,'..');
const VP=process.argv[2]==='m'?{width:390,height:800}:{width:1100,height:800};
const want=process.argv.slice(3);
const LF='/tmp/lf/node_modules/leaflet/dist/';
const strip=t=>String(t).replace(/^[\d·]+\.\s*/,'').replace(/\s*\(.*\)$/,'').trim();
const PAGES={
 jesus:{file:'bible-map-jesus-route.html',states:async()=>[{name:'전체',setup:null}],
   sig:()=>document.getElementById('cName').textContent,
   items:()=>[...document.querySelectorAll('.leaflet-marker-icon.leaflet-interactive')].map(e=>({key:e.title,name:e.title})),
   find:k=>[...document.querySelectorAll('.leaflet-marker-icon')].find(x=>x.title===k)},
 paul:{file:'bible-map-paul-journeys.html',states:async pg=>(await pg.evaluate(()=>[...document.getElementById('jtabs').children].map(b=>b.textContent.trim().slice(0,12)))).map((n,i)=>({name:n,setup:`document.getElementById('jtabs').children[${i}].click()`})),
   sig:()=>document.getElementById('cName').textContent,
   items:()=>[...document.querySelectorAll('.leaflet-marker-icon.leaflet-interactive')].map(e=>({key:e.title,name:e.title})),
   find:k=>[...document.querySelectorAll('.leaflet-marker-icon')].find(x=>x.title===k)},
 exile:{file:'bible-map-exile-return.html',states:async pg=>(await pg.evaluate(()=>[...document.getElementById('jtabs').children].map(b=>b.textContent.trim().slice(0,12)))).map((n,i)=>({name:n,setup:`document.getElementById('jtabs').children[${i}].click()`})),
   sig:()=>document.getElementById('cName').textContent,
   items:()=>[...document.querySelectorAll('.leaflet-marker-icon.leaflet-interactive')].map(e=>({key:e.title,name:e.title})),
   find:k=>[...document.querySelectorAll('.leaflet-marker-icon')].find(x=>x.title===k)},
 places:{file:'bible-map-places.html#map',states:async()=>[{name:'지도(전체)',setup:null}],
   sig:()=>document.getElementById('pcName').textContent,
   items:()=>[...document.querySelectorAll('.leaflet-marker-icon.leaflet-interactive')].filter(e=>e.title).map(e=>({key:e.title,name:e.title})),
   find:k=>[...document.querySelectorAll('.leaflet-marker-icon')].find(x=>x.title===k)},
 atlas:{file:'bible-atlas-9parts.html',states:async()=>[1,2,3,4,5,6,7,8,9].map(n=>({name:'제'+n+'부',setup:`document.querySelector('.tab[data-no="${n}"]').click()`})),
   sig:()=>{const h=document.querySelector('#panel h3');return h?h.textContent:''},
   items:()=>[...document.querySelectorAll('#pins .pin')].map(g=>({key:g.dataset.id,name:P[g.dataset.id].n})),
   find:k=>{const g=document.querySelector('#pins .pin[data-id="'+k+'"]');return g&&(g.querySelector('.hit')||g)}}
};
(async()=>{const b=await chromium.launch();const out=[];global.DBG=process.env.DBG;let errsAll=[];
for(const key of Object.keys(PAGES)){ if(want.length&&!want.includes(key))continue;
 const cfg=PAGES[key];const pg=await b.newPage({viewport:VP});
 pg.on('pageerror',e=>errsAll.push(key+': '+e.message));
 await pg.route('**/*',r=>{const u=r.request().url();
  if(u.includes('unpkg.com')&&u.endsWith('.js'))return r.fulfill({body:fs.readFileSync(LF+'leaflet.js','utf8')+'\n;L.Map.addInitHook(function(){(window.__maps=window.__maps||[]).push(this)});',contentType:'text/javascript'});
  if(u.includes('unpkg.com')&&u.endsWith('.css'))return r.fulfill({body:fs.readFileSync(LF+'leaflet.css'),contentType:'text/css'});
  if(u.startsWith('file:')){const fp=decodeURIComponent(u.replace('file://','').split('#')[0]);if(fp.endsWith('.html'))return r.fulfill({body:fs.readFileSync(fp,'utf8').replace(/ integrity="[^"]*"/g,''),contentType:'text/html'});return r.continue();} return r.abort();});
 await pg.goto('file://'+ROOT+'/'+cfg.file);await pg.waitForTimeout(1200);
 const states=await cfg.states(pg);
 for(const st of states){
  if(st.setup){await pg.evaluate(st.setup);await pg.waitForTimeout(2200);}
  /* 모든 핀이 보이도록 맞춘 뒤(카드가 덮는 영역은 여백으로 제외) 점검 */
  await pg.evaluate(()=>{const M=(window.__maps||[]).find(m=>m.getContainer().id!=='miniMap');
    if(M){const pts=Object.values(M._layers).filter(l=>l.getLatLng&&l.options&&l.options.title&&l.options.interactive!==false).map(l=>l.getLatLng());
      if(pts.length){let tl=[24,70],br=[24,24];const c=document.querySelector('#card,#pcard,.era-card');
        if(c){const r=c.getBoundingClientRect();if(r.width>innerWidth*.8&&r.top>innerHeight*.3)br[1]=innerHeight-r.top+16;else if(r.right<innerWidth*.6&&r.width>0)tl[0]=r.right+16;else if(r.left>innerWidth*.4)br[0]=innerWidth-r.left+16;}
        M.fitBounds(L.latLngBounds(pts),{paddingTopLeft:tl,paddingBottomRight:br,animate:false,maxZoom:9});}
      window.__v0=[M.getCenter(),M.getZoom()];}});
  await pg.waitForTimeout(500);
  if(key==='atlas'){await pg.evaluate(()=>document.querySelector('.mapbox').scrollIntoView({block:'center'}));await pg.waitForTimeout(200);}

  const items=await pg.evaluate(cfg.items.toString().replace(/^\(\)=>/,'(()=>')+')()');
  const fails=[];let ok=0;const zt=[];
  for(const it of items){
   if(key!=='atlas'){await pg.evaluate(()=>{const M=(window.__maps||[]).find(m=>m.getContainer().id!=='miniMap');M.stop&&M.stop();M.setView(window.__v0[0],window.__v0[1],{animate:false})});await pg.waitForTimeout(150);}
   if(key==='atlas'){await pg.evaluate(()=>document.getElementById('zfit').click());await pg.waitForTimeout(900);}
   const attempt=async()=>pg.evaluate(([k,f])=>{
     const el=(new Function('k','return ('+f+')(k)'))(k);
     if(!el)return {why:'요소 없음'};
     const r=el.getBoundingClientRect();const cx=r.x+r.width/2,cy=r.y+r.height/2;
     const mb=document.querySelector('.mapbox'),R=mb&&el.closest('svg')?mb.getBoundingClientRect():{left:0,top:0,right:innerWidth,bottom:innerHeight};if(cx<R.left||cy<R.top||cx>R.right||cy>R.bottom)return {why:'화면 밖'};
     const top=document.elementFromPoint(cx,cy);
     if(top&&(top===el||el.contains(top)||(el.closest('.pin')&&el.closest('.pin').contains(top))))return {cx,cy};
     const ui=top&&top.closest('.card,.era-card,.fab,.topbar,header,.leaflet-control,.pcard,.panel,.timeline,.tabs,.dock,.legend');
     if(ui)return {why:'UI에 가림('+(ui.className&&ui.className.split?ui.className.split(' ')[0]:ui.tagName)+')'};
     const o=top&&top.closest('.leaflet-marker-icon,.pin');
     if(o&&o!==el&&!el.contains(o)&&o!==el.closest('.pin'))return {cx,cy,ov:(o.title||o.textContent.trim().slice(0,8))};
     return {cx,cy,soft:1};
   },[it.key,cfg.find.toString()]);
   const click=async(p)=>{await pg.mouse.click(p.cx,p.cy);await pg.waitForTimeout(300);
     return pg.evaluate(cfg.sig.toString().replace(/^\(\)=>/,'(()=>')+')()');};
   let p=await attempt(),why=p.why||'';
   let zoomTaps=0;
   if(!why){let s=await click(p);const nm=strip(it.name);
     /* 겹친 핀은 첫 탭에 확대되고 다시 탭하면 열림 — 최대 2번 더 탭 */
     for(let k=0;k<2&&!(s.includes(nm)||s.includes(nm.split(' ')[0]));k++){await pg.waitForTimeout(700);const q=await attempt();if(q.why)break;s=await click(q);zoomTaps++;}if(!s.includes(nm)&&!s.includes(nm.split(' ')[0]))why=(p.ov?'겹침('+p.ov+') 상태에서 ':'')+'클릭해도 '+nm+' 카드/패널이 안 열림(현재:'+s.slice(0,12)+')';}
   if(why.startsWith('다른 핀')||why.startsWith('UI에')||why.startsWith('클릭해도')||why==='화면 밖'){
     /* 확대/이동 후 재시도 */
     const moved=await pg.evaluate(([k,f,isAtlas])=>{
       if(isAtlas){const el=(new Function('k','return ('+f+')(k)'))(k);if(el){el.scrollIntoView&&0;}return false;}
       const el=(new Function('k','return ('+f+')(k)'))(k);if(!el)return false;
       const MP=(window.__maps||[]).find(m=>m.getContainer().id!=='miniMap');const m=Object.values(MP._layers).find(l=>l.options&&l.options.title&&(l.getElement&&l.getElement()===el||l.getElement&&l.getElement()===el.closest('.leaflet-marker-icon')||l.options.title===k));
       if(!m)return false;MP.setView(m.getLatLng(),Math.min(MP.getMaxZoom(),MP.getZoom()+3),{animate:false});return true;},[it.key,cfg.find.toString(),key==='atlas']);
     if(moved){await pg.waitForTimeout(400);const p2=await attempt();
       if(!p2.why){const s=await click(p2);const nm=strip(it.name);
         why=(s.includes(nm)||s.includes(nm.split(' ')[0]))?why+' → 확대하면 정상':why+' → 확대해도 실패';}
       else why+=' → 확대해도 실패('+p2.why+')';
       await pg.evaluate(()=>{const MP=(window.__maps||[]).find(m=>m.getContainer().id!=='miniMap');MP.setView(window.__v0[0],window.__v0[1],{animate:false})});
       await pg.waitForTimeout(500);}
   }
   if(why)fails.push(it.name+'—'+why);else{ok++;if(zoomTaps)zt.push(it.name);}
  }
  if(zt.length)fails.push('(정보) 근접 핀 — 첫 탭 확대 후 재탭으로 열림: '+zt.join(', '));out.push({page:key,state:st.name,total:items.length,ok,fails});
 }
 await pg.close();}
for(const r of out){console.log(`${r.page} ${r.state}: ${r.ok}/${r.total} 정상`+(r.fails.length?`, 실패/주의 ${r.fails.length}`:''));r.fails.forEach(x=>console.log('   -',x));}
console.log('pageerror:',errsAll);fs.writeFileSync('/tmp/verify-maps-'+(process.argv[2]||'d')+'.json',JSON.stringify(out));await b.close()})();

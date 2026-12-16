/* 지도 핀 클릭 보정 (Leaflet 지도 공통)
   핀·라벨이 가까이 붙어 겹쳐 있을 때 "맨 위에 있는 핀"만 눌리던 문제를 줄입니다.
   - 누른 위치 근처(PC 18px, 터치 24px 이내)의 클릭 가능한 핀 중 중심이 가장 가까운 핀을 연다.
   - 지명 글자(상시 표시 라벨)를 눌러도 그 지명이 열린다.
   - 지도를 끌어서(드래그) 이동한 직후의 클릭은 무시한다. */
(function(){
  if(!window.L||!L.Map)return;
  function rectOf(el){return el&&el.getBoundingClientRect?el.getBoundingClientRect():null;}
  function install(map){
    var c=map.getContainer();
    c.addEventListener("click",function(ev){
      if(ev.__bmh)return;
      if(ev.target.closest&&ev.target.closest(".leaflet-control,.leaflet-popup,.leaflet-popup-pane a,button"))return;
      if(map.dragging&&map.dragging.moved&&map.dragging.moved())return;
      var x=ev.clientX,y=ev.clientY,touch=ev.pointerType==="touch"||("ontouchstart" in window&&window.innerWidth<800);
      var R=touch?24:18,best=null,bd=1e9,labelHit=null,native=null,cands=[];
      map.eachLayer(function(l){
        if(!l.getElement||!l.options||l.options.interactive===false||!l.hasEventListeners||!l.hasEventListeners("click"))return;
        var el=l.getElement(),r=rectOf(el);if(!r||!r.width)return;
        if(el.contains(ev.target))native=l;
        var d=Math.hypot(r.left+r.width/2-x,r.top+r.height/2-y);
        /* 번호 핀처럼 넓은 아이콘은 아이콘 영역 안이면 거리 0 으로 취급 */
        if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom&&r.width<=48&&r.height<=48)d=Math.min(d,Math.hypot(r.width,r.height)/2);
        if(d<=R){cands.push({l:l,d:d,cx:r.left+r.width/2,cy:r.top+r.height/2});}
        if(d<=R&&d<bd){bd=d;best=l;}
        var t=l.getTooltip&&l.getTooltip(),tr=t&&t._container&&rectOf(t._container);
        if(tr&&tr.width&&x>=tr.left-2&&x<=tr.right+2&&y>=tr.top-2&&y<=tr.bottom+2&&!labelHit)labelHit=l;
      });
      /* 거의 같은 자리에 겹친 핀(중심 간격 10px 미만)은 임의로 하나를 열지 않고 그 자리로 확대한다 → 다시 누르면 정확히 열린다 */
      if(best&&cands.length>1&&map.getZoom()<map.getMaxZoom()){
        var amb=cands.some(function(a,i){return cands.some(function(b,j){return j>i&&a.d-bd<3&&b.d-bd<3&&Math.hypot(a.cx-b.cx,a.cy-b.cy)<7;});});
        if(amb){ev.stopImmediatePropagation();ev.preventDefault();
          map.setView(map.mouseEventToLatLng(ev),Math.min(map.getMaxZoom(),map.getZoom()+2),{animate:true});return;}
      }
      var pick=best||(native?null:labelHit);
      if(!pick||pick===native)return;
      ev.stopImmediatePropagation();ev.preventDefault();
      pick.fire("click",{latlng:pick.getLatLng(),originalEvent:ev});
    },true);
  }
  L.Map.addInitHook(function(){var m=this;m.whenReady(function(){install(m);});});
})();

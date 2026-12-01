/* 지도로 보는 바이블 — 공통 배경 지도 (API 키 불필요)
 * 밝은 모드: Esri World Physical Map(고지도 느낌의 지형 채색, 라벨 없음).
 *   원본 타일은 8레벨까지만 있으므로 그보다 확대하면 업스케일된 색 타일을 살짝 흐리게(blur) 해
 *   깍두기 현상을 없애고, Esri World Hillshade(13레벨까지)를 multiply 로 겹쳐 지형 윤곽을 선명하게 유지한다.
 * 어두운 모드: Esri World Dark Gray Base.
 * 사용: const base = BibleMapTiles.add(map, {dark:false});  base.setDark(true);
 *
 * 라벨 겹침 정리: BibleMapTiles.declutter(map, [선택자, ...])
 *   앞의 선택자일수록 우선순위가 높다. 이미 그려진 라벨과 겹치는 라벨은 숨기고,
 *   확대해서 자리가 생기면 다시 보인다.
 */
(function () {
  var ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";
  var ATTR = 'Tiles &copy; <a href="https://www.esri.com/">Esri</a> — Esri, US National Park Service, USGS, NOAA';
  function tile(path, opt) {
    return L.tileLayer(ESRI + path + "/MapServer/tile/{z}/{y}/{x}", Object.assign({ maxZoom: 19, crossOrigin: true }, opt));
  }
  function add(map, o) {
    o = o || {};
    if (!map.getPane("bmHill")) {
      var p = map.createPane("bmHill");
      p.style.zIndex = 201;
      p.style.mixBlendMode = "multiply";
      p.style.pointerEvents = "none";
    }
    var phys = tile("World_Physical_Map", { maxNativeZoom: 8, attribution: o.attribution === false ? "" : ATTR });
    var light = L.layerGroup([
      phys,
      tile("Elevation/World_Hillshade", { maxNativeZoom: 13, minZoom: 9, opacity: 0.5, pane: "bmHill" })
    ]);
    function soften() {
      var c = phys.getContainer && phys.getContainer();
      if (!c) return;
      var z = map.getZoom();
      c.style.filter = z > 8 ? "blur(" + Math.min(4, (z - 8) * 1.6).toFixed(1) + "px)" : "";
    }
    phys.on("add", soften);
    map.on("zoomend", soften);
    var dark = L.layerGroup([
      tile("Canvas/World_Dark_Gray_Base", { maxNativeZoom: 16, attribution: o.attribution === false ? "" : ATTR })
    ]);
    var cur = null;
    var api = {
      setDark: function (d) {
        var next = d ? dark : light;
        if (next === cur) return api;
        if (cur) map.removeLayer(cur);
        next.addTo(map);
        cur = next;
        map.getContainer().style.background = d ? "#262626" : "#a5c3d9";
        return api;
      }
    };
    return api.setDark(!!o.dark);
  }
  function declutter(map, sels) {
    var raf = 0;
    function overlap(a, b) {
      return a.left < b.right + 2 && a.right > b.left - 2 && a.top < b.bottom + 1 && a.bottom > b.top - 1;
    }
    function run() {
      raf = 0;
      var c = map.getContainer(), placed = [], seen = new Set();
      sels.forEach(function (sel) {
        c.querySelectorAll(sel).forEach(function (el) {
          if (seen.has(el)) return;
          seen.add(el);
          el.style.visibility = "";
          var r = el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          if (placed.some(function (p) { return overlap(r, p); })) el.style.visibility = "hidden";
          else placed.push(r);
        });
      });
    }
    function refresh() { if (!raf) raf = requestAnimationFrame(run); }
    map.on("zoomend moveend viewreset resize layeradd layerremove", refresh);
    document.addEventListener("click", function () { setTimeout(refresh, 60); });
    refresh();
    return { refresh: refresh };
  }
  window.BibleMapTiles = { add: add, declutter: declutter, attribution: ATTR };
})();

/* 지도로 보는 바이블 — 공통 배경 지도 (API 키 불필요)
 * 밝은 모드: Esri World Physical Map(고지도 느낌의 지형 채색, 라벨 없음).
 *   원본 타일은 8레벨까지만 있으므로 그보다 확대하면 업스케일하고,
 *   Esri World Hillshade(13레벨까지)를 multiply 로 겹쳐 지형 윤곽을 선명하게 유지한다.
 * 어두운 모드: Esri World Dark Gray Base.
 * 사용: const base = BibleMapTiles.add(map, {dark:false});  base.setDark(true);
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
    var light = L.layerGroup([
      tile("World_Physical_Map", { maxNativeZoom: 8, attribution: o.attribution === false ? "" : ATTR }),
      tile("Elevation/World_Hillshade", { maxNativeZoom: 13, minZoom: 9, opacity: 0.35, pane: "bmHill" })
    ]);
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
  window.BibleMapTiles = { add: add, attribution: ATTR };
})();

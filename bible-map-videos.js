/* 성경 사건 영상 링크 목록 — 영상을 추가할 때는 아래 VIDEOS 배열에 항목만 붙이면 됩니다.
   era: 시대 id (bible-map-eras.html 의 ERAS id), place: 해당 시대 지도의 지명(핀 이름과 같아야 함)
   원본 영상으로 연결만 하며, 영상 파일을 이 저장소에 복제하지 않습니다.
   at: 영상 안에서 해당 장면이 시작되는 대략의 시각(선택, 예 "0:42", ±0.5초 오차)
   dict: 지명 id — 지명 사전(bible-map-places.html)·아틀라스(bible-atlas-9parts.html) 공통 id (있으면 그 상세에도 영상이 표시됨, 예 "ararat")
   fbId: 페이스북 영상 id (있고 at 도 있으면 https://www.facebook.com/watch/?v=ID&t=초 로 연결해 그 시각부터 재생, 없으면 url 그대로)
   같은 영상이라도 장면마다 항목을 따로 두고 era·place·at만 다르게 적습니다. */
window.BIBLE_VIDEOS_DATA=[
  {era:"judges",place:"딤나",title:"삼손의 수수께끼 — Honey Roar (노래 전체)",
   ref:"삿 14:14",source:"Psalmifi",type:"성경 음악 릴스",
   fbId:"1919224809528320",url:"https://www.facebook.com/share/r/1dyHYdRF4F/"},
  {era:"creation",place:"아라랏 산",dict:"ararat",title:"Honey Roar 속 노아의 방주 장면",
   ref:"창 7~8장",source:"Psalmifi",type:"성경 음악 릴스",at:"0:05",
   fbId:"1919224809528320",url:"https://www.facebook.com/share/r/1dyHYdRF4F/"},
  {era:"exodus",place:"여리고",dict:"jericho",title:"Honey Roar 속 성벽이 무너지는 성읍 장면 (여리고 성 추정)",
   ref:"수 6장",source:"Psalmifi",type:"성경 음악 릴스",at:"0:00",
   fbId:"1919224809528320",url:"https://www.facebook.com/share/r/1dyHYdRF4F/"},
  {era:"jesus",place:"벳새다",dict:"bethsaida",title:"Honey Roar 속 그물 가득한 고기잡이 장면 (베드로)",
   ref:"눅 5:1-11",source:"Psalmifi",type:"성경 음악 릴스",at:"0:08",
   fbId:"1919224809528320",url:"https://www.facebook.com/share/r/1dyHYdRF4F/"},
  {era:"patriarchs",place:"모리아 산",dict:"moriah",title:"Honey Roar 속 제단·천사 장면 (이삭 번제 추정)",
   ref:"창 22장",source:"Psalmifi",type:"성경 음악 릴스",at:"0:11",
   fbId:"1919224809528320",url:"https://www.facebook.com/share/r/1dyHYdRF4F/"},
  {era:"united",place:"엘라 골짜기",dict:"elah",title:"Honey Roar 속 다윗과 골리앗 장면",
   ref:"삼상 17장",source:"Psalmifi",type:"성경 음악 릴스",at:"0:14",
   fbId:"1919224809528320",url:"https://www.facebook.com/share/r/1dyHYdRF4F/"},
  {era:"jesus",place:"베들레헴",dict:"bethlehem",title:"Honey Roar 속 천사와 목자들 장면 (추정)",
   ref:"눅 2:8-14",source:"Psalmifi",type:"성경 음악 릴스",at:"0:17",
   fbId:"1919224809528320",url:"https://www.facebook.com/share/r/1dyHYdRF4F/"}
];
/* 화면 표시 스위치: 영상 링크 UI(팝업 카드·시대 카드 칩·핀 강조·아틀라스/지명사전 카드)를 숨김.
   다시 보이게 하려면 SHOW_VIDEOS 를 true 로 바꾸면 됩니다(데이터는 그대로 보존). */
window.SHOW_VIDEOS=false;
window.BIBLE_VIDEOS=window.SHOW_VIDEOS?window.BIBLE_VIDEOS_DATA:[];
window.videoHref=function(v){
  var m=/^(\d+):(\d{1,2})$/.exec(v.at||"");
  if(v.fbId&&m){return "https://www.facebook.com/watch/?v="+encodeURIComponent(v.fbId)+"&t="+(parseInt(m[1],10)*60+parseInt(m[2],10));}
  return v.url;
};

/* Stone Town - rozwoj krolestwa (etap 6): limity budynkow, Tawerna, zadania i osiagniecia.
   Uzywa globali: s, el, save, draw, countBuilding, BUILDINGS i produceOnline (economy.js).
   initQuests() wywoluje index.html po zdefiniowaniu addXP.
   Nowe dane trzyma w jednym polu zapisu: s.prog. */
/* typ budynku: [od poziomu, limit]; od poziomu 40 co 10 poziomow +1 dla typow z GROW */
var LIMITS={
1:[[3,1],[6,2],[12,3],[18,4],[24,5]],
2:[[6,1],[12,2],[18,3],[24,4]],
3:[[12,1]],
4:[[10,Infinity]],
5:[[9,1],[18,2],[27,3]],
6:[[15,1],[24,2]],
7:[[1,2],[6,3],[12,4],[18,5],[24,6]],
8:[[1,2],[6,3],[12,4],[18,5],[24,6]],
9:[[1,2],[6,3],[12,4],[18,5],[24,6]],
10:[[1,Infinity]],
11:[[3,1]],
12:[[6,1],[12,2],[18,3],[24,4]],
13:[[9,1],[18,2],[27,3]]
};
var GROW={1:1,2:1,7:1,8:1,9:1,12:1};
function buildLimit(type,lvl){
 var n=0;
 LIMITS[type].forEach(function(r){if(lvl>=r[0])n=r[1];});
 if(GROW[type]&&lvl>=40)n+=Math.floor((lvl-30)/10);
 return n;
}
/* pierwszy poziom, na ktorym limit jest wyzszy niz teraz (0 = juz nie rosnie) */
function nextLimitLevel(type,lvl){
 for(var l=lvl+1;l<=100;l++)if(buildLimit(type,l)>buildLimit(type,lvl))return l;
 return 0;
}
function unlockNews(from,to){
 return [11,2,12,5,13,3,6].filter(function(t){var l=LIMITS[t][0][0];return l>from&&l<=to;})
  .map(function(t){return "🔓 Nowy budynek: "+BUILDINGS[t-1][0];});
}

/* ===== Tawerna: 1 diament za 30 minut aktywnej gry, najwyzej 8 na dobe ===== */
var TAV_MS=1800000,TAV_MAX=8;
/* stare diamenty z economy.js wylaczone; surowce i armia bez zmian */
var baseProduce=produceOnline;
produceOnline=function(){var g=s.gems;baseProduce();s.gems=g;};
function progState(){
 var p=s.prog;
 if(!p||typeof p!="object"||Array.isArray(p))p=s.prog={v:1};
 return p;
}
function tavState(){
 var p=progState(),t=p.tav;
 if(!t||typeof t!="object"||Array.isArray(t))t=p.tav={};
 if(!(t.ms>=0&&t.ms<TAV_MS))t.ms=0;
 if(!(t.n>=0&&t.n<=TAV_MAX))t.n=0;
 if(typeof t.day!="string")t.day="";
 return t;
}
function dayKey(){
 var d=new Date();
 function two(v){return (v<10?"0":"")+v;}
 return d.getFullYear()+"-"+two(d.getMonth()+1)+"-"+two(d.getDate());
}
/* nowy dzien tylko do przodu: cofniecie daty nie zeruje limitu */
function tavDay(){
 var t=tavState(),d=dayKey();
 if(d>t.day){t.day=d;t.n=0;}
 return t;
}
function hasTavern(){
 return s.plots.some(function(v,i){return v==3&&!(s.wip&&s.wip[i]>Date.now());});
}
function tavernStep(ms){
 var t=tavDay();
 if(!hasTavern()||t.n>=TAV_MAX)return false;
 t.ms+=ms;
 if(t.ms<TAV_MS)return false;
 t.ms-=TAV_MS;t.n++;s.gems++;
 if(t.n>=TAV_MAX)t.ms=0;
 el("msg").textContent="🍺 Tawerna: +1💎 ("+t.n+"/"+TAV_MAX+" dziś)";
 return true;
}
function tavernInfo(){
 var t=tavDay();
 if(t.n>=TAV_MAX)return "Dziś komplet: "+TAV_MAX+"/"+TAV_MAX+"💎";
 return "Dziś "+t.n+"/"+TAV_MAX+"💎 · następny za "+Math.ceil((TAV_MS-t.ms)/60000)+" min";
}
/* czas liczony zegarem performance.now(), niezaleznym od daty w telefonie */
var tavLast=performance.now();
document.addEventListener("visibilitychange",function(){tavLast=performance.now();});
setInterval(function(){
 var now=performance.now(),d=now-tavLast;tavLast=now;
 if(typeof s=="undefined"||document.visibilityState!="visible")return;
 if(tavernStep(Math.max(0,Math.min(d,2000)))){save();draw();}
},1000);

/* ===== Zadania rozwojowe (etap 6B): jeden lancuch po kolei, nagrody odbierane przyciskiem ===== */
function builtCount(){return s.plots.filter(function(t){return t>0;}).length;}
function upTo(v,max){return Math.min(v,max);}
/* id, opis, postep [mam, trzeba], surowce (kazdy z trzech), diamenty, XP */
var QUESTS=[
["q01","Postaw Kopalnię, Tartak i Farmę",function(){return [[7,8,9].filter(function(t){return countBuilding(t)>0;}).length,3];},40,0,50],
["q02","Osiągnij poziom 3",function(){return [s.lvl,3];},60,2,50],
["q03","Postaw Targowisko",function(){return [countBuilding(1)||countBuilding(11)?1:0,1];},80,0,50],
["q04","Ulepsz Kopalnię do poziomu 5",function(){return [s.mine,5];},100,2,50],
["q05","Osiągnij poziom 6",function(){return [s.lvl,6];},120,0,50],
["q06","Postaw Skrytkę",function(){return [countBuilding(2),1];},140,3,50],
["q07","Ulepsz Tartak i Farmę do poziomu 6",function(){return [upTo(s.mill,6)+upTo(s.farm,6),12];},160,0,50],
["q08","Postaw Szpital",function(){return [countBuilding(5),1];},180,3,50],
["q09","Miej 7 pól na mapie",function(){return [s.owned.length,7];},200,0,100],
["q10","Postaw Tawernę",function(){return [countBuilding(3),1];},250,3,100],
["q11","Postaw Halę",function(){return [countBuilding(6),1];},300,4,100],
["q12","Miej 15 budynków",function(){return [builtCount(),15];},350,0,100],
["q13","Osiągnij poziom 20",function(){return [s.lvl,20];},400,5,100],
["q14","Kopalnia, Tartak i Farma na poziomie 10",function(){return [upTo(s.mine,10)+upTo(s.mill,10)+upTo(s.farm,10),30];},500,0,100],
["q15","Miej 25 budynków",function(){return [builtCount(),25];},600,5,100],
["q16","Osiągnij poziom 30",function(){return [s.lvl,30];},1000,20,0]
];
/* identyfikatory odebranych nagrod; nieznane (np. z pozniejszej wersji) zostaja */
function claimedList(){
 var p=progState();
 if(!Array.isArray(p.claimed))p.claimed=[];
 return p.claimed;
}
function currentQuest(){
 var c=claimedList();
 for(var i=0;i<QUESTS.length;i++)if(c.indexOf(QUESTS[i][0])<0)return QUESTS[i];
 return null;
}
function questReady(q){var p=q[2]();return p[0]>=p[1];}
/* odbiera tylko biezace, spelnione zadanie o podanym id */
function claimQuest(id){
 var q=currentQuest();
 if(!q||q[0]!==id||!questReady(q))return false;
 claimedList().push(id);
 s.food+=q[3];s.wood+=q[3];s.stone+=q[3];s.gems+=q[4];
 el("msg").textContent="📜 Nagroda odebrana: "+q[1];
 if(q[5]&&window.addXP)addXP(q[5]);
 save();draw();
 return true;
}
function questReward(q){
 var xp=q[5]&&s.lvl<100?Math.round(q[5]*(1+(s.lvl-1)*.05)):0;
 return "+"+q[3]+" 🌾 🪵 🪨"+(q[4]?" · +"+q[4]+" 💎":"")+(xp?" · +"+xp+" XP":"");
}
/* ===== Osiagniecia (etap 6C): 5 kategorii po 3 progi, nagrody tylko w diamentach ===== */
/* klucz identyfikatora, nazwa, postep, progi */
var ACH=[
["bud","🏘️ Budynki",function(){return builtCount();},[10,20,35]],
["poz","⭐ Poziom królestwa",function(){return s.lvl;},[10,20,30]],
["pola","🗺️ Zdobyte pola",function(){return s.owned.length;},[10,20,40]],
["prod","⚒️ Suma poziomów Kopalni, Tartaku i Farmy",function(){return s.mine+s.mill+s.farm;},[15,30,60]],
["recz","✋ Ręcznie zebrane surowce",function(){return manualTotal();},[1000,10000,50000]]
];
var ACH_GEMS=[3,5,10];
function achId(a,i){return "a-"+a[0]+"-"+(i+1);}
/* ręczne zbiory (klikanie i bąbelki), liczone od wdrożenia */
function manualTotal(){
 var p=progState();
 if(!(p.recz>=0&&p.recz<=1e15))p.recz=0;
 return p.recz;
}
function addManual(n){var v=manualTotal();if(n>0)s.prog.recz=v+n;}
/* najnizszy nieodebrany prog kategorii (3 = wszystko odebrane) */
function achTier(a){
 var c=claimedList(),i=0;
 while(i<3&&c.indexOf(achId(a,i))>=0)i++;
 return i;
}
function achReady(a){var i=achTier(a);return i<3&&a[2]()>=a[3][i];}
/* odbiera tylko najnizszy nieodebrany, osiagniety prog o podanym id */
function claimAch(id){
 for(var k=0;k<ACH.length;k++){
  var a=ACH[k],i=achTier(a);
  if(i<3&&achId(a,i)===id&&achReady(a)){
   claimedList().push(id);s.gems+=ACH_GEMS[i];
   el("msg").textContent="🏆 Osiągnięcie: "+a[1]+" · +"+ACH_GEMS[i]+"💎";
   save();draw();
   return true;
  }
 }
 return false;
}
function initQuests(){
 /* klikniecie w Kopalnie, Tartak lub Farme; licznik przed zapisem w mine() */
 var baseMine=mine;
 mine=function(kind,label,amount,ev){if(s.energy>=1)addManual(amount);baseMine(kind,label,amount,ev);};
 var panel=document.createElement("div");panel.className="panel";panel.id="questPanel";el("map").appendChild(panel);
 ["pointerdown","pointermove","pointerup"].forEach(function(n){panel.addEventListener(n,function(e){e.stopPropagation();});});
 var open=document.createElement("button");open.id="questBtn";el("sideInfo").appendChild(open);
 var shown="",tab="q";
 function add(tag,text,cls){var e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;panel.appendChild(e);return e;}
 function close(){panel.style.display="none";}
 function render(){
  var q=currentQuest(),p=q?q[2]():[0,0];
  var qr=!!q&&questReady(q),ar=ACH.some(achReady);
  open.textContent=qr||ar?"📜 Odbierz!":"📜 Zadania";
  if(panel.style.display!="block"){shown="";return;}
  var sig=tab+"|"+(q?q[0]:"-")+"|"+p+"|"+s.lvl+"|"+ACH.map(function(a){return achTier(a)+":"+a[2]();});
  if(sig==shown)return;
  shown=sig;
  var top=panel.scrollTop,done=claimedList();
  panel.innerHTML="";
  [["q","📜 Zadania"+(qr?" ❗":"")],["a","🏆 Osiągnięcia"+(ar?" ❗":"")]].forEach(function(x){
   var t=add("button",x[1],x[0]==tab?"on":"");t.id="tab-"+x[0];
   t.addEventListener("click",function(){tab=x[0];shown="";render();panel.scrollTop=0;});
  });
  if(tab=="a")renderAch();else renderQuests(q,p,done);
  add("button","❌ Zamknij").addEventListener("click",close);
  panel.scrollTop=top;
 }
 function renderAch(){
  var total=0;ACH.forEach(function(a){total+=achTier(a);});
  add("h3","🏆 Osiągnięcia · "+total+"/15");
  ACH.forEach(function(a){
   var i=achTier(a),v=a[2]();
   add("h4",a[1]);
   add("p",a[3].map(function(g,j){return (j<i?"✅ ":v>=g?"🎁 ":"🔒 ")+g+" ("+ACH_GEMS[j]+"💎)";}).join("  "));
   if(i<3){
    var r=v>=a[3][i];
    var b=add("button",r?"🎁 Odbierz +"+ACH_GEMS[i]+"💎":"⏳ "+Math.min(v,a[3][i])+" / "+a[3][i],r?"ready":"lk");
    b.id="claim-"+a[0];b.disabled=!r;
    b.addEventListener("click",function(){claimAch(achId(a,i));});
   }
  });
  add("p","Ręczne zbiory to klikanie i bąbelki, liczone od tej aktualizacji.");
 }
 function renderQuests(q,p,done){
  var n=QUESTS.filter(function(x){return done.indexOf(x[0])>=0;}).length;
  add("h3","📜 Zadania rozwojowe · "+n+"/"+QUESTS.length);
  if(q){
   add("p","Teraz: "+q[1]+" ("+Math.min(p[0],p[1])+"/"+p[1]+")");
   add("p","Nagroda: "+questReward(q));
   var b=add("button",questReady(q)?"🎁 Odbierz nagrodę":"⏳ Jeszcze nie gotowe",questReady(q)?"ready":"lk");
   b.id="questClaim";b.disabled=!questReady(q);
   b.addEventListener("click",function(){claimQuest(q[0]);});
  }else add("p","🏆 Wszystkie zadania wykonane. Królestwo rozwija się dalej do poziomu 100.");
  QUESTS.forEach(function(x,i){
   var ok=done.indexOf(x[0])>=0;
   add("p",(ok?"✅ ":x===q?"▶️ ":"🔒 ")+(i+1)+". "+x[1],ok||x===q?"":"lk");
  });
 }
 open.addEventListener("click",function(){
  ["panel","buildPanel","cityPanel"].forEach(function(id){el(id).style.display="none";});
  panel.style.display="block";shown="";render();panel.scrollTop=0;
 });
 /* otwarcie innego okna zamyka zadania */
 ["bCastle","bWorld","tCastle","tWall","gemsBtn","cityBtn","xpBar"].forEach(function(id){
  var b=el(id);if(b)b.addEventListener("click",close,true);
 });
 /* Bitwa: wojna.js zatrzymuje dalsze zdarzenia na przycisku, wiec lapiemy klikniecie wyzej */
 document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("#bBattle"))close();},true);
 var baseBuild=openBuild;
 openBuild=function(i){close();baseBuild(i);};
 var baseDraw=draw;
 draw=function(){baseDraw();render();};
}

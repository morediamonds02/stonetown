/* Stone Town - magazyn glowny i Schowek (etap 7D) oraz produkcja pasywna zalezna od poziomu.
   Uzywa globali: s, countBuilding, lvMult oraz MAIN_CAP i SCHOWEK_CAP z data.js.
   Nadwyzka lezy w s.store {wood, stone, food}; to, co nie miesci sie nawet w Schowku
   (babelki, nagrody, lupy), czeka w s.waiting na odebranie. Pozostale pola zapisu bez zmian.
   Funkcje nigdy nie kasuja surowcow: przenosza je albo nie dopuszczaja nowej produkcji. */
var STORE_RES=["wood","stone","food"];
/* typ budynku: produkcja bazowa na minute */
var PASSIVE={1:{food:5},2:{stone:3,wood:3},7:{stone:5},8:{wood:5},9:{food:5}};
function buildingLevel(i){return window.StoneLevels?StoneLevels.level(s,i):1;}
/* suma w dziesiatych czesciach, zeby nie bylo bledow ulamkow: baza x (1 + 0,1 x (poziom-1)) */
function passiveTenths(i,r){
 var p=PASSIVE[s.plots[i]];
 return p&&p[r]?p[r]*(9+buildingLevel(i)):0;
}
/* najpierw suma budynkow, potem mnoznik krolestwa i zaokraglenie */
function passiveRate(r){
 var sum=0;
 for(var i=0;i<s.plots.length;i++)sum+=passiveTenths(i,r);
 return Math.round(sum/10*lvMult());
}
function stored(r){var v=s.store&&s.store[r];return v>0&&v<=1e15?v:0;}
/* pojemnosc jednego Schowka na polu i */
function slotCapacity(i,r){
 var row=SCHOWEK_CAP[Math.min(SCHOWEK_CAP.length,Math.max(1,buildingLevel(i)))-1];
 return row[STORE_RES.indexOf(r)];
}
function storeCapacity(r){
 var c=0;
 for(var i=0;i<s.plots.length;i++)if(s.plots[i]==12)c+=slotCapacity(i,r);
 return c;
}
function setPool(name,r,v){
 if(!s[name]||typeof s[name]!="object"||Array.isArray(s[name]))s[name]={};
 s[name][r]=v;
}
function setStored(r,v){setPool("store",r,v);}
function waiting(r){var v=s.waiting&&s.waiting[r];return v>0&&v<=1e15?v:0;}
/* stan magazynu po ostatnim wyrownaniu: tylko NOWY przychod moze trafic do oczekujacych,
   surowce posiadane wczesniej ponad limit zostaja w magazynie */
var lastMain={};
/* nadwyzka ponad limit idzie do Schowka, wolne miejsce w magazynie jest z niego uzupelniane */
function balanceStorage(){
 var held=[];
 STORE_RES.forEach(function(r){
  var main=s[r],have=stored(r),move=0;
  if(!(main>=0))return;
  var income=lastMain[r]===undefined?0:Math.max(0,main-lastMain[r]);
  if(main<MAIN_CAP&&have>0)move=-Math.min(MAIN_CAP-main,have);
  else if(main>MAIN_CAP)move=Math.min(main-MAIN_CAP,Math.max(0,storeCapacity(r)-have));
  if(move){main-=move;setStored(r,have+move);}
  var extra=Math.min(income-Math.max(0,move),main-MAIN_CAP);
  if(extra>0){main-=extra;setPool("waiting",r,waiting(r)+extra);held.push(extra+RES_ICON[r]);}
  /* oczekujace same wchodza na zwolnione miejsce: najpierw magazyn, potem Schowek; kazda sztuka raz */
  var w=waiting(r);
  if(w>0){
   var toMain=Math.min(w,Math.max(0,MAIN_CAP-main));
   var toStore=Math.min(w-toMain,Math.max(0,storeCapacity(r)-stored(r)));
   if(toMain+toStore>0){main+=toMain;if(toStore)setStored(r,stored(r)+toStore);setPool("waiting",r,w-toMain-toStore);}
  }
  s[r]=lastMain[r]=main;
 });
 if(held.length)el("msg").textContent="📦 Magazyny pełne: "+held.join(" ")+" czeka na odebranie";
}
/* reczny odbior: to samo przeniesienie co automatyczne, z informacja dla gracza */
function claimWaiting(){
 var before=STORE_RES.map(waiting);
 balanceStorage();
 var got=[],left=[];
 STORE_RES.forEach(function(r,n){
  if(before[n]>waiting(r))got.push((before[n]-waiting(r))+RES_ICON[r]);
  if(waiting(r)>0)left.push(waiting(r)+RES_ICON[r]);
 });
 el("msg").textContent=(got.length?"📦 Odebrano "+got.join(" "):"📦 Magazyny pełne")+(left.length?" · czeka jeszcze "+left.join(" "):"");
 save();draw();
}
/* krotka liczba na waski przycisk; dokladne wartosci sa w oknie kolejki */
function shortNum(n){
 if(n<10000)return String(Math.floor(n));
 var mln=n>=1e6,v=Math.floor(n/(mln?1e5:100))/10;
 return String(v).replace(".",",")+(mln?" mln":" tys.");
}
/* przycisk "Czeka" jest zawsze widoczny; okno kolejki odswieza sie razem z gra */
function drawWaiting(){
 var b=el("waitBtn");
 if(!b)return;
 var total=0;STORE_RES.forEach(function(r){total+=waiting(r);});
 b.textContent="📦 Czeka: "+shortNum(total);
 renderWaiting();
}
var waitShown="";
function renderWaiting(){
 var panel=el("waitPanel");
 if(!panel||panel.style.display!="block"){waitShown="";return;}
 var any=false,fits=false;
 var lines=STORE_RES.map(function(r){
  var w=waiting(r);
  if(w>0){any=true;if(freeSpace(r)>0)fits=true;}
  return RES_ICON[r]+" "+w.toLocaleString("pl-PL");
 });
 var sig=lines+"|"+any+"|"+fits;
 if(sig==waitShown)return;
 waitShown=sig;
 el("waitList").textContent=lines.join("\n");
 el("waitNote").textContent=!any?"Kolejka jest pusta.":fits?"Jest wolne miejsce, możesz odebrać.":"Magazyn i Schowek są pełne. Surowce wejdą same, gdy zwolni się miejsce.";
 var claim=el("waitClaim");
 claim.disabled=!fits;claim.style.opacity=fits?"1":".5";
}
/* wywolywane przez index.html po initQuests(), zeby przycisk stal pod "Zadania / Odbierz!" */
function initWaiting(){
 var b=document.createElement("button");b.id="waitBtn";
 el("questBtn").insertAdjacentElement("afterend",b);
 var panel=document.createElement("div");panel.className="panel";panel.id="waitPanel";el("map").appendChild(panel);
 ["pointerdown","pointermove","pointerup"].forEach(function(n){panel.addEventListener(n,function(e){e.stopPropagation();});});
 function add(tag,id,text){var e=document.createElement(tag);e.id=id;e.textContent=text;panel.appendChild(e);return e;}
 add("h3","waitTitle","📦 Oczekujące surowce");
 add("p","waitList","").style.cssText="white-space:pre-line;text-align:center;line-height:1.7;margin:6px 0";
 add("p","waitNote","").style.cssText="text-align:center;font-size:13px;margin:6px 0";
 add("button","waitClaim","🎁 Odbierz").addEventListener("click",claimWaiting);
 function close(){panel.style.display="none";}
 add("button","waitClose","❌ Zamknij").addEventListener("click",close);
 b.addEventListener("click",function(){
  ["panel","buildPanel","cityPanel","questPanel"].forEach(function(id){el(id).style.display="none";});
  panel.style.display="block";waitShown="";renderWaiting();
 });
 /* otwarcie innego okna zamyka kolejke */
 ["bCastle","bWorld","tCastle","tWall","gemsBtn","cityBtn","xpBar","questBtn"].forEach(function(id){
  var other=el(id);if(other)other.addEventListener("click",close,true);
 });
 document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("#bBattle"))close();},true);
 var baseBuild=openBuild;
 openBuild=function(i){close();baseBuild(i);};
 var baseDraw=draw;
 draw=function(){baseDraw();drawWaiting();};
 drawWaiting();
}
/* ile nowej produkcji sie jeszcze zmiesci (nieodebrane zbiory offline maja zarezerwowane miejsce) */
function freeSpace(r){
 return Math.max(0,MAIN_CAP-s[r])+Math.max(0,storeCapacity(r)-stored(r));
}
function addProduction(r,n){
 var waiting=s.pending&&s.pending[r]>0?s.pending[r]:0;
 n=Math.min(n,Math.max(0,freeSpace(r)-waiting));
 if(n>0){s[r]+=n;balanceStorage();}
}
/* kazdy zapis (po wydaniu, nagrodzie, budowie) najpierw wyrownuje magazyny */
(function(){
 var write=StoneSave.write;
 StoneSave.write=function(state){
  try{if(window.StoneLevels)StoneLevels.sync(state);balanceStorage();drawWaiting();}catch(e){}
  return write(state);
 };
})();

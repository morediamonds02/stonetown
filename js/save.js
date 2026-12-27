/* Stone Town: bezpieczny zapis gry (etap 0)
   Klucz "stonetown3" i płaski format zostają, więc starsza wersja gry też odczyta zapis.
   Kopie w localStorage:
     stonetown3.bak       poprzedni poprawny zapis
     stonetown3.session   stan z początku ostatniego uruchomienia
     stonetown3.v72       pierwszy zapis sprzed wersjonowania (nigdy nie nadpisywany)
     stonetown3.preimport stan sprzed importu lub przywrócenia kopii
     stonetown3.broken    uszkodzony zapis, nietknięty
     stonetown3.przed-8-0 pierwszy poprawny zapis widziany przez wersję 8.0, sprzed jakichkolwiek
                          zmian (nigdy nie nadpisywany ani nie usuwany)
     stonetown3.przed-naprawa surowy zapis sprzed pierwszej naprawy typów danych (nie nadpisywany)
   Dwie karty (etap 8.0): prawo zapisu ma ostatnio uruchomiona (albo odświeżona) karta. Jej numer
   leży w stonetown3.owner. Starsza karta niczego już nie zapisuje i prosi o odświeżenie.
   Nie ma limitów czasu, więc po restarcie nic nie zostaje zablokowane. */
window.StoneSave=(function(){
"use strict";
var KEY="stonetown3",VERSION=1,MAX_TEXT=200000;
var K={bak:KEY+".bak",session:KEY+".session",legacy:KEY+".v72",pre:KEY+".preimport",broken:KEY+".broken",epoch:KEY+".epoch",fresh:KEY+".newgame",first:KEY+".przed-8-0",unfixed:KEY+".przed-naprawa",owner:KEY+".owner"};
var COPIES=[["bak","Ostatnia kopia"],["session","Początek ostatniej gry"],["pre","Stan sprzed importu"],["legacy","Zapis sprzed aktualizacji"],["first","Zapis sprzed 8.0"]];
var locked=false,epoch=null,warned=false;
/* numer tej karty; claimed=false, gdy nie dało się go zapisać (wtedy pilnujemy tylko treści) */
var TAB=Date.now().toString(36)+"-"+randomPart(),claimed=false,stale=false;
var known=null; /* treść głównego zapisu, którą ta karta ostatnio odczytała albo zapisała */

function get(k){return localStorage.getItem(k);}
function put(k,v){try{localStorage.setItem(k,v);return true;}catch(e){return false;}}
function isObj(o){return !!o&&typeof o=="object"&&!Array.isArray(o);}
function isNum(v){return typeof v=="number"&&isFinite(v);}
function safeKey(k,v){return k=="__proto__"||k=="constructor"||k=="prototype"?undefined:v;}
function randomPart(){
 try{return crypto.getRandomValues(new Uint32Array(2)).join("-");}catch(e){return String(Math.random()).slice(2);}
}

/* ===== teksty od gracza (nick, klan, nazwy z zapisu) ===== */
/* do wyswietlania i wpisywania: bez znakow sterujacych, odwracajacych kierunek tekstu i polowek emoji,
   najwyzej max znakow. Zapisanej wartosci nie zmienia. */
function cleanName(v,max){
 return Array.from(typeof v=="string"?v:"").filter(function(ch){
  var c=ch.codePointAt(0);
  return !(c<32||(c>=127&&c<160)||(c>=0x2028&&c<=0x202E)||(c>=0x2066&&c<=0x2069)||(c>=0xD800&&c<=0xDFFF));
 }).slice(0,max||16).join("").trim();
}
/* obowiazkowe wszedzie, gdzie tekst trafia do innerHTML */
function escapeHtml(v){
 return String(v).replace(/[&<>"']/g,function(c){return "&#"+c.charCodeAt(0)+";";});
}

/* ===== dwie karty ===== */
/* true, gdy inna karta przejęła zapis albo zmieniła go za naszymi plecami (np. starsza wersja gry) */
function outdated(){
 if(stale)return true;
 try{
  if((claimed&&get(K.owner)!==TAB)||get(KEY)!==known){
   stale=true;locked=true;staleScreen();
  }
 }catch(e){}
 return stale;
}
/* osobne okno nad wszystkim: inne okienka gry nie mogą go zastąpić ani zamknąć */
function staleScreen(){
 if(document.getElementById("ssStale")||!document.body)return;
 close();
 var o=document.createElement("div");o.id="ssStale";
 o.style.cssText="position:fixed;inset:0;z-index:10001;background:rgba(0,0,0,.9);display:flex;align-items:center;justify-content:center;padding:18px";
 var b=document.createElement("div");
 b.style.cssText="background:#141a26;color:#fff;border:2px solid #ffd968;border-radius:18px;padding:16px;width:100%;max-width:360px;text-align:center;line-height:1.45;font-family:Arial,sans-serif";
 var h=document.createElement("h3");h.textContent="⚠️ Odśwież grę";b.appendChild(h);
 var p=document.createElement("p");p.textContent="Gra została otwarta lub zmieniona w innej karcie. Ta karta ma starszy stan i niczego już nie zapisze. Odśwież, aby wczytać najnowszy zapis.";b.appendChild(p);
 var n=document.createElement("button");n.textContent="🔄 Odśwież grę";
 n.style.cssText="display:block;width:100%;margin-top:8px;padding:12px;border:0;border-radius:12px;background:#ffd968;color:#222;font-weight:bold;font-size:16px";
 n.addEventListener("click",function(){location.reload();});b.appendChild(n);
 o.appendChild(b);document.body.appendChild(o);
}
/* od razu po przejęciu przez drugą kartę, bez czekania na próbę zapisu */
window.addEventListener("storage",function(e){if(e.key===null||e.key===K.owner||e.key===KEY)outdated();});
window.addEventListener("pageshow",function(e){if(e.persisted)outdated();});
document.addEventListener("visibilitychange",function(){if(document.visibilityState=="visible")outdated();});

/* Sprawdzenie łagodne: czy gra może to bezpiecznie wczytać. Zwraca "" albo powód. */
function problem(o){
 if(!isObj(o))return "to nie jest zapis gry";
 if(o.saveVersion!==undefined){
  if(!isNum(o.saveVersion))return "błędny numer wersji zapisu";
  if(o.saveVersion>VERSION)return "zapis pochodzi z nowszej wersji gry";
 }
 var core=["stone","wood","food"];
 for(var i=0;i<core.length;i++)if(o[core[i]]!==null&&!isNum(o[core[i]]))return "brak surowców w zapisie";
 if(o.plots!==undefined&&!(Array.isArray(o.plots)&&o.plots.every(function(t){return t===null||(t>=0&&t<=13&&t%1===0);})))return "błędna lista budynków";
 if(o.owned!==undefined&&!(Array.isArray(o.owned)&&o.owned.every(function(t){
  var m=typeof t=="string"&&/^(\d{1,2}),(\d{1,2})$/.exec(t);return !!m&&+m[1]<15&&+m[2]<15;})))return "błędna lista pól";
 if(o.cities!==undefined&&o.cities!==null&&!(Array.isArray(o.cities)&&o.cities.every(function(c){return !!c&&typeof c=="object";})))return "błędne dane dzielnic";
 return "";
}
function parse(text){
 if(typeof text!="string"||!text)return {error:"pusty zapis"};
 var o;
 try{o=JSON.parse(text,safeKey);}catch(e){return {error:"uszkodzony plik (niepoprawny JSON)"};}
 var p=problem(o);
 return p?{error:p,data:o}:{data:o};
}
/* ===== typy danych (etap 8.0) ===== */
var RES=["wood","stone","food"];
/* liczba zapisana tekstem, np. "500" -> 500; wszystko inne -> undefined */
function toNum(v){
 if(isNum(v))return v;
 if(typeof v=="string"&&/^\s*-?\d+(\.\d+)?([eE]\+?\d+)?\s*$/.test(v)&&isFinite(+v))return +v;
}
/* Naprawa przy wczytaniu. Niczego nie odrzuca i nie zmienia poprawnych liczb. Tekst z liczbą
   staje się liczbą; wartość, której nie da się odczytać, jest pomijana (oryginał zostaje w
   stonetown3.przed-naprawa). */
function repair(o){
 function field(obj,k){
  var v=obj[k];
  if(v===undefined||v===null||isNum(v))return;
  var n=toNum(v);
  if(n===undefined)delete obj[k];else obj[k]=n;
 }
 /* obiekt z samymi liczbami; zły pojemnik jest usuwany w całości */
 function map(obj,k){
  var m=obj[k];
  if(m===undefined)return;
  if(!isObj(m)){delete obj[k];return;}
  Object.keys(m).forEach(function(n){field(m,n);});
 }
 /* surowce zostają (pustymi są uzupełniane domyślne), więc tylko zamiana tekstu */
 NUMS.forEach(function(k){if(RES.indexOf(k)<0&&k!="saveVersion")field(o,k);});
 ["store","waiting","pending","wip","bubbleAt","rivalPenalty","rivalCd","cd"].forEach(function(k){map(o,k);});
 if(Array.isArray(o.plots))o.plots=o.plots.map(function(t){return typeof t=="string"?toNum(t)||0:t;});

 /* poziomy budynków: tekst w "v", "l", "n" albo "t" nie może wyzerować poziomu */
 var b=o.bld;
 if(isObj(b)){
  field(b,"v");
  if(b.v===undefined&&isObj(b.p))b.v=1;
  if(b.v===1){
   if(isObj(b.p))Object.keys(b.p).forEach(function(i){
    var e=b.p[i];if(!isObj(e))return;
    ["t","n","l"].forEach(function(k){field(e,k);if(isNum(e[k])&&e[k]>=1)e[k]=Math.floor(e[k]);});
   });
   ["keep","mirror"].forEach(function(k){
    map(b,k);
    if(b[k])Object.keys(b[k]).forEach(function(n){if(b[k][n]>=1)b[k][n]=Math.floor(b[k][n]);});
   });
  }
 }

 /* zadania dzienne: odebrane pozostaje odebrane */
 if(o.qDone!==undefined&&o.qDone!==null)o.qDone=[0,1,2].map(function(i){
  var v=Array.isArray(o.qDone)?o.qDone[i]:0;
  return v&&v!=="0"?1:0;
 });
 /* migawka do naliczania XP: bez "day" i "gift" same liczby; gdy zła, gra zrobi nową */
 if(o.best!==undefined){
  var x=o.best;
  if(isObj(x))["built","up","tiles","qa","qd"].forEach(function(k){
   var n=toNum(x[k]);
   if(x[k]!==undefined){if(n===undefined)x=null;else x[k]=n;}
  });
  if(!isObj(x))delete o.best;
 }
 /* zadania rozwojowe, osiągnięcia, Tawerna */
 var p=o.prog;
 if(isObj(p)){
  field(p,"recz");
  if(p.claimed!==undefined&&!Array.isArray(p.claimed))delete p.claimed;
  if(isObj(p.tav)){field(p.tav,"ms");field(p.tav,"n");}
 }
 return o;
}

/* import: te same pola muszą już mieć właściwe typy */
function typed(o){
 function amount(v){return v===undefined||v===null||(isNum(v)&&v>=0&&v<=1e15);}
 function whole(v){return isNum(v)&&v>=1&&v<=1e15&&v%1===0;}
 function amounts(m){return isObj(m)&&Object.keys(m).every(function(n){return amount(m[n]);});}
 var k,i,names=["store","waiting"];
 for(i=0;i<names.length;i++){
  k=names[i];
  if(o[k]===null)delete o[k];
  if(o[k]!==undefined&&!amounts(o[k]))return k=="store"?"błędna zawartość Schowka":"błędna kolejka surowców";
 }
 if(o.plots!==undefined&&!o.plots.every(function(t){return t===null||isNum(t);}))return "błędna lista budynków";
 var b=o.bld;
 if(b!==undefined){
  var ok=isObj(b)&&whole(b.v);
  if(ok&&b.v===1)ok=isObj(b.p)&&Object.keys(b.p).every(function(n){var e=b.p[n];return isObj(e)&&whole(e.t)&&whole(e.n)&&whole(e.l);})&&
   (b.keep===undefined||(isObj(b.keep)&&Object.keys(b.keep).every(function(n){return whole(b.keep[n]);})))&&
   (b.mirror===undefined||amounts(b.mirror));
  if(!ok)return "błędne poziomy budynków";
 }
 var p=o.prog;
 if(p!==undefined&&!(isObj(p)&&amount(p.recz)&&
  (p.claimed===undefined||(Array.isArray(p.claimed)&&p.claimed.every(function(c){return typeof c=="string";})))&&
  (p.tav===undefined||(isObj(p.tav)&&amount(p.tav.ms)&&amount(p.tav.n)&&(p.tav.day===undefined||typeof p.tav.day=="string")))))
  return "błędne zadania lub osiągnięcia";
 var x=o.best;
 if(x!==undefined&&!["built","up","tiles","qa","qd"].every(function(n){return amount(x[n]);}))return "błędne pole „best”";
 return "";
}

/* Sprawdzenie ścisłe dla importu: typy i zakresy wszystkich znanych pól. */
var NUMS="stone wood food energy wall mine mill farm army gems barracks tower refClaimed qStone qTiles qArmy nextAtk atkPower revengeDef bossHp bossAt campaign lvl xp maxOwned grid lastSeen trades saveVersion".split(" ");
var STRS="qDate nick color atkRival revenge tradeDay clanDay giftDay petDay clan".split(" ");
var MAPS="rivalPenalty rivalCd cd wip bubbleAt pending".split(" ");
function strict(o){
 var p=problem(o);if(p)return p;
 var i,k,v;
 for(i=0;i<NUMS.length;i++){
  k=NUMS[i];v=o[k];
  if(v===null){delete o[k];continue;}
  if(v!==undefined&&!(isNum(v)&&v>=0&&v<=1e15))return "niedozwolona wartość pola „"+k+"”";
 }
 if(o.stone===undefined||o.wood===undefined||o.food===undefined)return "brak surowców w zapisie";
 if(o.lvl!==undefined&&(o.lvl<1||o.lvl>100||o.lvl%1!==0))return "niedozwolony poziom miasta";
 for(i=0;i<STRS.length;i++){
  k=STRS[i];v=o[k];
  if(v===null){delete o[k];continue;}
  if(v!==undefined&&!(typeof v=="string"&&v.length<=100))return "niedozwolona wartość pola „"+k+"”";
 }
 /* nick jest wyswietlany jako zwykly tekst, wiec znakow nie usuwamy; tylko limit dlugosci */
 if(o.nick!==undefined)o.nick=cleanName(o.nick,16);
 if(o.color!==undefined&&!/^#[0-9a-fA-F]{6}$/.test(o.color))return "niedozwolony kolor";
 for(i=0;i<MAPS.length;i++){
  k=MAPS[i];v=o[k];
  if(v!==undefined&&!(isObj(v)&&Object.keys(v).every(function(n){return v[n]===null||isNum(v[n]);})))return "błędne pole „"+k+"”";
 }
 if(o.qDone!==undefined&&!(Array.isArray(o.qDone)&&o.qDone.length<=10&&o.qDone.every(isNum)))return "błędne zadania";
 if(o.unlocks!==undefined&&!(Array.isArray(o.unlocks)&&o.unlocks.every(function(u){return typeof u=="string";})))return "błędne odblokowania";
 if(o.best!==undefined&&!(isObj(o.best)&&Object.keys(o.best).every(function(n){var x=o.best[n];return x===null||isNum(x)||typeof x=="string";})))return "błędne pole „best”";
 if((o.plots&&o.plots.length>256)||(o.owned&&o.owned.length>225))return "za długa lista pól";
 return typed(o);
}

/* ===== odczyt przy starcie ===== */
function load(){
 var raw;
 claimed=put(K.owner,TAB); /* najpierw przejmujemy zapis, potem go czytamy */
 try{raw=known=get(KEY);epoch=get(K.epoch);}catch(e){
  locked=true;
  dialog("Zapis niedostępny","Przeglądarka blokuje pamięć gry. Możesz grać, ale postęp nie zostanie zapisany.",[["Gram bez zapisu"]]);
  return {raw:null,data:null};
 }
 if(raw===null){
  if(!get(K.fresh)&&copies().length){
   locked=true;recovery(null,"główny zapis zniknął");
   return {raw:"missing",data:null};
  }
  return {raw:null,data:null};
 }
 var r=parse(raw);
 if(r.error){
  locked=true;put(K.broken,raw);recovery(raw,r.error);
  return {raw:raw,data:null};
 }
 if(get(K.first)===null)put(K.first,raw); /* surowy tekst, przed wszelkimi zmianami */
 if(r.data.saveVersion===undefined&&get(K.legacy)===null)put(K.legacy,raw);
 put(K.session,raw);
 try{
  var before=JSON.stringify(r.data),fixed=repair(JSON.parse(before));
  if(JSON.stringify(fixed)!==before){
   if(get(K.unfixed)===null)put(K.unfixed,raw);
   if(get(K.unfixed)!==null)r.data=fixed; /* bez kopii oryginału niczego nie naprawiamy */
  }
 }catch(e){}
 return {raw:raw,data:r.data};
}

/* ===== zapis ===== */
function write(state){
 if(locked||outdated())return false;
 try{
  if(get(K.epoch)!==epoch){locked=true;location.reload();return false;} /* import w innej karcie */
  state.saveVersion=VERSION;
  var next=JSON.stringify(state);
  if(parse(next).error)return false;
  var prev=get(KEY);
  if(prev===next)return true;
  if(prev!==null){
   if(parse(prev).error)put(K.broken,prev);else put(K.bak,prev);
  }
  localStorage.setItem(KEY,next);
  known=next;
  localStorage.removeItem(K.fresh);
  return true;
 }catch(e){
  if(!warned){warned=true;var m=document.getElementById("msg");if(m)m.textContent="⚠️ Nie udało się zapisać gry";}
  return false;
 }
}

/* podmiana całego zapisu (import, przywrócenie) i ponowne uruchomienie */
function apply(data){
 if(outdated())return;
 var cur=get(KEY);
 if(cur!==null&&!parse(cur).error&&!put(K.pre,cur))return fail("Brak miejsca na kopię. Nic nie zmieniłem.");
 data.saveVersion=VERSION;
 var text=JSON.stringify(data);
 if(!put(KEY,text))return fail("Nie udało się zapisać. Nic nie zmieniłem.");
 locked=true;
 put(K.epoch,String(Date.now()));
 location.reload();
}

/* ===== kopie ===== */
function copies(){
 var out=[];
 COPIES.forEach(function(c){
  var t=get(K[c[0]]);if(t===null)return;
  var r=parse(t);if(!r.error)out.push({id:c[0],name:c[1],data:r.data});
 });
 return out;
}
function describe(d){return "poz. "+(d.lvl||"?")+" · 🌾"+(d.food||0)+" 🪵"+(d.wood||0)+" 🪨"+(d.stone||0)+" ⚔️"+(d.army||0)+" 💎"+(d.gems||0);}
function restoreButtons(list,back){
 return list.map(function(c){
  return ["↩️ "+c.name+": "+describe(c.data),function(){
   /* starsza kopia nie może dawać zbiorów za czas, który już był rozegrany */
   if(c.id!="bak")c.data.lastSeen=latestTime();
   confirmBox("Przywrócić tę kopię?",c.name+"\n"+describe(c.data),function(){apply(c.data);},back);
  }];
 });
}

/* czas gry po przywroceniu lub imporcie: nie wczesniejszy niz w obecnym zapisie */
function latestTime(){
 var t=0;try{t=+JSON.parse(get(KEY)).lastSeen||0;}catch(e){}
 return Math.max(Date.now(),t);
}

/* ===== eksport i import ===== */
function exportText(){
 var st=JSON.parse(get(KEY),safeKey);
 return JSON.stringify({app:"stonetown",saveVersion:VERSION,exportedAt:new Date().toISOString(),state:st},null,1);
}
function readImport(text){
 if(typeof text!="string"||text.length>MAX_TEXT)return {error:"plik jest za duży albo pusty"};
 var o;
 try{o=JSON.parse(text.replace(/^\uFEFF/,""),safeKey);}catch(e){return {error:"niepoprawny JSON"};}
 if(isObj(o)&&o.app!==undefined){
  if(o.app!="stonetown")return {error:"to plik z innej gry"};
  if(o.saveVersion>VERSION)return {error:"plik pochodzi z nowszej wersji gry"};
  o=o.state;
 }
 var p=strict(o);
 return p?{error:p}:{data:o};
}
function tryImport(text,back){
 var r=readImport(text);
 if(r.error)return dialog("Nie wczytano zapisu",r.error+". Twój obecny zapis został bez zmian.",[["Wróć",back]]);
 r.data.lastSeen=latestTime();
 confirmBox("Zastąpić obecny zapis?","W pliku: "+(cleanName(r.data.nick)||"?")+"\n"+describe(r.data),function(){apply(r.data);},back);
}
function download(text,name){
 var a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([text],{type:"application/json"}));
 a.download=name;document.body.appendChild(a);a.click();a.remove();
 setTimeout(function(){URL.revokeObjectURL(a.href);},10000);
}
function fileName(tag){return "stonetown-"+tag+"-"+new Date().toISOString().slice(0,16).replace(/[:T]/g,"-")+".json";}
function copyText(text,back){
 function manual(){dialog("Skopiuj tekst zapisu","Zaznacz całość, skopiuj i zachowaj w notatkach.",[["Wróć",back]],text);}
 try{navigator.clipboard.writeText(text).then(function(){dialog("Skopiowano","Wklej tekst w notatkach i zachowaj.",[["OK",back]]);},manual);}catch(e){manual();}
}
function exportMenu(){
 var text=exportText();
 dialog("Eksport zapisu","Plik trafi do folderu Pobrane. W Telegramie pobieranie może nie działać, wtedy skopiuj tekst.",
  [["⬇️ Pobierz plik JSON",function(){download(text,fileName("zapis"));dialog("Eksport","Sprawdź, czy plik jest w Pobranych.",[["OK"],["Nie ma pliku: kopiuj tekst",function(){copyText(text);}]]);}],
   ["📋 Kopiuj jako tekst",function(){copyText(text);}],["Zamknij"]]);
}
function importMenu(back){
 back=back||null;
 dialog("Import zapisu","Obecny stan zostanie najpierw zachowany jako kopia.",
  [["📂 Wybierz plik",function(){
    var i=document.createElement("input");i.type="file";i.style.display="none";document.body.appendChild(i);
    i.addEventListener("change",function(){
     var f=i.files&&i.files[0];i.remove();if(!f)return;
     if(f.size>MAX_TEXT)return tryImport(null,back);
     var rd=new FileReader();rd.onload=function(){tryImport(rd.result,back);};rd.onerror=function(){tryImport(null,back);};rd.readAsText(f);
    });
    if(back)back(); /* na ekranie ratunkowym zostaje on pod wyborem pliku */
    i.click();
   }],
   ["📋 Wklej tekst",function(){dialog("Wklej zapis","",[["Wczytaj",function(){tryImport(document.getElementById("ssText").value,back);},true],["Wróć",back]],"");}],
   ["Zamknij",back]]);
}

/* ===== okienka ===== */
function close(){var d=document.getElementById("ssBox");if(d)d.remove();}
/* buttons: [napis, funkcja]; area: tekst w polu do kopiowania lub wklejania */
function dialog(title,text,buttons,area){
 close();
 var o=document.createElement("div");o.id="ssBox";
 o.style.cssText="position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;padding:18px";
 var b=document.createElement("div");
 b.style.cssText="background:#141a26;color:#fff;border:2px solid #ffd968;border-radius:18px;padding:16px;width:100%;max-width:360px;max-height:90vh;overflow-y:auto;text-align:center;line-height:1.45;font-family:Arial,sans-serif";
 var h=document.createElement("h3");h.textContent=title;b.appendChild(h);
 if(text){var p=document.createElement("p");p.style.whiteSpace="pre-line";p.textContent=text;b.appendChild(p);}
 if(area!==undefined){
  var t=document.createElement("textarea");t.id="ssText";t.value=area;
  t.style.cssText="width:100%;height:120px;background:#0d1119;color:#fff;border:1px solid #55637f;border-radius:10px;font-size:12px";
  t.addEventListener("focus",function(){t.select();});b.appendChild(t);
 }
 buttons.forEach(function(x){
  var n=document.createElement("button");n.textContent=x[0];
  n.style.cssText="display:block;width:100%;margin-top:8px;padding:12px;border:0;border-radius:12px;background:#2a3448;color:#fff;font-weight:bold;font-size:15px";
  n.addEventListener("click",function(){
   var keep=x[2]; /* przycisk „Wczytaj” czyta pole, zanim okno zniknie */
   if(!keep)close();
   if(x[1])x[1]();
  });
  b.appendChild(n);
 });
 o.appendChild(b);document.body.appendChild(o);
}
function confirmBox(title,text,yes,back){dialog(title,text,[["✅ Tak",yes],["❌ Nie",back]]);}
function fail(text){dialog("Błąd",text,[["OK"]]);}

/* ekran po wykryciu uszkodzonego zapisu: gra nic nie zapisuje, dopóki gracz nie wybierze */
function recovery(raw,why){
 function again(){recovery(raw,why);}
 var buttons=restoreButtons(copies(),again);
 if(raw!==null)buttons.push(["⬇️ Pobierz uszkodzony plik",function(){download(raw,fileName("uszkodzony"));again();}],
  ["📋 Kopiuj uszkodzony zapis",function(){copyText(raw,again);}]);
 buttons.push(["⬆️ Importuj zapis",function(){importMenu(again);}]);
 if(why.indexOf("nowszej")<0)buttons.push(["🆕 Zacznij od nowa",function(){
  confirmBox("Na pewno nowa gra?","Uszkodzony zapis zostanie w pamięci jako kopia.",function(){
   if(outdated())return;
   var c=copies()[0];
   if(c&&!put(K.pre,JSON.stringify(c.data)))return fail("Brak miejsca na kopię.");
   localStorage.removeItem(KEY);put(K.fresh,"1");put(K.epoch,String(Date.now()));location.reload();
  },again);
 }]);
 else buttons.push(["🔄 Odśwież grę",function(){location.reload();}]);
 dialog("⚠️ Problem z zapisem","Powód: "+why+".\nNiczego nie nadpisałem. Wybierz, co zrobić.",buttons);
}

/* ===== przyciski w panelu Zamek ===== */
function attachUI(){
 var panel=document.getElementById("panel"),end=document.getElementById("closePanel");
 if(!panel||!end)return;
 function add(tag,text,fn){
  var n=document.createElement(tag);n.textContent=text;
  if(fn)n.addEventListener("click",function(){
   if(outdated())return;
   if(locked)return fail("Zapis jest zablokowany. Uruchom grę ponownie.");
   save();fn();
  });
  panel.insertBefore(n,end);
 }
 add("h3","💾 Zapis gry");
 add("button","⬇️ Eksportuj zapis",exportMenu);
 add("button","⬆️ Importuj zapis",function(){importMenu();});
 add("button","↩️ Przywróć kopię",function(){
  var list=copies().filter(function(c){return c.id!="bak";});
  dialog("Kopie zapisu",list.length?"Wybierz kopię:":"Brak kopii.",restoreButtons(list).concat([["Zamknij"]]));
 });
}

return {load:load,write:write,name:cleanName,esc:escapeHtml,attachUI:attachUI,parse:parse,readImport:readImport,exportText:exportText,keys:K,version:VERSION};
})();

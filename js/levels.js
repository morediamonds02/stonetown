/* Stone Town - indywidualne poziomy budynkow (7A: dane i migracja; 7B: poziomy Kopalni, Tartaku i Farmy;
   7C: poziomy pozostalych budynkow poza Domem i Targowiskiem, takze Schowka i Koszar i zasada poziomu 10).
   Nowe dane sa w jednym polu zapisu, s.bld:
     p      {numer pola: {t: typ, n: numer budynku w typie, l: poziom}}
     keep   {"typ-numer": poziom}  poziomy budynkow zburzonych (albo jeszcze niepostawionych)
     mirror {"7","8","9"}          s.mine, s.mill, s.farm z ostatniego zapisu
   s.mine, s.mill i s.farm to rekordowe poziomy typu: rosna tylko przy upgrade() i nigdy nie maleja.
   Przed pierwsza migracja surowy zapis trafia do "stonetown3.przed-poziomami" (nigdy nie nadpisywany).
   Ladowac zaraz po save.js; StoneLevels.init() wywoluje index.html przed produkcja offline. */
window.StoneLevels=(function(){
"use strict";
var BACKUP="stonetown3.przed-poziomami",RECORD={7:"mine",8:"mill",9:"farm"},MAX=30,NEXT=10,NO_LEVEL={1:1,11:1};
var active=false;

function isObj(o){return !!o&&typeof o=="object"&&!Array.isArray(o);}
function isLvl(v){return typeof v=="number"&&v>=1&&v<=1e15&&v%1===0;}
function record(s,t){var v=Math.floor(s[RECORD[t]]);return isLvl(v)?v:1;}

/* odrzuca wpisy, ktorych nie da sie bezpiecznie uzyc */
function clean(s){
 var b=s.bld,used={};
 if(!isObj(b.p))b.p={};
 if(!isObj(b.keep))b.keep={};
 if(!isObj(b.mirror))b.mirror={};
 Object.keys(b.p).forEach(function(i){
  var e=b.p[i];
  if(!/^\d{1,3}$/.test(i)||!isObj(e)||!(e.t>=1&&e.t<=13&&e.t%1===0)||!isLvl(e.n)||!isLvl(e.l)||used[e.t+"-"+e.n])delete b.p[i];
  else used[e.t+"-"+e.n]=1;
 });
 Object.keys(b.keep).forEach(function(k){
  if(!/^([1-9]|1[0-3])-\d{1,3}$/.test(k)||!isLvl(b.keep[k]))delete b.keep[k];
 });
}
/* najnizszy wolny numer budynku danego typu */
function freeNumber(b,t){
 var used={},n=1;
 for(var i in b.p)if(b.p[i].t==t)used[b.p[i].n]=1;
 while(used[n])n++;
 return n;
}
/* stara wersja (albo panel Zamek) podniosla wspolny poziom: dostaje go tylko najwyzszy budynek typu */
function raise(b,t,level){
 var best=null,i,k,key=null;
 for(i in b.p){
  var e=b.p[i];
  if(e.t==t&&(!best||e.l>best.l||(e.l==best.l&&e.n<best.n)))best=e;
 }
 if(best){best.l=Math.max(best.l,level);return;}
 for(k in b.keep)if(k.indexOf(t+"-")==0&&(key===null||b.keep[k]>b.keep[key]))key=k;
 if(key===null)key=t+"-1";
 b.keep[key]=Math.max(b.keep[key]||1,level);
}
/* dopasowuje s.bld do s.plots i rekordow; drugie wywolanie niczego nie zmienia */
function sync(s){
 if(!active||!Array.isArray(s.plots))return;
 var first=!isObj(s.bld),t;
 if(first){
  s.bld={v:1,p:{},keep:{},mirror:{}};
  /* rekord typu bez budynku na mapie czeka na budynek numer 1 */
  for(t=7;t<=9;t++)if(s.plots.indexOf(t)<0&&record(s,t)>1)s.bld.keep[t+"-1"]=record(s,t);
 }
 var b=s.bld;
 clean(s);
 /* budynek zniknal z pola: poziom do keep */
 Object.keys(b.p).forEach(function(i){
  var e=b.p[i],k=e.t+"-"+e.n;
  if(s.plots[i]===e.t)return;
  if(e.l>1)b.keep[k]=Math.max(b.keep[k]||1,e.l);
  delete b.p[i];
 });
 /* budynek bez wpisu: najnizszy wolny numer, poziom z keep albo 1 */
 s.plots.forEach(function(type,i){
  if(!type||b.p[i])return;
  var n=freeNumber(b,type),k=type+"-"+n,l=b.keep[k]||1;
  if(first&&RECORD[type])l=record(s,type);
  delete b.keep[k];
  b.p[i]={t:type,n:n,l:l};
 });
 for(t=7;t<=9;t++){
  var now=record(s,t);
  if(!first&&now>(b.mirror[t]||now))raise(b,t,now);
  b.mirror[t]=now;
 }
}
/* false = nie ruszamy danych w tym uruchomieniu */
function backup(raw){
 try{
  if(localStorage.getItem(BACKUP)===null)localStorage.setItem(BACKUP,raw);
  return localStorage.getItem(BACKUP)!==null;
 }catch(e){return false;}
}
/* loaded: wynik StoneSave.load() */
function init(s,loaded){
 var raw=loaded.raw;
 active=false;
 if(raw!==null&&!loaded.data)return false; /* uszkodzony lub brakujacy zapis: najpierw ekran ratunkowy */
 if(isObj(s.bld)&&s.bld.v>1)return false;  /* dane z nowszej wersji zostaja nietkniete */
 var usable=isObj(s.bld)&&s.bld.v===1;
 if(!usable){
  if(raw!==null&&!backup(raw))return false;
  delete s.bld;
 }
 active=true;
 sync(s);
 return true;
}

/* wpis budynku na polu; null, gdy poziomy sa w tym uruchomieniu wylaczone */
function entry(s,i){
 var e=active&&s.bld&&s.bld.p[i];
 return e&&e.t===s.plots[i]?e:null;
}
/* poziom budynku na polu; bez danych: wspolny poziom jak dawniej (K/T/F) albo 1 */
function level(s,i){
 var e=entry(s,i),t=s.plots[i];
 return e?e.l:RECORD[t]?s[RECORD[t]]:1;
}
/* poziom, z jakim stanie nowy budynek danego typu */
function newLevel(s,t){
 if(!active||!s.bld)return RECORD[t]?s[RECORD[t]]:1;
 return s.bld.keep[t+"-"+freeNumber(s.bld,t)]||1;
}
/* podnosi o 1 poziom tylko tego budynku (do MAX); koszt pobiera wywolujacy */
function upgrade(s,i){
 sync(s);
 var e=entry(s,i);
 if(!e||NO_LEVEL[e.t]||e.l>=MAX)return false;
 e.l++;
 if(RECORD[e.t]){
  if(e.l>record(s,e.t))s[RECORD[e.t]]=e.l;
  s.bld.mirror[e.t]=record(s,e.t);
 }
 return true;
}
/* nowy budynek numer N wymaga, by numer N-1 mial poziom 10; null = mozna budowac */
function blocker(s,t){
 if(!active||!s.bld||NO_LEVEL[t])return null;
 var n=freeNumber(s.bld,t),i,e;
 for(i in s.bld.p){
  e=s.bld.p[i];
  if(e.t===t&&e.n===n-1&&e.l<NEXT)return {n:e.n,level:e.l};
 }
 return null;
}

/* kazdy zapis (budowa, zburzenie, ulepszenie) najpierw dopasowuje s.bld */
var write=StoneSave.write;
StoneSave.write=function(state){
 try{sync(state);}catch(e){} /* blad poziomow nie moze zatrzymac zapisu */
 return write(state);
};

return {init:init,sync:sync,entry:entry,level:level,newLevel:newLevel,upgrade:upgrade,blocker:blocker,MAX:MAX,NEXT:NEXT,BACKUP:BACKUP};
})();

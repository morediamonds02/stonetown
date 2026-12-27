/* Stone Town - rozwoj krolestwa (etap 6A): limity budynkow i Tawerna.
   Uzywa globali: s, el, save, draw, countBuilding, BUILDINGS i produceOnline (economy.js).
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
10:[[1,Infinity]]
};
var GROW={1:1,2:1,7:1,8:1,9:1};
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
 return [1,2,5,3,6].filter(function(t){var l=LIMITS[t][0][0];return l>from&&l<=to;})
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

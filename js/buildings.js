/* Stone Town - system budynkow (etap 5). Kod przeniesiony z index.html bez zmian w dzialaniu.
   Uzywa globali: s, el, save, draw, floatText, myDefense, cityMoved oraz data.js, economy.js i progress.js.
   Funkcje musza zostac globalne: openBuild i drawPlots sa pozniej nadpisywane.
   initBuildings() i initUpgrades() wywoluje glowny skrypt index.html. */
var plotPos=[],selPlot=0;
/* typ: pole rekordu, surowiec, ikona, zbior, napis przycisku, surowce na ulepszenie */
var PROD={
7:["mine","stone","🪨",yieldStone,"⛏️ Zbierz kamień"],
8:["mill","wood","🪵",yieldWood,"🪓 Zbierz drewno"],
9:["farm","food","🌾",yieldFood,"🌾 Zbierz zboże"]
};
var RES=["wood","stone","food"],RES_ICON={wood:"🪵",stone:"🪨",food:"🌾"};
function blockedBy(type){return window.StoneLevels?StoneLevels.blocker(s,type):null;}
function levelText(t,i){return !UPGRADE_COST[t]?"":PROD[t]?levelAt(i,PROD[t][0])+" ":window.StoneLevels?StoneLevels.level(s,i)+" ":"";}
/* drugie dotkniecie podwojnego tapniecia w budynek nie moze trafic w przycisk menu */
var menuAt=0,MENU_GUARD=350;
function menuFresh(){return performance.now()-menuAt<MENU_GUARD;}
var pressTimer=null,longPressed=false;
function processBuildingImages(){
 for(var t in BUILD_IMG)(function(t){
  var img=new Image();
  img.onload=function(){
   var N=420,cv=document.createElement("canvas");cv.width=N;cv.height=N;
   var c=cv.getContext("2d");c.drawImage(img,0,0,N,N);
   try{
    var d=c.getImageData(0,0,N,N),p=d.data,st=[];
    for(var i=0;i<N;i++)st.push(i,i+N*(N-1),i*N,i*N+N-1);
    while(st.length){
     var k=st.pop(),q=k*4;
     if(!p[q+3]||Math.min(p[q],p[q+1],p[q+2])<=238)continue;
     p[q+3]=0;
     if(k%N>0)st.push(k-1);
     if(k%N<N-1)st.push(k+1);
     if(k>=N)st.push(k-N);
     if(k<N*(N-1))st.push(k+N);
    }
    c.putImageData(d,0,0);
    BUILD_IMG[t]=cv.toDataURL("image/png");
    for(var j=0;j<s.plots.length;j++)el("plot"+j).dataset.sig="";
    draw();
   }catch(e){}
  };
  img.src=BUILD_IMG[t];
 })(t);
}
function isFreeBuild(j){return j>=6&&j<=8&&countBuilding(j+1)==0;}
function layoutPlots(){
 var layer=el("cityLayer");
 PLOTS.forEach(function(p,i){
  if(el("plot"+i))return;
  var b=document.createElement("button");b.className="plot";b.id="plot"+i;layer.appendChild(b);
  plotPos[i]=p;
  b.style.left=p[0]+"%";b.style.top=p[1]+"%";b.style.width=p[2]*1.08+"%";b.style.zIndex=Math.round(p[1]);
  bindPlot(i);
 });
}
function drawPlots(){
 for(var i=0;i<s.plots.length;i++){
  var b=el("plot"+i),t=s.plots[i];
  var lvl="";
  if(t>0)lvl=levelText(t,i);
  var sig=t+"|"+lvl+"|"+(BUILD_IMG[t]&&BUILD_IMG[t].length>200?"p":"");
  if(b.dataset.sig==sig)continue;
  b.dataset.sig=sig;
  if(t>0&&BUILD_IMG[t]){
   b.innerHTML="<img class='bimg' src='"+BUILD_IMG[t]+"'><span class='plvl'>"+lvl+BUILDINGS[t-1][0].split(" ")[1]+"</span>";
  }else if(t>0){
   b.innerHTML=BUILDINGS[t-1][0].split(" ")[0]+"<span class='plvl'>"+lvl+BUILDINGS[t-1][0].split(" ")[1]+"</span>";
  }else b.innerHTML="<span class='hammer'>🔨</span>";
 }
}
function openBuild(i){
 selPlot=i;
 var t=s.plots[i];
 el("buildTitle").textContent=t>0?BUILDINGS[t-1][0]+" · "+BUILDINGS[t-1][1]:"🔨 Pole budowy · wybierz budynek";
 for(var n=0;n<BUILD_ORDER.length;n++){
  var j=BUILD_ORDER[n],b=BUILDINGS[j];
  var price=isFreeBuild(j)?"ZA DARMO":"koszt "+up(b[2])+"🪵 "+up(b[3])+"🪨"+(b[4]?" "+up(b[4])+"🌾":"");
  if(UPGRADE_COST[j+1]){
   var from=window.StoneLevels?StoneLevels.newLevel(s,j+1):PROD[j+1]?s[PROD[j+1][0]]:1;
   if(PROD[j+1]||from>1)price+=" · od poziomu "+from;
  }
  el("bld"+n).textContent=b[0]+" · "+b[1]+" · "+price;
  el("bld"+n).style.display=t>0?"none":"block";
  var type=j+1,max=buildLimit(type,s.lvl),have=countBuilding(type),lk=have>=max,more=nextLimitLevel(type,s.lvl);
  el("bld"+n).disabled=lk;
  if(!max)el("bld"+n).textContent="🔒 "+b[0]+" · od poziomu "+more;
  else if(lk)el("bld"+n).textContent="🔒 "+b[0]+" · limit "+have+"/"+max+(more?" · więcej od poziomu "+more:"");
  else if(max<Infinity)el("bld"+n).textContent=b[0]+" "+have+"/"+max+" · "+b[1]+" · "+price;
  var need=!lk&&blockedBy(type);
  if(need){
   el("bld"+n).disabled=true;
   el("bld"+n).textContent="🔒 "+b[0]+" · najpierw nr "+need.n+" na poziom "+StoneLevels.NEXT+" (teraz "+need.level+")";
  }
 }
 el("buildInfo").style.display=t>0?"block":"none";
 el("upBtn").style.display=UPGRADE_COST[t]?"block":"none";
 el("demolishBtn").style.display=t>0?"block":"none";
 if(el("buildPanel").style.display!="block")menuAt=performance.now();
 el("buildPanel").style.display="block";
 drawBuildMenu();
}
/* cena ulepszenia tego budynku (kazdy surowiec osobno razy mnoznik krolestwa) */
function upgradeInfo(i){
 var t=s.plots[i],l=window.StoneLevels?StoneLevels.level(s,i):PROD[t]?s[PROD[t][0]]:1,pay={},missing=[],price=[];
 RES.forEach(function(r,n){
  if(!UPGRADE_COST[t][n])return;
  var c=pay[r]=up(UPGRADE_COST[t][n]*l);
  price.push(c+" "+RES_ICON[r]);
  if(s[r]<c)missing.push((c-s[r])+RES_ICON[r]);
 });
 return {level:l,pay:pay,missing:missing,price:price.join(" i ")};
}
/* co daje poziom budynku bez zbioru recznego (premie produkcji jeszcze nie ma) */
function upgradeNote(t){
 if(t==3)return "na razie bez efektu";
 if(t==2)return "produkcja +10% bazowej";
 if(t==12)return "pojemność +100 000 każdego surowca";
 return "bez premii produkcji · od poziomu "+(window.StoneLevels?StoneLevels.NEXT:10)+" można stawiać kolejny";
}
/* produkcja pasywna tego budynku (przed mnoznikiem krolestwa doliczamy go tutaj dla czytelnosci) */
function productionText(i,list){
 var l=buildingLevel(i);
 return "produkcja ok. "+list.map(function(r){
  return "+"+Math.round(passiveTenths(i,r)/10*lvMult())+RES_ICON[r];
 }).join(" ")+" na minutę ("+(90+l*10)+"% bazowej)";
}
function num(v){return String(Math.floor(v)).replace(/\B(?=(\d{3})+(?!\d))/g," ");}
function schowekText(i){
 function line(label,f){return label+": "+STORE_RES.map(function(r){return f(r)+" "+RES_ICON[r];}).join(" · ");}
 return line("Pojemność tego Schowka",function(r){return num(slotCapacity(i,r));})+"\n"+
  line("Zapełnienie (wszystkie Schowki)",function(r){return num(stored(r))+"/"+num(storeCapacity(r));})+"\n"+
  line("Czeka na odebranie",function(r){return num(waiting(r));})+"\n"+
  "Gdy w magazynie (limit "+num(MAIN_CAP)+") zrobi się miejsce, Schowek uzupełni go sam, a oczekujące surowce wejdą automatycznie.";
}
/* odswiezane takze przez draw(), gdy menu jest otwarte */
function drawBuildMenu(){
 var i=selPlot,t=s.plots[i],p=PROD[t];
 if(!t||el("buildPanel").style.display!="block")return;
 var e=window.StoneLevels?StoneLevels.entry(s,i):null;
 var name=BUILDINGS[t-1][0]+(e?" nr "+e.n:"");
 if(!p)el("buildInfo").textContent=BUILDINGS[t-1][1]+(t==3?" · "+tavernInfo():"")+(t==1?" · nie można już budować nowych Domów, zburzonego nie odbudujesz":"");
 if(t==2)el("buildInfo").textContent="Ten budynek: "+productionText(i,["stone","wood"]);
 if(t==12)el("buildInfo").textContent=schowekText(i);
 if(!UPGRADE_COST[t]){el("buildTitle").textContent=name;return;}
 var u=upgradeInfo(i),l=u.level,max=window.StoneLevels?StoneLevels.MAX:30;
 el("buildTitle").textContent=name+" · poziom "+l;
 if(p)el("buildInfo").textContent="Bąbelek: +"+p[3](i)*3+p[2]+" co minutę · "+productionText(i,[p[1]]);
 var b=el("upBtn");
 b.disabled=!e||l>=max;
 if(l>=max)b.textContent="⭐ Poziom "+l+" · maksimum";
 else if(!e)b.textContent="Ulepszanie chwilowo niedostępne · odśwież grę";
 else b.textContent="⬆️ Ulepsz do poziomu "+(l+1)+" · "+(p?"bąbelek +"+up(l+1+bonus(t==7?1:t==8?0:2))*3+p[2]+", produkcja +10% bazowej":upgradeNote(t))+" · koszt "+u.price+(u.missing.length?" · brakuje "+u.missing.join(" i "):"");
}
function bindPlot(i){
 var b=el("plot"+i);
 b.addEventListener("pointerdown",function(){
  longPressed=false;
  pressTimer=setTimeout(function(){if(cityMoved>12)return;longPressed=true;openBuild(i);},600);
 });
 b.addEventListener("pointerup",function(){clearTimeout(pressTimer);});
 b.addEventListener("pointerleave",function(){clearTimeout(pressTimer);});
 b.addEventListener("click",function(e){
  if(longPressed){longPressed=false;return;}
  var t=s.plots[i];
  openBuild(i);
 });
}
function mine(kind,label,amount,ev){
 if(s.energy<1){el("msg").textContent="Brak energii, poczekaj";return;}
 s.energy--;s[kind]+=amount;
 if(el("msg").textContent.indexOf("zaatakował")<0&&el("msg").textContent.indexOf("przebił")<0&&el("msg").textContent.indexOf("SMOK")<0&&el("msg").textContent.indexOf("ZEMSTA")<0&&el("msg").textContent.indexOf("Pokonałeś")<0)el("msg").textContent="";
 if(kind=="stone")s.qStone+=amount;
 if(ev){var r=el("map").getBoundingClientRect();floatText("+"+amount+" "+label,ev.clientX-r.left-20,ev.clientY-r.top-30);}
 save();draw();
}
function drawUpgradeLabels(){
 drawBuildMenu();
 el("uBarracks").textContent="🏕️ Koszary poz. "+(s.barracks+1)+" · żołnierz tańszy o 1🌾 · koszt "+up(40+s.barracks*30)+" 🪵 i "+up(40+s.barracks*30)+" 🪨";
 el("uTower").textContent="🗼 Wieża poz. "+(s.tower+1)+" · obrona +10 · koszt "+up(40+s.tower*30)+" 🪨 i "+up(40+s.tower*30)+" 🪵";
 el("uWall").textContent="🧱 Mur poz. "+(s.wall+1)+" · koszt "+up(10+s.wall*10)+" 🪨 i "+up(10+s.wall*10)+" 🪵 · obrona +3";
}
function initBuildings(){
/* surowce recznie tylko z babelkow; w menu nie ma przycisku zbierania */
el("upBtn").addEventListener("click",function(){
 var t=s.plots[selPlot];
 if(!UPGRADE_COST[t]||!window.StoneLevels||menuFresh())return;
 var u=upgradeInfo(selPlot);
 if(u.missing.length)el("msg").textContent="Brakuje "+u.missing.join(" i ")+" na ulepszenie";
 else if(StoneLevels.upgrade(s,selPlot)){
  for(var r in u.pay)s[r]-=u.pay[r];
  el("msg").textContent=BUILDINGS[t-1][0]+" poziom "+(u.level+1);
 }
 save();draw();
});
for(var bi=0;bi<BUILD_ORDER.length;bi++)(function(n){
 el("bld"+n).addEventListener("click",function(){
  var j=BUILD_ORDER[n],b=BUILDINGS[j],free=isFreeBuild(j);
  if(countBuilding(j+1)>=buildLimit(j+1,s.lvl)||blockedBy(j+1))return;
  var pw=up(b[2]),ps=up(b[3]),pf=up(b[4]);
  if(free||(s.wood>=pw&&s.stone>=ps&&s.food>=pf)){
   if(!free){s.wood-=pw;s.stone-=ps;s.food-=pf;}
   s.plots[selPlot]=j+1;
   el("msg").textContent="🏗️ Zbudowano: "+b[0];
   el("buildPanel").style.display="none";
  }else{
   var miss=[];
   if(s.wood<pw)miss.push((pw-s.wood)+"🪵");
   if(s.stone<ps)miss.push((ps-s.stone)+"🪨");
   if(s.food<pf)miss.push((pf-s.food)+"🌾");
   el("msg").textContent="Brakuje "+miss.join(" i ")+" na "+b[0];
  }
  save();draw();
 });
})(bi);
el("demolishBtn").addEventListener("click",function(){
 if(menuFresh())return;
 el("msg").textContent="💥 Zburzono: "+BUILDINGS[s.plots[selPlot]-1][0];
 s.plots[selPlot]=0;
 el("buildPanel").style.display="none";
 save();draw();
});
el("closeBuild").addEventListener("click",function(){el("buildPanel").style.display="none";});
}
function initUpgrades(){
el("uBarracks").addEventListener("click",function(){if(s.lvl<10)return;var c=up(40+s.barracks*30);if(s.wood>=c&&s.stone>=c){s.wood-=c;s.stone-=c;s.barracks++;el("msg").textContent="🏕️ Koszary poziom "+s.barracks+", żołnierz kosztuje "+soldierCost()+"🌾";}else el("msg").textContent="Brakuje drewna lub kamienia";save();draw();});
el("uTower").addEventListener("click",function(){var c=up(40+s.tower*30);if(s.stone>=c&&s.wood>=c){s.stone-=c;s.wood-=c;s.tower++;el("msg").textContent="🗼 Wieża poziom "+s.tower+", obrona "+myDefense();}else el("msg").textContent="Brakuje kamienia lub drewna";save();draw();});
el("uWall").addEventListener("click",function(){var c=up(10+s.wall*10);if(s.stone>=c&&s.wood>=c){s.stone-=c;s.wood-=c;s.wall++;el("msg").textContent="Mur poziom "+s.wall+", obrona "+myDefense();}else el("msg").textContent="Brakuje surowców na mur";save();draw();});
}

/* Stone Town - system budynkow (etap 5). Kod przeniesiony z index.html bez zmian w dzialaniu.
   Uzywa globali: s, el, save, draw, floatText, myDefense, cityMoved oraz data.js, economy.js i progress.js.
   Funkcje musza zostac globalne: openBuild i drawPlots sa pozniej nadpisywane.
   initBuildings() i initUpgrades() wywoluje glowny skrypt index.html. */
var plotPos=[],selPlot=0;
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
 var seen={};
 for(var i=0;i<s.plots.length;i++){
  var b=el("plot"+i),t=s.plots[i];
  var lvl="";
  if(t>0&&!seen[t]){
   if(t==7)lvl=s.mine+" ";
   if(t==8)lvl=s.mill+" ";
   if(t==9)lvl=s.farm+" ";
   seen[t]=1;
  }
  /* zapis z poziomami budynkow: kazdy budynek pokazuje swoj poziom */
  var own=window.StoneLevels&&StoneLevels.entry(s,i);
  if(own&&t!=1&&t!=11)lvl=own.l+" ";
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
  var price=isFreeBuild(j)?"ZA DARMO, już masz poziom "+(j==6?s.mine:j==7?s.mill:s.farm):"koszt "+up(b[2])+"🪵 "+up(b[3])+"🪨"+(b[4]?" "+up(b[4])+"🌾":"");
  el("bld"+n).textContent=b[0]+" · "+b[1]+" · "+price;
  el("bld"+n).style.display=t>0?"none":"block";
  var type=j+1,max=buildLimit(type,s.lvl),have=countBuilding(type),lk=have>=max,more=nextLimitLevel(type,s.lvl);
  el("bld"+n).disabled=lk;
  if(!max)el("bld"+n).textContent="🔒 "+b[0]+" · od poziomu "+more;
  else if(lk)el("bld"+n).textContent="🔒 "+b[0]+" · limit "+have+"/"+max+(more?" · więcej od poziomu "+more:"");
  else if(max<Infinity)el("bld"+n).textContent=b[0]+" "+have+"/"+max+" · "+b[1]+" · "+price;
 }
 if(t==3)el("buildTitle").textContent+=" · "+tavernInfo();
 var own=window.StoneLevels&&StoneLevels.entry(s,i);
 if(own&&t!=1&&t!=11)el("buildTitle").textContent+=" · poziom "+own.l;
 var cb=el("collectBtn");
 if(t==7){cb.style.display="block";cb.textContent="⛏️ Zbierz kamień +"+yieldStone()+"🪨 · poziom "+s.mine;}
 else if(t==8){cb.style.display="block";cb.textContent="🪓 Zbierz drewno +"+yieldWood()+"🪵 · poziom "+s.mill;}
 else if(t==9){cb.style.display="block";cb.textContent="🌾 Zbierz zboże +"+yieldFood()+"🌾 · poziom "+s.farm;}
 else cb.style.display="none";
 /* budynkow z nowej wersji nie mozna tu postawic od nowa, wiec nie wolno ich burzyc */
 el("demolishBtn").style.display=t>0&&t<=10?"block":"none";
 el("buildPanel").style.display="block";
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
  if(t==7)mine("stone","🪨",yieldStone(),e);
  else if(t==8)mine("wood","🪵",yieldWood(),e);
  else if(t==9)mine("food","🌾",yieldFood(),e);
  else openBuild(i);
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
 el("uBarracks").textContent="🏕️ Koszary poz. "+(s.barracks+1)+" · żołnierz tańszy o 1🌾 · koszt "+up(40+s.barracks*30)+" 🪵 i "+up(40+s.barracks*30)+" 🪨";
 el("uTower").textContent="🗼 Wieża poz. "+(s.tower+1)+" · obrona +10 · koszt "+up(40+s.tower*30)+" 🪨 i "+up(40+s.tower*30)+" 🪵";
 el("uMine").textContent="⛏️ Kopalnia poz. "+(s.mine+1)+" · teraz +"+yieldStone()+" za klik · koszt "+cost(s.mine)+" 🪵";
 el("uMill").textContent="🪓 Tartak poz. "+(s.mill+1)+" · teraz +"+yieldWood()+" za klik · koszt "+cost(s.mill)+" 🪨";
 el("uFarm").textContent="🌾 Farma poz. "+(s.farm+1)+" · teraz +"+yieldFood()+" za klik · koszt "+cost(s.farm)+" 🪵 i "+cost(s.farm)+" 🪨";
 el("uWall").textContent="🧱 Mur poz. "+(s.wall+1)+" · koszt "+up(10+s.wall*10)+" 🪨 i "+up(10+s.wall*10)+" 🪵 · obrona +3";
}
function initBuildings(){
el("collectBtn").addEventListener("click",function(e){
 var t=s.plots[selPlot];
 el("buildPanel").style.display="none";
 if(t==7)mine("stone","🪨",yieldStone(),e);
 if(t==8)mine("wood","🪵",yieldWood(),e);
 if(t==9)mine("food","🌾",yieldFood(),e);
});
for(var bi=0;bi<BUILD_ORDER.length;bi++)(function(n){
 el("bld"+n).addEventListener("click",function(){
  var j=BUILD_ORDER[n],b=BUILDINGS[j],free=isFreeBuild(j);
  if(countBuilding(j+1)>=buildLimit(j+1,s.lvl))return;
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
el("uMine").addEventListener("click",function(){if(s.wood>=cost(s.mine)){s.wood-=cost(s.mine);s.mine++;el("msg").textContent="Kopalnia poziom "+s.mine;}else el("msg").textContent="Brakuje drewna 🪵";save();draw();});
el("uMill").addEventListener("click",function(){if(s.stone>=cost(s.mill)){s.stone-=cost(s.mill);s.mill++;el("msg").textContent="Tartak poziom "+s.mill;}else el("msg").textContent="Brakuje kamienia 🪨";save();draw();});
el("uFarm").addEventListener("click",function(){if(s.wood>=cost(s.farm)&&s.stone>=cost(s.farm)){s.wood-=cost(s.farm);s.stone-=cost(s.farm);s.farm++;el("msg").textContent="Farma poziom "+s.farm;}else el("msg").textContent="Brakuje drewna lub kamienia";save();draw();});
el("uWall").addEventListener("click",function(){var c=up(10+s.wall*10);if(s.stone>=c&&s.wood>=c){s.stone-=c;s.wood-=c;s.wall++;el("msg").textContent="Mur poziom "+s.wall+", obrona "+myDefense();}else el("msg").textContent="Brakuje surowców na mur";save();draw();});
}

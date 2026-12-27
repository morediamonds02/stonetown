/* Stone Town - mapa swiata (etap 4A). Kod przeniesiony z index.html bez zmian w dzialaniu.
   Uzywa globali: s, el, save, draw, myDefense. initWorldMap() wywoluje glowny skrypt index.html. */
var MW=15,MH=15,terrain=[],sel=null,offX=0,offY=60,zoom=0.9,drag=null,moved=0;
var mapImg=new Image(),cv;
var HOME="7,7"; /* zamek startowy gracza */
var names=["Las 🌲","Góry ⛰️","Pole 🌾","Królestwo 🏰"];
var bonusTxt=["+1🪵 za klik","+1🪨 za klik","+1🌾 za klik","obcy zamek"];
var defense={"10,3":8,"3,11":12,"12,2":16,"11,12":20};
for(var y=0;y<MH;y++){var row=[];for(var x=0;x<MW;x++){
 var h=(x*73+y*149+x*y*31)%100,t=2;
 if(h<30)t=0;
 if((x<3&&y<5)||(x>11&&y>9)||(x>8&&y<3))t=1;
 row.push(t);}terrain.push(row);}
terrain[7][7]=3;terrain[3][10]=3;terrain[11][3]=3;terrain[2][12]=3;terrain[12][11]=3;
function isOwned(x,y){return s.owned.indexOf(x+","+y)>=0;}
function bonus(t){var n=0;for(var i=0;i<s.owned.length;i++){var p=s.owned[i].split(",");if(terrain[+p[1]][+p[0]]==t)n++;}return n;}
function tileW(){return 64*zoom;}
function tileH(){return 32*zoom;}
function center(x,y){return [offX+(x-y)*tileW()/2,offY+(x+y)*tileH()/2];}
function drawWorld(){
 var cv=el("cv"),r=el("world").getBoundingClientRect();
 cv.width=r.width;cv.height=r.height;
 var c=cv.getContext("2d");c.fillStyle="#0a2a4a";c.fillRect(0,0,cv.width,cv.height);
 var tw=tileW(),th=tileH();
 if(mapImg.complete&&mapImg.naturalWidth){
  c.drawImage(mapImg,offX-7.5*tw,offY-th/2,15*tw,15*th);
 }
 for(var y=0;y<MH;y++)for(var x=0;x<MW;x++){
  var p=center(x,y),cx=p[0],cy=p[1];
  c.beginPath();c.moveTo(cx,cy-th/2);c.lineTo(cx+tw/2,cy);c.lineTo(cx,cy+th/2);c.lineTo(cx-tw/2,cy);c.closePath();
  if(isOwned(x,y)){c.globalAlpha=0.55;c.fillStyle=s.color;c.fill();c.globalAlpha=1;c.strokeStyle=s.color;c.lineWidth=2;c.stroke();c.lineWidth=1;}
  else{c.strokeStyle="rgba(255,255,255,0.25)";c.stroke();}
  if(terrain[y][x]==3){c.font=(zoom>0.55?24:15)+"px Arial";c.textAlign="center";c.fillText("🏰",cx,cy+7);}
  if(sel&&sel[0]==x&&sel[1]==y){c.beginPath();c.moveTo(cx,cy-th/2);c.lineTo(cx+tw/2,cy);c.lineTo(cx,cy+th/2);c.lineTo(cx-tw/2,cy);c.closePath();c.strokeStyle="#fff2a6";c.lineWidth=3;c.stroke();c.lineWidth=1;}
 }
 /* podpisy wlasnych zamkow: po wszystkich polach, zeby nic ich nie zakrylo */
 c.font="bold 11px Arial";c.textAlign="center";c.lineWidth=3;c.strokeStyle="#0a101a";c.fillStyle="#ffe27a";
 for(var y=0;y<MH;y++)for(var x=0;x<MW;x++){
  if(terrain[y][x]!=3||!(x+","+y==HOME||isOwned(x,y)))continue;
  var q=center(x,y),txt=x+","+y==HOME?"TWÓJ ZAMEK":"TWÓJ";
  c.strokeText(txt,q[0],q[1]+19);c.fillText(txt,q[0],q[1]+19);
 }
 c.lineWidth=1;
 c.fillStyle="rgba(10,16,26,0.75)";c.fillRect(0,0,cv.width,82);
 c.fillStyle="#f4e8c8";c.font="bold 20px Arial";c.textAlign="left";
 c.fillText("MAPA ŚWIATA",14,30);
 c.font="14px Arial";
 c.fillText(nickText()+" · Pola: "+s.owned.length+"/225 · Armia: "+s.army+"⚔️ · Obrona: "+myDefense(),14,52);
 c.fillText("Bonusy: +"+bonus(1)+"🪨 +"+bonus(0)+"🪵 +"+bonus(2)+"🌾",14,72);
}
function initWorldMap(){
mapImg.src="received_29553630474257565.jpeg";
mapImg.onload=function(){if(el("world").style.display=="block")drawWorld();};
el("bWorld").addEventListener("click",function(){
 el("world").style.display="block";
 var r=el("world").getBoundingClientRect();
 zoom=(r.height*0.68)/480;
 offX=r.width/2;offY=100;drawWorld();
});
el("closeWorld").addEventListener("click",function(){el("world").style.display="none";draw();});
el("zoomIn").addEventListener("click",function(){zoom=Math.min(1.8,zoom*1.3);drawWorld();});
el("zoomOut").addEventListener("click",function(){zoom=Math.max(0.3,zoom/1.3);drawWorld();});
cv=el("cv");
cv.addEventListener("pointerdown",function(e){drag=[e.clientX,e.clientY];moved=0;});
cv.addEventListener("pointermove",function(e){
 if(!drag)return;
 var dx=e.clientX-drag[0],dy=e.clientY-drag[1];
 moved+=Math.abs(dx)+Math.abs(dy);offX+=dx;offY+=dy;drag=[e.clientX,e.clientY];drawWorld();
});
cv.addEventListener("pointerup",function(e){
 drag=null;if(moved>12)return;
 var r=cv.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top,best=null,bd=1e9;
 for(var y=0;y<MH;y++)for(var x=0;x<MW;x++){var p=center(x,y);var d=Math.hypot(p[0]-px,p[1]-py);if(d<bd){bd=d;best=[x,y];}}
 if(bd<tileW()*0.6){sel=best;var t=terrain[best[1]][best[0]],key=best[0]+","+best[1];
  if(t==3&&(key==HOME||isOwned(best[0],best[1]))){
   el("tileInfo").textContent=key==HOME?"🏰 Twój zamek ("+nickText()+") · stolica Twojego królestwa":"🏰 Twój zdobyty zamek · pole "+key;
   el("captureBtn").textContent="⚔️ Zajmij pole: 5⚡ i 10🌾";
  }else if(t==3){
   el("tileInfo").textContent="Obcy zamek 🏰 · obrona "+defense[key]+" · Twoja armia "+s.army+"⚔️ · łup "+(defense[key]*5)+" każdego surowca i +10💎";
   el("captureBtn").textContent="⚔️ ATAKUJ ZAMEK";
  }else{
   el("tileInfo").textContent="Pole "+key+" · "+names[t]+" · "+bonusTxt[t]+(isOwned(best[0],best[1])?" · TWOJE 🏴":"");
   el("captureBtn").textContent="⚔️ Zajmij pole: 5⚡ i 10🌾";
  }
  drawWorld();}
});
el("captureBtn").addEventListener("click",function(){
 if(!sel){el("tileInfo").textContent="Najpierw kliknij pole na mapie.";return;}
 var x=sel[0],y=sel[1],t=terrain[y][x],key=x+","+y;
 if(isOwned(x,y)){el("tileInfo").textContent="To już jest Twoje 🏴";return;}
 if(t==3){
  var def=defense[key];
  if(s.army<1){el("tileInfo").textContent="Nie masz armii. Wyszkol żołnierzy w mieście, panel Zamek.";return;}
  if(s.army>def){
   var lost=Math.ceil(def*0.6),loot=def*5;
   s.army-=lost;s.stone+=loot;s.wood+=loot;s.food+=loot;s.gems+=10;s.owned.push(key);s.qTiles++;
   el("tileInfo").textContent="WYGRANA! 🏆 Zamek Twój. Straty: "+lost+"⚔️. Łup: +"+loot+"🪨 +"+loot+"🪵 +"+loot+"🌾 +10💎";
   el("captureBtn").textContent="⚔️ Zajmij pole: 5⚡ i 10🌾";
  }else{
   var lost2=Math.ceil(s.army/2);s.army-=lost2;
   el("tileInfo").textContent="PORAŻKA. Obrona "+def+" była za silna. Straciłeś "+lost2+"⚔️. Zostało "+s.army+"⚔️.";
  }
  save();draw();drawWorld();return;
 }
 var near=isOwned(x+1,y)||isOwned(x-1,y)||isOwned(x,y+1)||isOwned(x,y-1);
 if(!near){el("tileInfo").textContent="Za daleko. Zajmuj pola obok swoich pól.";return;}
 if(s.energy<5||s.food<10){el("tileInfo").textContent="Potrzeba 5⚡ i 10🌾. Masz "+s.energy+"⚡ i "+s.food+"🌾.";return;}
 s.energy-=5;s.food-=10;s.owned.push(key);s.qTiles++;
 el("tileInfo").textContent="Zajęte! 🏴 Bonus: "+bonusTxt[t]+". Twoje pola: "+s.owned.length;
 save();draw();drawWorld();
});
}

(function(){
/* Stone Town: arena, obrona muru, kampania, limit budynków */
if(s.campaign===undefined)s.campaign=0;
var css=document.createElement("style");
css.textContent="#war{position:fixed;inset:0;z-index:150;background:#141a26;display:none;flex-direction:column}#war canvas{flex:1;min-height:0;width:100%;touch-action:none}"+
"#wTop{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;font-weight:bold}#wTop button{background:#6d1f1f;color:#fff;border:0;border-radius:10px;padding:8px 12px}"+
"#wBar{height:14px;margin:4px 8px;background:#0d1119;border-radius:9px;overflow:hidden}#wBar b{display:block;height:100%;background:#c45cff}"+
"#wCards{display:flex;gap:4px;padding:4px 6px 10px}#wCards button{flex:1;min-width:0;background:#2a3448;color:#fff;border:2px solid #55637f;border-radius:10px;padding:5px 0;font-size:10px}"+
"#wCards button span{display:block;font-size:22px}#wCards button.sel{border-color:#ffd968;background:#4a5570}#wCards button.low{opacity:.45}#wCards button.lock{opacity:.3}"+
"#sheet{position:fixed;inset:0;z-index:160;background:rgba(0,0,0,.7);display:none;align-items:center;justify-content:center;padding:18px}"+
"#sheet>div{background:#141a26;border:2px solid #ffd968;border-radius:18px;padding:14px;width:100%;max-width:360px;max-height:85vh;overflow-y:auto;text-align:center;line-height:1.45}"+
"#sheet button{display:block;width:100%;margin-top:8px;padding:12px;border:0;border-radius:12px;background:#2a3448;color:#fff;font-weight:bold;font-size:15px}#sheet button.go{background:#ffd968;color:#222}#sheet button:disabled{opacity:.4}";
document.head.appendChild(css);
function add(html){var d=document.createElement("div");d.innerHTML=html;var n=d.firstChild;document.body.appendChild(n);return n;}
add("<div id='war'><div id='wTop'><span id='wTitle'></span><span id='wTime'></span><button id='wQuit'>Poddaj</button></div><canvas id='wcv'></canvas><div id='wBar'><b></b></div><div id='wCards'></div></div>");
add("<div id='sheet'><div></div></div>");
function sheet(html,buttons){
 var box=el("sheet").firstChild;box.innerHTML=html;
 buttons.forEach(function(b){
  var x=document.createElement("button");x.textContent=b[0];x.className=b[2]||"";x.disabled=!!b[3];
  x.addEventListener("click",function(){el("sheet").style.display="none";if(b[1])b[1]();});box.appendChild(x);
 });
 el("sheet").style.display="flex";
}
function lv(){return Math.min(20,s.barracks);}
var CARDS=[
 {id:"inf",n:"Piechur",i:"🗡️",cost:2,hp:110,dmg:18,range:20,spd:38,count:2,why:"",ok:function(){return true;},pow:function(){return 1;}},
 {id:"kni",n:"Rycerz",i:"🛡️",cost:3,hp:420,dmg:45,range:22,spd:34,why:"Ulepsz Koszary",ok:function(){return s.barracks>0;},pow:function(){return 1+lv()*0.05;}},
 {id:"arc",n:"Łucznik",i:"🏹",cost:3,hp:100,dmg:26,range:95,spd:32,count:2,why:"Zbuduj Tartak",ok:function(){return countBuilding(8)>0;},pow:function(){return 1+Math.min(20,s.mill)*0.03;}},
 {id:"gia",n:"Olbrzym",i:"👹",cost:5,hp:1100,dmg:80,range:24,spd:22,siege:1,why:"Zbuduj Kopalnię",ok:function(){return countBuilding(7)>0;},pow:function(){return 1+Math.min(20,s.mine)*0.03;}},
 {id:"fire",n:"Ognista kula",i:"🔥",cost:4,spell:200,why:"Wygraj etap 1",ok:function(){return s.campaign>=1;},pow:function(){return 1;}},
 {id:"rid",n:"Jeździec",i:"🐎",cost:4,hp:330,dmg:55,range:22,spd:66,why:"Wygraj etap 3",ok:function(){return s.campaign>=3;},pow:function(){return 1;}},
 {id:"twr",n:"Wieża",i:"🗼",cost:4,hp:500,dmg:30,range:120,spd:0,defOnly:1,why:"",ok:function(){return true;},pow:function(){return 1+Math.min(10,s.tower)*0.1;}}
];
var LEVELS=[
 ["Zwiadowcy Lena_16",0.6,3.4],["Fort Wojtka07",0.75,3],["Twierdza NoScopePL",0.9,2.7],
 ["Zamek MajaQueen",1.05,2.4],["Cytadela Kuby",1.2,2.1],["🐉 Leże smoka",1.35,2]
];
var G=null,cv=el("wcv"),c=cv.getContext("2d"),W=360,H=560,view={s:1,x:0,y:0};
function unit(side,card,x,y,mult){
 var u={side:side,i:card.i,x:x,y:y,hp:card.hp*mult,max:card.hp*mult,dmg:card.dmg*mult,range:card.range,spd:card.spd,siege:card.siege,cd:0,r:card.id=="gia"?17:12};
 if(card.id=="twr"){u.build=1;u.r=16;}
 G.units.push(u);return u;
}
function tower(side,x,y,hp,king,mult){
 var u={side:side,i:king?"🏰":"🗼",x:x,y:y,hp:hp,max:hp,dmg:(king?30:24)*mult,range:king?110:125,spd:0,cd:0,r:king?26:19,build:1,king:king};
 G.units.push(u);return u;
}
function play(side,card,x,y,mult){
 if(card.spell){
  G.fx.push({x:x,y:y,t:0.5});
  G.units.forEach(function(u){if(u.side!=side&&Math.hypot(u.x-x,u.y-y)<55)u.hp-=card.spell*(u.build?0.5:1);});
  return;
 }
 for(var i=0;i<(card.count||1);i++)unit(side,card,x+(i?18:0),y+(i?6:0),mult);
}
function armyBonus(){return 1+Math.min(0.3,s.army/300);}
function start(cfg){
 G={mode:cfg.mode,units:[],fx:[],energy:5,foe:4,time:cfg.mode=="def"?90:150,sel:null,done:cfg.done,level:cfg.level||0,power:cfg.power||1,rate:cfg.rate||3,spawn:2,left:0,last:0,over:false};
 var m=armyBonus();
 G.mine=tower(1,180,520,1400,true,m);
 if(G.mode=="war"){
  tower(1,80,455,700,false,m);tower(1,280,455,700,false,m);
  G.boss=tower(0,180,40,1400*G.power,true,G.power);tower(0,80,105,700*G.power,false,G.power);tower(0,280,105,700*G.power,false,G.power);
  if(G.level==5){G.boss.i="🐉";G.boss.hp=G.boss.max=2600;G.boss.dmg=60;}
 }else{
  G.left=Math.max(6,Math.min(30,Math.round(6+cfg.atk/8)));G.wall=true;
 }
 el("wTitle").textContent=cfg.title;el("war").style.display="flex";
 var box=el("wCards");box.innerHTML="";
 CARDS.forEach(function(card){
  if(card.defOnly&&G.mode!="def")return;
  var b=document.createElement("button");b.dataset.id=card.id;
  b.innerHTML="<span>"+(card.ok()?card.i:"🔒")+"</span>"+(card.ok()?card.n+" "+card.cost+"⚡":card.why);
  if(!card.ok())b.className="lock";
  b.addEventListener("click",function(){if(card.ok())G.sel=card;});
  box.appendChild(b);
 });
 G.sel=CARDS[0];resize();G.last=performance.now();requestAnimationFrame(loop);
}
function resize(){
 cv.width=cv.clientWidth;cv.height=cv.clientHeight;
 view.s=Math.min(cv.width/W,cv.height/H);view.x=(cv.width-W*view.s)/2;view.y=(cv.height-H*view.s)/2;
}
window.addEventListener("resize",function(){if(G)resize();});
cv.addEventListener("pointerdown",function(e){
 if(!G||G.over||!G.sel)return;
 var r=cv.getBoundingClientRect(),x=(e.clientX-r.left-view.x)/view.s,y=(e.clientY-r.top-view.y)/view.s;
 if(x<0||x>W||y<0||y>H||G.energy<G.sel.cost)return;
 if(!G.sel.spell)y=Math.max(y,G.mode=="war"?300:200);
 G.energy-=G.sel.cost;play(1,G.sel,x,y,G.sel.pow()*armyBonus());
});
function step(dt){
 G.time-=dt;G.energy=Math.min(10,G.energy+dt/1.6);
 G.spawn-=dt;
 if(G.mode=="war"){
  G.foe=Math.min(10,G.foe+dt/G.rate*1.6);
  if(G.spawn<=0){
   var pool=CARDS.slice(0,G.level<1?3:G.level<3?5:6),card=pool[Math.floor(Math.random()*pool.length)];
   if(G.foe>=card.cost){
    var mineU=G.units.filter(function(u){return u.side==1&&!u.build;})[0];
    if(card.spell){if(mineU){play(0,card,mineU.x,mineU.y,1);G.foe-=card.cost;}}
    else{play(0,card,Math.random()<0.5?80:280,150+Math.random()*90,G.power);G.foe-=card.cost;}
    G.spawn=G.rate*0.7;
   }else G.spawn=0.5;
  }
 }else if(G.left>0&&G.spawn<=0){
  var k=Math.random(),e=k<0.6?CARDS[0]:k<0.85?CARDS[1]:CARDS[3];
  unit(0,{id:e.id,i:e.i,hp:e.hp*0.8,dmg:e.dmg*0.8,range:e.range,spd:e.spd,siege:e.siege},40+Math.random()*280,10,G.power);
  G.left--;G.spawn=2.6;
 }
 G.units.forEach(function(u){
  if(u.hp<=0)return;
  u.cd-=dt;
  var best=null,bd=1e9,goal=null,gd=1e9;
  G.units.forEach(function(v){
   if(v.side==u.side||v.hp<=0||(u.siege&&!v.build))return;
   var d=Math.hypot(v.x-u.x,v.y-u.y)-v.r;
   if(d<bd){bd=d;best=v;}
   if(v.build&&d<gd){gd=d;goal=v;}
  });
  var t=(best&&bd<Math.max(u.range,90))?best:(goal||best);
  if(!t)return;
  var dist=Math.hypot(t.x-u.x,t.y-u.y)-t.r;
  if(dist<=u.range){
   if(u.cd<=0){u.cd=1;t.hp-=u.dmg;if(u.range>40)G.fx.push({x:u.x,y:u.y,tx:t.x,ty:t.y,t:0.15});}
  }else if(u.spd){
   var tx=t.x,ty=t.y;
   if(G.mode=="war"&&(u.y-300)*(t.y-300)<0){
    var bx=u.x<180?80:280;
    tx=bx;ty=Math.abs(u.x-bx)>14?(u.y>300?322:278):(t.y<300?270:330);
   }
   var d=Math.hypot(tx-u.x,ty-u.y)||1;
   u.x+=(tx-u.x)/d*u.spd*dt;u.y+=(ty-u.y)/d*u.spd*dt;
  }
 });
 G.units=G.units.filter(function(u){return u.hp>0;});
 G.fx=G.fx.filter(function(f){f.t-=dt;return f.t>0;});
 var mineAlive=G.mine.hp>0;
 if(!mineAlive)return end(false);
 if(G.mode=="war"){
  if(G.boss.hp<=0)return end(true);
  if(G.time<=0){
   var a=G.units.filter(function(u){return u.build&&u.side==1;}),b=G.units.filter(function(u){return u.build&&u.side==0;});
   var sum=function(l){return l.reduce(function(n,u){return n+u.hp/u.max;},0);};
   return end(sum(a)>sum(b));
  }
 }else if((G.left<=0&&!G.units.some(function(u){return u.side==0;}))||G.time<=0)return end(true);
}
function draw2(){
 c.fillStyle="#141a26";c.fillRect(0,0,cv.width,cv.height);
 c.save();c.translate(view.x,view.y);c.scale(view.s,view.s);
 c.fillStyle="#dfeaf5";c.fillRect(0,0,W,H);
 if(G.mode=="war"){
  c.fillStyle="#3f8fc4";c.fillRect(0,284,W,32);
  c.fillStyle="#8a5a2b";c.fillRect(60,280,40,40);c.fillRect(260,280,40,40);
 }else{
  c.fillStyle="#8d97a5";c.fillRect(0,480,W,14);
  c.fillStyle="rgba(46,125,50,.12)";c.fillRect(0,200,W,280);
 }
 c.textAlign="center";c.textBaseline="middle";
 G.units.forEach(function(u){
  c.fillStyle=u.side?"rgba(36,113,163,.45)":"rgba(192,57,43,.45)";
  c.beginPath();c.arc(u.x,u.y,u.r,0,7);c.fill();
  c.font=(u.r*1.6)+"px Arial";c.fillStyle="#000";c.fillText(u.i,u.x,u.y+1);
  c.fillStyle="#222";c.fillRect(u.x-u.r,u.y-u.r-7,u.r*2,4);
  c.fillStyle=u.side?"#2ee66b":"#ff5b4d";c.fillRect(u.x-u.r,u.y-u.r-7,u.r*2*Math.max(0,u.hp/u.max),4);
 });
 G.fx.forEach(function(f){
  if(f.tx!==undefined){c.strokeStyle="#5a3b12";c.lineWidth=2;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(f.tx,f.ty);c.stroke();}
  else{c.fillStyle="rgba(255,120,0,.55)";c.beginPath();c.arc(f.x,f.y,55,0,7);c.fill();}
 });
 c.restore();
 el("wTime").textContent="⏱ "+fmtTime(G.time*1000)+(G.mode=="def"?" · wrogów: "+(G.left+G.units.filter(function(u){return !u.side;}).length):"");
 el("wBar").firstChild.style.width=G.energy*10+"%";
 el("wCards").querySelectorAll("button").forEach(function(b){
  var card=CARDS.filter(function(k){return k.id==b.dataset.id;})[0];
  b.classList.toggle("sel",G.sel==card);b.classList.toggle("low",card.ok()&&G.energy<card.cost);
 });
}
function loop(now){
 if(!G||G.over)return;
 var dt=Math.min(0.05,Math.max(0,(now-G.last)/1000));G.last=now;
 step(dt*(window.warSpeed||1));
 if(G&&!G.over){draw2();requestAnimationFrame(loop);}
}
function end(win){
 if(G.over)return;
 G.over=true;el("war").style.display="none";var d=G.done;G=null;d(win);
}
el("wQuit").addEventListener("click",function(){if(G)end(false);});

/* kampania */
function reward(i,win){
 if(!win){
  var lost=Math.ceil(s.army*0.1);s.army-=lost;save();draw();
  sheet("<h3>💥 Porażka</h3><p>Straciłeś "+lost+" ⚔️. Ulepsz miasto i spróbuj ponownie.</p>",[["Jeszcze raz",function(){fight(i);},"go"],["Wróć",campaign]]);return;
 }
 var first=i==s.campaign,loot=first?80+i*40:30,gems=first?10:2;
 s.food+=loot;s.wood+=loot;s.stone+=loot;s.gems+=gems;s.qTiles++;
 var news="";
 if(first){s.campaign++;news="<br>🔓 +2 miejsca na budynki";if(i==0)news+="<br>🔥 Nowa karta: Ognista kula";if(i==2)news+="<br>🐎 Nowa karta: Jeździec";if(i==5)news+="<br>👑 Smok pokonany! Kampania ukończona";}
 save();draw();
 sheet("<h3>🏆 Zwycięstwo!</h3><p>+"+loot+" 🌾 🪵 🪨<br>+"+gems+" 💎"+news+"</p>",[["Dalej",campaign,"go"],["Do miasta"]]);
}
function fight(i){
 start({mode:"war",title:LEVELS[i][0],level:i,power:LEVELS[i][1],rate:LEVELS[i][2],done:function(w){reward(i,w);}});
}
function campaign(){
 var list=LEVELS.map(function(l,i){
  return [(i<s.campaign?"✅ ":i==s.campaign?"⚔️ ":"🔒 ")+(i+1)+". "+l[0],function(){fight(i);},i==s.campaign?"go":"",i>s.campaign];
 });
 list.push(["Zamknij"]);
 sheet("<h3>🗺️ Kampania</h3><p>Wybierz kartę na dole, potem dotknij swojej połowy areny. Zniszcz zamek wroga.</p>",list);
}
el("bBattle").addEventListener("click",function(e){e.stopImmediatePropagation();campaign();},true);

/* obrona muru na żywo */
var autoAttack=enemyAttack,asking=false;
enemyAttack=function(){
 if(asking||G||el("sheet").style.display=="flex"){s.nextAtk=Date.now()+30000;return;}
 asking=true;s.nextAtk=Date.now()+600000;
 var atk=s.atkPower,rival=s.atkRival;
 function resolve(win){
  asking=false;
  if(win!==null)s.atkPower=win?Math.min(atk,myDefense()):Math.max(atk,myDefense()+1);
  autoAttack();
 }
 sheet("<h3>🚨 "+rival+" atakuje!</h3><p>Siła wroga: "+atk+" · Twoja obrona: "+myDefense()+"</p>",[
  ["🛡️ Bronię muru",function(){start({mode:"def",title:"Obrona przed "+rival,atk:atk,power:Math.max(0.7,Math.min(1.5,atk/(myDefense()+1)+0.3)),done:resolve});},"go"],
  ["Niech walczy załoga",function(){resolve(null);}]
 ]);
};

/* limit miejsc na budynki */
function cap(){return Math.min(16,8+2*s.campaign)+16*(s.cities.length-1);}
function built(){return allPlots().filter(function(t){return t>0;}).length;}
var cityPlots=drawPlots;
drawPlots=function(){
 cityPlots();
 var full=built()>=cap();
 for(var i=0;i<16;i++){
  if(s.plots[i])continue;
  var h=el("plot"+i).querySelector(".hammer");
  if(h)h.textContent=full?"🔒":"🔨";
 }
};
var baseOpen=openBuild;
openBuild=function(i){
 if(!s.plots[i]&&built()>=cap()){el("msg").textContent="🔒 Limit "+cap()+" budynków. Wygraj etap w Bitwie albo coś zburz.";return;}
 baseOpen(i);
 if(!s.plots[i])el("buildTitle").textContent="🔨 Budynki "+built()+"/"+cap()+" · produkcja, wojsko czy obrona?";
};
/* dzielnice: każde zdobyte pole na mapie = +16 miejsc */
var nav=add("<div style='position:absolute;left:50%;bottom:8px;transform:translateX(-50%);z-index:72;display:none;gap:8px;align-items:center;background:rgba(20,26,38,.92);border:1px solid #ffd968;border-radius:99px;padding:4px 6px;font-weight:bold;font-size:14px;white-space:nowrap'><button>◀</button><span></span><button>▶</button></div>");
el("map").insertBefore(nav,el("world"));
nav.querySelectorAll("button").forEach(function(b,i){
 b.style.cssText="background:#ffd968;color:#222;border:0;border-radius:99px;width:40px;height:32px;font-weight:bold";
 b.addEventListener("click",function(){
  var n=s.cities.length;s.city=(s.city+(i?1:n-1))%n;s.plots=s.cities[s.city];s.wip={};save();location.reload();
 });
});
nav.addEventListener("pointerdown",function(e){e.stopPropagation();});
var cityDraw=draw;
draw=function(){
 var before=s.cities.length;
 while(s.cities.length<s.owned.length){var a=[];for(var i=0;i<20;i++)a.push(0);s.cities.push(a);}
 if(s.cities.length>before){el("msg").textContent=el("tileInfo").textContent="🏘️ Nowe miejsce: +"+16*(s.cities.length-before)+" pól! Dzielnic: "+s.cities.length;save();}
 cityDraw();
 nav.style.display=s.cities.length>1?"flex":"none";
 nav.querySelector("span").textContent="Dzielnica "+(s.city+1)+"/"+s.cities.length;
};
window.startBattle=fight;window.warState=function(){return G;};
draw();
})();

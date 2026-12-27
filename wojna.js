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
 {id:"inf",n:"Bałwanek",i:"🗡️",cost:2,hp:110,dmg:18,range:20,spd:38,count:2,why:"",ok:function(){return true;},pow:function(){return 1;}},
 {id:"kni",n:"Pingwin",i:"🛡️",cost:3,hp:420,dmg:45,range:22,spd:34,why:"Ulepsz Koszary",ok:function(){return s.barracks>0;},pow:function(){return 1+lv()*0.05;}},
 {id:"arc",n:"Duszek",i:"🏹",cost:3,hp:100,dmg:26,range:95,spd:32,count:2,why:"Zbuduj Tartak",ok:function(){return countBuilding(8)>0;},pow:function(){return 1+Math.min(20,s.mill)*0.03;}},
 {id:"gia",n:"Kolos",i:"👹",cost:5,hp:1100,dmg:80,range:24,spd:22,siege:1,why:"Zbuduj Kopalnię",ok:function(){return countBuilding(7)>0;},pow:function(){return 1+Math.min(20,s.mine)*0.03;}},
 {id:"fire",n:"Ognista kula",i:"🔥",cost:4,spell:200,why:"Wygraj etap 1",ok:function(){return s.campaign>=1;},pow:function(){return 1;}},
 {id:"rid",n:"Sanki",i:"🐎",cost:4,hp:330,dmg:55,range:22,spd:66,why:"Wygraj etap 3",ok:function(){return s.campaign>=3;},pow:function(){return 1;}},
 {id:"twr",n:"Wieża",i:"🗼",cost:4,hp:500,dmg:30,range:120,spd:0,defOnly:1,why:"",ok:function(){return true;},pow:function(){return 1+Math.min(10,s.tower)*0.1;}}
];
/* małe postacie rysowane kodem: punkt (0,0) to stopy */
var HEIGHT={inf:30,kni:33,arc:32,gia:48,rid:32};
function oval(g,x,y,rx,ry,col,line){g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fillStyle=col;g.fill();if(line){g.strokeStyle=line;g.lineWidth=1.2;g.stroke();}}
function eyes(g,y,d){oval(g,-d,y,1.3,1.6,"#1b2230");oval(g,d,y,1.3,1.6,"#1b2230");}
function tri(g,col,p){g.beginPath();g.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fillStyle=col;g.fill();}
function penguin(g,col){
 oval(g,-5,-2,5,2.5,"#f39c12");oval(g,5,-2,5,2.5,"#f39c12");
 oval(g,0,-13,11,12,"#27324a","#111a2b");oval(g,0,-11,7.5,9,"#fff");
 oval(g,-11,-13,3,7,"#27324a");oval(g,11,-13,3,7,"#27324a");
 eyes(g,-19,3.5);tri(g,"#f39c12",[-3,-16,3,-16,0,-12]);
 g.fillStyle=col;g.fillRect(-9,-11,18,3.5);
}
function mini(g,k,side,t,walk){
 var col=side?"#2474d6":"#d63a2f",dark=side?"#164a8c":"#8e2019",s;
 g.save();
 if(k=="inf"){ /* bałwanek: skacze i się spłaszcza */
  s=walk?Math.abs(Math.sin(t*8)):0;g.translate(0,-s*5);g.scale(1+(1-s)*(walk?.08:0),1-(1-s)*(walk?.08:0));
  oval(g,0,-8,10,8.5,"#fff","#7f9cc0");oval(g,0,-19,7,6.5,"#fff","#7f9cc0");
  g.fillStyle=col;g.fillRect(-7,-15,14,3.5);g.fillRect(3,-13,3.5,7);
  eyes(g,-21,2.6);tri(g,"#f28c28",[-1,-19,6,-18,-1,-16.5]);
  oval(g,0,-25,7,2,dark);g.fillStyle=col;g.fillRect(-4.5,-31,9,6);
  g.strokeStyle="#dfe7f2";g.lineWidth=2.5;g.beginPath();g.moveTo(10,-10);g.lineTo(16,-22);g.stroke();
  g.strokeStyle="#7a4a1d";g.beginPath();g.moveTo(8,-13);g.lineTo(14,-9);g.stroke();
 }else if(k=="kni"){ /* pingwin rycerz: kołysze się */
  if(walk)g.rotate(Math.sin(t*9)*.2);
  penguin(g,col);
  g.beginPath();g.arc(0,-22,8.5,Math.PI,0);g.fillStyle="#b9c3d1";g.fill();g.strokeStyle="#5d6a7e";g.lineWidth=1.2;g.stroke();
  oval(g,1,-32,3,4,col);
  tri(g,col,[-16,-17,-6,-17,-6,-10,-11,-4,-16,-10]);g.fillStyle="#ffd968";g.fillRect(-12,-15,2,7);
  g.strokeStyle="#dfe7f2";g.lineWidth=2.5;g.beginPath();g.moveTo(12,-9);g.lineTo(17,-25);g.stroke();
 }else if(k=="arc"){ /* duszek śniegu: unosi się */
  g.translate(Math.sin(t*3)*1.5,-4-Math.sin(t*4)*3);
  g.beginPath();g.moveTo(-10,-2);g.lineTo(-10,-16);g.arc(0,-16,10,Math.PI,0);g.lineTo(10,-2);
  g.lineTo(6,-6);g.lineTo(2,0);g.lineTo(-3,-6);g.closePath();g.fillStyle="#e6f6ff";g.fill();g.strokeStyle="#6fb3dd";g.lineWidth=1.2;g.stroke();
  tri(g,col,[-10,-20,0,-33,10,-20]);oval(g,0,-33,2.5,2.5,"#fff");
  eyes(g,-16,3.5);oval(g,0,-11,2,2,"#1b2230");
  oval(g,13,-11,4,4,"#fff",dark);
 }else if(k=="gia"){ /* śnieżny kolos: toczy się */
  var roll=walk?t*4*(side?-1:1):0;
  g.translate(0,-20);g.save();g.rotate(roll);
  oval(g,0,0,20,20,"#fff","#6e8fb8");
  [[-11,-9,4],[12,7,5],[-6,12,3],[9,-12,2.5]].forEach(function(d){oval(g,d[0],d[1],d[2],d[2],"#cfe2f5");});
  g.strokeStyle=col;g.lineWidth=5;g.beginPath();g.arc(0,0,17,.2,2.2);g.stroke();g.beginPath();g.arc(0,0,17,3.4,5.2);g.stroke();
  g.restore();
  eyes(g,-4,6);g.strokeStyle="#1b2230";g.lineWidth=2;
  g.beginPath();g.moveTo(-10,-10);g.lineTo(-3,-7);g.moveTo(10,-10);g.lineTo(3,-7);g.moveTo(-6,7);g.quadraticCurveTo(0,3,6,7);g.stroke();
 }else{ /* pingwin na sankach: ślizga się */
  if(walk){g.translate(Math.sin(t*6)*1.5,0);for(s=0;s<3;s++)oval(g,(s-1)*7,side?5+(t*30+s*5)%9:-30-(t*30+s*5)%9,2,2,"rgba(255,255,255,.9)");}
  g.strokeStyle="#7a4a1d";g.lineWidth=2.5;g.beginPath();g.moveTo(-15,-1);g.lineTo(11,-1);g.quadraticCurveTo(18,-1,16,-8);g.stroke();
  g.fillStyle=dark;g.fillRect(-14,-7,26,4);
  g.translate(0,-5);g.scale(.88,.88);penguin(g,col);
  g.strokeStyle="#7a4a1d";g.lineWidth=2;g.beginPath();g.moveTo(12,-4);g.lineTo(12,-32);g.stroke();tri(g,col,[12,-32,23,-28,12,-24]);
 }
 g.restore();
}
var PICS={};Object.keys(HEIGHT).forEach(function(k){var o=document.createElement("canvas");o.width=o.height=108;var g=o.getContext("2d"),z=k=="gia"?2.1:2.7;g.translate(54,100);g.scale(z,z);mini(g,k,1,0,false);PICS[k]=o.toDataURL();});
var arenaImg=new Image();arenaImg.src="arena.jpg?v=67";
var defImg=new Image();defImg.src="arena_obrona.jpg?v=67";
/* rzeka na grafice biegnie skosem; mosty: [dolny koniec, górny koniec] */
function riverY(x){return 298+(x-77)*0.256;}
var BRIDGES=[[[45,332],[112,270]],[[248,383],[314,320]]];
function txt(x,y,s,col){G.nums.push({x:x,y:y,s:s,c:col,t:0.7});}
function shake(a){if(G)G.shake=Math.max(G.shake,a);}
function buzz(ms){try{navigator.vibrate(ms);}catch(e){}}
var LEVELS=[
 ["Zwiadowcy Lena_16",0.6,3.4],["Fort Wojtka07",0.75,3],["Twierdza NoScopePL",0.9,2.7],
 ["Zamek MajaQueen",1.05,2.4],["Cytadela Kuby",1.2,2.1],["🐉 Leże smoka",1.35,2]
];
var G=null,cv=el("wcv"),c=cv.getContext("2d"),W=360,H=560,view={s:1,x:0,y:0};
function unit(side,card,x,y,mult){
 var u={ph:Math.random()*8,side:side,k:card.id,i:card.i,x:x,y:y,hp:card.hp*mult,max:card.hp*mult,dmg:card.dmg*mult,range:card.range,spd:card.spd,siege:card.siege,cd:0,r:card.id=="gia"?17:12};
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
  G.units.forEach(function(u){if(u.side!=side&&Math.hypot(u.x-x,u.y-y)<55){var h=card.spell*(u.build?0.5:1);u.hp-=h;u.hit=0.2;txt(u.x,u.y-30,"-"+Math.round(h),"#ff7a00");}});
  shake(8);buzz(60);
  return;
 }
 for(var i=0;i<(card.count||1);i++)unit(side,card,x+(i?18:0),y+(i?6:0),mult);
}
function armyBonus(){return 1+Math.min(0.3,s.army/300);}
function start(cfg){
 G={mode:cfg.mode,units:[],fx:[],nums:[],shake:0,clock:0,energy:5,foe:4,time:cfg.mode=="def"?90:150,sel:null,done:cfg.done,level:cfg.level||0,power:cfg.power||1,rate:cfg.rate||3,spawn:2,left:0,last:0,over:false};
 var m=armyBonus();
 G.mine=tower(1,180,520,1400,true,m);
 if(G.mode=="war"){
  tower(1,80,455,700,false,m);tower(1,280,455,700,false,m);
  G.boss=tower(0,180,55,1400*G.power,true,G.power);tower(0,80,105,700*G.power,false,G.power);tower(0,280,105,700*G.power,false,G.power);
  if(G.level==5){G.boss.i="🐉";G.boss.hp=G.boss.max=2600;G.boss.dmg=60;}
 }else{
  G.left=Math.max(6,Math.min(30,Math.round(6+cfg.atk/8)));G.wall=true;
 }
 el("wTitle").textContent=cfg.title;el("war").style.display="flex";
 var box=el("wCards");box.innerHTML="";
 CARDS.forEach(function(card){
  if(card.defOnly&&G.mode!="def")return;
  var b=document.createElement("button");b.dataset.id=card.id;
  var pic=PICS[card.id]?"<img src='"+PICS[card.id]+"' style='height:34px'>":card.i;
  b.innerHTML="<span>"+(card.ok()?pic:"🔒")+"</span>"+(card.ok()?card.n+" "+card.cost+"⚡":card.why);
  if(!card.ok())b.className="lock";
  b.addEventListener("click",function(){if(card.ok()){G.sel=card;if(!card.spell)G.troop=card;}});
  box.appendChild(b);
 });
 G.sel=CARDS[0];resize();G.last=performance.now();requestAnimationFrame(loop);
}
function resize(){
 var d=Math.min(2,window.devicePixelRatio||1);
 cv.width=cv.clientWidth*d;cv.height=cv.clientHeight*d;
 view.d=d;view.s=Math.min(cv.width/W,cv.height/H);view.x=(cv.width-W*view.s)/2;view.y=(cv.height-H*view.s)/2;
}
window.addEventListener("resize",function(){if(G)resize();});
cv.addEventListener("pointerdown",function(e){
 if(!G||G.over||!G.sel)return;
 var r=cv.getBoundingClientRect(),x=((e.clientX-r.left)*view.d-view.x)/view.s,y=((e.clientY-r.top)*view.d-view.y)/view.s;
 if(x<0||x>W||y<0||y>H)return;
 if(G.energy<G.sel.cost){G.nums=G.nums.filter(function(n){return !n.warn;});G.nums.push({x:Math.max(90,Math.min(W-90,x)),y:y,s:G.sel.n+": za mało ⚡ ("+Math.floor(G.energy)+"/"+G.sel.cost+")",c:"#ffd968",t:1,warn:1});return;}
 if(!G.sel.spell)y=Math.max(y,G.mode=="war"?riverY(x)+35:200);
 G.energy-=G.sel.cost;play(1,G.sel,x,y,G.sel.pow()*armyBonus());
 if(G.sel.spell)G.sel=G.troop||CARDS[0];
});
function step(dt){
 G.time-=dt;G.energy=Math.min(10,G.energy+dt/1.6);
 G.spawn-=dt;G.clock+=dt;G.shake=Math.max(0,G.shake-dt*30);
 G.nums.forEach(function(n){n.t-=dt;n.y-=28*dt;});G.nums=G.nums.filter(function(n){return n.t>0;});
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
  u.cd-=dt;u.hit=Math.max(0,(u.hit||0)-dt);u.atk=Math.max(0,(u.atk||0)-dt);u.walk=false;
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
   if(u.cd<=0){u.cd=1;u.atk=0.22;u.dir=t.y<u.y?-1:1;t.hp-=u.dmg;t.hit=0.15;txt(t.x+(Math.random()*20-10),t.y-t.r-12,"-"+Math.round(u.dmg),t.side?"#d8261c":"#fff");
    if(t.hp<=0){G.fx.push({x:t.x,y:t.y,puff:true,t:0.4});if(t.build){shake(12);buzz(150);}}
    if(u.range>40)G.fx.push({ball:u.k=="arc",x:u.x,y:u.y,tx:t.x,ty:t.y,t:0.15});}
  }else if(u.spd){
   var tx=t.x,ty=t.y;
   if(G.mode=="war"){
    if(!u.br&&(u.y-riverY(u.x))*(t.y-riverY(t.x))<0){
     var br=BRIDGES[u.x<180?0:1];u.br=u.y>riverY(u.x)?[br[0],br[1]]:[br[1],br[0]];
    }
    if(u.br){
     tx=u.br[0][0];ty=u.br[0][1];
     if(Math.hypot(tx-u.x,ty-u.y)<6){u.br.shift();if(!u.br.length)u.br=null;}
    }
   }
   var d=Math.hypot(tx-u.x,ty-u.y)||1,go=Math.min(d,u.spd*dt);
   u.x+=(tx-u.x)/d*go;u.y+=(ty-u.y)/d*go;u.walk=true;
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
 c.beginPath();c.rect(0,0,W,H);c.clip();
 if(G.shake)c.translate((Math.random()-.5)*G.shake,(Math.random()-.5)*G.shake);
 c.fillStyle="#dfeaf5";c.fillRect(0,0,W,H);
 if(arenaImg.complete&&arenaImg.naturalWidth){
  if(G.mode=="war")c.drawImage(arenaImg,0,0,W,H);
  else c.drawImage(defImg.naturalWidth?defImg:arenaImg,0,0,W,H);
 }
 if(G.mode!="war"){c.fillStyle="#8d97a5";c.fillRect(0,480,W,14);}
 c.textAlign="center";c.textBaseline="middle";
 G.units.slice().sort(function(a,b){return a.y-b.y;}).forEach(function(u){
  var h=HEIGHT[u.k],top=u.y-u.r-7,wide=u.r*2;
  c.fillStyle=u.side?"rgba(36,113,163,.45)":"rgba(192,57,43,.45)";
  c.beginPath();c.ellipse(u.x,u.y+(u.build?0:8),u.build?u.r*1.1:(u.k=="gia"?20:12),u.build?u.r:(u.k=="gia"?8:5),0,0,7);c.fill();
  c.save();
  if(u.hit)c.filter="brightness(1.6)";
  var lunge=u.atk?Math.sin(u.atk/0.22*Math.PI)*7*(u.dir||-1):0;
  if(h){
   c.translate(u.x,u.y+10+lunge);mini(c,u.k,u.side,G.clock+(u.ph||0),u.walk);
   top=u.y+8-h-4;wide=u.k=="gia"?36:22;
  }else{
   var size=u.build?u.r*2.4:u.r*1.8;top=u.y-size/2-6;
   c.font=size+"px Arial";c.fillStyle="#000";c.fillText(u.i,u.x,u.y+1+lunge*0.3);
  }
  c.restore();
  c.fillStyle="#222";c.fillRect(u.x-wide/2,top-5,wide,5);
  c.fillStyle=u.side?"#2ee66b":"#ff5b4d";c.fillRect(u.x-wide/2,top-5,wide*Math.max(0,u.hp/u.max),5);
 });
 G.fx.forEach(function(f){
  if(f.tx!==undefined){
   var k=1-f.t/0.15,x=f.x+(f.tx-f.x)*k,y=f.y-20+(f.ty-f.y)*k,a=Math.atan2(f.ty-f.y,f.tx-f.x);
   if(f.ball){oval(c,x,y,4.5,4.5,"#fff","#4d86b8");return;}
   c.strokeStyle="#5a3b12";c.lineWidth=3;c.beginPath();c.moveTo(x-Math.cos(a)*14,y-Math.sin(a)*14);c.lineTo(x,y);c.stroke();
  }else if(f.puff){
   c.fillStyle="rgba(120,130,145,"+f.t*1.8+")";
   for(var i=0;i<6;i++){c.beginPath();c.arc(f.x+Math.cos(i)*(0.4-f.t)*70,f.y+Math.sin(i)*(0.4-f.t)*50,9,0,7);c.fill();}
  }else{
   var r=55*(1.2-f.t);c.fillStyle="rgba(255,90,0,"+f.t+")";c.beginPath();c.arc(f.x,f.y,r,0,7);c.fill();
   c.fillStyle="rgba(255,220,60,"+f.t*1.6+")";c.beginPath();c.arc(f.x,f.y,r*.55,0,7);c.fill();
  }
 });
 c.font="bold 15px Arial";c.lineWidth=3;
 G.nums.forEach(function(n){c.strokeStyle="rgba(0,0,0,.7)";c.strokeText(n.s,n.x,n.y);c.fillStyle=n.c;c.fillText(n.s,n.x,n.y);});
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
 if(window.addXP)addXP(i==s.campaign?150:60);
 var first=i==s.campaign,loot=first?80+i*40:30,gems=first?10:2;
 s.food+=loot;s.wood+=loot;s.stone+=loot;s.gems+=gems;s.qTiles++;
 var news="";
 if(first){s.campaign++;news="<br>🔓 +2 miejsca na budynki";if(i==0)news+="<br>🔥 Nowa karta: Ognista kula";if(i==2)news+="<br>🛷 Nowa karta: Sanki";if(i==5)news+="<br>👑 Smok pokonany! Kampania ukończona";}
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
el("bBattle").addEventListener("click",function(e){e.stopImmediatePropagation();if(s.lvl<10){el("msg").textContent="🔒 Bitwa od poziomu 10. Buduj i ulepszaj miasto.";return;}campaign();},true);

/* obrona muru na żywo */
var autoAttack=enemyAttack,asking=false;
enemyAttack=function(){
 if(asking||G||el("sheet").style.display=="flex"){s.nextAtk=Date.now()+30000;return;}
 asking=true;s.nextAtk=Date.now()+600000;
 var atk=s.atkPower,rival=rivalText(s.atkRival);
 function resolve(win){
  asking=false;
  if(win!==null)s.atkPower=win?Math.min(atk,myDefense()):Math.max(atk,myDefense()+1);
  autoAttack();
 }
 sheet("<h3>🚨 "+StoneSave.esc(rival)+" atakuje!</h3><p>Siła wroga: "+atk+" · Twoja obrona: "+myDefense()+"</p>",[
  ["🛡️ Bronię muru",function(){start({mode:"def",title:"Obrona przed "+rival,atk:atk,power:Math.max(0.7,Math.min(1.5,atk/(myDefense()+1)+0.3)),done:resolve});},"go"],
  ["Niech walczy załoga",function(){resolve(null);}]
 ]);
};

/* odsłonięte pola: kampania + 16 za każde zdobyte pole na mapie */
function cap(){
 s.maxOwned=Math.max(s.maxOwned||1,s.owned.length);
 return Math.min(PLOTS.length,Math.min(16,8+2*s.campaign)+16*(s.maxOwned-1));
}
function built(){return s.plots.filter(function(t){return t>0;}).length;}
var cityPlots=drawPlots;
drawPlots=function(){
 cityPlots();
 var n=cap();
 for(var i=0;i<s.plots.length;i++){
  var b=el("plot"+i),locked=!s.plots[i]&&i>=n,h=b.querySelector(".hammer");
  b.classList.toggle("locked",locked);
  if(h)h.textContent=locked?"":"🔨";
 }
};
var baseOpen=openBuild;
openBuild=function(i){
 if(!s.plots[i]&&i>=cap()){el("msg").textContent="🔒 Zdobądź pole na mapie albo wygraj etap w Bitwie, żeby odsłonić.";return;}
 baseOpen(i);
 if(!s.plots[i])el("buildTitle").textContent="🔨 Budynki "+built()+"/"+cap()+" · produkcja, wojsko czy obrona?";
};
/* informacja o nowych polach */
var cityDraw=draw,lastCap=cap();
draw=function(){
 var n=cap();
 if(n>lastCap){el("msg").textContent=el("tileInfo").textContent="🏰 Królestwo urosło o "+(n-lastCap)+" pól!";lastCap=n;save();}
 cityDraw();
};
window.startBattle=fight;window.warState=function(){return G;};
draw();
})();

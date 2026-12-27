/* Stone Town – grafiki SVG miasta (przeniesione bez zmian z index.html) */
var CityArtKit=(function(){
/* ===== GRAFIKI SVG ===== */
function grad(id,a,b,h){return '<linearGradient id="'+id+'" x1="0" y1="0" x2="'+(h?1:0)+'" y2="'+(h?0:1)+'"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';}
var DEFS='<defs>'+grad("wood","#c08a52","#6e4524")+grad("stone","#d7dde6","#7d8797")+grad("red","#e8694f","#8e2a1d")+grad("blue","#5aa0f0","#1c4b91")+grad("thatch","#e8c56a","#9a7428")+grad("gold","#fff3a8","#c8890f")+grad("marble","#ffffff","#c5ccdb")+grad("purple","#a97bff","#3d1c7a")+grad("cryst","#e8feff","#35b8e8")+grad("lava","#5a4650","#1d1418")+grad("fire","#fff27a","#ff4a12")+grad("leaf","#5fbf7a","#1f6b45")+'</defs>';
function uri(vb,body,w,h){
 var x='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb+'" width="'+w+'" height="'+h+'">'+DEFS+body+'</svg>';
 return "data:image/svg+xml,"+encodeURIComponent(x).replace(/'/g,"%27");
}
function G(n){return 'url(#'+n+')';}
function R(x,y,w,h,f,rx){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(rx||0)+'" fill="'+f+'"/>';}
function P(pts,f){return '<polygon points="'+pts+'" fill="'+f+'"/>';}
function C(x,y,r,f,o){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" opacity="'+(o===undefined?1:o)+'"/>';}
function shadow(x,y,rx){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+(rx*.18)+'" fill="#10203a" opacity=".28"/>';}
function door(x,y,w,h){return '<path d="M'+x+' '+y+'v-'+(h-w/2)+'a'+(w/2)+' '+(w/2)+' 0 0 1 '+w+' 0v'+(h-w/2)+'z" fill="#4a2c14"/>';}
function win(x,y,w,h){return R(x-1,y-1,w+2,h+2,"#43301f",1)+R(x,y,w,h,"#ffd66b",1);}
function house(x,y,w,h,wall,roof){
 var rh=h*.75;
 return shadow(x+w/2,y,w*.65)+R(x,y-h,w,h,G(wall))+R(x+w*.72,y-h,w*.28,h,"#000").replace('fill="#000"','fill="#000" opacity=".18"')+
  P((x-w*.12)+','+(y-h)+' '+(x+w/2)+','+(y-h-rh)+' '+(x+w*1.12)+','+(y-h),G(roof))+
  P((x+w/2)+','+(y-h-rh)+' '+(x+w*1.12)+','+(y-h)+' '+(x+w*.8)+','+(y-h),"#000").replace('fill="#000"','fill="#000" opacity=".22"')+
  '<path d="M'+(x-w*.12)+' '+(y-h)+'L'+(x+w/2)+' '+(y-h-rh)+'L'+(x+w*1.12)+' '+(y-h)+'" stroke="#fff" stroke-width="'+(w*.06)+'" fill="none" opacity=".8" stroke-linejoin="round"/>'+
  door(x+w*.4,y,w*.2,h*.62)+win(x+w*.1,y-h*.7,w*.18,h*.28)+win(x+w*.72,y-h*.7,w*.18,h*.28);
}
function flag(x,y,col,s){
 s=s||1;var t=y-26*s;
 var a='M'+x+' '+t+'q'+(6*s)+' '+(-3*s)+' '+(11*s)+' 0t'+(11*s)+' 0v'+(11*s)+'q'+(-6*s)+' '+(3*s)+' '+(-11*s)+' 0t'+(-11*s)+' 0z';
 var b='M'+x+' '+t+'q'+(6*s)+' '+(3*s)+' '+(11*s)+' 0t'+(11*s)+' 0v'+(11*s)+'q'+(-6*s)+' '+(-3*s)+' '+(-11*s)+' 0t'+(-11*s)+' 0z';
 return R(x-1,t-2,2*s,28*s,"#5b4327")+'<path fill="'+col+'" d="'+a+'"><animate attributeName="d" dur="1.6s" repeatCount="indefinite" values="'+a+';'+b+';'+a+'"/></path>'+C(x,t-3,2.2*s,G("gold"));
}
function tower(x,y,w,h,wall,roof,crown){
 var o=shadow(x+w/2,y,w*.8)+R(x,y-h,w,h,G(wall))+'<rect x="'+(x+w*.66)+'" y="'+(y-h)+'" width="'+(w*.34)+'" height="'+h+'" fill="#000" opacity=".2"/>';
 if(crown){o+=R(x-3,y-h-5,w+6,7,G(wall));for(var i=0;i<3;i++)o+=R(x-3+i*(w+1)/2.4,y-h-11,w*.24+1,7,G(wall));}
 else o+=P((x-4)+','+(y-h)+' '+(x+w/2)+','+(y-h-w*1.35)+' '+(x+w+4)+','+(y-h),G(roof))+C(x+w/2,y-h-w*1.35,2.5,G("gold"));
 return o+win(x+w*.4,y-h*.75,w*.2,9)+win(x+w*.4,y-h*.42,w*.2,9);
}
function pine(x,y,s){
 var o=shadow(x,y,13*s)+R(x-2*s,y-8*s,4*s,8*s,"#6e4524");
 for(var i=0;i<3;i++){var b=y-6*s-i*10*s,w=(15-i*3.5)*s;o+=P((x-w)+','+b+' '+x+','+(b-16*s)+' '+(x+w)+','+b,G("leaf"))+P((x-w*.35)+','+(b-10*s)+' '+x+','+(b-16*s)+' '+(x+w*.35)+','+(b-10*s),"#fff");}
 return o;
}
function fire(x,y){
 function fl(r,h,d){var a='M'+(x-r)+' '+y+'Q'+(x-r)+' '+(y-h*.5)+' '+x+' '+(y-h)+'Q'+(x+r)+' '+(y-h*.5)+' '+(x+r)+' '+y+'z',b='M'+(x-r)+' '+y+'Q'+(x-r*1.3)+' '+(y-h*.4)+' '+(x+r*.4)+' '+(y-h*.75)+'Q'+(x+r*.7)+' '+(y-h*.4)+' '+(x+r)+' '+y+'z';
  return '<path fill="'+G("fire")+'" d="'+a+'"><animate attributeName="d" dur="'+d+'s" repeatCount="indefinite" values="'+a+';'+b+';'+a+'"/></path>';}
 return C(x,y-6,16,"#ffb02e",.25)+R(x-11,y-2,22,4,"#6e4524",2)+fl(8,22,.7)+fl(4,13,.45);
}
function windmill(x,y){
 var o=shadow(x,y,20)+P((x-14)+','+y+' '+(x-9)+','+(y-52)+' '+(x+9)+','+(y-52)+' '+(x+14)+','+y,G("stone"))+P((x-11)+','+(y-52)+' '+x+','+(y-66)+' '+(x+11)+','+(y-52),G("red"))+door(x-5,y,10,15)+'<g>';
 for(var i=0;i<4;i++)o+='<g transform="rotate('+(i*90)+' '+x+' '+(y-50)+')">'+R(x-1,y-84,2,34,"#6e4524")+R(x+1,y-82,9,24,"#fdf3d8")+'</g>';
 return o+'<animateTransform attributeName="transform" type="rotate" from="0 '+x+' '+(y-50)+'" to="360 '+x+' '+(y-50)+'" dur="7s" repeatCount="indefinite"/></g>'+C(x,y-50,4,G("gold"));
}
function crystal(x,y,s,d){
 return '<g>'+C(x,y,14*s,"#8ff0ff",.25)+P(x+','+(y-16*s)+' '+(x+8*s)+','+y+' '+x+','+(y+16*s)+' '+(x-8*s)+','+y,G("cryst"))+P(x+','+(y-16*s)+' '+x+','+(y+16*s)+' '+(x-8*s)+','+y,'#ffffff" fill-opacity=".35')+
 '<animateTransform attributeName="transform" type="translate" values="0 0;0 -6;0 0" dur="'+(d||2.4)+'s" repeatCount="indefinite"/></g>';
}
function dragon(col){
 return '<g fill="'+col+'"><path d="M0 0q8-6 16-2l7-5 6 2-5 3 1 4-6 0q-6 7-17 4l-14 6 6-8z"/><path d="M4-1L-4-20 6-13 9-19 12-10 18-14 13-1z" fill="#8e2019"><animateTransform attributeName="transform" type="scale" values="1 1;1 .35;1 1" dur=".9s" repeatCount="indefinite"/></path><circle cx="25" cy="-3" r="1.2" fill="#ffe45c"/></g>';
}
function wallRow(x,y,w,h){
 var o=R(x,y-h,w,h,G("stone"));
 for(var i=x;i<x+w-6;i+=12)o+=R(i,y-h-7,7,8,G("stone"));
 for(var r=0;r<3;r++)for(var k=x+(r%2)*9+4;k<x+w-12;k+=18)o+=R(k,y-h+5+r*(h/3.4),11,2,"#6c7687");
 return o;
}
/* sceny 10 er: każda 200x160, ziemia na y=150 */
var ERAS=["Osada","Wieś","Miasteczko","Miasto z murem","Twierdza","Bogate miasto","Stolica","Miasto magów","Smocze miasto","Legendarne miasto"];
function era(l){return l>=90?9:Math.floor(l/10);}
function scene(e){
 var o="",i;
 if(e==0){o=pine(24,128,1.2)+house(36,138,42,28,"wood","thatch")+house(122,132,38,25,"wood","thatch")+fire(100,148)+pine(178,142,1);}
 if(e==1){for(i=0;i<5;i++)o+=P((8+i*12)+',152 '+(30+i*12)+',132 '+(38+i*12)+',132 '+(16+i*12)+',152',"#e3b53f");
  o+=windmill(160,138)+house(26,128,46,34,"wood","red")+house(86,140,50,36,"marble","thatch")+pine(14,120,.8);}
 if(e==2){o='<ellipse cx="100" cy="146" rx="94" ry="13" fill="#a7a29a"/>';for(i=0;i<13;i++)o+=R(14+i*13,142+(i%3)*3,9,3,"#8d877e",1);
  o+=house(12,142,36,32,"stone","red")+house(152,142,36,32,"stone","blue")+R(62,82,76,62,G("marble"))+P('56,82 100,58 144,82',G("red"))+tower(87,82,26,30,"stone","blue")+C(100,66,8,"#fff")+'<path d="M100 66v-5M100 66h4" stroke="#222" stroke-width="1.5"/>'+door(90,144,20,30)+win(70,95,12,16)+win(118,95,12,16)+win(70,120,12,14)+win(118,120,12,14);}
 if(e==3){o=house(58,112,32,30,"marble","red")+house(108,108,34,32,"marble","blue")+wallRow(22,148,156,36)+tower(14,150,28,68,"stone","red")+tower(158,150,28,68,"stone","red")+R(78,92,44,56,G("stone"))+P('74,92 100,70 126,92',G("blue"))+door(84,148,32,42)+'<path d="M92 112v36M100 106v42M108 112v36M84 128h32" stroke="#c8890f" stroke-width="2"/>'+flag(100,72,"#2474d6",.9);
  for(i=0;i<3;i++)o+=P((1+i*5)+',150 '+(1+i*5)+',128 '+(3.5+i*5)+',122 '+(6+i*5)+',128 '+(6+i*5)+',150',G("wood"))+P((180+i*5)+',150 '+(180+i*5)+',128 '+(182.5+i*5)+',122 '+(185+i*5)+',128 '+(185+i*5)+',150',G("wood"));}
 if(e==4){o=tower(44,120,24,66,"stone","blue",1)+tower(132,120,24,66,"stone","blue",1)+R(66,62,68,82,G("stone"))+tower(84,70,32,32,"stone","blue",1)+wallRow(30,148,140,34)+tower(12,150,30,80,"stone","blue",1)+tower(158,150,30,80,"stone","blue",1)+door(86,148,28,40)+win(76,78,10,16)+win(114,78,10,16)+flag(100,28,"#d63a2f")+flag(27,70,"#2474d6",.8)+flag(173,70,"#2474d6",.8);}
 if(e==5){o=house(8,146,38,34,"marble","gold")+house(154,146,38,34,"marble","gold")+tower(42,146,22,76,"marble","gold")+tower(136,146,22,76,"marble","gold")+R(62,80,76,66,G("marble"))+'<path d="M66 80Q68 40 100 36Q132 40 134 80z" fill="url(#gold)"/><path d="M84 46Q76 58 76 78" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>'+R(97,24,6,13,G("gold"))+C(100,22,5,G("gold"))+C(100,100,12,"#35b8e8")+'<path d="M100 88v24M88 100h24M92 92l16 16M108 92l-16 16" stroke="#c8890f" stroke-width="1.5"/>'+door(88,146,24,30)+win(68,116,10,18)+win(122,116,10,18);}
 if(e==6){o=tower(10,140,24,82,"marble","blue")+tower(166,140,24,82,"marble","blue")+R(46,66,108,50,G("stone"))+tower(84,66,32,24,"marble","gold")+tower(48,70,22,28,"marble","red")+tower(130,70,22,28,"marble","red")+P('36,92 100,62 164,92',G("gold"))+R(40,92,120,8,G("marble"));
  for(i=0;i<7;i++)o+=R(46+i*17,100,8,40,G("marble"),2)+R(44+i*17,97,12,4,G("gold"));
  o+=R(36,139,128,5,G("marble"))+R(28,144,144,6,G("stone"))+flag(100,30,"#d63a2f")+flag(22,32,"#2474d6")+flag(178,32,"#2474d6")+flag(59,42,"#c8890f",.7)+flag(141,42,"#c8890f",.7);}
 if(e==7){o='<ellipse cx="100" cy="142" rx="96" ry="16" fill="#a97bff" opacity=".35"><animate attributeName="opacity" values=".15;.55;.15" dur="3s" repeatCount="indefinite"/></ellipse>'+tower(24,146,24,66,"purple","cryst")+tower(152,146,24,66,"purple","cryst")+tower(56,148,22,48,"purple","blue")+tower(122,148,22,48,"purple","blue")+tower(84,150,32,96,"purple","purple");
  for(i=0;i<5;i++)o+='<path d="M'+(96+(i%2)*4)+' '+(68+i*13)+'l4 4-4 4-4-4z" fill="#8ff0ff"><animate attributeName="opacity" values="1;.2;1" dur="1.8s" begin="'+(i*.3)+'s" repeatCount="indefinite"/></path>';
  o+=crystal(14,52,1,2.2)+crystal(186,48,1,2.8)+crystal(62,40,.7,3)+crystal(140,34,.8,2.5);}
 if(e==8){o=P('0,152 30,88 52,128 78,70 100,110 124,66 150,126 172,92 200,152',G("lava"))+'<path d="M78 70l-6 30 8 16-5 34M124 66l7 34-9 18 6 32" stroke="#ff6a1a" stroke-width="3" fill="none"><animate attributeName="opacity" values="1;.4;1" dur="1.5s" repeatCount="indefinite"/></path>'+tower(58,146,22,62,"lava","red")+tower(120,146,22,62,"lava","red")+R(78,92,44,54,G("lava"))+tower(88,96,24,26,"lava","red")+door(90,146,20,32)+R(8,138,28,12,G("stone"))+R(164,138,28,12,G("stone"))+'<g transform="translate(20 136) scale(1.1)">'+dragon("#8b8f99")+'</g><g transform="translate(180 136) scale(-1.1 1.1)">'+dragon("#8b8f99")+'</g>'+'<g><g transform="scale(1.2)">'+dragon("#d63a2f")+'</g><animateMotion dur="9s" repeatCount="indefinite" path="M30 40C70 0 150 0 170 36C150 66 60 66 30 40z"/></g>';}
 if(e==9){o='<circle cx="100" cy="68" r="56" fill="#fff3a8" opacity=".35"><animate attributeName="r" values="50;64;50" dur="4s" repeatCount="indefinite"/></circle>'+tower(32,128,20,58,"gold","cryst")+tower(148,128,20,58,"gold","cryst")+tower(58,132,22,78,"marble","gold")+tower(120,132,22,78,"marble","gold")+tower(84,136,32,90,"gold","cryst")+crystal(100,22,1.3,3)+crystal(22,46,.8,2.2)+crystal(178,42,.8,2.6);
  [[34,142,22],[66,138,26],[104,144,30],[142,138,26],[170,144,20]].forEach(function(c){o+=C(c[0],c[1],c[2],"#fff",.96);});
  [[52,30],[148,22],[190,90],[10,96],[126,44],[74,52]].forEach(function(p,n){o+='<path d="M'+p[0]+' '+(p[1]-6)+'l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fff"><animate attributeName="opacity" values="0;1;0" dur="1.6s" begin="'+(n*.27)+'s" repeatCount="indefinite"/></path>';});}
 return o;
}
/* małe elementy, po jednym na każdy poziom od 2 */
var KINDS=["dom","drzewo","latarnia","chorągiew","studnia","wóz kupiecki"];
function small(k,e){
 var roof=["thatch","red","red","blue","blue","gold","red","purple","lava","gold"][e],o="";
 if(k==0)o=house(12,56,34,22,e<2?"wood":"marble",roof);
 if(k==1)o=pine(30,58,1.2);
 if(k==2)o=shadow(30,58,11)+R(28,22,4,36,"#3a3f4b")+'<circle cx="30" cy="18" r="15" fill="#ffd66b" opacity=".4"><animate attributeName="r" values="11;17;11" dur="1.8s" repeatCount="indefinite"/></circle>'+R(23,11,14,15,"#ffe58a",3)+P('21,12 30,3 39,12',"#3a3f4b");
 if(k==3)o=shadow(20,58,9)+flag(20,58,["#d63a2f","#2474d6","#c8890f","#7b45d6"][e%4],1.7);
 if(k==4)o=shadow(30,58,20)+R(14,38,32,19,G("stone"),3)+'<ellipse cx="30" cy="39" rx="15" ry="4" fill="#2474d6"/>'+R(15,16,4,24,"#6e4524")+R(41,16,4,24,"#6e4524")+P('9,19 30,5 51,19',G(roof))+R(27,23,6,8,G("wood"));
 if(k==5)o=shadow(30,56,28)+R(10,32,36,16,G("wood"),2)+'<path d="M12 32Q14 12 28 12Q44 12 45 32z" fill="#f4ead2"/><path d="M46 44h13" stroke="#6e4524" stroke-width="3"/>'+[20,38].map(function(x){return C(x,50,8,"#4a2c14")+C(x,50,5,G("wood"))+C(x,50,1.8,G("gold"));}).join("");
 return o;
}
var landCache={},smallCache={};
function landmarkSrc(e){return landCache[e]||(landCache[e]=uri("0 0 200 160",scene(e),400,320));}
function smallSrc(k,e){var key=k+"_"+e;return smallCache[key]||(smallCache[key]=uri("0 0 60 64",small(k,e),120,128));}
var SKY=[["#9fd3ff","#e8f6ff"],["#8cc8ff","#fff3d6"],["#86bdf5","#eaf4ff"],["#7aa9e0","#dfe9f7"],["#5f86c4","#cfe0f5"],["#ffb36b","#fff0c2"],["#5a8ee8","#ffe9b0"],["#1d1147","#8a5ad0"],["#2a0d12","#d85a2a"],["#4aa8ff","#fff6c8"]];
function sceneFull(l){
 var e=era(l),b='<defs>'+grad("sky",SKY[e][0],SKY[e][1])+'</defs>'+R(0,0,200,170,G("sky"))+'<ellipse cx="100" cy="176" rx="170" ry="34" fill="'+(e==8?"#4b3338":e==9?"#ffffff":"#eef5fc")+'"/><g transform="translate(8 0) scale(.92)">'+scene(e)+'</g>';
 var n=Math.min(8,l-1);
 for(var i=0;i<n;i++){var L=l-i;b+='<g transform="translate('+(i*25+1)+' '+(142+(i%2)*4)+') scale(.34)">'+small((L-2)%6,era(L))+'</g>';}
 return uri("0 0 200 170",b,600,510);
}
/* grafiki budynków na polach (zamiast emoji) */
function bsvg(body){return uri("0 0 100 100",body,300,300);}
var PLOT_ART={
1:bsvg(house(24,86,52,34,"wood","red")+pine(12,90,.8)),
2:bsvg(shadow(50,88,40)+R(20,50,60,38,G("wood"),3)+'<path d="M20 52Q20 30 50 30Q80 30 80 52z" fill="url(#wood)"/>'+R(20,50,60,6,G("gold"))+R(30,31,6,57,"#5b6170")+R(64,31,6,57,"#5b6170")+R(44,48,12,16,G("gold"),3)+C(50,56,2.5,"#4a2c14")),
3:bsvg(house(18,86,56,36,"marble","thatch")+R(68,44,3,14,"#4a2c14")+R(58,56,26,18,G("wood"),3)+R(65,60,9,11,G("gold"),2)+R(64,58,11,4,"#fff",2)),
4:bsvg(shadow(50,88,44)+'<ellipse cx="50" cy="72" rx="42" ry="17" fill="url(#stone)"/><ellipse cx="50" cy="69" rx="32" ry="11" fill="#d9b879"/>'+[14,32,68,86].map(function(x){return R(x-3,44,6,28,G("stone"));}).join("")+flag(14,44,"#d63a2f")+flag(78,44,"#2474d6")+'<path d="M36 72L64 38M64 72L36 38" stroke="#e8eef7" stroke-width="5" stroke-linecap="round"/><path d="M33 62l12 12M67 62l-12 12" stroke="#c8890f" stroke-width="5" stroke-linecap="round"/>'),
5:bsvg(house(18,86,64,38,"marble","blue")+C(50,36,11,"#fff")+R(47,29,6,14,"#d63a2f")+R(43,33,14,6,"#d63a2f")),
6:bsvg(shadow(50,90,44)+R(16,48,68,38,G("marble"))+P('10,48 50,22 90,48',G("gold"))+[22,36,58,72].map(function(x){return R(x,50,7,34,G("marble"),2)+R(x-1,48,9,3,"#c8890f");}).join("")+door(44,86,12,24)+R(10,84,80,6,G("stone"))+flag(50,26,"#7b45d6",.8)),
10:bsvg(wallRow(14,86,72,30)+tower(6,88,18,46,"stone","blue",1)+tower(76,88,18,46,"stone","blue",1)),
11:bsvg(shadow(50,90,44)+R(18,42,5,46,"#6e4524")+R(77,42,5,46,"#6e4524")+P('8,44 20,20 80,20 92,44',G("red"))+[24,48,72].map(function(x){return P(x+',20 '+(x+10)+',20 '+(x+12)+',44 '+(x-2)+',44',"#fff");}).join("")+R(14,62,72,26,G("wood"),3)+C(30,58,8,"#d63a2f")+C(46,58,8,"#f0a830")+C(62,58,8,"#6fae3a")+R(68,48,12,14,G("gold"),2)),
12:bsvg(house(18,86,64,36,"wood","thatch")+R(38,58,24,28,"#4a2c14",2)+R(40,62,20,3,"#5b6170")+R(40,76,20,3,"#5b6170")+C(50,70,4,G("gold"))+R(8,70,16,16,G("wood"),2)+R(76,72,16,14,G("wood"),2)),
13:bsvg(shadow(50,90,44)+P('10,86 50,28 90,86',G("red"))+P('36,86 50,50 64,86',"#4a2c14")+R(48,12,3,20,"#4a2c14")+flag(51,14,"#2474d6",.8)+'<path d="M12 46L30 86M88 46L70 86" stroke="#8a93a5" stroke-width="3" stroke-linecap="round"/>')
};
return {ERAS:ERAS,era:era,landmarkSrc:landmarkSrc,smallSrc:smallSrc,sceneFull:sceneFull,PLOT_ART:PLOT_ART};
})();

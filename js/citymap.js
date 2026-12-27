/* Stone Town - kamera mapy miasta (etap 4B). Kod przeniesiony z index.html bez zmian w dzialaniu.
   Uzywa globali: el, PLOTS. initCityMap() i centerCity() wywoluje glowny skrypt index.html.
   cityMoved musi zostac globalne: czyta je bindPlot() w index.html. */
var cityX=0,cityY=0,cityScale=1,cityDrag=null,cityMoved=0,pointers={},pinchDist=0;
var cityEl;
function centerCity(){
 var L=el("cityLayer").offsetWidth,m=el("map");
 cityScale=.8;cityX=m.clientWidth/2-L/2-L*cityScale*(PLOTS[0][0]/100-.5);cityY=m.clientHeight/2-L/2-L*cityScale*(PLOTS[0][1]/100-.5);applyCity();
}
function applyCity(){
 var m=el("map"),L=el("cityLayer").offsetWidth,S=L*cityScale,x0=(L-S)/2;
 function lim(v,view,top){return S<view?(view-S)/2-x0:Math.max(view-x0-S,Math.min(top-x0,v));}
 cityX=lim(cityX,m.clientWidth,0);cityY=lim(cityY,m.clientHeight,90);
 el("cityLayer").style.transform="translate("+cityX+"px,"+cityY+"px) scale("+cityScale+")";
}
function endPointer(e){
 delete pointers[e.pointerId];
 if(Object.keys(pointers).length<2)pinchDist=0;
 if(Object.keys(pointers).length==0)cityDrag=null;
}
function initCityMap(){
cityEl=el("map");
cityEl.addEventListener("pointerdown",function(e){
 if(el("world").style.display=="block")return;
 if(el("panel").style.display=="block")return;
 if(el("buildPanel").style.display=="block")return;
 pointers[e.pointerId]=[e.clientX,e.clientY];
 if(Object.keys(pointers).length==1){cityDrag=[e.clientX,e.clientY];cityMoved=0;}
 if(Object.keys(pointers).length==2){pinchDist=0;cityMoved=99;}
});
cityEl.addEventListener("pointermove",function(e){
 if(!pointers[e.pointerId])return;
 pointers[e.pointerId]=[e.clientX,e.clientY];
 var ids=Object.keys(pointers);
 if(ids.length==2){
  var a=pointers[ids[0]],b=pointers[ids[1]];
  var d=Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(pinchDist>0){
   var ns=Math.max(el("map").clientWidth/el("cityLayer").offsetWidth,Math.min(1.8,cityScale*d/pinchDist));var L2=el("cityLayer").offsetWidth/2,hx=el("map").clientWidth/2-L2,hy=el("map").clientHeight/2-L2;cityX=hx-(hx-cityX)*ns/cityScale;cityY=hy-(hy-cityY)*ns/cityScale;cityScale=ns;
   applyCity();
  }
  pinchDist=d;cityMoved=99;return;
 }
 if(!cityDrag)return;
 var dx=e.clientX-cityDrag[0],dy=e.clientY-cityDrag[1];
 cityMoved+=Math.abs(dx)+Math.abs(dy);
 cityX+=dx;
 cityY+=dy;
 cityDrag=[e.clientX,e.clientY];
 applyCity();
});
cityEl.addEventListener("pointerup",endPointer);
cityEl.addEventListener("pointercancel",endPointer);
cityEl.addEventListener("click",function(e){
 if(cityMoved>12){e.stopPropagation();e.preventDefault();cityMoved=0;}
},true);
}

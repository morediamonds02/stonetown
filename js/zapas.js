/* Wersja awaryjna: surowce z nowej gry, ktore leza w Schowku (s.store) i w kolejce (s.waiting).
   Nic nie dzieje sie samo. Przycisk widac tylko, gdy cos tam jest; po dotknieciu surowce
   przechodza do zwyklego magazynu (ta wersja nie ma limitu). Pola zapisu zostaja, z wartoscia 0.
   Po powrocie do nowej wersji nadwyzka sama wraca do Schowka. */
function initZapas(){
 var RES=[["wood","🪵"],["stone","🪨"],["food","🌾"]],POOLS=["store","waiting"];
 function amount(pool,r){
  var v=s[pool]&&s[pool][r];
  return typeof v=="number"&&v>0&&v<=1e15?v:0;
 }
 function total(r){return amount("store",r)+amount("waiting",r);}
 var b=document.createElement("button");b.id="waitBtn";
 el("questBtn").insertAdjacentElement("afterend",b);
 function show(){
  var sum=0;RES.forEach(function(x){sum+=total(x[0]);});
  b.style.display=sum?"":"none";
  b.textContent="📦 Zapas: "+sum.toLocaleString("pl-PL");
  el("infoPop").style.top=sum?"446px":""; /* okienko info pod przyciskiem */
 }
 b.addEventListener("click",function(){
  var got=[];
  RES.forEach(function(x){
   var r=x[0],n=total(r);
   if(!n)return;
   s[r]+=n;got.push(n.toLocaleString("pl-PL")+x[1]);
   POOLS.forEach(function(p){if(amount(p,r))s[p][r]=0;});
  });
  el("msg").textContent="📦 Przeniesiono "+got.join(" ");
  save();draw();
 });
 var baseDraw=draw;
 draw=function(){baseDraw();show();};
 show();
}

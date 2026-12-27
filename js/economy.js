/* Stone Town – obliczenia gospodarki (przeniesione bez zmian z index.html) */
function lvMult(){return 1+((s.lvl||1)-1)*.04;}
function up(v){return Math.round(v*lvMult());}
function cost(l){return up(l*15);}
function soldierCost(){return Math.max(5,10-s.barracks);}
function countBuilding(n){return s.plots.filter(function(t){return t==n;}).length;}
function maxEnergy(){return 50+countBuilding(5)*10;}
/* i = numer pola: poziom tego budynku; bez i: rekordowy poziom typu */
function levelAt(i,key){return i!==undefined&&window.StoneLevels?StoneLevels.level(s,i):s[key];}
function yieldStone(i){return up(levelAt(i,"mine")+bonus(1));}
function yieldWood(i){return up(levelAt(i,"mill")+bonus(0));}
function yieldFood(i){return up(levelAt(i,"farm")+bonus(2));}
function produceOnline(){
 if(tick%5==0&&s.energy<maxEnergy())s.energy++;
 if(tick%60==0){
  balanceStorage();
  STORE_RES.forEach(function(r){addProduction(r,passiveRate(r));});
  s.army+=countBuilding(4);
 }
 if(tick%300==0)s.gems+=countBuilding(3);
}
function accrueOffline(gap){
   var m=Math.min(480,Math.floor(gap/60000)),p=s.pending;
   if(!(p.food+p.wood+p.stone))p.mins=0;
   m=Math.min(m,480-p.mins);
   p.mins+=m;
   balanceStorage();
   /* po zapelnieniu magazynow produkcja staje; juz naliczonych zbiorow nie zmniejszamy */
   STORE_RES.forEach(function(r){
    p[r]=Math.max(p[r],Math.min(p[r]+m*passiveRate(r),freeSpace(r)));
   });
   if(s.energy<maxEnergy())s.energy=Math.min(maxEnergy(),s.energy+Math.floor(gap/5000));
}

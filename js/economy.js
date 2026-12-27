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
  s.food+=up(countBuilding(1)*5+countBuilding(9)*5);
  s.stone+=up(countBuilding(2)*3+countBuilding(7)*5);
  s.wood+=up(countBuilding(2)*3+countBuilding(8)*5);
  s.army+=countBuilding(4);
 }
 if(tick%300==0)s.gems+=countBuilding(3);
}
function accrueOffline(gap){
   var m=Math.min(480,Math.floor(gap/60000)),p=s.pending;
   if(!(p.food+p.wood+p.stone))p.mins=0;
   m=Math.min(m,480-p.mins);
   p.mins+=m;
   p.food+=m*up(countBuilding(1)*5+countBuilding(9)*5);
   p.stone+=m*up(countBuilding(2)*3+countBuilding(7)*5);
   p.wood+=m*up(countBuilding(2)*3+countBuilding(8)*5);
   if(s.energy<maxEnergy())s.energy=Math.min(maxEnergy(),s.energy+Math.floor(gap/5000));
}

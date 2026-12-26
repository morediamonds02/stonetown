/* Stone Town – obliczenia gospodarki (przeniesione bez zmian z index.html) */
function lvMult(){return 1+((s.lvl||1)-1)*.04;}
function up(v){return Math.round(v*lvMult());}
function cost(l){return up(l*15);}
function soldierCost(){return Math.max(5,10-s.barracks);}
function countBuilding(n){return s.plots.filter(function(t){return t==n;}).length;}
function maxEnergy(){return 50+countBuilding(5)*10;}
function yieldStone(){return up(s.mine+bonus(1));}
function yieldWood(){return up(s.mill+bonus(0));}
function yieldFood(){return up(s.farm+bonus(2));}

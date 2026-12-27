/* Stone Town - czas gry (8.0 punkt 8), odporny na przestawianie zegara telefonu.
   s.lastSeen to najpozniejszy czas, jaki gra juz widziala i rozliczyla. Czas gry nigdy sie nie cofa:
   - zegar ustawiony poprawnie: czas gry = zegar telefonu (takze po uspieniu i restarcie),
   - zegar cofniety: czas gry idzie dalej tylko o rzeczywisty czas z otwarta gra (performance.now()),
     wiec liczniki nie staja, a ponowne przesuniecie zegara w znany juz czas nic nie daje.
   Date.now() to czas UTC, wiec strefa i czas letni go nie zmieniaja. */
var clockPerf=performance.now();
function gameNow(){
 var now=Date.now();
 if(typeof s=="undefined"||!(s.lastSeen>0))return now;
 return Math.max(now,Math.round(s.lastSeen+(performance.now()-clockPerf)));
}
function clockMark(t){s.lastSeen=t;clockPerf=performance.now();}
function gameDate(){return new Date(gameNow());}
/* czy nagroda dzienna z data "stored" jest juz wykorzystana: nowy dzien liczy sie tylko do przodu */
function dayDone(stored){
 var last=questDay(stored);
 return !!last&&questDay(gameDate().toDateString())<=last;
}

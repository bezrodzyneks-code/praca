/* ============================================================
   KOPIA ZAPISU (klasa Backup): eksport i import postaci offline jako plik JSON.
   Zapis offline leży tylko w przeglądarce — wyczyszczenie danych witryny kasuje postęp, więc warto robić kopię.
   Wiersze dodawane na końcu okna Ustawienia. Import nadpisuje zapis bieżącego konta i przeładowuje stronę.
   ============================================================ */
const BACKUP_TAG='krolestwo-cieni-save', BACKUP_MAX=5*1024*1024;
class Backup {
  offline(){ return !(typeof NET!=='undefined'&&NET.online); }
  build(){ if(S.world&&player){ S.world.map=world.currentId; S.world.x=player.x; S.world.y=player.y; S.world.dir=player.dir; }
    return JSON.stringify({game:BACKUP_TAG,v:1,exported:new Date().toISOString(),account:S.account,save:S}); }
  fileName(){ const d=new Date(), p=n=>String(n).padStart(2,'0'); const nm=String(S.hero&&S.hero.name||'bohater').replace(/[^A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż_-]/g,'');
    return 'krolestwo-'+nm+'-'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'.json'; }
  exportSave(){
    if(!S||!S.hero) return;
    const blob=new Blob([this.build()],{type:'application/json'}), url=URL.createObjectURL(blob);
    const a=document.createElement('a'); a.href=url; a.download=this.fileName(); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000); toast('Zapisano kopię: '+a.download);
  }
  // zwraca {ok:true,save} albo {ok:false,err}
  parse(text){
    if(typeof text!=='string'||text.length>BACKUP_MAX) return {ok:false,err:'Plik jest pusty albo za duży.'};
    let j; try{ j=JSON.parse(text); }catch(e){ return {ok:false,err:'To nie jest poprawny plik kopii (zły format).'}; }
    if(!j||j.game!==BACKUP_TAG||!j.save||typeof j.save!=='object') return {ok:false,err:'To nie jest plik kopii Królestwa Cieni.'};
    const s=j.save, h=s.hero;
    if(!h||typeof h!=='object'||typeof h.name!=='string'||!h.name||typeof h.cls!=='string'||!(CLASS_BASE&&CLASS_BASE[h.cls])) return {ok:false,err:'Kopia nie zawiera poprawnego bohatera.'};
    if(!Number.isFinite(h.lvl)||h.lvl<1||h.lvl>100000||!Number.isFinite(h.hp)||!Number.isFinite(h.maxHp)) return {ok:false,err:'Dane bohatera w kopii są uszkodzone.'};
    if(!s.world||typeof s.world!=='object') return {ok:false,err:'Kopia nie zawiera stanu świata.'};
    return {ok:true,save:s};
  }
  importText(text){
    const r=this.parse(text); if(!r.ok){ toast(r.err); return false; }
    const h=r.save.hero;
    if(!confirm('Wczytać kopię: '+h.name+' ('+h.cls+', poz. '+h.lvl+')?\nObecny zapis konta „'+S.account+'” zostanie NADPISANY.')) return false;
    r.save.account=S.account;
    try{ localStorage.setItem(SAVE_KEY+':'+S.account, JSON.stringify(r.save)); }catch(e){ toast('Nie udało się zapisać (brak miejsca w przeglądarce?).'); return false; }
    this.locked=true; toast('Kopia wczytana — odświeżam grę…'); setTimeout(()=>location.reload(),600); return true;
  }
  importFile(file){
    if(!file) return; if(file.size>BACKUP_MAX){ toast('Plik jest za duży.'); return; }
    const fr=new FileReader(); fr.onload=()=>this.importText(String(fr.result)); fr.onerror=()=>toast('Nie udało się odczytać pliku.'); fr.readAsText(file);
  }
  addRows(list){
    if(!this.offline()) return;
    const mk=(label,btnText,fn)=>{ const row=document.createElement('div'); row.className='itemrow'; const sp=document.createElement('span'); sp.textContent=label; const b=document.createElement('button'); b.style.cssText='padding:6px 12px;font-size:.78em;'; b.textContent=btnText; b.onclick=fn; row.appendChild(sp); row.appendChild(b); list.appendChild(row); };
    mk('Kopia zapisu (plik)','Zapisz do pliku',()=>this.exportSave());
    const inp=document.createElement('input'); inp.type='file'; inp.accept='.json,application/json'; inp.style.display='none'; inp.onchange=()=>{ this.importFile(inp.files[0]); inp.value=''; };
    list.appendChild(inp); mk('Wczytaj kopię z pliku','Wybierz plik…',()=>inp.click());
  }
}
const BACKUP=new Backup(); BACKUP.locked=false;

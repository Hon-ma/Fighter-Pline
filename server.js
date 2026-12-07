const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
/* 静的ファイル配信: / → index.html、/js/<名前>.js → js フォルダ(それ以外は404) */
const srv=http.createServer((q,r)=>{
  const p=(q.url||'/').split('?')[0];
  let file=null,type='text/html; charset=utf-8';
  if(p==='/'||p==='/index.html')file=path.join(__dirname,'index.html');
  else if(/^\/js\/[a-z_]+\.js$/.test(p)){file=path.join(__dirname,p);type='text/javascript; charset=utf-8'}
  if(!file){r.writeHead(404);r.end('not found');return}
  fs.readFile(file,(e,d)=>{if(e){r.writeHead(404);r.end('not found');return}r.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});r.end(d)})});
const wss=new WebSocketServer({server:srv}),rooms=new Map();
const RELAY=new Set(['st','ls','lp','le','lr','lx','sc','sg','hit','rc','mt','ml','mx','wp','blk','fi','bx']);
/* 設定値 */
const N_TURNS=+process.env.TURNS||3,T_TURN=+process.env.TURN_SEC||90,CD=+process.env.CD||3,GAP=+process.env.GAP||5,BONUS=60;
const PICK=+process.env.PICK||10,PLACE=+process.env.PLACE||60,NOPLACE=250;
const FIELD={2:[2400,1500],3:[2900,1800],4:[3400,2100]};
const POOL=['wall','saw','glue','mine','cutter','panel','laser','hole'];
const LIFE={wall:5,saw:5,glue:5,mine:5,cutter:5,panel:5,laser:5,hole:5};
/* アイテム設定 */
const ITEMS=['missile','drink','shield','life','big'];
const IT_FIRST=+process.env.ITEM_FIRST||5,IT_MIN=+process.env.ITEM_MIN||6,IT_MAX=+process.env.ITEM_MAX||10,IT_CAP=+process.env.ITEM_CAP||3,IT_WARN=+process.env.ITEM_WARN||2.5,IT_LIFE=+process.env.ITEM_LIFE||20;
const SHIPS=['plain','omitoast','tanker','highline','bonaparte','weolpan','afterimage','spine','kyuushiki','plain2'];
const spn=(s,w,h)=>[[300,300],[w-300,h-300],[w-300,300],[300,h-300]][s];
const send=(w,m)=>{if(w.readyState===1)w.send(JSON.stringify(m))};
const all=(r,m,ex)=>r.ps.forEach(w=>w&&w!==ex&&send(w,m));
const roster=r=>r.ps.map((w,i)=>w?{slot:i,name:w.name,ship:w.ship}:null).filter(Boolean);
const present=r=>r.ps.map((w,i)=>w?i:-1).filter(i=>i>=0);
function deal(n){const a=POOL.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,n||3)}
function fix(r,x,y){const cl=(v,m)=>Math.max(20,Math.min(m-20,v));x=cl(x,r.fw);y=cl(y,r.fh);
 for(let k=0;k<2;k++)present(r).forEach(i=>{const [sx,sy]=spn(i,r.fw,r.fh);let dx=x-sx,dy=y-sy,d=Math.hypot(dx,dy);
  if(d<NOPLACE){if(d<1){dx=1;dy=0;d=1}x=sx+dx/d*NOPLACE;y=sy+dy/d*NOPLACE}});
 return [cl(x,r.fw),cl(y,r.fh)]}
/* アイテム: 出現の位置と時刻はサーバーが決め、取得は先着で調停する */
function itemPos(r){let x,y;for(let k=0;k<30;k++){x=100+Math.random()*(r.fw-200);y=100+Math.random()*(r.fh-200);
  if(r.traps.every(t=>Math.hypot(t.x-x,t.y-y)>(t.type==='hole'?420:260))&&r.items.every(i=>Math.hypot(i.x-x,i.y-y)>300))break}
 return [Math.round(x),Math.round(y)]}
function schedItem(r,first){clearTimeout(r.ito);const d=first?IT_FIRST:IT_MIN+Math.random()*Math.max(0,IT_MAX-IT_MIN);
 r.ito=setTimeout(()=>{if(r.ph!=='fight')return;const n=Date.now();r.items=r.items.filter(i=>i.exp>n);
  if(r.items.length<IT_CAP){const type=ITEMS[Math.floor(Math.random()*ITEMS.length)],[x,y]=itemPos(r),
    it={id:++r.iid,type,x,y,at:n+IT_WARN*1000,exp:n+(IT_WARN+IT_LIFE)*1000};
   r.items.push(it);all(r,{t:'iw',id:it.id,type,x,y,w:IT_WARN,l:IT_LIFE})}
  schedItem(r,false)},d*1000)}
function stopItems(r){clearTimeout(r.ito);r.items=[]}
/* ターン進行: 選択 → 設置 → カウントダウン → 戦闘 → 結果 */
function startTurn(r){stopItems(r);r.turn++;r.base={...r.sc};r.traps=r.traps.filter(t=>t.exp>=r.turn);
 r.ph='pick';r.sel={};r.picks={};r.put={};r.cur={};r.deal={};
 present(r).forEach(i=>{r.deal[i]=deal(r.ps[i].ship==='bonaparte'?4:3);send(r.ps[i],{t:'pick',n:r.turn,N:N_TURNS,T:PICK,cards:r.deal[i],traps:r.traps})});
 r.to=setTimeout(()=>startPlace(r),PICK*1000)}
function startPlace(r){r.ph='place';
 present(r).forEach(i=>{const c=r.deal[i];r.picks[i]=c[r.sel[i]!=null?r.sel[i]:Math.floor(Math.random()*c.length)]});
 all(r,{t:'place',T:PLACE,picks:r.picks});
 r.to=setTimeout(()=>endPlace(r),PLACE*1000)}
function doPut(r,i,x,y,a){if(r.put[i]||!r.picks[i])return;[x,y]=fix(r,x,y);const type=r.picks[i];
 const t={id:++r.tid,type,x:Math.round(x),y:Math.round(y),a:+(+a||0).toFixed(2),o:i,tn:r.turn,exp:r.turn+LIFE[type]-1};
 r.traps.push(t);r.put[i]=1;all(r,{t:'placed',trap:t})}
const allReady=r=>present(r).every(i=>r.put[i]);
function endPlace(r){if(r.ph!=='place')return;clearTimeout(r.to);
 present(r).forEach(i=>{if(!r.put[i]){const c=r.cur[i]||{x:r.fw/2,y:r.fh/2,a:0};doPut(r,i,c.x,c.y,c.a)}});
 startCd(r)}
function startCd(r){r.ph='cd';r.T=T_TURN;all(r,{t:'cd',cd:CD,T:T_TURN});
 r.to=setTimeout(()=>{r.ph='fight';all(r,{t:'go'});r.items=[];schedItem(r,true);
  r.iv=setInterval(()=>{r.T-=.25;if(r.T>0)return all(r,{t:'tm',T:r.T});clearInterval(r.iv);endTurn(r)},250)},CD*1000)}
function endTurn(r){r.ph='gap';stopItems(r);const ps=present(r),n=ps.length,gain={},bonus={};
 ps.forEach(i=>{gain[i]=(r.sc[i]||0)-(r.base[i]||0)});
 ps.forEach(i=>{const rk=1+ps.filter(j=>gain[j]>gain[i]).length;bonus[i]=n>1?Math.round(BONUS*(n-rk)/(n-1)):0});
 all(r,{t:'tend',n:r.turn,N:N_TURNS,gain,bonus});
 const last=r.turn>=N_TURNS;
 r.to=setTimeout(()=>last?finish(r):startTurn(r),last?800:GAP*1000)}
function finish(r){clearTimeout(r.to);clearInterval(r.iv);stopItems(r);r.phase='over';r.ph='';
 all(r,{t:'over',scores:r.ps.map((w,i)=>w?{slot:i,name:w.name,...(r.st[i]||{sc:0})}:null).filter(Boolean)})}
wss.on('connection',ws=>{
 ws.on('message',d=>{let m;try{m=JSON.parse(d)}catch(e){return}
  if(m.t==='join'&&!ws.r){
   let r=m.code?rooms.get(String(m.code).toUpperCase()):null;
   if(m.code&&!r)return send(ws,{t:'err',msg:'部屋が見つかりません'});
   if(!r){let c;do{c=Math.random().toString(36).slice(2,6).toUpperCase()}while(rooms.has(c));
    r={code:c,ps:[null,null,null,null],host:-1,phase:'lobby',ph:'',turn:0,T:0,sc:{},st:{},base:{},traps:[],tid:0,items:[],iid:0,sel:{},picks:{},put:{},cur:{},deal:{},fw:2400,fh:1500};rooms.set(c,r)}
   if(r.phase==='play')return send(ws,{t:'err',msg:'対戦中です'});
   const s=r.ps.indexOf(null);if(s<0)return send(ws,{t:'err',msg:'満員です'});
   ws.r=r;ws.slot=s;ws.name=String(m.name||'player').slice(0,12);ws.ship=SHIPS.includes(m.ship)?m.ship:'plain';r.ps[s]=ws;if(r.host<0)r.host=s;
   send(ws,{t:'room',code:r.code,me:s});all(r,{t:'roster',ps:roster(r),host:r.host});return}
  const r=ws.r;if(!r)return;
  if(m.t==='ship'){if(r.phase!=='play'&&SHIPS.includes(m.id)){ws.ship=m.id;all(r,{t:'roster',ps:roster(r),host:r.host})}return}
  if(m.t==='start'){
   if(ws.slot!==r.host||r.phase==='play'||present(r).length<2)return;
   [r.fw,r.fh]=FIELD[present(r).length];
   r.phase='play';r.turn=0;r.sc={};r.st={};r.base={};r.traps=[];r.tid=0;r.items=[];r.iid=0;
   all(r,{t:'start',fw:r.fw,fh:r.fh,N:N_TURNS});startTurn(r);return}
  if(m.t==='sel'){if(r.ph==='pick'&&r.deal[ws.slot]&&m.i>=0&&m.i<r.deal[ws.slot].length){r.sel[ws.slot]=m.i|0;
    all(r,{t:'selst',s:Object.fromEntries(present(r).map(i=>[i,r.sel[i]!=null]))})}return}
  if(m.t==='cur'){if(r.ph==='place'){r.cur[ws.slot]={x:+m.x||0,y:+m.y||0,a:+m.a||0};all(r,{...m,from:ws.slot},ws)}return}
  if(m.t==='put'){if(r.ph==='place'){doPut(r,ws.slot,+m.x||0,+m.y||0,+m.a||0);if(allReady(r))endPlace(r)}return}
  if(m.t==='ipk'){if(r.ph!=='fight')return;const k=r.items.findIndex(i=>i.id===m.id);if(k<0)return;
   const it=r.items[k],n=Date.now();if(n<it.at-200||n>it.exp+500)return;
   r.items.splice(k,1);all(r,{t:'ipg',id:it.id,by:ws.slot,type:it.type});return}
  if(RELAY.has(m.t)){
   if(m.t==='st'){r.sc[ws.slot]=m.sc;r.st[ws.slot]={sc:m.sc,k:m.k,dth:m.dth,ln:m.ln,sg:m.sg,bn:m.bn,it:m.it}}
   all(r,{...m,from:ws.slot},ws)}});
 ws.on('close',()=>{const r=ws.r;if(!r)return;r.ps[ws.slot]=null;
  if(!present(r).length){clearInterval(r.iv);clearTimeout(r.to);clearTimeout(r.ito);rooms.delete(r.code);return}
  if(r.host===ws.slot)r.host=r.ps.findIndex(Boolean);
  all(r,{t:'roster',ps:roster(r),host:r.host});
  if(r.phase==='play'&&present(r).length<2)return finish(r);
  if(r.ph==='place'&&allReady(r))endPlace(r)})});
srv.listen(process.env.PORT||3000);

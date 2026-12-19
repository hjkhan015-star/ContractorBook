(function(){
var L=localStorage,J=JSON,$=function(s){return document.querySelector(s)};
var H={Works:['id','name','department','agreementNo','agreementValue','workOrderDate','completionDate','status','deleted'],
Parties:['id','name','type','phone','address','gst','deleted'],Accounts:['id','name','type','opening','deleted'],
Transactions:['id','date','workId','type','category','partyId','accountId','amount','mode','ref','note','deleted'],
Bills:['id','workId','billNo','date','gross','sd','tds','gst','cess','other','net','status','paidDate','accountId','deleted']};
var cfg=J.parse(L.cfg||'{}'),Q=J.parse(L.q||'[]'),D={};try{D=J.parse(L.data)||{}}catch(e){}
Object.keys(H).forEach(function(k){D[k]=D[k]||[]});
var st={p:cfg.url?'home':'conn',h:[],wk:L.wk||'',busy:0,kind:'',edit:null,draft:null,bk:null,ef:null};
var uid=function(){return Date.now().toString(36)+Math.random().toString(36).slice(2,5)};
var today=function(){return new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10)};
var inr=function(n){n=Math.round((+n||0)*100)/100;return (n<0?'-':'')+'\u20B9'+Math.abs(n).toLocaleString('en-IN')};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var act=function(n){return D[n].filter(function(r){return r.deleted!=1})};
var nm=function(s,id){var r=D[s].filter(function(x){return x.id===id})[0];return r?r.name:''};
var sum=function(a,k){return a.reduce(function(x,r){return x+(+r[k]||0)},0)};
var TX=function(f){return act('Transactions').filter(f)};
var TL={'Expense':'Paid','Credit purchase':'Bought on credit','Payment':'Dues paid','Advance given':'Advance given','Income':'Money received','Deposit locked':'Deposit locked','Deposit refunded':'Deposit refunded'};
var K={pay:{t:'Paid to someone',d:'Cash, UPI or cheque paid for material, labour etc.',type:'Expense',party:1,acct:1,cat:1,i:'\u2796'},
cr:{t:'Bought on credit',d:'Took material or work now, will pay later',type:'Credit purchase',party:1,cat:1},
due:{t:'Paid old dues',d:'Paying an earlier credit balance',type:'Payment',party:1,acct:1},
adv:{t:'Advance given',d:'Money given before material or work',type:'Advance given',party:1,acct:1},
inc:{t:'Money received',d:'Received from client or department',type:'Income',acct:1,party:0},
bill:{t:'Running bill',d:'Bill sent to the department, with deductions'},
dep:{t:'Deposit (EMD / SD / BG)',d:'Money locked with, or refunded by, the department',acct:1}};
var kOf=function(r,s){if(s==='Bills')return 'bill';for(var k in K)if(K[k].type===r.type)return k;return 'dep'};
function persist(){L.data=J.stringify(D);L.q=J.stringify(Q)}
function toast(m){var t=$('#toast');t.textContent=m;t.className='on';setTimeout(function(){t.className=''},2200)}
function status(m){$('#st').textContent=m||(!cfg.url?'Not connected':Q.length?Q.length+' waiting to sync':'\u2714 Synced')}
function call(a,x){return fetch(cfg.url,{method:'POST',body:J.stringify(Object.assign({key:cfg.key,action:a},x||{}))}).then(function(r){return r.json()}).then(function(d){if(d.error)throw d.error;return d})}
function sync(){if(!cfg.url||st.busy||!navigator.onLine){status();return}st.busy=1;var n=Q.length;status('Syncing...');
call('sync',{ops:Q.slice(0,n)}).then(function(d){Q.splice(0,n);if(!Q.length)D=d.data;persist();st.busy=0;status();if(!$('form'))render()}).catch(function(){st.busy=0;status('Offline - saved on phone')})}
function save(s,r){var a=D[s],i=a.findIndex(function(x){return x.id===r.id});if(i<0)a.push(r);else a[i]=r;Q.push({sheet:s,row:r});persist();sync()}
function go(p,x){st.h.push(st.p);st.p=p;st.x=x;window.scrollTo(0,0);render()}
function tot(id){var f=function(r){return !id||r.workId===id},b=act('Bills').filter(f),t=TX(f),ty=function(a){return t.filter(function(r){return a.indexOf(r.type)>-1})};
var paid=b.filter(function(r){return r.status==='Paid'}),rec=sum(paid,'net')+sum(ty(['Income']),'amount'),sp=sum(ty(['Expense','Credit purchase']),'amount');
return{billed:sum(b,'gross'),rec:rec,pend:sum(b,'net')-sum(paid,'net'),spent:sp,profit:rec-sp,dep:sum(ty(['Deposit locked']),'amount')-sum(ty(['Deposit refunded']),'amount')}}
function pb(id){var t=TX(function(r){return r.partyId===id}),s=function(x){return sum(t.filter(function(r){return r.type===x}),'amount')};
var o={paid:s('Expense'),cr:s('Credit purchase'),due:s('Payment'),adv:s('Advance given')};o.bal=o.cr-o.due-o.adv;return o}
function pbt(b){return b>0?'<span class="ng">You owe '+inr(b)+'</span>':b<0?'<span class="bl">Advance with party '+inr(-b)+'</span>':'<span class="sb">Settled</span>'}
function ab(a){var o=+a.opening||0,t=TX(function(r){return r.accountId===a.id}),i=function(x){return sum(t.filter(function(r){return x.indexOf(r.type)>-1}),'amount')};
var bills=sum(act('Bills').filter(function(r){return r.accountId===a.id&&r.status==='Paid'}),'net');
return o+i(['Income','Deposit refunded'])+bills-i(['Expense','Payment','Advance given','Deposit locked'])}
function sel(n,o,v,ph,rq){return '<select name="'+n+'"'+(rq?' required':'')+'>'+(ph?'<option value="">'+ph+'</option>':'')+o.map(function(x){var a=Array.isArray(x)?x:[x,x];return '<option value="'+esc(a[0])+'"'+(String(a[0])===String(v||'')?' selected':'')+'>'+esc(a[1])+'</option>'}).join('')+'</select>'}
function fl(l,n,t,v,x){return '<label>'+l+'</label><input name="'+n+'" type="'+(t||'text')+'" value="'+esc(v)+'" '+(x||'')+'>'}
var WO=function(){return act('Works').map(function(w){return [w.id,w.name]})},PO=function(){return act('Parties').map(function(p){return [p.id,p.name]})},AO=function(){return act('Accounts').map(function(a){return [a.id,a.name]})};
var MD=['UPI','Cash','Cheque','Bank transfer'],CT=['Material','Labour','Equipment','Transport','Fuel','Food','Misc'];
function grid(t){return '<div class="g"><div><span>Billed</span>'+inr(t.billed)+'</div><div><span>Received</span>'+inr(t.rec)+'</div><div><span>Pending from dept.</span>'+inr(t.pend)+'</div><div><span>Spent</span>'+inr(t.spent)+'</div><div><span>Deposits locked</span>'+inr(t.dep)+'</div><div><span>Profit / Loss</span><b class="'+(t.profit<0?'ng':'ps')+'">'+inr(t.profit)+'</b></div></div>'}
function row(r,s){var b=s==='Bills',pos=b||r.type==='Income'||r.type==='Deposit refunded',neu=r.type==='Credit purchase';
var ti=b?'Bill '+esc(r.billNo)+' \u00B7 '+esc(r.status):esc(TL[r.type])+(r.partyId?' \u00B7 '+esc(nm('Parties',r.partyId)):'');
var sb=esc(r.date)+' \u00B7 '+esc(nm('Works',r.workId))+(r.accountId?' \u00B7 '+esc(nm('Accounts',r.accountId)):'')+(r.mode?' \u00B7 '+esc(r.mode):'');
return '<div class="rw" data-edit="'+s+':'+r.id+'"><div><b>'+ti+'</b><div class="sb">'+sb+'</div></div><div class="am"><b class="'+(pos?'ps':neu?'nu':'ng')+'">'+inr(b?r.net:r.amount)+'</b></div></div>'}
function all(f){return act('Transactions').filter(f).map(function(r){return{s:'Transactions',r:r}}).concat(act('Bills').filter(f).map(function(r){return{s:'Bills',r:r}})).sort(function(a,b){return a.r.date<b.r.date?1:-1})}
function vHome(){var t=tot(''),ps=act('Parties').map(function(p){return pb(p.id).bal}),owe=sum(ps.filter(function(x){return x>0}).map(function(x){return{a:x}}),'a'),adv=-sum(ps.filter(function(x){return x<0}).map(function(x){return{a:x}}),'a');
var rec=all(function(){return 1}).slice(0,5);
return (!act('Works').length?'<div class="hint">Welcome! Start with <b>More \u2192 Works</b> to add your first work, then <b>Accounts</b> and <b>Parties</b>.</div>':'')+
'<div class="m2"><div class="mc"><span>Total received</span><b>'+inr(t.rec)+'</b></div><div class="mc"><span>Pending from departments</span><b>'+inr(t.pend)+'</b></div><div class="mc"><span>Total spent</span><b>'+inr(t.spent)+'</b></div><div class="mc"><span>Profit / Loss</span><b class="'+(t.profit<0?'ng':'ps')+'">'+inr(t.profit)+'</b></div></div>'+
'<div class="card"><h4>Parties</h4><div class="rw"><span>You owe suppliers</span><b class="ng">'+inr(owe)+'</b></div><div class="rw"><span>Advances given, not yet adjusted</span><b class="bl">'+inr(adv)+'</b></div><div class="rw"><span>Deposits locked with departments</span><b>'+inr(t.dep)+'</b></div></div>'+
'<div class="card"><h4>Cash and bank</h4>'+(act('Accounts').map(function(a){return '<div class="rw"><span>'+esc(a.name)+'</span><b>'+inr(ab(a))+'</b></div>'}).join('')||'<div class="sb">Add accounts in More \u2192 Accounts.</div>')+'</div>'+
'<h3>My works</h3>'+act('Works').map(function(x){return '<div class="card" data-wk="'+x.id+'"><h4>'+esc(x.name)+'</h4><div class="sb">'+esc(x.department)+' \u00B7 '+esc(x.agreementNo)+' \u00B7 '+esc(x.status)+'</div>'+grid(tot(x.id))+'</div>'}).join('')+
(rec.length?'<h3>Recent entries</h3><div class="card">'+rec.map(function(x){return row(x.r,x.s)}).join('')+'</div>':'')}
function vParties(){var p=act('Parties');return '<input id="q" placeholder="Search party or shop" class="srch"><button class="btn" data-ef="Parties:">+ Add new party</button><div class="card" style="margin-top:10px">'+(p.map(function(x){return '<div class="rw pr" data-go="party:'+x.id+'" data-n="'+esc(x.name.toLowerCase())+'"><div><b>'+esc(x.name)+'</b><div class="sb">'+esc(x.type)+'</div></div><div class="am">'+pbt(pb(x.id).bal)+'</div></div>'}).join('')||'<div class="sb">No parties yet. Add suppliers, hardware shops, labour contractors and more.</div>')+'</div>'}
function vParty(id){var p=D.Parties.filter(function(x){return x.id===id})[0];if(!p)return '';var b=pb(id),e=all(function(r){return r.partyId===id});
return '<div class="card"><h4>'+esc(p.name)+'</h4><div class="sb">'+esc(p.type)+(p.phone?' \u00B7 '+esc(p.phone):'')+'</div><div class="big">'+pbt(b.bal)+'</div><div class="g"><div><span>Paid directly</span>'+inr(b.paid)+'</div><div><span>Bought on credit</span>'+inr(b.cr)+'</div><div><span>Old dues paid</span>'+inr(b.due)+'</div><div><span>Advance given</span>'+inr(b.adv)+'</div></div></div>'+
'<button class="btn" data-newfor="'+id+'">+ Add entry for this party</button><div class="two"><button class="btn alt" data-ef="Parties:'+id+'">Edit party</button><button class="btn alt" data-x="pcsv:'+id+'">Download statement</button></div><h3>Statement</h3><div class="card">'+(e.map(function(x){return row(x.r,x.s)}).join('')||'<div class="sb">No entries yet.</div>')+'</div>'}
function vAdd(){if(!st.kind)return '<h3>What do you want to record?</h3>'+Object.keys(K).map(function(k){return '<div class="opt" data-k="'+k+'"><b>'+K[k].t+'</b><div class="sb">'+K[k].d+'</div></div>'}).join('');
var k=K[st.kind],v=st.draft||st.edit||{},w=v.workId||st.wk,h='<h3>'+k.t+'</h3><form id="f"><label>Work *</label>'+sel('workId',WO(),w,'Choose work',1)+fl('Date','date','date',v.date||today());
if(st.kind==='bill'){h+=fl('Bill no. *','billNo','text',v.billNo,'required placeholder="RA Bill 1"')+fl('Gross bill amount (\u20B9) *','gross','number',v.gross,'required inputmode="decimal"')+'<div class="hint">Deductions made by the department (0 if none)</div>'+['sd:Security deposit','tds:Income tax (TDS)','gst:GST TDS','cess:Labour cess','other:Other deductions'].map(function(x){x=x.split(':');return fl(x[1],x[0],'number',v[x[0]]||0,'inputmode="decimal"')}).join('')+'<label>Bill status</label>'+sel('status',['Submitted','Under check','Passed','Paid'],v.status)+fl('Date received (if Paid)','paidDate','date',v.paidDate)+'<label>Received in account (if Paid)</label>'+sel('accountId',AO(),v.accountId,'Choose account')}
else{if(k.party)h+='<label>Party *</label>'+sel('partyId',PO().concat([['__new','+ Add new party...']]),v.partyId,'Choose party',1);
h+=fl('Amount (\u20B9) *','amount','number',v.amount,'required inputmode="decimal"');
if(st.kind==='dep')h+='<label>Type</label>'+sel('type',[['Deposit locked','Money locked with department'],['Deposit refunded','Refund received']],v.type)+'<label>Deposit kind</label>'+sel('category',['EMD','Security deposit','Bank guarantee'],v.category);
if(k.cat)h+='<label>Category</label>'+sel('category',CT,v.category);
if(k.acct)h+='<label>'+(st.kind==='inc'?'Received in account *':'Paid from account *')+'</label>'+sel('accountId',AO(),v.accountId,'Choose account',1)+'<label>Payment mode</label>'+sel('mode',MD,v.mode)+fl('Cheque / reference no.','ref','text',v.ref);
h+=fl('Note','note','text',v.note)}
return h+'<button class="btn">'+(st.edit?'Save changes':'Save')+'</button>'+(st.edit?'<button type="button" class="btn dng" data-x="del">Delete this entry</button>':'')+'</form>'}
function vLedger(){var f=function(r){return !st.wk||r.workId===st.wk},e=all(f);return '<label style="margin-top:0">Show work</label>'+sel('lw',WO(),st.wk,'All works')+'<div class="card" style="margin-top:10px">'+(e.map(function(x){return row(x.r,x.s)}).join('')||'<div class="sb">Nothing here yet.</div>')+'</div><div class="sb">Tap an entry to edit or delete it.</div>'}
var FD={Works:[['name','Work name *','text','required'],['department','Department','text'],['agreementNo','Agreement no.','text'],['agreementValue','Agreement value (\u20B9)','number','inputmode="decimal"'],['workOrderDate','Work order date','date'],['completionDate','Completion date','date'],['status','Status',['Running','Tendered','Completed','Defect liability','Closed']]],
Parties:[['name','Party / shop name *','text','required placeholder="M/s G Hardware"'],['type','Type',['Supplier / Hardware','Labour contractor','Subcontractor','Department officer','Other']],['phone','Phone','tel'],['address','Address','text'],['gst','GST no. (optional)','text']],
Accounts:[['name','Account name *','text','required placeholder="UBI Account"'],['type','Type',['Bank','Cash']],['opening','Opening balance (\u20B9)','number','inputmode="decimal"']]};
function vEf(){var s=st.x.split(':')[0],id=st.x.split(':')[1],r=id?D[s].filter(function(x){return x.id===id})[0]:{};
return '<h3>'+(id?'Edit':'Add')+' '+s.replace(/s$/,'').toLowerCase()+'</h3><form id="e" data-s="'+s+'" data-id="'+(id||'')+'">'+FD[s].map(function(f){return Array.isArray(f[2])?'<label>'+f[1]+'</label>'+sel(f[0],f[2],r[f[0]]):fl(f[1],f[0],f[2],r[f[0]],f[3])}).join('')+'<button class="btn">Save</button>'+(id?'<button type="button" class="btn dng" data-x="delr:'+s+':'+id+'">Delete</button>':'')+'</form>'}
function vList(s,t){var a=act(s);return '<button class="btn" data-ef="'+s+':">+ Add '+t+'</button><div class="card" style="margin-top:10px">'+(a.map(function(x){return '<div class="rw" data-ef="'+s+':'+x.id+'"><div><b>'+esc(x.name)+'</b><div class="sb">'+esc(s==='Works'?x.department+' \u00B7 '+x.status:x.type)+'</div></div><div class="am"><b>'+(s==='Accounts'?inr(ab(x)):'')+'</b></div></div>'}).join('')||'<div class="sb">Nothing added yet.</div>')+'</div>'}
function vMore(){var m=[['works','Works','Agreements and projects'],['accounts','Accounts','Bank and cash accounts'],['export','Reports and downloads','Excel / CSV and PDF'],['backup','Backup and restore','Daily Google Drive backup'],['conn','Connection','Link with your Google Sheet'],['about','About and support','Developer contact and app version']];
return '<div class="card">'+m.map(function(x){return '<div class="rw pr" data-go="'+x[0]+'"><div><b>'+x[1]+'</b><div class="sb">'+x[2]+'</div></div><span class="sb">\u203A</span></div>'}).join('')+'</div><div class="sb" style="text-align:center">Contractor Book v2.0 \u00B7 Developed by Hassan J Khan</div>'}
function vAbout(){return '<div class="card" style="text-align:center"><img src="icons/icon-192.png" width="72" height="72" style="border-radius:16px" alt=""><h4 style="margin-top:8px;font-size:20px">Contractor Book</h4><div class="sb">Version 2.0</div></div><div class="card"><div class="sb">Developer and technical support</div><div class="big"><b>Hassan J Khan</b></div><div class="sb">Mobile: 9401853671</div><a class="btn" href="tel:+919401853671" style="text-align:center;text-decoration:none">Call for support</a><a class="btn alt" href="https://wa.me/919401853671" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">Message on WhatsApp</a></div>'}
function vExp(){return '<label style="margin-top:0">Choose work</label>'+sel('ew',WO(),st.wk,'All works')+'<button class="btn" data-x="led">\u2B07 All entries (Excel/CSV)</button><button class="btn" data-x="bil">\u2B07 Bills with deductions (Excel/CSV)</button><button class="btn" data-x="par">\u2B07 Party balances (Excel/CSV)</button><button class="btn alt" data-x="sum">Summary report (Print / Save as PDF)</button><div class="hint" style="margin-top:12px">For one party\'s statement, open Parties \u2192 the party \u2192 Download statement.</div><div id="rep"></div>'}
function vBk(){if(st.bk===null&&cfg.url){st.bk=0;call('backups').then(function(d){st.bk=d.list;render()}).catch(function(){st.bk=[];render()})}
return '<div class="hint">Your data is saved in your Google Sheet. Backups are extra copies in Google Drive (folder <b>Contractor Book Backups</b>), one per day, so you can go back to any date.</div><button class="btn" data-x="bnow">Backup now</button><button class="btn alt" data-x="auto">Turn on automatic daily backup</button><button class="btn alt" data-x="dl">Download backup file to phone</button><label>Restore from a backup file on this phone</label><input type="file" id="rf" accept=".json"><h3>Backups in Google Drive</h3><div class="card">'+((st.bk&&st.bk.length)?st.bk.map(function(b){return '<div class="rw"><div><b>'+esc(b.name.replace('.json',''))+'</b></div><button class="mini" data-x="rest:'+b.id+'">Restore</button></div>'}).join(''):'<div class="sb">'+(st.bk===0?'Loading...':'No backups found yet.')+'</div>')+'</div>'}
function vConn(){return '<div class="hint"><b>One-time setup:</b> paste the Web App URL and Access key from the Google Sheet setup guide.</div><form id="c">'+fl('Web App URL','url','url',cfg.url)+fl('Access key','key','text',cfg.key)+'<button class="btn">Save and connect</button></form><button class="btn alt" data-x="syn">Sync now</button>'}
var PG={home:['Dashboard',vHome],parties:['Parties',vParties],party:['Party statement',function(){return vParty(st.x)}],add:['Add entry',vAdd],ledger:['All entries',vLedger],more:['More',vMore],works:['Works',function(){return vList('Works','work')}],accounts:['Accounts',function(){return vList('Accounts','account')}],ef:['Details',vEf],export:['Reports',vExp],backup:['Backup and restore',vBk],conn:['Connection',vConn],about:['About and support',vAbout]};
var IC={home:'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10',parties:'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',ledger:'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z',more:'M3 12h18M3 6h18M3 18h18',add:'M12 5v14M5 12h14'};
var NV=[['home','Home'],['parties','Parties'],['add',''],['ledger','Entries'],['more','More']];
function render(){var p=PG[st.p],top=['home','parties','add','ledger','more'].indexOf(st.p)>-1;$('#ti').textContent=p[0];$('#bk').style.visibility=top?'hidden':'visible';
$('#nav').innerHTML=NV.map(function(n){return '<button data-n="'+n[0]+'" class="'+(n[0]===st.p?'on':'')+(n[0]==='add'?' fab':'')+'"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+IC[n[0]]+'"/></svg>'+n[1]+'</button>'}).join('');$('#v').innerHTML=p[1]();status()}
function csv(name,hd,rows){var o=[hd.join(',')].concat(rows.map(function(r){return r.map(function(c){return '"'+String(c==null?'':c).replace(/"/g,'""')+'"'}).join(',')}));var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+o.join('\n')],{type:'text/csv'}));a.download=name+'-'+today()+'.csv';a.click()}
function txr(x){var r=x.r,b=x.s==='Bills';return [r.date,nm('Works',r.workId),b?'Bill '+r.billNo+' ('+r.status+')':TL[r.type],nm('Parties',r.partyId),nm('Accounts',r.accountId),r.mode||'',b?r.net:r.amount,r.ref||'',r.note||'']}
var TH=['Date','Work','What','Party','Account','Mode','Amount','Ref','Note'];
function xact(x){var f=function(r){return !st.wk||r.workId===st.wk};
if(x==='led')csv('entries',TH,all(f).map(txr));else if(x==='bil')csv('bills',H.Bills,act('Bills').filter(f).map(function(r){return H.Bills.map(function(k){return r[k]})}));
else if(x==='par')csv('party-balances',['Party','Type','Paid directly','Bought on credit','Old dues paid','Advance given','Balance (+ you owe / - advance)'],act('Parties').map(function(p){var b=pb(p.id);return [p.name,p.type,b.paid,b.cr,b.due,b.adv,b.bal]}));
else if(x.indexOf('pcsv:')===0){var id=x.slice(5);csv('statement-'+nm('Parties',id),TH,all(function(r){return r.partyId===id}).map(txr))}
else if(x==='sum'){$('#rep').innerHTML='<h2>Summary report</h2><div class="sb">'+today()+'</div>'+act('Works').filter(function(w){return !st.wk||w.id===st.wk}).map(function(w){return '<div class="card"><h4>'+esc(w.name)+'</h4>'+grid(tot(w.id))+'</div>'}).join('');window.print()}
else if(x==='syn')sync();
else if(x==='del'){if(!confirm('Delete this entry?'))return;var e=st.edit,s=st.es;e.deleted=1;save(s,e);back();toast('Deleted')}
else if(x.indexOf('delr:')===0){var q=x.split(':'),r=D[q[1]].filter(function(z){return z.id===q[2]})[0];if(!confirm('Delete "'+r.name+'"? Old entries keep their records.'))return;r.deleted=1;save(q[1],r);back()}
else if(x==='bnow'){toast('Backing up...');call('backup').then(function(d){toast('Backup saved: '+d.ok);st.bk=null;render()}).catch(function(e){toast(String(e))})}
else if(x==='auto'){call('auto').then(function(){toast('Daily backup is ON (around 2 AM)')}).catch(function(e){toast(String(e))})}
else if(x==='dl'){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([J.stringify(D)],{type:'application/json'}));a.download='ContractorBook-backup-'+today()+'.json';a.click()}
else if(x.indexOf('rest:')===0)restore({fileId:x.slice(5)})}
function restore(p){if(!confirm('Restore this backup? Everything entered AFTER the backup date will be replaced. A safety copy of your current data is saved first.'))return;toast('Restoring...');
call('restore',p).then(function(d){D=d.data;Q=[];persist();st.bk=null;render();toast('Restored')}).catch(function(e){toast(String(e))})}
function back(){st.p=st.h.pop()||'home';st.kind='';st.edit=null;st.draft=null;render()}
document.addEventListener('click',function(e){var t=e.target.closest('[data-n],[data-go],[data-k],[data-wk],[data-edit],[data-ef],[data-x],[data-newfor],#bk');if(!t)return;var d=t.dataset;
if(t.id==='bk'){back();return}
if(d.n){st.h=[];st.p=d.n;st.kind='';st.edit=null;st.draft=null;window.scrollTo(0,0)}
else if(d.go){var q=d.go.split(':');go(q[0],q[1]);return}
else if(d.k){st.kind=d.k}
else if(d.wk){st.wk=d.wk;L.wk=st.wk;st.h=[];st.p='ledger'}
else if(d.edit){var q=d.edit.split(':'),r=D[q[0]].filter(function(x){return x.id===q[1]})[0];st.es=q[0];st.edit=r;st.kind=kOf(r,q[0]);st.draft=null;go('add')+0;return}
else if(d.ef){st.x=d.ef;go('ef',d.ef);st.x=d.ef;render();return}
else if(d.newfor){st.kind='pay';st.draft={partyId:d.newfor};st.edit=null;go('add');return}
else if(d.x){xact(d.x);return}
render()});
document.addEventListener('change',function(e){var n=e.target.name||e.target.id;
if(n==='lw'||n==='ew'){st.wk=e.target.value;L.wk=st.wk;if(n==='lw')render()}
else if(n==='partyId'&&e.target.value==='__new'){var f=e.target.form,dr=Object.fromEntries(new FormData(f)),nmx=prompt('Name of the party / shop (e.g. M/s G Hardware)');dr.partyId='';if(nmx&&nmx.trim()){var p={id:uid(),name:nmx.trim(),type:'Supplier / Hardware',deleted:0};save('Parties',p);dr.partyId=p.id}st.draft=dr;render()}
else if(n==='rf'){var fr=new FileReader();fr.onload=function(){try{restore({data:J.parse(fr.result)})}catch(x){toast('Not a valid backup file')}};fr.readAsText(e.target.files[0])}});
document.addEventListener('input',function(e){if(e.target.id==='q'){var v=e.target.value.toLowerCase();document.querySelectorAll('.pr').forEach(function(r){r.style.display=r.dataset.n.indexOf(v)>-1?'':'none'})}});
document.addEventListener('submit',function(e){e.preventDefault();var f=e.target,fd=Object.fromEntries(new FormData(f));
if(f.id==='c'){cfg={url:fd.url.trim(),key:fd.key.trim()};L.cfg=J.stringify(cfg);st.h=[];st.p='home';sync();render();return}
if(f.id==='e'){var s=f.dataset.s,r=Object.assign(f.dataset.id?D[s].filter(function(x){return x.id===f.dataset.id})[0]:{},fd);r.id=f.dataset.id||uid();r.deleted=0;save(s,r);toast('Saved');back();return}
var r=Object.assign({},st.edit||{},fd),k=K[st.kind];r.id=st.edit?st.edit.id:uid();r.deleted=0;st.wk=r.workId;L.wk=st.wk;
if(st.kind==='bill'){var n=function(x){return +r[x]||0};r.net=n('gross')-n('sd')-n('tds')-n('gst')-n('cess')-n('other');save('Bills',r);toast('Saved. Net after deductions: '+inr(r.net))}
else{if(k.type)r.type=k.type;save('Transactions',r);toast('Saved')}
st.h=[];st.p=r.partyId?'parties':'ledger';st.kind='';st.edit=null;st.draft=null;if(r.partyId){go('party',r.partyId);st.h=['parties']}else render()});
window.addEventListener('online',sync);if('serviceWorker'in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js');
render();sync()})();

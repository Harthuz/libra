/* ===== Libra — registro de leituras ===== */
(()=>{'use strict';const C=Core,{esc,I,arr}=C;const $=C.$;
const STATUSES=['Lendo','Lido','Inconcluso','Não Lido'];
const readArr=x=>{if(Array.isArray(x))return x;if(!x)return[];try{const v=JSON.parse(x);return Array.isArray(v)?v:[]}catch{return[String(x)]}};
const tidy=x=>String(x||'').replace(/<[^>]*>/g,'').trim();
function imageFrom(raw){for(const x of readArr(raw)){if(typeof x!=='string')continue;if(/^https?:/.test(x))return x;if(x.startsWith('file://')){try{const o=JSON.parse(decodeURIComponent(x.slice(7)));if(o.source&&/^https?:/.test(o.source))return o.source}catch{}}}return''}
function normal(x){return{id:x.id||x.url||C.uid('b'),title:tidy(x.title??x.Name),authors:readArr(x.authors??x['Autor(a)']).map(String),year:String(x.year??x['Ano de Leitura']??''),start:x.start??x['date:Início/Término:start']??'',end:x.end??x['date:Início/Término:end']??'',
  status:x.status??x.Status??'',types:readArr(x.types??x.Tipo),shelves:readArr(x.shelves??x.Estante),image:x.image??imageFrom(x.Image),posts:Array.isArray(x.posts)?x.posts:[],sessions:Array.isArray(x.sessions)?x.sessions.filter(z=>z&&z.at&&(z.min>0||z.mode==='mark')):[],added:x.added||''}}
const yearLabel=y=>{const s=String(y||'');return/^\d{8}$/.test(s)?s.slice(0,4)+'–'+s.slice(4):s};
const yearKey=y=>{const m=String(y||'').match(/\d{4}/g);return m?+m[m.length-1]:0};
const typeLabel=t=>t==='Digítal'?'Digital':t;
const cover=(b,cls)=>C.coverHTML(b.image,b.title,b.authors[0]||'','',cls);
const dot=s=>`<span class="dot" style="background:var(--${s==='Lido'?'ok':s==='Lendo'?'warn':s==='Inconcluso'?'bad':s==='Não Lido'?'info':'none'})"></span>`;
const days=b=>!b.start?null:b.status==='Lendo'?C.daysBetween(b.start.slice(0,10),C.todayISO()):b.status==='Lido'&&b.end?C.daysBetween(b.start.slice(0,10),b.end.slice(0,10)):null;

/* ---------- formulário ---------- */
const formHTML=`<div class="form">
 <div class="field w"><label for="f_title">Título</label><input id="f_title" autocomplete="off"></div>
 <div class="field w"><label for="f_auth">Autor(a) <span class="hint">— separe por vírgula</span></label><input id="f_auth" list="l_auth" autocomplete="off"><datalist id="l_auth"></datalist></div>
 <div class="field w"><span class="lb">Status</span><div class="toggles" id="f_status">${STATUSES.map(s=>`<label class="tg"><input type="radio" name="f_status" value="${s}"><span>${s}</span></label>`).join('')}</div></div>
 <div class="field"><label for="f_start">Início</label><input id="f_start" type="date"></div>
 <div class="field"><label for="f_end">Término</label><input id="f_end" type="date"></div>
 <div class="field"><label for="f_year">Ano de leitura</label><input id="f_year" inputmode="numeric" placeholder="2026"></div>
 <div class="field"><span class="lb">Formato</span><div class="toggles"><label class="tg"><input type="checkbox" name="f_types" value="Físico"><span>Físico</span></label><label class="tg"><input type="checkbox" name="f_types" value="Digítal"><span>Digital</span></label></div></div>
 <div class="field w"><label for="f_shelf">Estante <span class="hint">— separe por vírgula</span></label><input id="f_shelf" autocomplete="off"><div class="sugg" id="s_shelf"></div></div>
 <div class="field w"><label for="f_img">Capa (link)</label><div class="cover-row"><input id="f_img" type="url" inputmode="url" placeholder="https://…/capa.jpg"><img id="f_prev" class="prev hidden" alt=""></div></div>
</div>`;
function prev(){const u=C.safeUrl($('f_img').value.trim());$('f_prev').src=u;$('f_prev').classList.toggle('hidden',!u)}
function fill(b,api){b=b||{};$('f_title').value=b.title||'';$('f_auth').value=(b.authors||[]).join(', ');document.querySelectorAll('[name=f_status]').forEach(r=>r.checked=r.value===(b.status||'Lendo'));
  $('f_start').value=String(b.start||(b.id?'':C.todayISO())).slice(0,10);$('f_end').value=String(b.end||'').slice(0,10);$('f_year').value=yearLabel(b.year||(b.id?'':C.todayISO().slice(0,4)));
  document.querySelectorAll('[name=f_types]').forEach(c=>c.checked=!!b.types?.includes(c.value));$('f_shelf').value=(b.shelves||[]).join(', ');$('f_img').value=b.image||'';prev();
  $('l_auth').innerHTML=[...new Set(api.items.flatMap(x=>x.authors))].sort((a,c)=>a.localeCompare(c,'pt-BR')).map(a=>`<option value="${esc(a)}">`).join('');
  C.tagField($('f_shelf'),$('s_shelf'),()=>[...new Set(['Leituras',...api.items.flatMap(x=>x.shelves)])])()}
function read(old){const title=$('f_title').value.trim();if(!title){C.toast('Informe o título.');return null}
  const start=$('f_start').value,end=$('f_end').value;if(start&&end&&end<start){C.toast('O término não pode ser antes do início.');return null}
  const year=$('f_year').value.trim().replace(/^(\d{4})[–-](\d{4})$/,'$1$2');if(year&&!/^\d{4}(\d{4})?$/.test(year)){C.toast('Ano com 4 dígitos, ex.: 2026.');return null}
  return{...(old||{}),title,authors:arr($('f_auth').value),status:document.querySelector('[name=f_status]:checked')?.value||'',start,end,year,types:[...document.querySelectorAll('[name=f_types]:checked')].map(x=>x.value),shelves:arr($('f_shelf').value),image:$('f_img').value.trim()}}

/* ---------- telas ---------- */
const badge=b=>b.status==='Lendo'?'<span class="badge reading">Lendo</span>':b.status==='Lido'?`<span class="badge done">${I.check}</span>`:'';
function card(b){return`<article class="card" data-open="${esc(b.id)}"><div class="cwrap">${cover(b)}${badge(b)}</div><h4>${esc(b.title)}</h4><div class="by">${esc(b.authors.join(', ')||'—')}</div></article>`}
function row(b){return`<div class="li" data-open="${esc(b.id)}">${cover(b,'thumb')}<div style="min-width:0"><div class="tt">${esc(b.title)}</div><div class="sm">${esc(b.authors.join(', ')||'—')}</div></div><div class="r"><div class="st">${dot(b.status)}${esc(b.status||'—')}</div><div>${esc(yearLabel(b.year))}</div></div></div>`}
function homeHTML(items){const td=C.todayISO(),yr=td.slice(0,4);
  const reading=items.filter(b=>b.status==='Lendo').sort((a,c)=>String(c.start).localeCompare(String(a.start)));const cur=reading[0];
  const done=items.filter(b=>b.status==='Lido').sort((a,c)=>String(c.end||c.year).localeCompare(String(a.end||a.year)));
  const ds=dayStats(items),tdS=ds.get(td);let h;
  if(cur){const d=days(cur),t=totalMin(cur),run=Sess.running(),id=esc(cur.id);
    h=`<div class="kcur"><div data-open="${id}">${cover(cur)}</div><div style="min-width:0"><div class="lbl">Continuar lendo</div><h2 data-open="${id}">${esc(cur.title)}</h2><div class="by">${esc(cur.authors.join(', '))}</div>
      <div class="kmeta">${d!=null?`<span><b>${d}</b> ${d===1?'dia':'dias'} de leitura</span>`:'<span>sem data de início</span>'}${t?`<span><b>${fmtMin(t)}</b> registrados</span>`:''}</div>
      <div class="kbtns"><button class="btn primary" data-sess="${id}">${TIMER_ICON}${run?'Ver sessão':'Ler agora'}</button><button class="btn" data-log="${id}">${I.check}Marcar leitura</button></div></div></div>`}
  else if(done[0]){const b=done[0];h=`<div class="kcur"><div data-open="${esc(b.id)}">${cover(b)}</div><div style="min-width:0"><div class="lbl">Último lido</div><h2 data-open="${esc(b.id)}">${esc(b.title)}</h2><div class="by">${esc(b.authors.join(', '))}</div>
      <div class="kmeta">${b.end?`<span>terminado em <b>${esc(C.dateLabel(b.end))}</b></span>`:''}<span>nenhum livro em leitura</span></div><div class="kbtns"><button class="btn primary" data-go="lib">Escolher o próximo</button></div></div></div>`}
  else h=`<div class="kempty"><p>Sua biblioteca está vazia</p>Toque em + para adicionar um livro.</div>`;
  if(items.length)h+=`<button class="ktoday ${tdS?'on':''}" ${tdS?`data-cal-day="${td}"`:`data-log="${cur?esc(cur.id):''}"`}><span class="tk">${I.check}</span><span>${tdS?`Você leu hoje${tdS.min?` · <b>${fmtMin(tdS.min)}</b>`:''}`:'<b>Leu hoje?</b> Marque mesmo sem o timer'}<br><small>${tdS?'toque para ver ou adicionar':'com ou sem o tempo de leitura'}</small></span><span class="chev">${I.chev}</span></button>`;
  h+=weekHTML(items,ds);
  if(reading.length>1)h+=`<div class="sec"><div class="sec-h"><h3>Também lendo</h3></div><div class="hscroll">${reading.slice(1).map(b=>`<div class="mini" data-open="${esc(b.id)}">${cover(b)}<b>${esc(b.title)}</b><small>${days(b)!=null?days(b)+' dias':esc(b.authors[0]||'')}</small></div>`).join('')}</div></div>`;
  const span=done.map(days).filter(x=>x!=null&&x>=0),avg=span.length?Math.round(span.reduce((s,x)=>s+x,0)/span.length):null;
  const st=[[done.length,'lidos'],[done.filter(b=>String(b.year).endsWith(yr)||String(b.end).startsWith(yr)).length,'lidos em '+yr],[reading.length,'lendo'],[items.filter(b=>b.status==='Não Lido').length,'na fila'],[avg!=null?avg+'d':'—','média por livro'],[items.filter(b=>b.status==='Inconcluso').length,'inconclusos']];
  h+=`<div class="sec"><div class="sec-h"><h3>Estatísticas</h3></div><div class="statgrid">${st.map(([v,k])=>`<div class="statc"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div></div>`;
  const recent=done.filter(b=>b.end).slice(0,10);if(recent.length)h+=`<div class="sec"><div class="sec-h"><h3>Terminados recentemente</h3></div><div class="hscroll">${recent.map(b=>`<div class="mini" data-open="${esc(b.id)}">${cover(b)}<b>${esc(b.title)}</b><small>${C.dateLabel(b.end)}</small></div>`).join('')}</div></div>`;
  const ps=C.allPosts(items).slice(0,3);if(ps.length)h+=`<div class="sec"><div class="sec-h"><h3>Postagens recentes</h3></div>${ps.map(({p,it})=>`<div data-open="${esc(it.id)}" data-tab="posts">${C.postCard(p,it)}</div>`).join('')}</div>`;
  h+=`<button class="expand" data-go="lib"><span>Ver toda a biblioteca<small>${items.length} ${items.length===1?'livro':'livros'}</small></span>${I.chev}</button>`;return h}
function heroHTML(b){const u=C.safeUrl(b.image),d=days(b);
  return`<div class="dhero">${u?`<div class="bgimg" style="background-image:url('${esc(u)}')"></div>`:''}<div class="dtop">${cover(b)}<div style="min-width:0"><h1>${esc(b.title)}</h1><div class="sub">${esc(b.authors.join(', ')||'Autor não informado')}</div>
   <div class="st" style="margin-top:10px;font-size:12px">${dot(b.status)}${esc(b.status||'Sem status')}${b.year?' · '+esc(yearLabel(b.year)):''}</div>
   ${d!=null&&(b.status==='Lendo'||b.status==='Lido'&&b.end)?`<div class="sub" style="margin-top:6px">${b.status==='Lendo'?`há <b style="color:var(--text)">${d}</b> dias lendo`:`lido em ${d} ${d===1?'dia':'dias'}`}</div>`:''}</div></div></div>`}
function fichaHTML(b){return fichaBase(b)+sessionsHTML(b)}
function fichaBase(b){const rows=[['Autor(a)',b.authors.join(', ')],['Ano de leitura',yearLabel(b.year)],['Início',b.start&&C.longDate(b.start.slice(0,10))],['Término',b.end&&C.longDate(b.end.slice(0,10))],['Formato',b.types.map(typeLabel).join(', ')],['Estante',b.shelves]].filter(([k,v])=>v&&v.length);
  return`<dl class="kv">${rows.map(([k,v])=>`<dt>${k}</dt><dd>${Array.isArray(v)?`<div class="taglist">${v.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:esc(v)}</dd>`).join('')}</dl>`}
function actions(b){const api=App.api,a=[];const td=C.todayISO();
  if(b.status==='Lendo')a.push({label:'Terminei',icon:I.check,run(){b.status='Lido';b.end=td;b.year=td.slice(0,4);api.save();api.render();api.refreshDetail();C.toast('Parabéns! Leitura concluída.')}});
  if(b.status==='Não Lido'||b.status==='Inconcluso'||!b.status)a.push({label:'Comecei a ler',icon:I.play,primary:true,run(){b.status='Lendo';b.start=td;b.end='';b.year=td.slice(0,4);api.save();api.render();api.refreshDetail();C.toast('Boa leitura!')}});
  a.push({label:'Ler agora',icon:TIMER_ICON,primary:b.status==='Lendo',run(){Sess.open(b.id)}});
  a.push({label:'Marcar leitura',icon:I.check,run(){Sess.log({bookId:b.id})}});
  a.push({label:'Postar',icon:I.edit,run(){C.composer(b,null,()=>{api.save();api.openDetail(b.id,'posts');api.render()})}});
  a.push({label:'Editar',run(){api.openForm(b)}});return a}

/* ---------- CSV ---------- */
function toCSV(items){return[['Título','Autor(a)','Ano de Leitura','Status','Tipo','Estante','Início','Término','Dias de leitura','Tempo de leitura (min)','Sessões','Capa','Postagens'],...items.map(b=>[b.title,b.authors,yearLabel(b.year),b.status,b.types.map(typeLabel),b.shelves,C.notionDate(b.start),C.notionDate(b.end),days(b)??'',totalMin(b)||'',b.sessions.slice().sort((x,y)=>x.at.localeCompare(y.at)).map(z=>`${z.at.replace('T',' ')} · ${z.min?z.min+' min':'lido'}`).join('\n'),b.image,
  (b.posts||[]).slice().sort((x,y)=>String(x.at).localeCompare(String(y.at))).map(p=>`[${p.at.replace('T',' ')}] ${p.text||''}`).join('\n')])]}
function fromCSV(rows){if(rows.length<2)throw Error('CSV vazio');const h=rows[0].map(x=>x.trim().toLowerCase());const col=(...n)=>{for(const x of n){const i=h.indexOf(x.toLowerCase());if(i>=0)return i}return-1};
  const K={title:col('Título','Name','Nome'),auth:col('Autor(a)','Autor','Autores'),year:col('Ano de Leitura','Ano'),status:col('Status'),type:col('Tipo','Formato'),shelf:col('Estante'),range:col('Início/Término'),start:col('Início'),end:col('Término'),img:col('Capa','Image'),posts:col('Postagens'),sess:col('Sessões')};
  if(K.title<0)throw Error('coluna “Título” não encontrada');
  return rows.slice(1).map(r=>{const g=k=>K[k]>=0?String(r[K[k]]??'').trim():'';if(!g('title'))return null;const rg=g('range').split(/→|->/);
    const posts=g('posts')?g('posts').split('\n').map(l=>{const m=l.match(/^\[(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2})\]\s?(.*)$/);return m?{id:C.uid('p'),at:m[1].replace(' ','T'),text:m[2],media:[]}:null}).filter(Boolean):[];
    const st=g('status');return{title:g('title'),authors:arr(g('auth')),year:g('year').replace(/^(\d{4})[–-](\d{4})$/,'$1$2'),status:STATUSES.find(s=>s.toLowerCase()===st.toLowerCase())||st,types:arr(g('type')).map(t=>t==='Digital'?'Digítal':t),shelves:arr(g('shelf')),
      start:C.parseDate(g('start')||rg[0]),end:C.parseDate(g('end')||rg[1]||''),image:g('img'),posts,
      sessions:g('sess')?g('sess').split('\n').map(l=>{const m=l.match(/^(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2})\s*·\s*(?:(\d+)\s*min|lido)/);return m?{id:C.uid('s'),at:m[1].replace(' ','T'),min:m[2]?+m[2]:0,mode:m[2]?'manual':'mark'}:null}).filter(Boolean):[]}}).filter(Boolean)}
function legacy(o){if(o&&Array.isArray(o.books))return o.books;return null}
const mkey=b=>C.norm(b.title)+'|'+C.norm(b.authors[0]||'');

/* capas (Google Books) */
const fill_covers={label:'Buscar capas online',hint:'Google Books, só para livros sem capa',none:'Todos os livros já têm capa.',need:b=>!b.image,confirm:n=>`Procurar capas para ${n} livros no Google Books? Só os links são salvos.`,
  async run(b){const title=b.title.trim(),author=(b.authors[0]||'').trim(),exp=C.norm(title);
    for(const q of[`intitle:${title}${author?' inauthor:'+author:''}`,title+' '+author]){try{const d=await C.getJSON('https://www.googleapis.com/books/v1/volumes?'+new URLSearchParams({q,maxResults:'8',printType:'books'}));
      const score=x=>{const t=C.norm(x.volumeInfo.title),au=(x.volumeInfo.authors||[]).map(C.norm);return(t===exp?10:t.includes(exp)||exp.includes(t)?5:0)+(author&&au.some(v=>v.includes(C.norm(author))||C.norm(author).includes(v))?4:0)};
      const m=(d.items||[]).filter(i=>i.volumeInfo?.imageLinks).sort((a,c)=>score(c)-score(a)).find(x=>{const t=C.norm(x.volumeInfo.title);return t===exp||t.includes(exp)||exp.includes(t)});
      if(m){const l=m.volumeInfo.imageLinks;b.image=(l.extraLarge||l.large||l.medium||l.small||l.thumbnail||l.smallThumbnail||'').replace(/^http:/,'https:').replace(/zoom=1/,'zoom=2');return!!b.image}}catch{}}return false}};


/* ===== sessões de leitura: cronômetro, timer e sequência ===== */
const TIMER_ICON='<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6M12 2v3"/></svg>';
const totalMin=b=>(b.sessions||[]).reduce((s,z)=>s+(+z.min||0),0);
const fmtMin=m=>m<60?m+' min':Math.floor(m/60)+'h'+(m%60?C.pad(m%60):'');
const fmtClock=ms=>{const t=Math.max(0,Math.round(ms/1000)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return(h?h+':'+C.pad(m):m)+':'+C.pad(s)};
const isoDay=d=>`${d.getFullYear()}-${C.pad(d.getMonth()+1)}-${C.pad(d.getDate())}`;
const modeLabel=z=>z.mode==='timer'?'timer':z.mode==='stop'?'cronômetro':z.mode==='mark'?'marcado sem tempo':'manual';
/* dia -> {min, n (registros), books: Map(id -> min)}; um dia com registro conta como dia lido, mesmo sem tempo */
function dayStats(items){const m=new Map();for(const b of items)for(const z of b.sessions||[]){const k=z.at.slice(0,10);let d=m.get(k);if(!d)m.set(k,d={min:0,n:0,books:new Map()});const mn=+z.min||0;d.min+=mn;d.n++;d.books.set(b.id,(d.books.get(b.id)||0)+mn)}return m}
function streaks(ds){const days=[...ds.keys()].sort();let best=0,run=0,prev=null;
  for(const d of days){run=prev&&C.daysBetween(prev,d)===1?run+1:1;best=Math.max(best,run);prev=d}
  const td=C.todayISO();let cur=0;let d=new Date(td+'T12:00');if(!ds.has(td))d.setDate(d.getDate()-1);
  while(ds.has(isoDay(d))){cur++;d.setDate(d.getDate()-1)}return{cur,best,readToday:ds.has(td)}}
function weekHTML(items,ds=dayStats(items)){const td=C.todayISO(),now=new Date(td+'T12:00');const mon=new Date(now);mon.setDate(now.getDate()-((now.getDay()+6)%7));
  const days=[...Array(7)].map((_,i)=>{const d=new Date(mon);d.setDate(mon.getDate()+i);const k=isoDay(d);return{k,min:ds.get(k)?.min||0,read:ds.has(k),lbl:['seg','ter','qua','qui','sex','sáb','dom'][i],future:k>td,today:k===td}});
  const max=Math.max(30,...days.map(d=>d.min)),wk=days.reduce((s,d)=>s+d.min,0),read=days.filter(d=>d.read).length,st=streaks(ds);
  const sessWk=items.reduce((s,b)=>s+(b.sessions||[]).filter(z=>z.at.slice(0,10)>=days[0].k&&z.at.slice(0,10)<=days[6].k).length,0);
  const total=items.reduce((s,b)=>s+totalMin(b),0);
  return`<div class="sec"><div class="sec-h"><h3>Leitura da semana</h3><span>${st.cur?`<span class="pill hot">${st.cur} ${st.cur===1?'dia seguido':'dias seguidos'}</span> `:''}<button class="linkbtn" data-go="cal">Calendário ›</button></span></div>
   <div class="week">${days.map(d=>`<div class="wd ${d.today?'today':''} ${d.future?'future':''}" ${d.future?'':`data-cal-day="${d.k}"`} style="cursor:${d.future?'default':'pointer'}"><div class="wbar"><i style="height:${d.min?Math.max(8,Math.round(d.min/max*100)):d.read?6:0}%"></i></div><span class="wdot ${d.read?'on':''}"></span><small>${d.lbl}</small><b>${d.min?fmtMin(d.min):d.read?'✓':''}</b></div>`).join('')}</div>
   <div class="statgrid" style="margin-top:10px">${[[st.cur+(st.cur===1?' dia':' dias'),st.readToday||!st.cur?'sequência atual':'sequência (leia hoje!)'],[st.best+(st.best===1?' dia':' dias'),'maior sequência'],[read+'/7','dias lidos na semana'],
     [fmtMin(wk),'na semana'],[sessWk,'registros na semana'],[fmtMin(total),'tempo total registrado']].map(([v,k])=>`<div class="statc"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div></div>`}
function sessionsHTML(b){const ss=[...(b.sessions||[])].sort((x,y)=>y.at.localeCompare(x.at));const t=totalMin(b),timed=ss.filter(z=>z.min>0).length,nd=new Set(ss.map(z=>z.at.slice(0,10))).size;
  return`<div class="sec"><div class="sec-h"><h3>Tempo de leitura</h3><button class="linkbtn" data-log="${esc(b.id)}">+ registrar leitura</button></div>
   <div class="statgrid" style="grid-template-columns:repeat(3,1fr)"><div class="statc"><b>${t?fmtMin(t):'0 min'}</b><span>tempo total</span></div><div class="statc"><b>${nd}</b><span>${nd===1?'dia com leitura':'dias com leitura'}</span></div><div class="statc"><b>${timed?fmtMin(Math.round(t/timed)):'—'}</b><span>média por sessão</span></div></div>
   ${ss.length?`<div class="rowlist" style="margin-top:10px">${ss.slice(0,50).map(z=>`<div class="rowi" style="grid-template-columns:1fr auto auto;cursor:default"><div class="what"><b>${esc(z.mode==='mark'||z.allDay?C.longDate(z.at.slice(0,10)):C.longDate(z.at))}</b><small>${modeLabel(z)}</small></div><span class="pill">${z.min?fmtMin(z.min):'lido'}</span><button class="iconbtn" style="width:34px;height:34px" data-sess-del="${esc(z.id)}" aria-label="Excluir registro">${I.trash}</button></div>`).join('')}</div>`:'<p class="hint" style="margin-top:10px">Nada registrado ainda. Use “Ler agora” para cronometrar ou “Marcar leitura” para registrar o dia, com ou sem o tempo.</p>'}</div>`}

const Sess=(()=>{const KEY='libra_session';let S=null,iv=null,sh=null,wake=null,alarmed=false;
  try{S=JSON.parse(C.ls.get(KEY,'null'))}catch{S=null}
  const persist=()=>S?C.ls.set(KEY,JSON.stringify(S)):C.ls.del(KEY);
  const elapsed=()=>S?S.acc+(S.running?Date.now()-S.startedAt:0):0;
  const running=()=>!!S&&(S.running||S.acc>0);
  const book=()=>S&&App.api.byId(S.bookId);
  async function lock(on){try{if(on&&navigator.wakeLock&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>wake=null)}if(!on&&wake){await wake.release();wake=null}}catch{}}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S?.running)lock(true)});
  function beep(){try{navigator.vibrate&&navigator.vibrate([400,200,400,200,800]);const a=new(window.AudioContext||window.webkitAudioContext)();[0,.35,.7].forEach(t=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,a.currentTime+t);g.gain.exponentialRampToValueAtTime(.3,a.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t+.28);o.connect(g).connect(a.destination);o.start(a.currentTime+t);o.stop(a.currentTime+t+.3)})}catch{}}
  function tick(){if(!S){bar();return}const e=elapsed();
    if(S.mode==='timer'&&S.running&&e>=S.target){S.acc=S.target;S.running=false;persist();lock(false);if(!alarmed){alarmed=true;beep();C.toast('Tempo concluído! Salve a sessão.')}}
    draw();bar()}
  function ensureTick(){if(!iv)iv=setInterval(tick,250)}
  function bar(){let el=C.$('sessbar');if(!running()){el&&el.remove();return}const b=book();if(!el){el=document.createElement('button');el.id='sessbar';el.className='sessbar';el.onclick=()=>open();document.body.appendChild(el)}
    const e=elapsed(),txt=S.mode==='timer'?fmtClock(S.target-e):fmtClock(e);el.innerHTML=`${TIMER_ICON}<span class="t">${esc(b?b.title:'Leitura')}</span><b>${txt}</b><span class="s">${S.running?'lendo':S.mode==='timer'&&e>=S.target?'concluído':'pausado'}</span>`;el.classList.toggle('paused',!S.running)}
  function draw(){if(!sh)return;const q=x=>sh.el.querySelector(x);const e=elapsed(),started=running();const mode=S?S.mode:q('[name=smode]:checked')?.value||'stop';
    const tgt=S?S.target:(+q('#sMin').value||25)*60000;const show=mode==='timer'?tgt-e:e,frac=mode==='timer'?Math.min(1,e/tgt):(e%3600000)/3600000;
    q('#sClock').textContent=fmtClock(show);q('#sRing').style.strokeDashoffset=String(565.5*(1-frac));q('#sSub').textContent=mode==='timer'?(started?'restante de '+fmtMin(Math.round(tgt/60000)):'timer de '+fmtMin(Math.round(tgt/60000))):(started?'tempo de leitura':'cronômetro');
    q('#sSetup').classList.toggle('hidden',started);q('#sPresets').classList.toggle('hidden',mode!=='timer'||started);
    q('#sStart').classList.toggle('hidden',!!S?.running);q('#sStart').innerHTML=(started?I.play+'Continuar':I.play+'Iniciar');q('#sPause').classList.toggle('hidden',!S?.running);
    q('#sSave').classList.toggle('hidden',!started);q('#sDrop').classList.toggle('hidden',!started);q('#sBook').disabled=started}
  function open(bookId){const items=App.api.items;const opts=[...items].sort((a,b)=>(b.status==='Lendo')-(a.status==='Lendo')||a.title.localeCompare(b.title,'pt-BR'));
    const sel=S?S.bookId:bookId||opts.find(b=>b.status==='Lendo')?.id||opts[0]?.id;
    sh=C.sheet(`<h3>Sessão de leitura</h3>
      <div class="field"><label for="sBook">Livro</label><select id="sBook">${opts.map(b=>`<option value="${esc(b.id)}" ${b.id===sel?'selected':''}>${esc(b.title)}${b.status==='Lendo'?' · lendo':''}</option>`).join('')}</select></div>
      <div id="sSetup" style="margin-top:12px"><div class="toggles"><label class="tg"><input type="radio" name="smode" value="stop" ${(S?.mode||'stop')==='stop'?'checked':''}><span>Cronômetro</span></label><label class="tg"><input type="radio" name="smode" value="timer" ${S?.mode==='timer'?'checked':''}><span>Timer</span></label></div></div>
      <div id="sPresets" class="sugg" style="margin-top:10px">${[10,15,20,25,30,45,60,90].map(m=>`<button type="button" data-m="${m}">${m} min</button>`).join('')}<input id="sMin" type="number" min="1" max="600" value="${C.ls.get('libra_timer_min','25')}" style="width:76px;height:30px;border-radius:999px;border:1px solid var(--line2);background:transparent;padding:0 10px;font-size:12px" aria-label="Minutos"></div>
      <div class="clock"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" class="trk"/><circle id="sRing" cx="100" cy="100" r="90" class="prg"/></svg><div><b id="sClock">0:00</b><small id="sSub"></small></div></div>
      <div class="sheet-actions" style="justify-content:center"><button class="btn ghost" id="sDrop">Descartar</button><button class="btn" id="sPause">${I.pause}Pausar</button><button class="btn primary" id="sStart"></button><button class="btn primary" id="sSave">${I.check}Salvar</button></div>
      <p class="hint" style="text-align:center;margin:12px 0 0">A tela fica acesa enquanto a sessão corre. O tempo continua contando mesmo se você sair do app.</p>`,{onClose:()=>{sh=null}});
    const q=x=>sh.el.querySelector(x);
    q('#sPresets').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;q('#sMin').value=b.dataset.m;C.ls.set('libra_timer_min',b.dataset.m);draw()};
    q('#sMin').oninput=()=>{C.ls.set('libra_timer_min',q('#sMin').value);draw()};
    sh.el.addEventListener('change',e=>{if(e.target.name==='smode')draw()});
    q('#sStart').onclick=()=>{if(!S){const mode=q('[name=smode]:checked').value,min=Math.max(1,Math.min(600,+q('#sMin').value||25));S={bookId:q('#sBook').value,mode,target:min*60000,acc:0,running:false,startedAt:0,began:C.nowLocal()};alarmed=false}
      if(S.mode==='timer'&&elapsed()>=S.target)return;S.running=true;S.startedAt=Date.now();persist();lock(true);ensureTick();tick()};
    q('#sPause').onclick=()=>{if(!S?.running)return;S.acc=elapsed();S.running=false;persist();lock(false);tick()};
    q('#sDrop').onclick=async()=>{if(!await C.ask('Descartar sessão','O tempo desta sessão não será salvo.','Descartar',true))return;S=null;persist();lock(false);tick();sh&&sh.close()};
    q('#sSave').onclick=()=>{const ms=elapsed();const min=Math.round(ms/60000);if(ms<30000){C.toast('Sessão muito curta (menos de 30 s).');return}
      const b=App.api.byId(S.bookId);if(!b){C.toast('Livro não encontrado.');return}
      b.sessions=b.sessions||[];b.sessions.push({id:C.uid('s'),at:S.began,min:Math.max(1,min),mode:S.mode});
      if(b.status!=='Lendo'&&b.status!=='Lido'){b.status='Lendo';if(!b.start)b.start=S.began.slice(0,10);if(!b.year)b.year=S.began.slice(0,4)}
      S=null;persist();lock(false);App.api.save();App.api.render();App.api.refreshDetail();tick();sh.close();
      C.ask('Sessão salva',`${fmtMin(Math.max(1,min))} de leitura em “${b.title}”. Quer escrever uma postagem sobre o que leu?`,'Escrever').then(v=>{if(v)C.composer(b,null,()=>{App.api.save();App.api.openDetail(b.id,'posts');App.api.render()})})};
    ensureTick();draw()}
  /* registrar que leu num dia, com ou sem o tempo */
  function log({bookId,day}={}){const items=App.api.items;if(!items.length){C.toast('Adicione um livro primeiro.');return}
    const td=C.todayISO();day=day&&day<=td?day:td;let withTime=C.ls.get('libra_log_time','0')==='1';
    const opts=[...items].sort((a,b)=>(b.status==='Lendo')-(a.status==='Lendo')||a.title.localeCompare(b.title,'pt-BR'));
    const sel=App.api.byId(bookId)?bookId:opts.find(b=>b.status==='Lendo')?.id||opts[0].id;
    const s2=C.sheet(`<h3>Registrar leitura</h3><p>Marque que leu, sem precisar do timer. O tempo é opcional.</p>
      <div class="form"><div class="field w"><label for="lBook">Livro</label><select id="lBook">${opts.map(b=>`<option value="${esc(b.id)}" ${b.id===sel?'selected':''}>${esc(b.title)}${b.status==='Lendo'?' · lendo':''}</option>`).join('')}</select></div>
      <div class="field w"><label for="lDay">Dia</label><input id="lDay" type="date" max="${td}" value="${day}"></div>
      <div class="field w"><span class="lb">Tempo de leitura</span><div class="toggles"><label class="tg"><input type="radio" name="lt" value="0" ${withTime?'':'checked'}><span>Não informar</span></label><label class="tg"><input type="radio" name="lt" value="1" ${withTime?'checked':''}><span>Informar minutos</span></label></div>
        <div class="mins ${withTime?'':'hidden'}" id="lMins">${[10,15,20,30,45,60,90].map(m=>`<button type="button" data-m="${m}">${fmtMin(m)}</button>`).join('')}<input id="lMin" type="number" inputmode="numeric" min="1" max="1440" placeholder="min" aria-label="Minutos"></div></div></div>
      <div class="sheet-actions"><button class="btn ghost" data-x>Cancelar</button><button class="btn primary" data-ok>${I.check}Registrar</button></div>`);
    const q=x=>s2.el.querySelector(x);const drawM=()=>{const v=q('#lMin').value;s2.el.querySelectorAll('#lMins [data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===v))};
    s2.el.addEventListener('change',e=>{if(e.target.name!=='lt')return;withTime=e.target.value==='1';C.ls.set('libra_log_time',withTime?'1':'0');q('#lMins').classList.toggle('hidden',!withTime);if(withTime)q('#lMin').focus()});
    q('#lMins').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;q('#lMin').value=b.dataset.m;drawM()};q('#lMin').oninput=drawM;
    q('[data-x]').onclick=()=>s2.close();
    q('[data-ok]').onclick=()=>{const b=App.api.byId(q('#lBook').value),d=q('#lDay').value;if(!b)return;if(!d||d>td){C.toast('Escolha um dia até hoje.');return}
      let min=0;if(withTime){min=parseInt(q('#lMin').value);if(!(min>0&&min<=1440)){C.toast('Informe os minutos ou escolha “Não informar”.');return}}
      b.sessions=b.sessions||[];const same=b.sessions.filter(z=>z.at.slice(0,10)===d);
      if(!min&&same.length){C.toast('Esse dia já está registrado para este livro.');s2.close();return}
      if(min)b.sessions=b.sessions.filter(z=>!(z.mode==='mark'&&z.at.slice(0,10)===d)); /* com tempo, a marcação simples do dia fica redundante */
      const z={id:C.uid('s'),at:d+'T'+(d===td?C.nowLocal().slice(11):'12:00'),min,mode:min?'manual':'mark'};if(d!==td)z.allDay=true; /* dia passado: hora desconhecida */
      b.sessions.push(z);
      if(b.status!=='Lendo'&&b.status!=='Lido'){b.status='Lendo';if(!b.start)b.start=d;if(!b.year)b.year=d.slice(0,4)}
      App.api.save();App.api.render();App.api.refreshDetail();s2.close();
      const when=d===td?'hoje':C.dayLabel(d);C.toast(min?`${fmtMin(min)} de leitura registrados ${d===td?'hoje':'em '+when}.`:`Leitura marcada ${d===td?'hoje':'em '+when}.`)}}
  if(running())ensureTick();
  return{open,running,log,bar}})();
/* ===== calendário de leitura ===== */
const CAL_ICON='<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
const MONTH_NAMES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
let calMonth=C.todayISO().slice(0,7);
const heat=min=>min>=90?'l4':min>=45?'l3':min>=20?'l2':'l1';
function calHTML(api){const ds=dayStats(api.items),td=C.todayISO(),[y,m]=calMonth.split('-').map(Number);
  const nd=new Date(y,m,0).getDate(),lead=(new Date(y,m-1,1).getDay()+6)%7,cells=[];for(let i=0;i<lead;i++)cells.push('<div class="cd out"></div>');
  let mDays=0,mMin=0,mN=0,run=0,best=0;const mBooks=new Map();
  for(let d=1;d<=nd;d++){const k=`${calMonth}-${C.pad(d)}`,s=ds.get(k),fut=k>td;
    if(s){mDays++;mMin+=s.min;mN+=s.n;run++;best=Math.max(best,run);for(const[id,mn]of s.books)mBooks.set(id,(mBooks.get(id)||0)+mn)}else run=0;
    cells.push(`<button type="button" class="cd ${s?heat(s.min):''} ${k===td?'today':''} ${fut?'future':''}" ${fut?'disabled':`data-cal-day="${k}"`} aria-label="${esc(C.longDate(k))}"><span class="n">${d}</span><span class="m">${s?(s.min?fmtMin(s.min):'✓'):''}</span></button>`)}
  const books=[...mBooks].map(([id,mn])=>[api.byId(id),mn]).filter(x=>x[0]).sort((a,b)=>b[1]-a[1]),isCur=calMonth===td.slice(0,7);
  const sw=p=>`<i style="background:color-mix(in srgb,var(--heat) ${p}%,var(--surface))"></i>`;
  return`<div class="calnav"><h2>${MONTH_NAMES[m-1]} ${y}</h2>${isCur?'':'<button class="linkbtn" data-cal-nav="0">Hoje</button>'}<button class="iconbtn" data-cal-nav="-1" aria-label="Mês anterior">${I.back}</button><button class="iconbtn" data-cal-nav="1" aria-label="Próximo mês" ${isCur?'disabled':''}>${I.chev}</button></div>
   <div class="cal">${['seg','ter','qua','qui','sex','sáb','dom'].map(w=>`<div class="wh">${w}</div>`).join('')}${cells.join('')}</div>
   <div class="calleg">menos ${sw(0)}${sw(18)}${sw(38)}${sw(62)}${sw(100)} mais · ✓ lido sem tempo</div>
   <div class="sec"><div class="sec-h"><h3>Resumo de ${MONTH_NAMES[m-1]}</h3></div><div class="statgrid">${[[mDays,mDays===1?'dia com leitura':'dias com leitura'],[fmtMin(mMin),'tempo registrado'],[best+(best===1?' dia':' dias'),'maior sequência no mês'],
     [mN,'registros'],[mDays&&mMin?fmtMin(Math.round(mMin/mDays)):'—','média por dia lido'],[books.length,books.length===1?'livro':'livros']].map(([v,k])=>`<div class="statc"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div></div>
   ${books.length?`<div class="sec"><div class="sec-h"><h3>Livros do mês</h3></div><div class="calbooks">${books.map(([b,mn])=>`<div class="mini" data-open="${esc(b.id)}">${cover(b)}<b>${esc(b.title)}</b><small>${mn?fmtMin(mn):'sem tempo'}</small></div>`).join('')}</div></div>`:''}
   <p class="hint" style="text-align:center;margin-top:22px">Toque em um dia para ver ou registrar leituras.</p>`}
function daySheet(day){const td=C.todayISO();
  const draw=()=>{const ents=App.api.items.flatMap(b=>(b.sessions||[]).filter(z=>z.at.slice(0,10)===day).map(z=>({b,z}))).sort((x,y)=>x.z.at.localeCompare(y.z.at));
    const tot=ents.reduce((s,e)=>s+(+e.z.min||0),0),nb=new Set(ents.map(e=>e.b.id)).size;
    return`<h3>${esc(C.longDate(day))}</h3><p>${ents.length?`${tot?fmtMin(tot)+' de leitura':'Leitura marcada, sem tempo'} · ${nb} ${nb===1?'livro':'livros'}`:'Nenhuma leitura registrada neste dia.'}</p>
      ${ents.map(({b,z})=>`<div class="dayent"><div data-open="${esc(b.id)}" style="cursor:pointer">${cover(b,'thumb')}</div><div style="min-width:0;cursor:pointer" data-open="${esc(b.id)}"><b>${esc(b.title)}</b><small>${modeLabel(z)}${z.mode!=='mark'&&!z.allDay&&z.at.length>10?' · '+z.at.slice(11,16):''}</small></div><span class="pill">${z.min?fmtMin(z.min):'lido'}</span><button class="iconbtn" style="width:34px;height:34px" data-del-ent="${esc(b.id)}|${esc(z.id)}" aria-label="Excluir registro">${I.trash}</button></div>`).join('')}
      <div class="sheet-actions"><button class="btn primary block" data-add>${I.plus}Registrar leitura neste dia</button></div>`};
  const sh=C.sheet(draw());const body=()=>{sh.el.innerHTML='<div class="grab"></div>'+draw()};
  sh.el.addEventListener('click',async e=>{if(e.target.closest('[data-open]')){sh.close();return}
    if(e.target.closest('[data-add]')){sh.close();Sess.log({day});return}
    const del=e.target.closest('[data-del-ent]');if(del){const[bid,zid]=del.dataset.delEnt.split('|');const b=App.api.byId(bid);if(!b)return;
      if(!await C.ask('Excluir registro',`Remover este registro de “${b.title}”?`,'Excluir',true))return;b.sessions=b.sessions.filter(z=>z.id!==zid);App.api.save();App.api.render();App.api.refreshDetail();if(document.body.contains(sh.el))body()}});
  if(day>td)sh.el.querySelector('[data-add]').remove()}

document.addEventListener('click',async e=>{const st=e.target.closest('[data-sess]');if(st){Sess.open(st.dataset.sess||undefined);return}
  const lg=e.target.closest('[data-log]');if(lg){Sess.log({bookId:lg.dataset.log||undefined,day:lg.dataset.day});return}
  const cd=e.target.closest('[data-cal-day]');if(cd){daySheet(cd.dataset.calDay);return}
  const nv=e.target.closest('[data-cal-nav]');if(nv){const v=+nv.dataset.calNav;if(!v)calMonth=C.todayISO().slice(0,7);else{const[y,m]=calMonth.split('-').map(Number),d=new Date(y,m-1+v,1);calMonth=`${d.getFullYear()}-${C.pad(d.getMonth()+1)}`}App.api.render();return}
  const dl=e.target.closest('[data-sess-del]');if(dl){const b=App.api.byId(App.api.currentId);if(!b)return;if(!await C.ask('Excluir registro','Este registro será removido do tempo de leitura.','Excluir',true))return;b.sessions=b.sessions.filter(z=>z.id!==dl.dataset.sessDel);App.api.save();App.api.render();App.api.refreshDetail()}});
setTimeout(()=>Sess.bar(),0);

const SEED=JSON.parse(document.getElementById('seed').textContent);
App.init({id:'libra',collection:'books',otherCollection:'movies',otherApp:'Muv',otherNounPl:'filmes',storageKey:'minha_biblioteca_leituras_v1',version:'2.3.0',
  title:'Libra',libLabel:'Biblioteca',noun:'livro',Noun:'Livro',nounPl:'livros',searchPlaceholder:'Título ou autor…',
  libIcon:'<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/></svg>',
  tabs:[{id:'cal',label:'Calendário',title:'Calendário',eyebrow:'Diário de leitura',icon:CAL_ICON,render:calHTML,fab:()=>Sess.log()}],
  normal,seed:()=>SEED.map(normal),legacy,mkey,card,row,homeHTML,heroHTML,fichaHTML,actions,formHTML,fill,read,toCSV,fromCSV,fill_covers,
  searchText:b=>[b.title,b.authors.join(' '),b.shelves.join(' '),(b.posts||[]).map(p=>p.text).join(' ')].join(' '),
  filters:[{k:'status',label:'Status',keyOf:b=>[b.status||'Sem status'],dot,order:(a,c)=>{const r=v=>{const i=STATUSES.indexOf(v);return i<0?9:i};return r(a)-r(c)}},
    {k:'year',label:'Ano',keyOf:b=>[yearLabel(b.year)||'Sem ano'],order:(a,c)=>yearKey(c)-yearKey(a)},
    {k:'type',label:'Formato',keyOf:b=>b.types.length?b.types.map(typeLabel):['Sem formato']},
    {k:'shelf',label:'Estante',keyOf:b=>b.shelves.length?b.shelves:['Sem estante']},
    {k:'author',label:'Autor(a)',keyOf:b=>b.authors.length?b.authors:['Sem autor']}],
  sorts:[['year','Ano de leitura',(x,y)=>yearKey(y.year)-yearKey(x.year)||String(y.end||y.start).localeCompare(String(x.end||x.start))||x.title.localeCompare(y.title,'pt-BR')],
    ['start','Data de início',(x,y)=>String(y.start).localeCompare(String(x.start))],['title','Título A–Z',(x,y)=>x.title.localeCompare(y.title,'pt-BR')],['author','Autor A–Z',(x,y)=>(x.authors[0]||'').localeCompare(y.authors[0]||'','pt-BR')]],
  save:()=>App.api.save()});

$('f_img').addEventListener('input',prev);$('f_prev').onerror=()=>$('f_prev').classList.add('hidden');
$('f_status').addEventListener('change',()=>{const s=document.querySelector('[name=f_status]:checked')?.value;if(s==='Lido'&&!$('f_end').value)$('f_end').value=C.todayISO();if(s==='Lido'&&!$('f_year').value)$('f_year').value=($('f_end').value||C.todayISO()).slice(0,4)});
})();

/* ===== Libra — registro de leituras ===== */
(()=>{'use strict';const C=Core,{esc,I,arr}=C;const $=C.$;
const STATUSES=['Lendo','Lido','Inconcluso','Não Lido'];
const readArr=x=>{if(Array.isArray(x))return x;if(!x)return[];try{const v=JSON.parse(x);return Array.isArray(v)?v:[]}catch{return[String(x)]}};
const tidy=x=>String(x||'').replace(/<[^>]*>/g,'').trim();
function imageFrom(raw){for(const x of readArr(raw)){if(typeof x!=='string')continue;if(/^https?:/.test(x))return x;if(x.startsWith('file://')){try{const o=JSON.parse(decodeURIComponent(x.slice(7)));if(o.source&&/^https?:/.test(o.source))return o.source}catch{}}}return''}
function normal(x){return{id:x.id||x.url||C.uid('b'),title:tidy(x.title??x.Name),authors:readArr(x.authors??x['Autor(a)']).map(String),year:String(x.year??x['Ano de Leitura']??''),start:x.start??x['date:Início/Término:start']??'',end:x.end??x['date:Início/Término:end']??'',
  status:x.status??x.Status??'',types:readArr(x.types??x.Tipo),shelves:readArr(x.shelves??x.Estante),image:x.image??imageFrom(x.Image),posts:Array.isArray(x.posts)?x.posts:[],added:x.added||''}}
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
function card(b){return`<article class="card" data-open="${esc(b.id)}">${cover(b)}<h4>${esc(b.title)}</h4><div class="by">${esc(b.authors.join(', ')||'—')}</div><div class="meta2"><span class="st">${dot(b.status)}${esc(b.status||'Sem status')}</span><span class="st">${esc(yearLabel(b.year))}</span></div></article>`}
function row(b){return`<div class="li" data-open="${esc(b.id)}">${cover(b,'thumb')}<div style="min-width:0"><div class="tt">${esc(b.title)}</div><div class="sm">${esc(b.authors.join(', ')||'—')}</div></div><div class="r"><div class="st">${dot(b.status)}${esc(b.status||'—')}</div><div>${esc(yearLabel(b.year))}</div></div></div>`}
function homeHTML(items){const td=C.todayISO(),yr=td.slice(0,4);
  const reading=items.filter(b=>b.status==='Lendo').sort((a,c)=>String(c.start).localeCompare(String(a.start)));const cur=reading[0];
  const done=items.filter(b=>b.status==='Lido').sort((a,c)=>String(c.end||c.year).localeCompare(String(a.end||a.year)));
  let h;if(cur){const d=days(cur);const lp=[...(cur.posts||[])].sort((a,c)=>String(c.at).localeCompare(String(a.at)))[0];
    h=`<div class="hero" data-open="${esc(cur.id)}">${cover(cur)}<div style="min-width:0"><div class="lbl">Lendo agora</div><h2>${esc(cur.title)}</h2><div class="by">${esc(cur.authors.join(', '))}</div>
      ${d!=null?`<div class="big">${d}<small>${d===1?'dia':'dias'} de leitura</small></div><div class="by" style="margin-top:4px">desde ${esc(C.longDate(cur.start.slice(0,10)))}</div>`:`<div class="by" style="margin-top:12px">Sem data de início — edite para contar os dias.</div>`}
      ${lp&&lp.text?`<div class="snip">${esc(lp.text)}</div>`:''}</div></div>`}
  else if(done[0]){const b=done[0];h=`<div class="hero" data-open="${esc(b.id)}">${cover(b)}<div style="min-width:0"><div class="lbl">Último lido</div><h2>${esc(b.title)}</h2><div class="by">${esc(b.authors.join(', '))}</div>${b.end?`<div class="by" style="margin-top:10px">terminado em ${esc(C.dateLabel(b.end))}</div>`:''}<div class="by" style="margin-top:12px">Nenhum livro em leitura agora.</div></div></div>`}
  else h=`<div class="hero hero-empty"><div><p style="font:500 19px var(--serif);margin:0 0 6px;color:var(--text)">Nenhum livro ainda</p>Toque em + para começar.</div></div>`;
  if(reading.length>1)h+=`<div class="sec"><div class="sec-h"><h3>Também lendo</h3></div><div class="rowlist">${reading.slice(1).map(b=>`<div class="rowi" data-open="${esc(b.id)}">${cover(b,'thumb')}<div class="what"><b>${esc(b.title)}</b><small>${esc(b.authors.join(', '))}</small></div><span class="pill">${days(b)!=null?days(b)+' dias':''}</span></div>`).join('')}</div></div>`;
  const span=done.map(days).filter(x=>x!=null&&x>=0),avg=span.length?Math.round(span.reduce((s,x)=>s+x,0)/span.length):null;
  const st=[[done.length,'lidos'],[done.filter(b=>String(b.year).endsWith(yr)||String(b.end).startsWith(yr)).length,'lidos em '+yr],[reading.length,'lendo'],[items.filter(b=>b.status==='Não Lido').length,'na fila'],[avg!=null?avg+'d':'—','média por livro'],[items.filter(b=>b.status==='Inconcluso').length,'inconclusos']];
  h+=`<div class="sec"><div class="sec-h"><h3>Estatísticas</h3></div><div class="statgrid">${st.map(([v,k])=>`<div class="statc"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div></div>`;
  const recent=done.filter(b=>b.end).slice(0,10);if(recent.length)h+=`<div class="sec"><div class="sec-h"><h3>Terminados recentemente</h3></div><div class="hscroll">${recent.map(b=>`<div class="mini" data-open="${esc(b.id)}">${cover(b)}<b>${esc(b.title)}</b><small>${C.dateLabel(b.end)}</small></div>`).join('')}</div></div>`;
  const ps=C.allPosts(items).slice(0,3);if(ps.length)h+=`<div class="sec"><div class="sec-h"><h3>Postagens recentes</h3></div>${ps.map(({p,it})=>`<div data-open="${esc(it.id)}" data-tab="posts">${C.postCard(p,it)}</div>`).join('')}</div>`;
  h+=`<button class="expand" data-go="lib"><span>Ver todos os livros<small>${items.length} no acervo</small></span>${I.chev}</button>`;return h}
function heroHTML(b){const u=C.safeUrl(b.image),d=days(b);
  return`<div class="dhero">${u?`<div class="bgimg" style="background-image:url('${esc(u)}')"></div>`:''}<div class="dtop">${cover(b)}<div style="min-width:0"><h1>${esc(b.title)}</h1><div class="sub">${esc(b.authors.join(', ')||'Autor não informado')}</div>
   <div class="st" style="margin-top:10px;font-size:12px">${dot(b.status)}${esc(b.status||'Sem status')}${b.year?' · '+esc(yearLabel(b.year)):''}</div>
   ${d!=null&&(b.status==='Lendo'||b.status==='Lido'&&b.end)?`<div class="sub" style="margin-top:6px">${b.status==='Lendo'?`há <b style="color:var(--text)">${d}</b> dias lendo`:`lido em ${d} ${d===1?'dia':'dias'}`}</div>`:''}</div></div></div>`}
function fichaHTML(b){const rows=[['Autor(a)',b.authors.join(', ')],['Ano de leitura',yearLabel(b.year)],['Início',b.start&&C.longDate(b.start.slice(0,10))],['Término',b.end&&C.longDate(b.end.slice(0,10))],['Formato',b.types.map(typeLabel).join(', ')],['Estante',b.shelves]].filter(([k,v])=>v&&v.length);
  return`<dl class="kv">${rows.map(([k,v])=>`<dt>${k}</dt><dd>${Array.isArray(v)?`<div class="taglist">${v.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:esc(v)}</dd>`).join('')}</dl>`}
function actions(b){const api=App.api,a=[];const td=C.todayISO();
  if(b.status==='Lendo')a.push({label:'Terminei',icon:I.check,primary:true,run(){b.status='Lido';b.end=td;b.year=td.slice(0,4);api.save();api.render();api.openDetail(b.id);C.toast('Parabéns! Leitura concluída.')}});
  if(b.status==='Não Lido'||b.status==='Inconcluso'||!b.status)a.push({label:'Comecei a ler',icon:I.play,primary:true,run(){b.status='Lendo';b.start=td;b.end='';b.year=td.slice(0,4);api.save();api.render();api.openDetail(b.id);C.toast('Boa leitura!')}});
  a.push({label:'Postar',icon:I.edit,run(){C.composer(b,null,()=>{api.save();api.openDetail(b.id,'posts');api.render()})}});
  a.push({label:'Editar',run(){api.openForm(b)}});return a}

/* ---------- CSV ---------- */
function toCSV(items){return[['Título','Autor(a)','Ano de Leitura','Status','Tipo','Estante','Início','Término','Dias de leitura','Capa','Postagens'],...items.map(b=>[b.title,b.authors,yearLabel(b.year),b.status,b.types.map(typeLabel),b.shelves,C.notionDate(b.start),C.notionDate(b.end),days(b)??'',b.image,
  (b.posts||[]).slice().sort((x,y)=>String(x.at).localeCompare(String(y.at))).map(p=>`[${p.at.replace('T',' ')}] ${p.text||''}`).join('\n')])]}
function fromCSV(rows){if(rows.length<2)throw Error('CSV vazio');const h=rows[0].map(x=>x.trim().toLowerCase());const col=(...n)=>{for(const x of n){const i=h.indexOf(x.toLowerCase());if(i>=0)return i}return-1};
  const K={title:col('Título','Name','Nome'),auth:col('Autor(a)','Autor','Autores'),year:col('Ano de Leitura','Ano'),status:col('Status'),type:col('Tipo','Formato'),shelf:col('Estante'),range:col('Início/Término'),start:col('Início'),end:col('Término'),img:col('Capa','Image'),posts:col('Postagens')};
  if(K.title<0)throw Error('coluna “Título” não encontrada');
  return rows.slice(1).map(r=>{const g=k=>K[k]>=0?String(r[K[k]]??'').trim():'';if(!g('title'))return null;const rg=g('range').split(/→|->/);
    const posts=g('posts')?g('posts').split('\n').map(l=>{const m=l.match(/^\[(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2})\]\s?(.*)$/);return m?{id:C.uid('p'),at:m[1].replace(' ','T'),text:m[2],media:[]}:null}).filter(Boolean):[];
    const st=g('status');return{title:g('title'),authors:arr(g('auth')),year:g('year').replace(/^(\d{4})[–-](\d{4})$/,'$1$2'),status:STATUSES.find(s=>s.toLowerCase()===st.toLowerCase())||st,types:arr(g('type')).map(t=>t==='Digital'?'Digítal':t),shelves:arr(g('shelf')),
      start:C.parseDate(g('start')||rg[0]),end:C.parseDate(g('end')||rg[1]||''),image:g('img'),posts}}).filter(Boolean)}
function legacy(o){if(o&&Array.isArray(o.books))return o.books;return null}
const mkey=b=>C.norm(b.title)+'|'+C.norm(b.authors[0]||'');

/* capas (Google Books) */
const fill_covers={label:'Buscar capas online',hint:'Google Books, só para livros sem capa',none:'Todos os livros já têm capa.',need:b=>!b.image,confirm:n=>`Procurar capas para ${n} livros no Google Books? Só os links são salvos.`,
  async run(b){const title=b.title.trim(),author=(b.authors[0]||'').trim(),exp=C.norm(title);
    for(const q of[`intitle:${title}${author?' inauthor:'+author:''}`,title+' '+author]){try{const d=await C.getJSON('https://www.googleapis.com/books/v1/volumes?'+new URLSearchParams({q,maxResults:'8',printType:'books'}));
      const score=x=>{const t=C.norm(x.volumeInfo.title),au=(x.volumeInfo.authors||[]).map(C.norm);return(t===exp?10:t.includes(exp)||exp.includes(t)?5:0)+(author&&au.some(v=>v.includes(C.norm(author))||C.norm(author).includes(v))?4:0)};
      const m=(d.items||[]).filter(i=>i.volumeInfo?.imageLinks).sort((a,c)=>score(c)-score(a)).find(x=>{const t=C.norm(x.volumeInfo.title);return t===exp||t.includes(exp)||exp.includes(t)});
      if(m){const l=m.volumeInfo.imageLinks;b.image=(l.extraLarge||l.large||l.medium||l.small||l.thumbnail||l.smallThumbnail||'').replace(/^http:/,'https:').replace(/zoom=1/,'zoom=2');return!!b.image}}catch{}}return false}};

const SEED=JSON.parse(document.getElementById('seed').textContent);
App.init({id:'libra',collection:'books',otherCollection:'movies',otherApp:'Muv',otherNounPl:'filmes',storageKey:'minha_biblioteca_leituras_v1',version:'2.0',
  title:'Libra',libLabel:'Livros',noun:'livro',Noun:'Livro',nounPl:'livros',searchPlaceholder:'Título ou autor…',
  libIcon:'<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/></svg>',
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

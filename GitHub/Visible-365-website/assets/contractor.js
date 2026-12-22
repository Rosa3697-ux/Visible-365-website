{const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const closeMenus=R=>R.querySelectorAll('.m').forEach(m=>{m.classList.remove('open');m.querySelector('button').setAttribute('aria-expanded','false')});
for(const R of document.querySelectorAll('[data-page]')){const q=s=>R.querySelector(s),a=s=>[...R.querySelectorAll(s)];
for(const m of a('.m')){const b=m.querySelector('button');b.addEventListener('click',()=>{const o=!m.classList.contains('open');closeMenus(R);m.classList.toggle('open',o);b.setAttribute('aria-expanded',o)});m.addEventListener('focusout',e=>{if(e.relatedTarget&&!m.contains(e.relatedTarget)){m.classList.remove('open');b.setAttribute('aria-expanded','false')}})}
R.addEventListener('keydown',e=>{if(e.key==='Escape'){const m=q('.m.open');closeMenus(R);m?.querySelector('button').focus()}});
R.addEventListener('click',e=>{if(!e.target.closest('.m'))closeMenus(R)});
const nb=q('.mb'),nv=q('.top nav');nb.addEventListener('click',()=>nb.setAttribute('aria-expanded',nv.classList.toggle('on')));
for(const l of a('.top nav a'))l.addEventListener('click',()=>{closeMenus(R);nv.classList.remove('on');nb.setAttribute('aria-expanded','false');l.blur()});
const td=q('[data-trades]');if(td){const T=JSON.parse(td.textContent),z=q('.tr');for(const b of a('[data-t]'))b.addEventListener('click',()=>{a('[data-t]').forEach(x=>x.setAttribute('aria-pressed',x===b));const [s,d,l,p]=T[b.dataset.t];z.querySelector('[data-q]').textContent=s;z.querySelector('[data-d]').textContent=d;z.querySelector('[data-p]').textContent=p;z.querySelector('[data-b]').replaceChildren(...l.map(x=>{const n=document.createElement('li');n.textContent=x;return n}))})}
if(q('[data-k]')){const v=k=>+q('[data-k='+k+']').value,put=(k,t)=>q('[data-r='+k+']').textContent=t;
const calc=()=>{for(const i of a('[data-k]'))i.parentNode.querySelector('output').textContent=i.dataset.k==='rate'?i.value+'%':money(i.value);const l=v('budget')/v('cpl'),j=l*v('rate')/100;put('leads',Math.round(l));put('jobs',j<10?j.toFixed(1):Math.round(j));put('sales',money(j*v('job')));put('cost',money(v('budget')/j))};
for(const i of a('[data-k]'))i.addEventListener('input',()=>{if(i.dataset.k==='cpl')a('[data-c]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.c===i.value));calc()});
for(const b of a('[data-c]'))b.addEventListener('click',()=>{a('[data-c]').forEach(x=>x.setAttribute('aria-pressed',x===b));q('[data-k=cpl]').value=b.dataset.c;calc()});calc()}
const f=q('form[data-preview]');if(f)f.addEventListener('submit',e=>{e.preventDefault();f.querySelector('.ok').hidden=false})}
const D=[...document.querySelectorAll('[data-page][id]')];if(D.length>1){const show=()=>{const p=document.getElementById('p-'+(location.hash.slice(1)||'en-home'));if(!p)return;D.forEach(d=>d.hidden=d!==p);document.documentElement.lang=p.lang;scrollTo({top:0,behavior:'instant'})};addEventListener('hashchange',show);show()}}

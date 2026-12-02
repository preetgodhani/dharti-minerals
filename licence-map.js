(() => {
  const svg = document.getElementById('licence-atlas-svg');
  if (!svg) return;
  const list = document.getElementById('atlas-records'), card = document.getElementById('atlas-card');
  const ns = 'http://www.w3.org/2000/svg';
  const project = ([lon, lat]) => [(lon - 28.6) * 57, (-lat - .3) * 57];
  const path = rings => rings.map(r => r.map((p, i) => `${i ? 'L' : 'M'}${project(p).join(',')}`).join(' ') + 'Z').join(' ');
  const make = (tag, attrs, parent, text) => { const e = document.createElementNS(ns, tag); Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v)); if(text)e.textContent=text; parent.append(e); return e; };
  let selected = null, filter = 'all';
  fetch('assets/licence-portfolio.json').then(r => { if (!r.ok) throw Error('Map data unavailable'); return r.json(); }).then(data => {
    const records = data.records;
    const kind = r => r.status === 'Pending Surrender' ? 'surrender' : r.type === 'Mining licence' ? 'mining' : r.type === 'Application' ? 'application' : 'prospecting';
    const bounds = r => {const p=r.rings.flat().map(project);return [Math.min(...p.map(x=>x[0])),Math.min(...p.map(x=>x[1])),Math.max(...p.map(x=>x[0])),Math.max(...p.map(x=>x[1]))];};
    const reset = () => {selected=null;svg.setAttribute('viewBox','0 0 720 700');svg.classList.remove('is-zoomed');svg.querySelectorAll('.atlas-outline').forEach(e=>e.classList.remove('is-selected'));document.getElementById('atlas-view-label').textContent='TANZANIA / PORTFOLIO OVERVIEW'; svg.querySelectorAll('.atlas-pin').forEach(e=>e.removeAttribute('aria-current'));list.querySelectorAll('button').forEach(e=>e.removeAttribute('aria-current'));};
    make('path',{d:path([data.country]),class:'atlas-country'},svg);
    const labels = make('g',{class:'atlas-place-labels'},svg);
    for(const [name,p] of [['TANZANIA',[33.2,-5]],['Dar es Salaam',[39.2,-6.8]],['Handeni',[38.05,-5.3]],['Njombe',[34.8,-9.2]],['Mpanda',[31.3,-6.15]],['INDIAN OCEAN',[39.1,-8.8]]]) {
      const [x,y]=project(p);make('text',{x,y,class:name==='TANZANIA'?'atlas-country-label':'atlas-place-label'},labels,name);
    }
    const outlines = make('g',{class:'atlas-outlines'},svg), pins = make('g',{class:'atlas-pins'},svg);
    const select = r => {
      selected=r.id; const b=bounds(r),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,size=Math.max(b[2]-b[0],b[3]-b[1],.18)*2.2;
      svg.setAttribute('viewBox',`${cx-size*.515} ${cy-size/2} ${size*1.03} ${size}`);svg.classList.add('is-zoomed');
      document.getElementById('atlas-view-label').textContent=r.id+' / LOCATION DETAIL';
      svg.querySelectorAll('.atlas-outline').forEach(e=>e.classList.toggle('is-selected',e.dataset.id===r.id));
      list.querySelectorAll('button').forEach(e=>e.setAttribute('aria-current',String(e.dataset.id===r.id)));
      const past = r.expiry && new Date(r.expiry.split('/').reverse().join('-')+'T23:59:59Z') < new Date('2026-12-02T00:00:00Z');
      card.innerHTML=`<span class="eyebrow">${r.type.toUpperCase()}</span><h3>${r.id}</h3><span class="atlas-status ${kind(r)}">${r.status}</span><p class="atlas-mineral">${r.resources}</p><dl><div><dt>Recorded area</dt><dd>${r.area.toLocaleString('en',{maximumFractionDigits:4})} km²</dd></div><div><dt>Recorded interest</dt><dd>${r.interest}</dd></div><div><dt>Application date</dt><dd>${r.application}</dd></div>${r.grant?`<div><dt>Grant date</dt><dd>${r.grant}</dd></div>`:''}${r.expiry?`<div><dt>Displayed expiry</dt><dd>${r.expiry}</dd></div>`:''}</dl><p class="atlas-small">${r.owner}</p>${past?'<p class="atlas-status-note">The portal marks this record Active but displays a past expiry date. Renewal status needs reconciliation.</p>':''}${r.status==='Application'?'<p class="atlas-small">Included in the portfolio as an application; no grant date is shown in the portal.</p>':''}<button type="button" class="atlas-back">Back to Tanzania</button>`;
      card.querySelector('.atlas-back').addEventListener('click',reset);
      document.querySelector('.atlas-layout').scrollIntoView({behavior:'smooth',block:'start'});
    };
    const placed=[];
    for(const r of records) {
      const b=bounds(r),k=kind(r), outline=make('path',{d:path(r.rings),class:'atlas-outline '+k,'fill-rule':'evenodd','vector-effect':'non-scaling-stroke'},outlines);outline.dataset.id=r.id;
      const center=[(b[0]+b[2])/2,(b[1]+b[3])/2]; let pos=[...center],attempt=0; while(placed.some(p=>Math.hypot(pos[0]-p[0],pos[1]-p[1])<23)&&attempt<40){attempt++;const angle=attempt*2.4, radius=14*Math.sqrt(attempt);pos=[center[0]+Math.cos(angle)*radius,center[1]+Math.sin(angle)*radius];} placed.push(pos); if(attempt)make('line',{x1:center[0],y1:center[1],x2:pos[0],y2:pos[1],stroke:'#a3b896','stroke-width':.8},pins);
      const pin=make('g',{class:'atlas-pin '+k,role:'button',tabindex:'0','aria-label':`${r.id}, ${r.resources}, ${r.status}`},pins);pin.dataset.id=r.id;
      make('circle',{cx:pos[0],cy:pos[1],r:8},pin);make('title',{},pin,`${r.id} · ${r.resources}`);
      pin.addEventListener('click',()=>select(r));pin.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(r);}});
      const button=document.createElement('button');button.type='button';button.className='atlas-record '+k;button.dataset.id=r.id;button.dataset.type=r.type;
      button.innerHTML=`<span class="atlas-record-top"><strong>${r.id}</strong><span>${r.status}</span></span><span>${r.resources}</span><span class="atlas-record-area">${r.area.toLocaleString('en',{maximumFractionDigits:4})} km²</span>`;
      button.addEventListener('click',()=>select(r));list.append(button);
    }
    document.getElementById('atlas-reset').addEventListener('click',reset);
    document.querySelectorAll('[data-atlas-filter]').forEach(button=>button.addEventListener('click',()=>{
      filter=button.dataset.atlasFilter;reset();document.querySelectorAll('[data-atlas-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      for(const r of records){const hidden=filter!=='all'&&r.type!==filter;list.querySelector(`[data-id="${r.id}"]`).hidden=hidden;svg.querySelectorAll('[data-id]').forEach(e=>{if(e.dataset.id===r.id)e.style.display=hidden?'none':'';});}
    }));
  }).catch(()=>{card.innerHTML='<h3>Explore the licence register.</h3><p>The interactive map could not load. The full public cadastre register is available in the mineral portfolio section below.</p>';});
})();

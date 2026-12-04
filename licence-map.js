(() => {
  const host=document.getElementById('licence-atlas-map');if(!host)return;
  const card=document.getElementById('atlas-card'), list=document.getElementById('atlas-records');
  const portal='https://portal.madini.go.tz/page/PublicMap';
  const fallback=()=>{card.innerHTML=`<h3>Explore the official cadastre.</h3><p>The detailed map is unavailable. <a href="${portal}" target="_blank" rel="noopener">Open the Tanzania Mining Cadastre Portal</a> to view licence locations and surrounding mineral rights.</p>`;};
  if(!window.L){fallback();return;}
  fetch('assets/licence-portfolio.json').then(r=>{if(!r.ok)throw Error('Licence data unavailable');return r.json();}).then(data=>{
    const map=L.map(host,{scrollWheelZoom:false,minZoom:4,maxZoom:19,zoomControl:true});
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    const streets=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'});
    const satellite=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:19,maxZoom:19,attribution:'Imagery: Esri, Vantor, Earthstar Geographics, GIS User Community'});
    streets.addTo(map);L.control.layers({'Streets':streets,'Satellite':satellite},null,{collapsed:false,position:'topright'}).addTo(map);L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
    const country=L.latLngBounds([[-11.9,29.1],[-.8,40.5]]), groups=new Map();let selected=null;
    const category=r=>r.status==='Pending Surrender'?'surrender':r.type==='Mining licence'?'mining':r.type==='Application'?'application':'prospecting';
    const colors={mining:'#d7a639',prospecting:'#71a866',application:'#3d91ba',surrender:'#8c9290'};
    const style=r=>({color:colors[category(r)],weight:selected===r.id?4:2,fillOpacity:selected===r.id?.24:.08,dashArray:r.status==='Application'?'7 5':r.status==='Pending Surrender'?'4 4':null});
    const fitCountry=()=>{map.fitBounds(country,{padding:[10,10],animate:false});document.getElementById('atlas-view-label').textContent='TANZANIA / PORTFOLIO OVERVIEW';};
    const focus=(r,context=false)=>{const item=groups.get(r.id);map.invalidateSize();if(context)map.setView(item.polygon.getBounds().getCenter(),10,{animate:false});else map.fitBounds(item.polygon.getBounds().pad(.65),{padding:[40,40],maxZoom:14,animate:false});document.getElementById('atlas-view-label').textContent=r.id+(context?' / SURROUNDING AREA':' / LICENCE & LOCAL CONTEXT');};
    const select=r=>{
      selected=r.id;for(const entry of groups.values())entry.polygon.setStyle(style(entry.record));
      const item=groups.get(r.id);item.polygon.bringToFront();focus(r);
      list.querySelectorAll('button').forEach(e=>e.setAttribute('aria-current',String(e.dataset.id===r.id)));
      const center=item.polygon.getBounds().getCenter();const google=`https://www.google.com/maps/search/?api=1&query=${center.lat.toFixed(5)},${center.lng.toFixed(5)}`;
      const past=r.expiry&&new Date(r.expiry.split('/').reverse().join('-')+'T23:59:59Z')<new Date('2026-12-04T00:00:00Z');
      card.innerHTML=`<span class="eyebrow">${r.type.toUpperCase()}</span><h3>${r.id}</h3><span class="atlas-status ${category(r)}">${r.status}</span><p class="atlas-mineral">${r.resources}</p><dl><div><dt>Recorded area</dt><dd>${r.area.toLocaleString('en',{maximumFractionDigits:4})} km²</dd></div><div><dt>Recorded interest</dt><dd>${r.interest}</dd></div><div><dt>Application date</dt><dd>${r.application}</dd></div>${r.grant?`<div><dt>Grant date</dt><dd>${r.grant}</dd></div>`:''}${r.expiry?`<div><dt>Displayed expiry</dt><dd>${r.expiry}</dd></div>`:''}</dl><div class="atlas-context-buttons"><button type="button" data-context="licence">Licence close-up</button><button type="button" data-context="surroundings">Surrounding area</button></div><div class="atlas-links"><a href="${google}" target="_blank" rel="noopener">Open Google Maps</a><a href="${portal}" target="_blank" rel="noopener">Official cadastre</a></div><p class="atlas-small">${r.owner} · Location is indicative. Nearby mineral rights are available in the official cadastre.</p>${past?'<p class="atlas-status-note">The portal marks this record Active but displays a past expiry date. Renewal status needs reconciliation.</p>':''}${r.status==='Application'?'<p class="atlas-small">Included as an application; no grant date is shown in the portal.</p>':''}`;
      card.querySelector('[data-context="licence"]').onclick=()=>focus(r);card.querySelector('[data-context="surroundings"]').onclick=()=>focus(r,true);
      document.querySelector('.atlas-layout').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
    };
    for(const r of data.records){
      const rings=r.rings.map(ring=>ring.map(([lon,lat])=>[lat,lon]));
      const polygon=L.polygon(rings,style(r)).addTo(map).bindTooltip(r.id,{sticky:true});
      const marker=L.circleMarker(polygon.getBounds().getCenter(),{radius:7,color:'#142218',weight:2,fillColor:colors[category(r)],fillOpacity:1}).addTo(map).bindTooltip(`${r.id} · ${r.resources}`,{direction:'top'});
      groups.set(r.id,{record:r,polygon,marker});polygon.on('click',()=>select(r));marker.on('click',()=>select(r));
      const button=document.createElement('button');button.type='button';button.className='atlas-record '+category(r);button.dataset.id=r.id;button.dataset.type=r.type;button.innerHTML=`<span class="atlas-record-top"><strong>${r.id}</strong><span>${r.status}</span></span><span>${r.resources}</span><span class="atlas-record-area">${r.area.toLocaleString('en',{maximumFractionDigits:4})} km²</span>`;button.onclick=()=>select(r);list.append(button);
    }
    const showMarkers=()=>{for(const item of groups.values())item.marker.setRadius(map.getZoom()>10?4:7);};map.on('zoomend',showMarkers);
    document.getElementById('atlas-reset').onclick=fitCountry;
    document.querySelectorAll('[data-atlas-filter]').forEach(button=>button.onclick=()=>{const f=button.dataset.atlasFilter;document.querySelectorAll('[data-atlas-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));for(const item of groups.values()){const show=f==='all'||item.record.type===f;for(const layer of [item.polygon,item.marker]){if(show&&!map.hasLayer(layer))layer.addTo(map);if(!show&&map.hasLayer(layer))map.removeLayer(layer);}list.querySelector(`[data-id="${item.record.id}"]`).hidden=!show;}fitCountry();});
    new ResizeObserver(()=>map.invalidateSize()).observe(host);fitCountry();
    const tileNotice=document.createElement('p');tileNotice.className='atlas-map-status';tileNotice.hidden=true;tileNotice.textContent='Basemap unavailable. Try the other map layer or open Google Maps / the official cadastre.';host.after(tileNotice);let failures=0;for(const layer of [streets,satellite]){layer.on('tileerror',()=>{if(++failures>3)tileNotice.hidden=false;});layer.on('load',()=>{if(failures<4)tileNotice.hidden=true;});}
  }).catch(fallback);
})();

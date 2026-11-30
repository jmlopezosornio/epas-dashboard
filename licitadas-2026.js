(function(){
  'use strict';

  const BOOK_ID='1t1gopI3Iy6tB5DC-2wJEjrLJeDUFKmxG9azBHlYbhGM';
  const GID='3037529';
  const S={rows:[],loaded:false,loading:false,chart:null};

  function esc(v){
    try{return typeof escapeHtml==='function'?escapeHtml(v):String(v??'');}
    catch(e){return String(v??'');}
  }
  function money(v){
    try{return typeof fmtMoney==='function'?fmtMoney(v):String(v??'');}
    catch(e){return String(v??'');}
  }
  function compact(v){
    try{return typeof fmtCompactMoney==='function'?fmtCompactMoney(v):money(v);}
    catch(e){return money(v);}
  }
  function moneyM(v){
    return '$ '+(num(v)/1e6).toLocaleString('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1})+' M';
  }
  function num(v){
    try{return typeof numeric==='function'?numeric(v):Number(v)||0;}
    catch(e){return Number(v)||0;}
  }
  function title(v){
    try{return typeof toSmartTitleCase==='function'?toSmartTitleCase(v):String(v??'');}
    catch(e){return String(v??'');}
  }
  function locality(v){
    try{return typeof normalizeLocality==='function'?normalizeLocality(v):title(v);}
    catch(e){return title(v);}
  }
  function clean(v){return String(v??'').replace(/\s+/g,' ').trim();}
  function pct(v){return new Intl.NumberFormat('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1}).format(v)+' %';}
  function dateText(v){
    const s=clean(v);
    if(!s)return '—';
    const m=s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})$/);
    if(!m)return s;
    const y=m[3].length===2?'20'+m[3]:m[3];
    return m[1].padStart(2,'0')+'/'+m[2].padStart(2,'0')+'/'+y;
  }

  function parse(matrix){
    const rows=[];
    (matrix||[]).forEach(r=>{
      const loc=clean(r?.[0]);
      const den=clean(r?.[1]);
      if(!loc||!den||loc.toUpperCase()==='LOCALIDAD')return;
      const adj=num(r?.[4]);
      const obs=clean(r?.[8]);
      rows.push({
        localidad:locality(loc),
        denominacion:title(den),
        sistema:title(r?.[2]),
        presupuesto:num(r?.[3]),
        adjudicado:adj,
        plazo:clean(r?.[5])||'—',
        fecha:dateText(r?.[7]),
        observaciones:obs,
        fracasada:/FRACASAD|SIN OFERENTES/i.test(obs)&&!adj
      });
    });
    return rows;
  }

  function ensureUI(){
    const tab=document.getElementById('tab-obras');
    const tabs=document.getElementById('worksModeTabs');
    if(!tab||!tabs)return false;
    if(document.getElementById('licitadas2026View'))return true;

    const view=document.createElement('section');
    view.id='licitadas2026View';
    view.className='licitadas-view';
    view.hidden=true;
    view.innerHTML=`
      <section class="licitadas-kpis">
        <article class="kpi-card lic-kpi lic-count">
          <span>Obras licitadas</span><strong id="licKpiCount">0</strong><small>Registros 2026</small>
        </article>
        <article class="kpi-card lic-kpi lic-budget">
          <span>Presupuesto oficial</span><strong id="licKpiBudget">$ 0</strong><small>Total acumulado</small>
        </article>
        <article class="kpi-card lic-kpi lic-award">
          <span>Adjudicado</span><strong id="licKpiAward">$ 0</strong><small>Monto informado</small>
        </article>
        <article class="kpi-card lic-kpi lic-city">
          <span>Localidades</span><strong id="licKpiCities">0</strong><small>Localidades / agrupaciones</small>
        </article>
        <article class="kpi-card lic-kpi lic-diff">
          <span>Diferencia</span><strong id="licKpiDiff">$ 0</strong><small id="licKpiDiffPct">Adjudicado vs. oficial</small>
        </article>
      </section>

      <section class="licitadas-summary-grid">
        <article class="panel lic-system-panel">
          <div class="panel-title"><div><h3>Obras por sistema</h3><p>Distribución de las licitaciones registradas</p></div></div>
          <div class="lic-system-layout">
            <div class="lic-system-chart"><canvas id="licSystemChart"></canvas></div>
            <div id="licSystemLegend" class="lic-system-legend"></div>
          </div>
        </article>
        <article class="panel lic-status-panel">
          <div class="panel-title"><div><h3>Estado de las obras</h3><p>Según adjudicación y resultado de la licitación</p></div></div>
          <div id="licStatusRows" class="lic-status-rows"></div>
        </article>
      </section>

      <section class="panel lic-table-panel">
        <div class="panel-title lic-table-title">
          <div><h3>Detalle de obras licitadas</h3><p>Información consolidada de la hoja Obras Licitadas 2026</p></div>
          <small id="licTableCount">0 obras</small>
        </div>
        <div class="lic-table-wrap">
          <table class="lic-table">
            <thead><tr>
              <th>Localidad</th>
              <th>Denominación</th>
              <th>Sistema</th>
              <th class="numeric">Presup. Oficial</th>
              <th>Plazo</th>
              <th>Fecha de Licitación</th>
            </tr></thead>
            <tbody id="licBody"></tbody>
          </table>
        </div>
      </section>
    `;
    tabs.insertAdjacentElement('afterend',view);
    return true;
  }

  function renderSystemChart(){
    const agua=S.rows.filter(x=>/^agua$/i.test(clean(x.sistema))).length;
    const sanea=S.rows.filter(x=>/saneamiento|cloaca/i.test(clean(x.sistema))).length;
    const other=Math.max(0,S.rows.length-agua-sanea);
    const labels=['Agua','Saneamiento'];
    const data=[agua,sanea];
    if(other){labels.push('Otros');data.push(other);}

    const legend=document.getElementById('licSystemLegend');
    if(legend){
      const colors=['#1688f0','#26b576','#9aa9b5'];
      legend.innerHTML=labels.map((l,i)=>`<div><i style="background:${colors[i]}"></i><span>${esc(l)}</span><strong>${data[i]}</strong></div>`).join('');
    }

    const canvas=document.getElementById('licSystemChart');
    if(!canvas||typeof Chart==='undefined')return;
    try{S.chart?.destroy();}catch(e){}
    S.chart=new Chart(canvas,{
      type:'doughnut',
      data:{labels,datasets:[{data,backgroundColor:['#1688f0','#26b576','#9aa9b5'],borderColor:'#fff',borderWidth:3}]},
      options:{
        responsive:true,maintainAspectRatio:false,cutout:'64%',
        plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>c.label+': '+c.raw+' obras'}}}
      },
      plugins:[{
        id:'licCenter',
        afterDraw(chart){
          const {ctx,chartArea}=chart;
          if(!chartArea)return;
          const x=(chartArea.left+chartArea.right)/2,y=(chartArea.top+chartArea.bottom)/2;
          ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.fillStyle='#0b2f57';ctx.font='800 27px system-ui';ctx.fillText(String(S.rows.length),x,y-7);
          ctx.fillStyle='#49677d';ctx.font='700 11px system-ui';ctx.fillText('Obras',x,y+15);ctx.restore();
        }
      }]
    });
  }

  function render(){
    const total=S.rows.length;
    const budget=S.rows.reduce((s,x)=>s+x.presupuesto,0);
    const awarded=S.rows.reduce((s,x)=>s+x.adjudicado,0);
    const cities=new Set(S.rows.map(x=>x.localidad)).size;
    const diff=awarded-budget;
    const diffPct=budget?diff/budget*100:0;
    const adjudicadas=S.rows.filter(x=>x.adjudicado>0).length;
    const fracasadas=S.rows.filter(x=>x.fracasada).length;
    const sinAdj=Math.max(0,total-adjudicadas-fracasadas);

    document.getElementById('licKpiCount').textContent=total;
    document.getElementById('licKpiBudget').textContent=moneyM(budget);
    document.getElementById('licKpiAward').textContent=moneyM(awarded);
    document.getElementById('licKpiCities').textContent=cities;
    const diffEl=document.getElementById('licKpiDiff');
    diffEl.textContent=(diff>=0?'+':'')+moneyM(diff);
    diffEl.classList.toggle('negative',diff<0);
    document.getElementById('licKpiDiffPct').textContent=(diffPct>=0?'+':'')+pct(diffPct)+' · Adjudicado vs. oficial';
    document.getElementById('licitadasTabCount').textContent='('+total+')';

    const status=document.getElementById('licStatusRows');
    if(status){
      let html=`<div class="lic-status-row awarded"><span class="lic-status-icon">✓</span><strong>${adjudicadas}</strong><span>adjudicadas</span></div>`;
      if(fracasadas)html+=`<div class="lic-status-row failed"><span class="lic-status-icon">×</span><strong>${fracasadas}</strong><span>fracasada${fracasadas===1?'':'s'} sin oferentes</span></div>`;
      if(sinAdj)html+=`<div class="lic-status-row pending"><span class="lic-status-icon">!</span><strong>${sinAdj}</strong><span>sin adjudicación informada</span></div>`;
      status.innerHTML=html;
    }

    const body=document.getElementById('licBody');
    body.innerHTML=S.rows.map(x=>{
      const systemClass=/saneamiento|cloaca/i.test(x.sistema)?'san':'water';
      const adj=x.adjudicado>0?`<small class="lic-adjudicado">Adjudicado ${esc(money(x.adjudicado))}</small>`:'';
      const obs=x.observaciones?`<small class="lic-observation">${esc(x.observaciones)}</small>`:'';
      return `<tr>
        <td class="lic-locality"><strong>${esc(x.localidad)}</strong></td>
        <td class="lic-name"><strong>${esc(x.denominacion)}</strong>${obs}</td>
        <td><span class="lic-system-pill ${systemClass}">${esc(x.sistema)}</span></td>
        <td class="numeric lic-budget-cell"><strong>${esc(money(x.presupuesto))}</strong>${adj}</td>
        <td class="lic-nowrap">${esc(x.plazo)}</td>
        <td class="lic-nowrap">${esc(x.fecha)}</td>
      </tr>`;
    }).join('');
    document.getElementById('licTableCount').textContent=total+' obras';

    renderSystemChart();
  }

  async function load(){
    if(S.loading)return;
    S.loading=true;
    try{
      if(typeof loadGvizJsonp!=='function')throw new Error('Lector de Google Sheets no disponible');
      const matrix=await loadGvizJsonp(BOOK_ID,GID);
      const rows=parse(matrix);
      if(!rows.length)throw new Error('La hoja no devolvió registros');
      S.rows=rows;S.loaded=true;render();
    }catch(err){
      console.error('Obras Licitadas 2026:',err);
      const count=document.getElementById('licTableCount');
      if(count)count.textContent='Error al cargar datos';
    }finally{S.loading=false;}
  }

  window.openLicitadas2026=function(){
    if(!ensureUI())return setTimeout(window.openLicitadas2026,80);
    const view=document.getElementById('licitadas2026View');
    view.hidden=false;
    if(!S.loaded)load();else{render();setTimeout(()=>S.chart?.resize(),60);}
  };
  window.reloadLicitadas2026=load;

  function boot(){
    if(!ensureUI())return setTimeout(boot,100);
    if(document.querySelector('.works-mode-tab[data-works-mode="licitadas"].active'))window.openLicitadas2026();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
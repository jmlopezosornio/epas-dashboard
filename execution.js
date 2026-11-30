(function(){
  const EXEC_GID='1972762052';
  const EXEC_SHEET_ID='1t1gopI3Iy6tB5DC-2wJEjrLJeDUFKmxG9azBHlYbhGM';
  const execState={rows:[],loaded:false,mode:'execution'};

  function norm(s){return String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim();}
  function firstPercent(v){const m=String(v??'').replace(/\s+/g,' ').match(/(100(?:[.,]0{1,2})?|\d{1,2}(?:[.,]\d{1,2})?)/);if(!m)return null;const n=Number(m[1].replace(',','.'));return Number.isFinite(n)?Math.max(0,Math.min(100,n)):null;}
  function fmtPct(v){return v==null?'—':new Intl.NumberFormat('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(v)+' %';}
  function headerIndex(headers,tests){return headers.findIndex(h=>tests.some(t=>t(norm(h))));}
  function statusClass(v){const s=norm(v);if(!s)return'neutral';if(s.includes('RESCIND')||s.includes('PARALIZ')||s.includes('SIN ADJUDICAR')||s.includes('SIN TRABAJOS'))return'danger';if(s.includes('FINALIZ'))return'good';if(s.includes('NORMAL')||s.includes('EN EJECUCION'))return'good';if(s.includes('REINICIO')||s.includes('DEBAJO')||s.includes('ADICIONAL')||s.includes('FALTA'))return'warn';return'neutral';}
  function progressClass(v){if(v==null)return'';if(v<25)return'low';if(v<60)return'warn';return'';}
  function isCritical(v){const s=norm(v);return s.includes('RESCIND')||s.includes('PARALIZ')||s.includes('SIN ADJUDICAR')||s.includes('SIN TRABAJOS');}
  function money(v){try{return typeof fmtMoney==='function'?fmtMoney(v):String(v??'—');}catch(e){return String(v??'—');}}
  function compactMoney(v){try{return typeof fmtCompactMoney==='function'?fmtCompactMoney(v):money(v);}catch(e){return money(v);}}
  function esc(v){try{return typeof escapeHtml==='function'?escapeHtml(v):String(v??'');}catch(e){return String(v??'');}}
  function title(v){try{return typeof toSmartTitleCase==='function'?toSmartTitleCase(v):String(v??'');}catch(e){return String(v??'');}}
  function locality(v){try{return typeof normalizeLocality==='function'?normalizeLocality(v):title(v);}catch(e){return title(v);}}

  function statusCategory(value){
    const s=norm(value);
    if(!s)return'Sin estado';
    if(s.includes('RESCIND'))return'Rescindida';
    if(s.includes('SIN ADJUDICAR'))return'Sin adjudicar';
    if(s.includes('FINALIZ'))return'Finalizada';
    if(s.includes('PARALIZ'))return'Paralizada';
    if(s.includes('SIN TRABAJOS'))return'Sin trabajos';
    if(s.includes('EN EJECUCION')||s.includes('NORMAL'))return'En ejecución';
    if(s.includes('REINICIO'))return'Reinicio / reanudada';
    if(s.includes('DEBAJO')||s.includes('FALTA')||s.includes('ADICIONAL')||s.includes('APROBADO')||s.includes('COMODATO'))return'En seguimiento';
    return'En seguimiento';
  }

  const STATUS_COLORS={
    'En ejecución':'#1688f0',
    'En seguimiento':'#f5a623',
    'Reinicio / reanudada':'#7b61ff',
    'Paralizada':'#e74c3c',
    'Finalizada':'#26b576',
    'Rescindida':'#c93c46',
    'Sin adjudicar':'#9aa9b5',
    'Sin trabajos':'#f07a54',
    'Sin estado':'#c3ccd4'
  };

  function parseMatrix(matrix){
    if(!Array.isArray(matrix)||!matrix.length)return[];
    let headerRow=-1;
    for(let i=0;i<Math.min(matrix.length,20);i++){
      const row=(matrix[i]||[]).map(norm);
      if(row.some(x=>x.includes('NOMBRE'))&&row.some(x=>x.includes('CONTRATISTA'))&&row.some(x=>x.includes('AVANCE'))){headerRow=i;break;}
    }
    if(headerRow<0)return[];
    const headers=(matrix[headerRow]||[]).map(v=>String(v??''));
    const idx={
      nombre:headerIndex(headers,[h=>h==='NOMBRE'||h.includes('NOMBRE')]),
      localidad:headerIndex(headers,[h=>h.includes('LOCALIDAD')]),
      contratista:headerIndex(headers,[h=>h.includes('CONTRATISTA')]),
      monto:headerIndex(headers,[h=>h.includes('MONTO CONTRATO')&&!h.includes('ADIC')]),
      adicional:headerIndex(headers,[h=>h.includes('MONTO')&&h.includes('ADIC')]),
      plazo:headerIndex(headers,[h=>h.includes('PLAZO DE OBRA')&&h.includes('TOTAL')]),
      ampliacion:headerIndex(headers,[h=>h.includes('AMPLIACION')&&h.includes('PLAZO')]),
      avance:headerIndex(headers,[h=>h.includes('AVANCE')&&h.includes('ACTUAL')]),
      estado:headerIndex(headers,[h=>h.includes('ESTADO ACTUAL')]),
      obs:headerIndex(headers,[h=>h==='OBS'||h.startsWith('OBS ')||h.includes('OBSERV')])
    };
    const rows=[];
    for(let r=headerRow+1;r<matrix.length;r++){
      const row=matrix[r]||[];
      const nombre=idx.nombre>=0?String(row[idx.nombre]??'').trim():'';
      if(!nombre)continue;
      const montoRaw=idx.monto>=0?row[idx.monto]:'';
      const addRaw=idx.adicional>=0?row[idx.adicional]:'';
      const avanceRaw=idx.avance>=0?row[idx.avance]:'';
      rows.push({
        nombre:title(nombre),
        localidad:locality(idx.localidad>=0?row[idx.localidad]:''),
        contratista:title(idx.contratista>=0?row[idx.contratista]:''),
        monto:typeof numeric==='function'?numeric(montoRaw):Number(montoRaw)||0,
        montoRaw:String(montoRaw??'').trim(),
        adicional:typeof numeric==='function'?numeric(addRaw):Number(addRaw)||0,
        adicionalRaw:String(addRaw??'').trim(),
        plazo:idx.plazo>=0?String(row[idx.plazo]??'').trim():'',
        ampliacion:idx.ampliacion>=0?String(row[idx.ampliacion]??'').trim():'',
        avance:firstPercent(avanceRaw),
        avanceRaw:String(avanceRaw??'').trim(),
        estado:idx.estado>=0?String(row[idx.estado]??'').replace(/\s+/g,' ').trim():'',
        obs:idx.obs>=0?String(row[idx.obs]??'').replace(/\s+/g,' ').trim():''
      });
    }
    return rows;
  }

  function addCss(){
    let l=document.querySelector('link[data-execution-css]');
    if(l){l.href='execution.css?v=20261016-3';return;}
    l=document.createElement('link');l.rel='stylesheet';l.href='execution.css?v=20261016-3';l.dataset.executionCss='1';document.head.appendChild(l);
  }

  function buildUI(){
    const tab=document.getElementById('tab-obras');if(!tab||document.getElementById('worksModeTabs'))return;
    const heading=tab.querySelector('.section-heading.plan-heading');
    const tabs=document.createElement('div');tabs.className='works-mode-tabs';tabs.id='worksModeTabs';tabs.innerHTML=`
      <button class="works-mode-tab active" data-works-mode="execution">Obras en ejecución <span class="mode-count" id="execTabCount"></span></button>
      <button class="works-mode-tab" data-works-mode="works">Obras a contratar <span class="mode-count" id="worksPlanCount"></span></button>
      <button class="works-mode-tab" data-works-mode="licitadas">Obras licitadas 2026 <span class="mode-count" id="licitadasTabCount"></span></button>
      <button class="works-mode-tab" data-works-mode="projects">Proyectos a contratar <span class="mode-count" id="projectsPlanCount"></span></button>`;
    heading.insertAdjacentElement('afterend',tabs);

    const view=document.createElement('section');view.id='executionView';view.className='execution-view';view.innerHTML=`
      <section class="panel execution-filters">
        <div class="execution-filter"><label for="execCity">Localidad</label><select id="execCity"><option value="ALL">Todas</option></select></div>
        <div class="execution-filter"><label for="execStatus">Estado actual</label><select id="execStatus"><option value="ALL">Todos</option></select></div>
        <div class="execution-filter"><label for="execContractor">Contratista</label><select id="execContractor"><option value="ALL">Todos</option></select></div>
        <div class="execution-filter"><label for="execSearch">Buscar</label><input id="execSearch" type="search" placeholder="Buscar obra, localidad o contratista…"></div>
      </section>
      <section class="execution-kpis">
        <article class="kpi-card execution-kpi"><span class="execution-kpi-label">Obras relevadas</span><strong id="execKpiCount">0</strong><small>En ejecución</small></article>
        <article class="kpi-card execution-kpi"><span class="execution-kpi-label">Monto contratado</span><strong id="execKpiAmount">$ 0</strong><small>Según filtros aplicados</small></article>
        <article class="kpi-card execution-kpi progress-kpi"><span class="execution-kpi-label">Avance promedio</span><strong id="execKpiProgress">0,00 %</strong><small>Promedio de avance actual</small></article>
        <article class="kpi-card execution-kpi"><span class="execution-kpi-label">Contratistas</span><strong id="execKpiContractors">0</strong><small>Empresas registradas</small></article>
        <article class="kpi-card execution-kpi critical-kpi"><span class="execution-kpi-label">Estados críticos</span><strong id="execKpiCritical">0</strong><small>Paralizadas, rescindidas o sin adjudicar</small></article>
      </section>
      <section class="execution-main execution-main-simplified">
        <article class="panel execution-table-panel">
          <div class="panel-title execution-table-title"><div><h3>Detalle de obras en ejecución</h3><p>Información principal de seguimiento</p></div><div class="execution-table-actions"><button id="exportExecutionPdf" class="button secondary" type="button">▣ Exportar PDF</button><small id="execTableCount"></small></div></div>
          <div class="execution-table-wrap"><table class="execution-table"><thead><tr><th>Nombre</th><th>Localidad</th><th>Contratista</th><th>Monto contratado</th><th>Plazo</th><th>Avance actual</th><th>Estado actual</th></tr></thead><tbody id="execBody"></tbody></table></div>
        </article>
        <aside class="panel execution-status-panel">
          <div class="panel-title"><div><h3>Estado actual</h3><p>Distribución de las obras relevadas</p></div></div>
          <div class="execution-status-layout">
            <div class="execution-status-chart"><canvas id="execStatusChart"></canvas></div>
            <div id="execStatusLegend" class="execution-status-legend"></div>
          </div>
        </aside>
      </section>`;
    tabs.insertAdjacentElement('afterend',view);

    const typeFilter=document.getElementById('planTypeFilter');if(typeFilter&&typeFilter.closest('.filter-group'))typeFilter.closest('.filter-group').style.display='none';
    tabs.querySelectorAll('[data-works-mode]').forEach(btn=>btn.addEventListener('click',()=>switchMode(btn.dataset.worksMode)));
    ['execCity','execStatus','execContractor'].forEach(id=>document.getElementById(id).addEventListener('change',renderExecution));
    document.getElementById('execSearch').addEventListener('input',renderExecution);
    document.getElementById('exportExecutionPdf')?.addEventListener('click',exportExecutionPdf);
  }

  function planSections(){const tab=document.getElementById('tab-obras');return [tab.querySelector('.plan-filters'),tab.querySelector('.plan-kpis'),tab.querySelector('.plan-main-grid'),tab.querySelector('.plan-table-panel')].filter(Boolean);}
  function switchMode(mode){
    execState.mode=mode;
    document.querySelectorAll('.works-mode-tab').forEach(b=>b.classList.toggle('active',b.dataset.worksMode===mode));
    const exec=document.getElementById('executionView');
    const lic=document.getElementById('licitadas2026View');
    const plan=planSections();
    const h=document.querySelector('#tab-obras .plan-heading h2');
    const p=document.querySelector('#tab-obras .plan-heading p');
    const reload=document.getElementById('reloadWorksDefault');

    if(lic) lic.hidden=mode!=='licitadas';

    if(mode==='execution'){
      exec.hidden=false;
      plan.forEach(x=>x.classList.add('works-plan-hidden'));
      if(h)h.textContent='Obras en ejecución';
      if(p)p.textContent='Seguimiento de obras EPAS · estado de ejecución y avance actualizado';
      if(reload)reload.style.display='';
      if(!execState.loaded)loadExecution();else renderExecution();
    }else if(mode==='licitadas'){
      exec.hidden=true;
      plan.forEach(x=>x.classList.add('works-plan-hidden'));
      if(h)h.textContent='Obras licitadas 2026';
      if(p)p.textContent='Seguimiento de licitaciones y adjudicaciones EPAS';
      if(reload)reload.style.display='none';
      try{
        if(typeof window.openLicitadas2026==='function') window.openLicitadas2026();
      }catch(e){console.warn('Obras licitadas 2026:',e);}
    }else{
      exec.hidden=true;
      plan.forEach(x=>x.classList.remove('works-plan-hidden'));
      if(reload)reload.style.display='';
      const planKpis=document.querySelector('#tab-obras .plan-kpis');
      const workKpi=document.querySelector('#tab-obras .kpi-work');
      const projectKpi=document.querySelector('#tab-obras .kpi-project');
      if(workKpi)workKpi.style.display=mode==='works'?'':'none';
      if(projectKpi)projectKpi.style.display=mode==='projects'?'':'none';
      if(planKpis)planKpis.classList.add('single-mode');
      const type=document.getElementById('planTypeFilter');if(type)type.value=mode==='works'?'OBRA':'PROYECTO';
      if(typeof state!=='undefined')state.planTableMode=mode==='works'?'OBRA':'PROYECTO';
      if(h)h.textContent=mode==='works'?'Obras a contratar':'Proyectos a contratar';
      if(p)p.textContent=mode==='works'?'Cartera de obras EPAS · programación de inversión 2026–2029':'Cartera de proyectos EPAS · programación de contratación 2026–2029';
      try{
        if(typeof renderPlan==='function')renderPlan();
        setTimeout(()=>{if(typeof refreshPlanMapView==='function')refreshPlanMapView();},120);
      }catch(e){console.warn(e);}
    }
  }

  function fillFilters(){
    const rows=execState.rows;
    const city=[...new Set(rows.map(x=>x.localidad).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
    const contractor=[...new Set(rows.map(x=>x.contratista).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
    const status=[...new Set(rows.map(x=>x.estado).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
    document.getElementById('execCity').innerHTML='<option value="ALL">Todas</option>'+city.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
    document.getElementById('execContractor').innerHTML='<option value="ALL">Todos</option>'+contractor.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
    document.getElementById('execStatus').innerHTML='<option value="ALL">Todos</option>'+status.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');
  }

  function filtered(){
    const c=document.getElementById('execCity').value,s=document.getElementById('execStatus').value,k=document.getElementById('execContractor').value,q=norm(document.getElementById('execSearch').value);
    return execState.rows.filter(x=>(c==='ALL'||x.localidad===c)&&(s==='ALL'||x.estado===s)&&(k==='ALL'||x.contratista===k)&&(!q||norm(`${x.nombre} ${x.localidad} ${x.contratista} ${x.estado}`).includes(q)));
  }


  function loadPdfScriptOnce(src,test){
    return new Promise((resolve,reject)=>{
      if(test()) return resolve();
      const existing=[...document.scripts].find(x=>x.src===src);
      if(existing){existing.addEventListener('load',resolve,{once:true});existing.addEventListener('error',reject,{once:true});return;}
      const el=document.createElement('script');
      el.src=src;el.onload=resolve;el.onerror=()=>reject(new Error('No se pudo cargar '+src));
      document.head.appendChild(el);
    });
  }

  async function ensureExecutionPdfLibs(){
    await loadPdfScriptOnce('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js',()=>!!window.jspdf?.jsPDF);
    await loadPdfScriptOnce('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js',()=>!!window.jspdf?.jsPDF?.API?.autoTable);
  }

  async function exportExecutionPdf(){
    const btn=document.getElementById('exportExecutionPdf');
    const old=btn?.innerHTML;
    try{
      const rows=filtered();
      if(!rows.length) return;
      if(btn){btn.disabled=true;btn.innerHTML='Generando PDF…';}
      await ensureExecutionPdfLibs();

      const {jsPDF}=window.jspdf;
      const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a3',compress:true});
      const pageW=doc.internal.pageSize.getWidth();
      const pageH=doc.internal.pageSize.getHeight();
      const navy=[11,47,87], line=[218,228,235];
      const generated=new Date().toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'});
      const logo=document.querySelector('.brand-logo-real')?.src||'';

      const city=document.getElementById('execCity')?.selectedOptions?.[0]?.textContent?.trim()||'Todas';
      const status=document.getElementById('execStatus')?.selectedOptions?.[0]?.textContent?.trim()||'Todos';
      const contractor=document.getElementById('execContractor')?.selectedOptions?.[0]?.textContent?.trim()||'Todos';
      const search=document.getElementById('execSearch')?.value?.trim()||'—';

      const body=rows.map(x=>[
        x.nombre||'—',
        x.localidad||'—',
        x.contratista||'—',
        x.monto?money(x.monto):'—',
        x.plazo||'—',
        fmtPct(x.avance),
        x.estado||'Sin estado'
      ]);

      function drawHeader(){
        doc.setFillColor(...navy);
        doc.rect(0,0,pageW,24,'F');
        if(logo && /^data:image\//.test(logo)){
          try{doc.addImage(logo,'PNG',10,4.2,40,15.5,undefined,'FAST');}catch(e){}
        }
        doc.setTextColor(255,255,255);
        doc.setFont('helvetica','bold');doc.setFontSize(16);
        doc.text('Obras en ejecución',58,10.5);
        doc.setFont('helvetica','normal');doc.setFontSize(9.5);
        doc.text('EPAS · Seguimiento de obras y avance actualizado',58,16.5);

        doc.setTextColor(45,70,90);
        doc.setFillColor(244,248,251);
        doc.roundedRect(10,29,pageW-20,17,2,2,'F');
        doc.setFontSize(8.5);
        const filters=[['Localidad',city],['Estado',status],['Contratista',contractor],['Buscar',search]];
        let x=14;
        filters.forEach(([k,v],idx)=>{
          doc.setFont('helvetica','bold');doc.text(k+':',x,36);
          doc.setFont('helvetica','normal');doc.text(String(v||'—').substring(0,42),x,41);
          x+=idx===2?100:88;
        });
        doc.setFontSize(8);
        doc.setTextColor(100,120,135);
        doc.text('Registros: '+rows.length,pageW-12,13,{align:'right'});
      }

      doc.autoTable({
        head:[['Nombre','Localidad','Contratista','Monto contratado','Plazo','Avance actual','Estado actual']],
        body,
        startY:51,
        margin:{top:51,left:10,right:10,bottom:14},
        styles:{
          font:'helvetica',fontSize:7.8,textColor:[31,55,73],
          cellPadding:{top:2.8,right:2.5,bottom:2.8,left:2.5},
          lineColor:line,lineWidth:.18,valign:'middle',overflow:'linebreak'
        },
        headStyles:{
          fillColor:[234,242,248],textColor:[41,75,99],
          fontStyle:'bold',fontSize:7.5,lineColor:[205,220,230],lineWidth:.25
        },
        alternateRowStyles:{fillColor:[249,251,253]},
        columnStyles:{
          0:{cellWidth:105,fontStyle:'bold'},
          1:{cellWidth:35},
          2:{cellWidth:48},
          3:{cellWidth:38,halign:'right'},
          4:{cellWidth:25},
          5:{cellWidth:32,halign:'center'},
          6:{cellWidth:97}
        },
        didDrawPage:()=>{
          drawHeader();
          const page=doc.internal.getNumberOfPages();
          doc.setDrawColor(...line);doc.line(10,pageH-10,pageW-10,pageH-10);
          doc.setFontSize(7.5);doc.setTextColor(110,130,145);
          doc.text('EPAS · Tablero de gestión',10,pageH-5.5);
          doc.text('Página '+page,pageW-10,pageH-5.5,{align:'right'});
        }
      });

      let finalY=(doc.lastAutoTable&&doc.lastAutoTable.finalY)||51;
      if(finalY>pageH-20){
        doc.addPage();
        finalY=18;
      }
      doc.setDrawColor(...line);
      doc.line(10,finalY+4,pageW-10,finalY+4);
      doc.setFont('helvetica','normal');
      doc.setFontSize(8.5);
      doc.setTextColor(85,105,120);
      doc.text('Fecha y hora de impresión: '+generated,10,finalY+10);

      doc.save('EPAS_Obras_en_ejecucion_'+new Date().toISOString().slice(0,10)+'.pdf');
    }catch(err){
      console.error('PDF Obras en ejecución:',err);
      alert('No se pudo generar el PDF. Probá nuevamente.');
    }finally{
      if(btn){btn.disabled=false;btn.innerHTML=old||'▣ Exportar PDF';}
    }
  }

  function destroy(name){try{if(typeof state!=='undefined'&&state.charts&&state.charts[name]){state.charts[name].destroy();state.charts[name]=null;}}catch(e){}}

  function renderStatus(rows){
    if(typeof Chart==='undefined'||typeof state==='undefined')return;
    const groups=new Map();rows.forEach(x=>{const key=statusCategory(x.estado);groups.set(key,(groups.get(key)||0)+1);});
    const statusData=[...groups.entries()].sort((a,b)=>b[1]-a[1]);
    const total=rows.length;
    const labels=statusData.map(x=>x[0]);
    const values=statusData.map(x=>x[1]);
    const colors=labels.map(x=>STATUS_COLORS[x]||'#9aa9b5');

    const legend=document.getElementById('execStatusLegend');
    if(legend){
      legend.innerHTML=statusData.map(([name,count])=>{
        const pct=total?count/total*100:0;
        return `<div class="execution-status-legend-row"><span class="status-swatch" style="background:${STATUS_COLORS[name]||'#9aa9b5'}"></span><div class="status-copy"><strong>${esc(name)}</strong><small>${count} obra${count===1?'':'s'}</small></div><div class="status-percent">${new Intl.NumberFormat('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1}).format(pct)} %</div></div>`;
      }).join('')||'<div class="execution-empty">Sin estados para mostrar.</div>';
    }

    destroy('execStatusChart');
    const ctx=document.getElementById('execStatusChart');if(!ctx)return;
    const centerPlugin={
      id:'executionCenterLabel',
      afterDraw(chart){
        const meta=chart.getDatasetMeta(0);if(!meta||!meta.data||!meta.data.length)return;
        const {ctx}=chart;const x=meta.data[0].x,y=meta.data[0].y;
        ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#0d2b48';ctx.font='800 30px Inter, system-ui, sans-serif';ctx.fillText(String(total),x,y-5);ctx.fillStyle='#6f8798';ctx.font='600 12px Inter, system-ui, sans-serif';ctx.fillText(total===1?'obra':'obras',x,y+20);ctx.restore();
      }
    };
    state.charts.execStatusChart=new Chart(ctx,{type:'doughnut',data:{labels,datasets:[{data:values,backgroundColor:colors,borderColor:'#fff',borderWidth:4,hoverOffset:4}]},plugins:[centerPlugin],options:{responsive:true,maintainAspectRatio:false,cutout:'66%',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>`${c.label}: ${c.raw} (${total?new Intl.NumberFormat('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1}).format(c.raw/total*100):'0,0'} %)`}}}}});
  }

  function renderExecution(){
    if(!document.getElementById('executionView'))return;
    const rows=filtered();const amount=rows.reduce((s,x)=>s+x.monto,0);const progresses=rows.map(x=>x.avance).filter(v=>v!=null);const avg=progresses.length?progresses.reduce((a,b)=>a+b,0)/progresses.length:0;const contractors=new Set(rows.map(x=>x.contratista).filter(Boolean));
    document.getElementById('execKpiCount').textContent=rows.length;
    document.getElementById('execKpiAmount').textContent=compactMoney(amount);
    document.getElementById('execKpiProgress').textContent=fmtPct(avg);
    document.getElementById('execKpiContractors').textContent=contractors.size;
    document.getElementById('execKpiCritical').textContent=rows.filter(x=>isCritical(x.estado)).length;
    document.getElementById('execTableCount').textContent=`${rows.length} obra${rows.length===1?'':'s'}`;
    const body=document.getElementById('execBody');
    if(!rows.length){body.innerHTML='<tr><td colspan="7"><div class="execution-empty">Sin registros para los filtros seleccionados.</div></td></tr>';renderStatus([]);return;}
    body.innerHTML=rows.map(x=>{
      const obraTip=[x.ampliacion?`Ampliación de plazo: ${x.ampliacion} días`:'',x.adicionalRaw?`Monto adicional: ${x.adicional?money(x.adicional):esc(x.adicionalRaw)}`:''].filter(Boolean).join(' · ')||'Sin ampliación de plazo ni monto adicional informado';
      const obsTip=x.obs||'Sin observaciones informadas';
      const pct=x.avance==null?0:x.avance;
      return `<tr><td class="exec-name exec-tooltip" data-tip="${esc(obraTip)}">${esc(x.nombre)}</td><td>${esc(x.localidad)}</td><td>${esc(x.contratista||'—')}</td><td class="exec-money">${x.monto?money(x.monto):'—'}</td><td class="exec-plazo">${esc(x.plazo||'—')}${x.plazo&&!/DIA|MES/i.test(x.plazo)?' días':''}</td><td class="execution-progress-cell exec-tooltip" data-tip="${esc(obsTip)}"><div class="execution-progress-line"><div class="execution-progress-track"><div class="execution-progress-fill ${progressClass(pct)}" style="width:${pct}%"></div></div><span class="execution-progress-value">${fmtPct(x.avance)}</span></div></td><td><span class="execution-status ${statusClass(x.estado)}">${esc(x.estado||'Sin estado')}</span></td></tr>`;
    }).join('');
    renderStatus(rows);
  }

  async function loadExecution(){
    try{
      const matrix=typeof loadGvizJsonp==='function'?await loadGvizJsonp(EXEC_SHEET_ID,EXEC_GID):[];
      execState.rows=parseMatrix(matrix);execState.loaded=true;fillFilters();renderExecution();document.getElementById('execTabCount').textContent=`(${execState.rows.length})`;
    }catch(err){console.error('Obras en ejecución:',err);execState.rows=[];execState.loaded=true;fillFilters();renderExecution();}
  }

  function syncPlanCounts(){try{document.getElementById('worksPlanCount').textContent=`(${state.works.length})`;document.getElementById('projectsPlanCount').textContent=`(${state.projects.length})`;}catch(e){}}

  function improveUserAvatar(){
    const avatar=document.querySelector('.user-avatar');
    if(!avatar||avatar.querySelector('svg'))return;
    avatar.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M4.5 20c.7-4 3.2-6 7.5-6s6.8 2 7.5 6"></path></svg>';
  }

  function init(){addCss();buildUI();improveUserAvatar();syncPlanCounts();switchMode('execution');setTimeout(syncPlanCounts,1200);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,0));else setTimeout(init,0);
})();
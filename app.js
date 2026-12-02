(function(){
  setTimeout(function(){
    var core=document.createElement('script');
    core.src='app-core.js?v=20261124-5';
    core.onload=function(){
      if(typeof Chart!=='undefined'){
        var palette=['#1688f0','#26b576','#f5a623','#7b61ff','#47b8c4','#9aa9b5'];
        var named={
          'Obras':'#1688f0',
          'Proyectos a contratar':'#26b576',
          'Cloaca':'#1688f0',
          'Agua':'#26b576',
          'Otros':'#9aa9b5',
          'Mixto':'#7b61ff'
        };
        try{Chart.unregister(Chart.registry.plugins.get('epasDoughnutColors'));}catch(e){}
        try{Chart.unregister(Chart.registry.plugins.get('epasExecutionCenter'));}catch(e){}
        Chart.register({
          id:'epasDoughnutColors',
          beforeUpdate:function(chart){
            if(chart.config.type!=='doughnut') return;
            var ds=chart.data&&chart.data.datasets&&chart.data.datasets[0];
            var labels=chart.data&&chart.data.labels?chart.data.labels:[];
            if(!ds) return;
            if(!Array.isArray(ds.backgroundColor) || !ds.backgroundColor.length){
              ds.backgroundColor=labels.map(function(label,i){return named[label]||palette[i%palette.length];});
            }
            ds.hoverBackgroundColor=ds.backgroundColor;
            ds.borderColor='#ffffff';
            ds.borderWidth=3;
          }
        });
      }
      try{
        if(typeof renderPlan==='function') renderPlan();
        setTimeout(function(){if(typeof refreshPlanMapView==='function') refreshPlanMapView();},180);
      }catch(e){console.warn('EPAS post-load refresh:',e);}

      var stickyTables=document.querySelector('link[data-sticky-tables]');
      if(!stickyTables){
        stickyTables=document.createElement('link');
        stickyTables.rel='stylesheet';
        stickyTables.href='sticky-tables.css?v=20261027-2';
        stickyTables.dataset.stickyTables='1';
        document.head.appendChild(stickyTables);
      }else{
        stickyTables.href='sticky-tables.css?v=20261027-2';
      }

      var quickLinks=document.createElement('script');
      quickLinks.src='quick-links.js?v=20261102-1';
      quickLinks.onerror=function(){console.error('No se pudo cargar quick-links.js');};
      document.body.appendChild(quickLinks);

      var planV2=document.createElement('script');
      planV2.src='plan-table-v2.js?v=20261201-2';
      planV2.onerror=function(){console.error('No se pudo cargar plan-table-v2.js');};
      document.body.appendChild(planV2);

      var contracts=document.createElement('script');
      contracts.src='contracts-source-v2.js?v=20261116-3';
      contracts.onerror=function(){console.error('No se pudo cargar contracts-source-v2.js');};
      document.body.appendChild(contracts);

      var contractsPdf=document.createElement('script');
      contractsPdf.src='contracts-pdf.js?v=20261106-1';
      contractsPdf.onerror=function(){console.error('No se pudo cargar contracts-pdf.js');};
      document.body.appendChild(contractsPdf);

      var purchases=document.createElement('script');
      purchases.src='purchases.js?v=20261022-1';
      purchases.onerror=function(){console.error('No se pudo cargar purchases.js');};
      document.body.appendChild(purchases);

      var execution=document.createElement('script');
      execution.src='execution.js?v=20261130-1';
      execution.onload=function(){
        setTimeout(function(){
          var css=document.querySelector('link[data-execution-css]');
          if(css) css.href='execution.css?v=20261106-1';

          var layout=document.querySelector('link[data-execution-layout]');
          if(!layout){
            layout=document.createElement('link');
            layout.rel='stylesheet';
            layout.href='execution-layout-v4.css?v=20261016-1';
            layout.dataset.executionLayout='1';
            document.head.appendChild(layout);
          }

          var compact=document.querySelector('link[data-execution-compact]');
          if(!compact){
            compact=document.createElement('link');
            compact.rel='stylesheet';
            compact.href='execution-compact.css?v=20261027-1';
            compact.dataset.executionCompact='1';
            document.head.appendChild(compact);
          }else{
            compact.href='execution-compact.css?v=20261027-1';
          }

          var obsCss=document.querySelector('link[data-execution-observations]');
          if(!obsCss){
            obsCss=document.createElement('link');
            obsCss.rel='stylesheet';
            obsCss.href='execution-observations-v2.css?v=20261027-1';
            obsCss.dataset.executionObservations='1';
            document.head.appendChild(obsCss);
          }else{
            obsCss.href='execution-observations-v2.css?v=20261027-1';
          }

          var obsScript=document.createElement('script');
          obsScript.src='execution-observations-v2.js?v=20261027-1';
          obsScript.onerror=function(){console.error('No se pudo cargar execution-observations-v2.js');};
          document.body.appendChild(obsScript);

          var licCss=document.querySelector('link[data-licitadas-2026]');
          if(!licCss){
            licCss=document.createElement('link');
            licCss.rel='stylesheet';
            licCss.href='licitadas-2026.css?v=20261202-1';
            licCss.dataset.licitadas2026='1';
            document.head.appendChild(licCss);
          }else{
            licCss.href='licitadas-2026.css?v=20261130-1';
          }

          var licScript=document.createElement('script');
          licScript.src='licitadas-2026.js?v=20261202-1';
          licScript.onerror=function(){console.error('No se pudo cargar licitadas-2026.js');};
          document.body.appendChild(licScript);
        },50);
      };
      execution.onerror=function(){console.error('No se pudo cargar execution.js');};
      document.body.appendChild(execution);
    };
    core.onerror=function(){console.error('No se pudo cargar app-core.js');};
    document.body.appendChild(core);
  },0);
})();

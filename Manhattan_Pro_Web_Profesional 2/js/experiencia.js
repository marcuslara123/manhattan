
/* Radar Manhattan: micro-experiencia interactiva sin dependencias externas */
(() => {
  if (document.getElementById('mp-radar')) return;
  const root = document.createElement('div');
  root.innerHTML = `
    <button class="mp-launcher" type="button" aria-haspopup="dialog" aria-controls="mp-radar">
      <span class="mp-launcher-mark">M</span><span><small>EXPERIENCIA INTERACTIVA</small>Activa tu modo PRO ↗</span>
    </button>
    <div class="mp-overlay" id="mp-radar" aria-hidden="true">
      <section class="mp-panel" role="dialog" aria-modal="true" aria-labelledby="mp-title">
        <button class="mp-close" type="button" aria-label="Cerrar">×</button>
        <p class="mp-kicker">MANHATTAN PRO · RADAR DE OPORTUNIDADES</p>
        <h2 id="mp-title">Toda gran idea<br>comienza con una <em>decisión.</em></h2>
        <p class="mp-lead">Responde tres preguntas rápidas. Diseñaremos una ruta inicial para convertir tu objetivo en un próximo paso concreto.</p>
        <div class="mp-progress" aria-label="Progreso"><span class="active"></span><span></span><span></span></div>
        <div class="mp-content" aria-live="polite"></div>
      </section>
    </div>`;
  document.body.appendChild(root);
  const launcher = root.querySelector('.mp-launcher');
  if (launcher) {
    Object.assign(launcher.style, {
      position: 'fixed',
      zIndex: '2000',
      right: '26px',
      bottom: '25px',
      top: 'auto',
      left: 'auto'
    });
  }
  const overlay=root.querySelector('.mp-overlay'), content=root.querySelector('.mp-content');
  const bars=[...root.querySelectorAll('.mp-progress span')];
  const answers={goal:null,stage:null,priority:null};
  let step=0;
  const questions=[
    {key:'goal',label:'01 / TU OBJETIVO',title:'¿Qué te gustaría activar hoy?',options:[
      ['↗','Hacer crecer mi negocio','growth'],['◇','Explorar una inversión','investment'],['✦','Crear un evento memorable','event'],['◉','Potenciar mi marca con contenido','media']]},
    {key:'stage',label:'02 / TU PUNTO DE PARTIDA',title:'¿En qué etapa está tu idea?',options:[
      ['◎','Tengo una idea y quiero ordenarla','idea'],['◷','Ya estoy trabajando en ella','active'],['↗','Busco escalar o expandirme','scale'],['✧','Necesito un aliado estratégico','partner']]},
    {key:'priority',label:'03 / TU FOCO',title:'¿Qué sería más valioso para ti ahora?',options:[
      ['⌁','Claridad y planificación','strategy'],['＋','Conexiones y oportunidades','connections'],['⚡','Ejecución y resultados','execution'],['▣','Una propuesta integral','integral']]}
  ];
  const recommendations={
    growth:{name:'Desarrollo comercial',desc:'El siguiente paso es ordenar tu oportunidad comercial, detectar palancas de crecimiento y definir acciones para avanzar.',href:'desarrollo_comercial.html',cta:'Explorar desarrollo comercial'},
    investment:{name:'Inversiones',desc:'Te proponemos comenzar por estructurar la iniciativa, revisar sus antecedentes y conversar sobre su potencial y posibles alianzas.',href:'inversiones.html',cta:'Explorar inversiones'},
    event:{name:'Producción de eventos',desc:'Podemos transformar tu objetivo en una experiencia: concepto, planificación, coordinación y producción de principio a fin.',href:'eventos.html',cta:'Explorar eventos'},
    media:{name:'Marketing audiovisual',desc:'El primer paso es alinear tu mensaje, identidad y audiencia para crear contenido que comunique y genere conexión.',href:'marketing.html',cta:'Explorar marketing audiovisual'}
  };
  function render(){
    bars.forEach((b,i)=>b.classList.toggle('active',i<=step));
    const q=questions[step];
    content.innerHTML=`<div class="mp-step-label">${q.label}</div><h3 class="mp-question">${q.title}</h3><div class="mp-options">${q.options.map(([icon,label,value])=>`<button class="mp-option" type="button" data-value="${value}"><span>${icon}</span>${label}</button>`).join('')}</div><div class="mp-controls"><button class="mp-back" type="button" ${step===0?'disabled':''}>${step===0?'':'← Volver'}</button><span style="color:#aaa397;font:600 10px 'DM Sans'">${step+1} DE 3</span></div>`;
    content.querySelectorAll('.mp-option').forEach(btn=>btn.addEventListener('click',()=>{
      answers[q.key]=btn.dataset.value;
      if(step<2){step++;render()}else showResult();
    }));
    content.querySelector('.mp-back').addEventListener('click',()=>{if(step>0){step--;render()}});
  }
  function showResult(){
    const r=recommendations[answers.goal]||recommendations.growth;
    const stage=questions[1].options.find(o=>o[2]===answers.stage)?.[1]||'';
    const priority=questions[2].options.find(o=>o[2]===answers.priority)?.[1]||'';
    const brief=`Hola, Manhattan Pro. Completé el Radar de Oportunidades. Mi objetivo: ${r.name}. Etapa: ${stage}. Prioridad: ${priority}. Me gustaría conversar sobre los próximos pasos.`;
    const mail=`mailto:contactos.manhattan.pro@gmail.com?subject=${encodeURIComponent('Mi ruta Manhattan Pro')}&body=${encodeURIComponent(brief)}`;
    bars.forEach(b=>b.classList.add('active'));
    content.innerHTML=`<div class="mp-step-label">TU RUTA MANHATTAN · RESULTADO</div><h3 class="mp-question">Tu próximo movimiento empieza aquí.</h3><div class="mp-result"><span class="mp-result-tag">ÁREA RECOMENDADA</span><h3>${r.name}</h3><p>${r.desc}</p></div><p style="color:#aaa397;font:12px/1.7 'DM Sans'">Tu punto de partida: <strong style="color:#eee">${stage}</strong><br>Tu prioridad: <strong style="color:#eee">${priority}</strong></p><div class="mp-result-actions"><a class="mp-primary" href="${r.href}">${r.cta} ↗</a><a class="mp-secondary" href="${mail}">Enviar mi ruta ↗</a></div><div class="mp-controls"><button class="mp-restart" type="button">↻ Volver a empezar</button><span style="color:#aaa397;font:600 10px 'DM Sans'">RADAR COMPLETADO</span></div><p class="mp-footnote">Este resultado es una orientación inicial basada en tus respuestas, no una evaluación comercial ni financiera.</p>`;
    content.querySelector('.mp-restart').addEventListener('click',()=>{step=0;Object.keys(answers).forEach(k=>answers[k]=null);render()});
  }
  function open(){overlay.classList.add('is-open');overlay.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';render();root.querySelector('.mp-close').focus()}
  function close(){overlay.classList.remove('is-open');overlay.setAttribute('aria-hidden','true');document.body.style.overflow='';root.querySelector('.mp-launcher').focus()}
  root.querySelector('.mp-launcher').addEventListener('click',open);
  root.querySelector('.mp-close').addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay.classList.contains('is-open'))close()});
})();

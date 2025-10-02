// Tema y elementos
const THEME_KEY='eva_demo_theme'; document.documentElement.setAttribute('data-theme', localStorage.getItem(THEME_KEY)||'dark');
const chat=document.getElementById('chat'), input=document.getElementById('input'), sendBtn=document.getElementById('sendBtn');
const typing=document.getElementById('typing'), btnTheme=document.getElementById('btnTheme'), btnNews=document.getElementById('btnNews'), btnClear=document.getElementById('btnClear'), btnLoadNews=document.getElementById('btnLoadNews');
const sideStatus=document.getElementById('sideStatus'), newsList=document.getElementById('newsList');
const PREF_KEY='eva_demo_messages_v4';

function persist(){ localStorage.setItem(PREF_KEY, chat.innerHTML); }
function restore(){ const html=localStorage.getItem(PREF_KEY); if(html) chat.innerHTML=html; }
function setTyping(on){ typing.style.display = on ? 'block' : 'none'; }
function addMsg(who, text, html=false){ const w=document.createElement('div'); w.className='msg '+who; const b=document.createElement('div'); b.className='bubble'; if(html) b.innerHTML=text; else b.textContent=text; w.appendChild(b); chat.appendChild(w); chat.scrollTop=chat.scrollHeight; persist(); }
function chip(text, onclick){ const el=document.createElement('span'); el.className='chip'; el.textContent=text; el.onclick=onclick; return el; }
function addCard(html){ const w=document.createElement('div'); w.className='msg eva'; const b=document.createElement('div'); b.className='bubble'; b.innerHTML='<div class="card">'+html+'</div>'; w.appendChild(b); chat.appendChild(w); chat.scrollTop=chat.scrollHeight; persist(); }
function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
function simulateThinking(){ setTyping(true); return sleep(350+Math.random()*500).then(()=>setTyping(false)); }

// Datos mock
const KB={
  cursos:["Marketing Digital II","Customer Experience","User Experience","Prospectiva Estratégica"],
  entregas:{
    "Marketing Digital II":[{actividad:"Ensayo 1",fecha:"2025-10-15",hora:"23:59",link:"#"},{actividad:"Proyecto final",fecha:"2025-11-05",hora:"23:59",link:"#"}],
    "Customer Experience":[{actividad:"Caso 2",fecha:"2025-10-22",hora:"23:59",link:"#"}],
    "User Experience":[{actividad:"Test de usuarios",fecha:"2025-10-18",hora:"23:59",link:"#"}],
    "Prospectiva Estratégica":[{actividad:"Escenarios 2030",fecha:"2025-10-28",hora:"23:59",link:"#"}]
  },
  notas:{
    "Marketing Digital II":{periodo:"2025-Q1",promedio:4.3,detalle:[{actividad:"Ensayo 1",nota:4.5},{actividad:"Quiz 1",nota:4.2}]},
    "Customer Experience":{periodo:"2025-Q1",promedio:4.6,detalle:[{actividad:"Caso 1",nota:4.7}]},
    "User Experience":{periodo:"2025-Q1",promedio:4.1,detalle:[{actividad:"TP1",nota:4.0}]},
    "Prospectiva Estratégica":{periodo:"2025-Q1",promedio:4.4,detalle:[{actividad:"Mapa actores",nota:4.5}]}
  },
  eventos:[{titulo:"Webinar CX",fecha:"2025-10-10",link:"#"},{titulo:"Workshop UX",fecha:"2025-10-18",link:"#"}],
  mediosPago:["Tarjeta de crédito","Transferencia bancaria","PayPal"]
};
const TICKETS={}, RESERVAS={}; let ticketN=123, reservaN=1;

// NLU reglas
const state={pending:null,slots:{},lastIntent:null};
const INTENTS=[
  {name:'fechas_entregas', test:/fecha|vence|deadline|entrega/i},
  {name:'pedir_extension', test:/pr[oó]rroga|extensi[oó]n|no llego|necesito m[aá]s tiempo/i},
  {name:'ver_calificaciones', test:/nota|calificaci[oó]n|promedio/i},
  {name:'agendar_tutoria', test:/tutor[ií]a|asesor[ií]a|reservar cita/i},
  {name:'certificados', test:/certificado|constancia|historial acad[eé]mico/i},
  {name:'soporte_acceso', test:/contrase[nñ]a|no puedo entrar|error 403|no carga|soporte|acceso/i},
  {name:'bienestar', test:/estres|estr[eé]s|ansiedad|ansioso|frustrad|me siento mal|apoyo/i},
  {name:'eventos', test:/evento|webinar|workshop|calendario/i},
  {name:'estado_tramite', test:/estado.*(tr[aá]mite|ticket)|seguimiento|caso/i},
  {name:'matricula_pagos', test:/m[aá]tricula|pago|factura|cuotas|saldo|medios/i},
  {name:'noticias_eude', test:/noticia|actualidad|novedad|eude\s*news|eude\s*noticias/i}
];
function detectIntent(t){ for(const i of INTENTS){ if(i.test.test(t)) return i.name } return 'fallback'; }
function parseAsignatura(t){ const lo=t.toLowerCase(); for(const c of KB.cursos) if(lo.includes(c.toLowerCase())) return c; return null; }

const HANDLERS={
  noticias_eude: async()=>{ addMsg('eva','Busco las últimas noticias en eude.es…'); await fetchEudeNews(); },
  fechas_entregas: async(t)=>{ const asig=state.slots.asignatura||parseAsignatura(t); if(!asig){ state.pending='fechas_entregas'; state.slots={}; addMsg('eva','¿De qué asignatura quieres ver las próximas fechas?'); const c=document.createElement('div'); c.className='chips'; KB.cursos.forEach(x=>c.appendChild(chip(x,()=>userSays(x)))); addCard(c.outerHTML); return;} const lista=KB.entregas[asig]||[]; if(!lista.length){ addMsg('eva','No encuentro entregas registradas en '+asig+'.'); return;} let html='<h4>Próximas entregas en <b>'+asig+'</b></h4><div class="list">'; lista.forEach(it=>{ html+='<div class="row"><div><b>'+it.actividad+'</b><div class="tag">'+it.fecha+' · '+it.hora+'</div></div><a class="cta secondary" href="'+it.link+'">Abrir</a></div>'; }); html+='</div>'; addCard(html); state.pending=null; state.slots={}; },
  pedir_extension: async(t)=>{ const need=['asignatura','actividad','fecha_propuesta','motivo']; for(const k of need) if(!state.slots[k]){ state.pending='pedir_extension'; const p={asignatura:'¿De qué asignatura es la entrega?',actividad:'¿Qué actividad necesitas extender?',fecha_propuesta:'¿Para qué fecha propones la nueva entrega? (AAAA-MM-DD)',motivo:'¿Cuál es el motivo principal? (salud, laborales, técnicos, otros)'}; addMsg('eva',p[k]); if(k==='asignatura'){ const c=document.createElement('div'); c.className='chips'; KB.cursos.forEach(x=>c.appendChild(chip(x,()=>userSays(x)))); addCard(c.outerHTML);} return;} const id='EXT-2025-'+(++ticketN); addCard('<h4>Solicitud enviada</h4><div class="list"><div><b>Ticket:</b> '+id+'</div><div><b>Asignatura:</b> '+state.slots.asignatura+'</div><div><b>Actividad:</b> '+state.slots.actividad+'</div><div><b>Fecha propuesta:</b> '+state.slots.fecha_propuesta+'</div><div><b>Motivo:</b> '+state.slots.motivo+'</div><div class="tag">SLA estimado: 48 h</div></div>'); TICKETS[id]={estado:'En revisión'}; state.pending=null; state.slots={}; },
  ver_calificaciones: async(t)=>{ const asig=state.slots.asignatura||parseAsignatura(t); if(!asig){ state.pending='ver_calificaciones'; state.slots={}; addMsg('eva','¿De qué asignatura quieres ver tus notas?'); const c=document.createElement('div'); c.className='chips'; KB.cursos.forEach(x=>c.appendChild(chip(x,()=>userSays(x)))); addCard(c.outerHTML); return;} const info=KB.notas[asig]; if(!info){ addMsg('eva','No encontré notas en '+asig+'.'); state.pending=null; state.slots={}; return;} let html='<h4>Notas en <b>'+asig+'</b> ('+info.periodo+')</h4><div class="list">'; info.detalle.forEach(d=>{ html+='<div class="row"><div>'+d.actividad+'</div><div><b>'+d.nota+'</b></div></div>'; }); html+='<div class="tag">Promedio: <b>'+info.promedio+'</b></div></div>'; addCard(html); state.pending=null; state.slots={}; },
  agendar_tutoria: async(t)=>{ const need=['profesor','datetime_inicio','datetime_fin']; for(const k of need) if(!state.slots[k]){ state.pending='agendar_tutoria'; const p={profesor:'¿Con qué profesor te gustaría reunirte? (ej. Juan Pérez)',datetime_inicio:'¿Qué día y hora te viene bien? (AAAA-MM-DD HH:mm)',datetime_fin:'¿Hasta qué hora? (AAAA-MM-DD HH:mm)'}; addMsg('eva',p[k]); return;} const id='CAL-'+(String(++reservaN).padStart(3,'0')); RESERVAS[id]={...state.slots}; addCard('<h4>Tutoría reservada</h4><div class="list"><div><b>ID:</b> '+id+'</div><div><b>Profesor:</b> '+state.slots.profesor+'</div><div><b>Inicio:</b> '+state.slots.datetime_inicio+'</div><div><b>Fin:</b> '+state.slots.datetime_fin+'</div><a class="cta">Abrir enlace de Teams</a></div>'); state.pending=null; state.slots={}; },
  certificados: async(t)=>{ const need=['tipo_documento','idioma']; for(const k of need) if(!state.slots[k]){ state.pending='certificados'; const p={tipo_documento:'¿Qué documento necesitas? (Constancia / Certificado de notas / Matrícula)', idioma:'¿En qué idioma (español/inglés)?'}; addMsg('eva',p[k]); return;} addCard('<h4>Documento listo</h4><div class="tag">Tipo: '+state.slots.tipo_documento+' • Idioma: '+state.slots.idioma+'</div><button class="cta secondary" onclick="alert(\'Descarga simulada\')">Descargar PDF</button>'); state.pending=null; state.slots={}; },
  soporte_acceso: async(t)=>{ const need=['plataforma','sintoma']; for(const k of need) if(!state.slots[k]){ state.pending='soporte_acceso'; const p={plataforma:'¿En qué plataforma tienes el problema? (LMS/Teams/Zoom)',sintoma:'Describe el síntoma (no carga, error 403, credenciales, video no reproduce, etc.)'}; addMsg('eva',p[k]); return;} addCard('<h4>Recetas rápidas</h4><div class="list"><div>• Limpia caché y cookies; usa Chrome actualizado.</div><div>• Restablece tu contraseña en el LMS.</div><div>• Verifica tu conexión/red corporativa.</div></div><button class="cta" onclick="crearTicket()">Sigue el problema — crear ticket</button>'); window.crearTicket=()=>{ const id='HD-2025-'+(++ticketN); TICKETS[id]={estado:'En trámite'}; addCard('<h4>Ticket creado</h4><div class="list"><div><b>ID:</b> '+id+'</div><div class="tag">Te avisaremos por correo.</div></div>'); }; state.pending=null; state.slots={}; },
  bienestar: async()=>{ addCard('<h4>Estoy contigo</h4><div class="list"><div>Respiremos 10 segundos juntos. Inhala 4s, mantén 2s, exhala 6s.</div><div>Prioriza: elige la entrega más cercana y define el primer paso de 10 minutos.</div><div>¿Agendamos una tutoría breve o prefieres hablar con bienestar estudiantil?</div></div><div class="chips" id="chipsBienestar"></div>'); setTimeout(()=>{ const c=document.getElementById('chipsBienestar'); if(!c) return; c.appendChild(chip('Agendar tutoría',()=>userSays('Agendar tutoría con el profesor de CX'))); c.appendChild(chip('Contactar bienestar',()=>addMsg('eva','He escalado tu caso a bienestar estudiantil. Te contactarán hoy.'))); },0); },
  eventos: async()=>{ let html='<h4>Próximos eventos</h4><div class="list">'; KB.eventos.forEach(e=>{ html+='<div class="row"><div><b>'+e.titulo+'</b><div class="tag">'+e.fecha+'</div></div><a class="cta secondary" href="'+e.link+'">Inscribirme</a></div>'; }); html+='</div>'; addCard(html); },
  estado_tramite: async()=>{ const id=state.slots.ticket_id; if(!id){ state.pending='estado_tramite'; addMsg('eva','¿Cuál es tu número de ticket? (ej. HD-2025-0123)'); return; } const item=TICKETS[id]||{estado:'No encontrado'}; addCard('<h4>Estado de tu caso</h4><div class="list"><div><b>'+id+'</b></div><div class="tag">'+item.estado+'</div></div>'); state.pending=null; state.slots={}; },
  matricula_pagos: async()=>{ const oper=state.slots.operacion; if(!oper){ state.pending='matricula_pagos'; addMsg('eva','¿Quieres consultar <b>saldo</b>, ver <b>medios</b> de pago o descargar <b>factura</b>?',true); const c=document.createElement('div'); c.className='chips'; ['saldo','medios','factura'].forEach(x=>c.appendChild(chip(x,()=>userSays(x)))); addCard(c.outerHTML); return;} if(oper==='saldo'){ addCard('<h4>Tu saldo</h4><div class="list"><div>Periodo: 2025-Q1</div><div><b>USD 1,200.00</b></div></div>'); } else if(oper==='medios'){ addCard('<h4>Medios de pago</h4><div class="list"><div>• Tarjeta de crédito</div><div>• Transferencia bancaria</div><div>• PayPal</div></div>'); } else if(oper==='factura'){ addCard('<h4>Factura</h4><div class="list"><div>Periodo: 2025-Q1</div><button class="cta secondary" onclick="alert(\'Descarga simulada\')">Descargar PDF</button></div>'); } else { addMsg('eva','Operación no reconocida. Usa: saldo | medios | factura.'); } state.pending=null; state.slots={}; },
  fallback: async()=>{ const hits=[{title:'Reglamento Académico',snippet:'Plazos, evaluaciones y apelaciones…'},{title:'FAQ Becas',snippet:'Requisitos, fechas y renovación…'}]; let html='<h4>Esto es lo más parecido que encontré</h4><div class="list">'; hits.forEach(h=>{ html+='<div><b>'+h.title+'</b><div class="tag">'+h.snippet+'</div></div>'; }); html+='</div>'; addCard(html); }
};

function detectAndRun(t){ const intent=detectIntent(t); state.lastIntent=intent; state.slots={}; state.pending=null; simulateThinking().then(()=>HANDLERS[intent](t)); }

function userSays(text){
  if(!text) return; addMsg('user', text); const t=text.trim();
  if(state.pending){ const p=state.pending;
    switch(p){
      case 'fechas_entregas':
      case 'ver_calificaciones': state.slots.asignatura=parseAsignatura(t)||t; break;
      case 'pedir_extension': for(const k of ['asignatura','actividad','fecha_propuesta','motivo']) if(!state.slots[k]){state.slots[k]=t; break;} break;
      case 'agendar_tutoria': for(const k of ['profesor','datetime_inicio','datetime_fin']) if(!state.slots[k]){state.slots[k]=t; break;} break;
      case 'certificados': for(const k of ['tipo_documento','idioma']) if(!state.slots[k]){state.slots[k]=t; break;} break;
      case 'soporte_acceso': for(const k of ['plataforma','sintoma']) if(!state.slots[k]){state.slots[k]=t; break;} break;
      case 'estado_tramite': state.slots.ticket_id=t; break;
      case 'matricula_pagos': state.slots.operacion=t.toLowerCase(); break;
    }
    simulateThinking().then(()=>HANDLERS[p](t)); return;
  }
  detectAndRun(t);
}

// EUDE news (simple, con fallback lector)
async function fetchEudeNews(){
  newsList.innerHTML=''; sideStatus.textContent='cargando…';
  const target='https://www.eude.es/noticias/';
  try{
    // Fallback directo a lector público (CORS-safe) para demo
    const prox='https://r.jina.ai/http://www.eude.es/noticias/';
    const r=await fetch(prox); if(!r.ok) throw new Error('No se pudo leer noticias');
    const text=await r.text();
    const urls=[...text.matchAll(/https?:\/\/www\.eude\.es\/[\S]+/g)].map(m=>m[0]);
    const uniq=[...new Set(urls.filter(u=>u.includes('/noticias/')||u.includes('/blog/')))].slice(0,8);
    if(!uniq.length) throw new Error('Sin URLs');
    uniq.forEach(u=>{ const div=document.createElement('div'); div.className='news-item'; div.innerHTML='<a href="'+u+'" target="_blank" rel="noopener">'+u+'</a>'; newsList.appendChild(div); });
    sideStatus.textContent='';
    addMsg('eva','Te dejé titulares/enlaces recientes de EUDE en la barra lateral.');
  }catch(e){
    sideStatus.textContent='';
    const div=document.createElement('div'); div.className='news-item'; div.textContent='No pude leer la página de noticias (CORS/cambios). Abre eude.es/noticias.'; newsList.appendChild(div);
  }
}

// Controles UI
sendBtn.onclick=()=>{ userSays(input.value); input.value=''; input.focus(); };
input.addEventListener('keydown', e=>{ if(e.key==='Enter') sendBtn.click(); });
btnTheme.onclick=()=>{ const cur=document.documentElement.getAttribute('data-theme')||'dark'; const next=cur==='dark'?'light':'dark'; document.documentElement.setAttribute('data-theme',next); localStorage.setItem(THEME_KEY,next); };
btnNews.onclick=()=>fetchEudeNews();
btnLoadNews.onclick=()=>fetchEudeNews();
btnClear.onclick=()=>{ chat.innerHTML=''; persist(); welcome(); };

// Bienvenida
function welcome(){
  addMsg('eva',"¡Hola! Soy EVA. Puedo ayudarte con:\n• Fechas de entrega\n• Prórrogas\n• Notas\n• Tutorías\n• Certificados\n• Soporte\n• Bienestar\n• Eventos\n• Estado de trámites\n• Pagos\n\nAdemás, puedo traer Noticias de EUDE (pide “noticias”).");
  const w=document.createElement('div'); w.className='chips';
  ['Ver fechas','Pedir prórroga','Ver notas','Agendar tutoría','Certificados','Soporte','Eventos','Pagos','Noticias EUDE'].forEach(c=>w.appendChild(chip(c,()=>userSays(c))));
  addCard(w.outerHTML);
}

if(localStorage.getItem(PREF_KEY)){ restore(); } else { welcome(); }

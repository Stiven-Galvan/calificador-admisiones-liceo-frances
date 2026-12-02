import { ASSESSMENTS, SCALES, LEVEL_NAMES, DECISION_NAMES, validateRatings, buildAssessmentReport, normalizePlacement, describePlacement, PLACEMENT_GRADES } from './preschool-assessment.js';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uuid=()=>{const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;};
const date=value=>new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Bogota'}).format(new Date(value));
const reference=r=>`PRE-${new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'America/Bogota'}).format(new Date(r.created_at))}-${String(r.id).padStart(6,'0')}`;
const drafts={};let ratings={},currentLevel='prekinder',snapshot=null,busy=false,locked=false,currentRecord=null;
const initialLevel=new URLSearchParams(location.search).get('nivel');if(Object.hasOwn(LEVEL_NAMES,initialLevel))currentLevel=initialLevel;
$('preschool-level').value=currentLevel;
const dateParts=Object.fromEntries(new Intl.DateTimeFormat('en',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(part=>[part.type,part.value]));
$('registration-date').value=`${dateParts.year}-${dateParts.month}-${dateParts.day}`;
function progress(){const count=ASSESSMENTS[currentLevel].filter(item=>Object.hasOwn(SCALES,ratings[item.id])).length;$('assessment-status').textContent=`${count} de ${ASSESSMENTS[currentLevel].length} habilidades registradas`;}
function renderAssessment(){
 $('preschool-pdf').href=`prueba-${currentLevel}.pdf`;
 const items=ASSESSMENTS[currentLevel],areas=[...new Set(items.map(item=>item.area))];
 $('assessment-areas').innerHTML=areas.map(area=>`<section class="card guided-area"><h3>${esc(area)}</h3>${items.filter(item=>item.area===area).map(item=>`<fieldset class="skill-row" data-skill="${item.id}"><legend><small>Actividad ${item.activity}</small>${esc(item.label)}</legend><div class="skill-options">${Object.entries(SCALES).map(([key,scale])=>`<label class="skill-choice ${key}"><input type="radio" name="skill-${item.id}" value="${key}" ${ratings[item.id]===key?'checked':''}><span>${esc(scale.label)}</span></label>`).join('')}</div></fieldset>`).join('')}</section>`).join('');progress();
}
$('assessment-areas').addEventListener('change',event=>{const field=event.target.closest('[data-skill]');if(!field||locked)return;ratings[field.dataset.skill]=event.target.value;field.classList.remove('missing-skill');$('registration-error').textContent='';progress();});
$('preschool-level').addEventListener('change',()=>{
 drafts[currentLevel]={ratings:{...ratings},placement:placementInput()};currentLevel=$('preschool-level').value;
 ratings={...(drafts[currentLevel]?.ratings||{})};const savedPlacement=drafts[currentLevel]?.placement;$('placement-kind').value=savedPlacement?.kind||'';$('placement-target').value=savedPlacement?.target||'';syncPlacementFields();renderAssessment();$('registration-error').textContent='';
});
function placementInput(){return $('placement-kind').value?{kind:$('placement-kind').value,target:$('placement-target').value}:undefined;}
function syncPlacementFields(){
 const kind=$('placement-kind').value,target=$('placement-target');target.setCustomValidity('');
 $('placement-target-field').hidden=!kind||kind==='pendiente';target.required=kind==='inferior'||kind==='superior';target.readOnly=kind==='aspira';
 if(kind==='aspira')target.value=LEVEL_NAMES[currentLevel];else if(!kind||kind==='pendiente')target.value='';
 const rank=PLACEMENT_GRADES.indexOf(LEVEL_NAMES[currentLevel]);
 $('placement-grades').innerHTML=PLACEMENT_GRADES.filter((grade,i)=>kind==='inferior'?i<rank:kind==='superior'?i>rank:true).map(grade=>`<option value="${esc(grade)}"></option>`).join('');
}
$('placement-kind').addEventListener('change',()=>{$('placement-target').value='';syncPlacementFields();});
$('placement-target').addEventListener('input',()=>{$('placement-target').setCustomValidity('');});
$('guided-form').addEventListener('submit',event=>event.preventDefault());
function lockFields(value){locked=value;$('preschool-level').disabled=value;document.querySelectorAll('#guided-form input,#guided-form select,#guided-form textarea,#guided-form [data-decision]').forEach(field=>field.disabled=value);}
function validate(){
 if(!$('guided-form').reportValidity())return false;
 if(!$('registration-name').value.trim()){$('registration-error').textContent='Escribe el nombre completo del estudiante.';$('registration-name').focus();return false;}
 if(!validateRatings(currentLevel,ratings)){
  const missing=ASSESSMENTS[currentLevel].find(item=>!Object.hasOwn(SCALES,ratings[item.id]));
  $('registration-error').textContent='Selecciona una opción por habilidad. Si no se pudo valorar, marca No observado.';
  const field=document.querySelector(`[data-skill="${missing.id}"]`);field.classList.add('missing-skill');field.scrollIntoView({behavior:'smooth',block:'center'});field.querySelector('input').focus({preventScroll:true});return false;
 }
 try{normalizePlacement(currentLevel,placementInput());}catch(error){$('placement-target').setCustomValidity(error.message);$('placement-target').reportValidity();return false;}
 return true;
}
async function register(decision,retry=false){
 if(busy||(!retry&&locked))return;
 if(!retry){if(!validate())return;snapshot={requestId:uuid(),student:$('registration-name').value.trim().replace(/\s+/g,' '),teacher:$('registration-teacher').value.trim(),period:'',level:currentLevel,decision,observations:{general:''},assessment:{version:1,date:$('registration-date').value,ratings:{...ratings}},...(placementInput()?{placement:normalizePlacement(currentLevel,placementInput())}:{})};}
 if(!snapshot)return;busy=true;lockFields(true);$('retry-registration').hidden=true;$('registration-error').textContent='Registrando y generando el informe…';let confirmedRejection=false;
 try{
  const response=await fetch('/api/preescolar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot)});
  confirmedRejection=response.status>=400&&response.status<500;
  const body=await response.json();if(!response.ok)throw new Error(body.error||'No fue posible registrar la valoración.');
  if(!body.record?.id)throw new Error('No se recibió la confirmación del registro. Vuelve a intentarlo.');
  currentRecord=body.record;const report=body.analysis||buildAssessmentReport(snapshot.level,snapshot.assessment.ratings,snapshot.observations.general,snapshot.decision);
  snapshot=null;$('registration-error').textContent='';renderReport(currentRecord,report);$('generated-report').hidden=false;$('generated-report').focus({preventScroll:true});$('generated-report').scrollIntoView({behavior:'smooth',block:'start'});if(currentRecord.decision==='pendiente'){$('verdict-student').textContent='Estudiante: '+currentRecord.student;$('verdict-status').textContent='';$('verdict-dialog').showModal();}
 }catch(error){
  $('registration-error').textContent=error.message||'No pudimos confirmar el registro.';
  if(confirmedRejection){snapshot=null;lockFields(false);}else{$('registration-error').textContent+=' Reintenta el mismo registro para confirmarlo sin duplicarlo.';$('retry-registration').hidden=false;}
 }finally{busy=false;}
}
document.querySelectorAll('[data-decision]').forEach(button=>button.addEventListener('click',()=>register(button.dataset.decision)));
$('retry-registration').addEventListener('click',()=>register(null,true));
function renderReport(record,report){
 const assessment=JSON.parse(record.assessment||'{}');
 const presented=assessment.date?new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeZone:'America/Bogota'}).format(new Date(assessment.date+'T12:00:00-05:00')):date(record.created_at);
 const placement=describePlacement(record.level,JSON.parse(record.placement||'{}'));
 const placementHtml=placement?`<section class="card guided-report-section"><h2>Recomendación del grado de ingreso</h2><p>${esc(placement.text)}</p>${placement.reason?`<p class="manual-notes">${esc(placement.reason)}</p>`:''}</section>`:'';
 const areas=[...new Set(report.rows.map(row=>row.area))];
 $('generated-report').innerHTML=`<div class="report-institution"><strong>Liceo Francés Jean Du Plessis</strong><span>Proceso de admisión</span></div><div class="report-hero guided-report-hero"><div><div class="eyebrow">INFORME DE RESULTADO PRUEBA DE ADMISIÓN</div><h2>Estudiante: ${esc(record.student)}</h2><p>Grado: ${esc(report.level)} · ${esc(presented)}</p><p>Docente: ${esc(record.teacher||'No registrado')}${record.period?' · Periodo: '+esc(record.period):''}</p><p>Radicado ${esc(reference(record))}</p></div><div class="decision-result">${esc(DECISION_NAMES[record.decision])}</div></div><div class="report-actions"><button class="button primary" type="button" id="download-result-pdf">Descargar informe en PDF</button><button class="button subtle" type="button" id="new-evaluation">Valorar otro estudiante</button></div><p id="pdf-download-status" role="status"></p>
 <section class="card guided-report-section"><h2>Análisis automático de los indicadores</h2><p>${esc(report.overview)}</p><p>Autónomo: ${report.counts.autonomo} · Con apoyo: ${report.counts.apoyo} · En proceso: ${report.counts.proceso} · No observado: ${report.counts.no_observado}.</p><p>No observado indica que falta evidencia; no se interpreta como dificultad.</p></section>
 ${areas.map(area=>`<section class="card guided-report-section"><h2>${esc(area)}</h2><p>${esc(report.areas.find(item=>item.name===area)?.narrative||'')}</p><div class="table-wrap"><table><thead><tr><th>Indicador observado</th><th>Desempeño registrado</th></tr></thead><tbody>${report.rows.filter(row=>row.area===area).map(row=>`<tr><td>${esc(row.label)}<small>Actividad ${row.activity}</small></td><td>${esc(row.ratingLabel)}</td></tr>`).join('')}</tbody></table></div></section>`).join('')}
 <section class="card guided-report-section"><h2>Ejercicios de mejora y refuerzo según los resultados</h2>
 ${report.needs.length?`<p>Comiencen por los indicadores En proceso y continúen con los que requieren apoyo. Elijan una actividad por ocasión y ajusten el tiempo a la respuesta del estudiante.</p>${report.needs.map((item,index)=>`<article class="guided-need"><span class="guided-tag">${esc(item.area)} · ${esc(item.status)}</span><h3>${index+1}. ${esc(item.title)}</h3><p><strong>Ejercicio de refuerzo:</strong> ${esc(item.practice)}</p><p><strong>Cómo acompañarlo:</strong> ${esc(item.support)}</p><p><strong>Cómo revisar el avance:</strong> ${esc(item.progressCheck)}</p></article>`).join('')}`:`<p>${report.observed?'No se registraron indicadores Con apoyo o En proceso. Continúen practicando las habilidades logradas con ejemplos diferentes.':'Primero se necesita completar la observación de los indicadores para seleccionar ejercicios de refuerzo.'}</p>`}
 ${report.pending.length?'<p>Los indicadores No observados requieren una nueva oportunidad de valoración; no generan ejercicios por una supuesta dificultad.</p>':''}</section>
 <section class="card guided-report-section"><h2>Síntesis pedagógica</h2><p>${esc(report.conclusion)}</p></section>
 ${report.generalNotes?`<section class="card guided-report-section"><h2>Observaciones extra del docente</h2><p class="manual-notes">${esc(report.generalNotes)}</p></section>`:''}
 ${placementHtml}
 <section class="report-actions"><details><summary class="button subtle">Cambiar veredicto</summary><p>Elige la decisión de admisión. El checklist, el análisis y el acompañamiento se conservan.</p><div class="confirm-concept">${['aprobado','compromiso','negado'].map(value=>`<button type="button" class="button subtle" data-confirm-concept="${value}" ${record.decision===value?'disabled':''}>${esc(DECISION_NAMES[value])}</button>`).join('')}</div><p id="concept-status" role="status"></p></details></section><div class="report-endnote">Liceo Francés Jean Du Plessis · Informe de admisión</div>`;
 $('download-result-pdf').addEventListener('click',downloadPdf);$('new-evaluation').addEventListener('click',newEvaluation);
 document.querySelectorAll('[data-confirm-concept]').forEach(button=>button.addEventListener('click',()=>confirmConcept(button.dataset.confirmConcept)));
 window.dispatchEvent(new CustomEvent('admission-preschool-ready',{detail:{record,report}}));
}

async function confirmConcept(decision){
 if(busy||!currentRecord||!['aprobado','compromiso','negado'].includes(decision))return;
 busy=true;const buttons=[...document.querySelectorAll('[data-confirm-concept]')];buttons.forEach(button=>button.disabled=true);$('concept-status').textContent='Actualizando el veredicto…';
 try{
  const response=await fetch(`/api/preescolar/${currentRecord.id}/concepto`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({decision})});
  const body=await response.json();if(!response.ok)throw Error(body.error||'No fue posible confirmar el concepto.');
  currentRecord=body.record;renderReport(currentRecord,body.analysis);$('generated-report').focus({preventScroll:true});return true;
 }catch(error){if($('concept-status'))$('concept-status').textContent=error.message;buttons.forEach(button=>button.disabled=false);}
 finally{busy=false;}
}

async function downloadPdf(){
 if(!currentRecord)return;const button=$('download-result-pdf');button.disabled=true;$('pdf-download-status').textContent='Preparando PDF…';
 try{const response=await fetch(`/api/preescolar/${currentRecord.id}/pdf`,{cache:'no-store'});if(!response.ok){let message='No fue posible descargar el PDF. Intenta nuevamente.';try{message=(await response.json()).error||message;}catch{}throw new Error(message);}if(!(response.headers.get('content-type')||'').includes('application/pdf'))throw new Error('No se recibió un PDF válido. Inicia sesión e intenta de nuevo.');
  const url=URL.createObjectURL(await response.blob()),link=document.createElement('a');link.href=url;link.download=`Informe_${currentRecord.student.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,100)||'Estudiante'}.pdf`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);$('pdf-download-status').textContent='PDF listo. Revisa las descargas de tu navegador.';
 }catch(error){$('pdf-download-status').textContent=error.message;}finally{button.disabled=false;}
}
function newEvaluation(){window.dispatchEvent(new CustomEvent('admission-preschool-new'));
 currentRecord=null;snapshot=null;lockFields(false);ratings={};for(const key of Object.keys(drafts))delete drafts[key];$('registration-name').value='';$('placement-kind').value='';$('placement-target').value='';syncPlacementFields();$('registration-error').textContent='';$('retry-registration').hidden=true;$('generated-report').hidden=true;$('generated-report').innerHTML='';renderAssessment();$('registration-name').focus();$('guided-form').scrollIntoView({behavior:'smooth',block:'start'});
}
syncPlacementFields();renderAssessment();

const verdictButtons=['verdict-accept','verdict-commitment','verdict-deny'];
for(const [id,decision] of [['verdict-accept','aprobado'],['verdict-commitment','compromiso'],['verdict-deny','negado']])$(id).onclick=async()=>{
 if(busy)return;verdictButtons.forEach(key=>$(key).disabled=true);$('verdict-status').textContent='Guardando el veredicto…';
 try{if(await confirmConcept(decision)){$('verdict-dialog').close();$('verdict-status').textContent='';}else $('verdict-status').textContent=$('concept-status')?.textContent||'No se pudo guardar. Intenta de nuevo.';}
 finally{verdictButtons.forEach(key=>$(key).disabled=false);}
};
$('verdict-review').onclick=()=>$('verdict-dialog').close();

import {requireStaff} from './cloud-client.js';
import {buildAssessmentReport,validateRatings,normalizePlacement} from './preschool-assessment.js';
const result=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
const grades={prekinder:'Prekínder',kinder:'Kínder',transicion:'Transición'};
export async function pagesRegister(input){
 try{
  await requireStaff();
  if(!grades[input.level]||!['pendiente','aprobado','compromiso','negado'].includes(input.decision)||!validateRatings(input.level,input.assessment?.ratings))return result({error:'Completa los indicadores de la valoración.'},400);
  if(!String(input.student||'').trim()||String(input.student).length>150)return result({error:'Escribe el nombre del estudiante.'},400);
  if(input.assessment.date!==undefined&&(!/^\d{4}-\d{2}-\d{2}$/.test(input.assessment.date)||!Number.isFinite(Date.parse(input.assessment.date+'T12:00:00Z'))))return result({error:'Revisa la fecha de presentación.'},400);
  const placement=normalizePlacement(input.level,input.placement);
  const record={id:input.requestId,student:input.student,level:input.level,decision:input.decision,teacher:input.teacher,period:input.period,created_at:new Date().toISOString(),assessment:JSON.stringify(input.assessment),observations:JSON.stringify(input.observations||{}),placement:JSON.stringify(placement||{})};
  return result({record,analysis:buildAssessmentReport(input.level,input.assessment.ratings,input.observations?.general||'',input.decision)});
 }catch(error){return result({error:error.message||'No se pudo guardar el registro. Reintenta con conexión a internet.'},503);}
}
export async function pagesConcept(previous,decision){
 try{
  await requireStaff();
  if(!['aprobado','compromiso','negado'].includes(decision))return result({error:'Selecciona un veredicto válido.'},409);
  const record={...previous,id:crypto.randomUUID(),decision,prior_report_id:previous.id};
  const assessment=JSON.parse(record.assessment),notes=JSON.parse(record.observations||'{}');
  return result({record,analysis:buildAssessmentReport(record.level,assessment.ratings,notes.general||'',decision)});
 }catch(error){return result({error:error.message},503);}
}
export async function pagesPdf(record){
 await requireStaff();
 const {createPreschoolResultPdf}=await import('./pages-pdf.js?v=20261202-1708');
 const bytes=await createPreschoolResultPdf(record);
 return new Response(bytes,{headers:{'Content-Type':'application/pdf'}});
}

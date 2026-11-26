import {requireStaff,saveStudent} from './cloud-client.js';
import {validateCloudStudent} from './cloud-student.js';
import {buildAssessmentReport,validateRatings,normalizePlacement} from './preschool-assessment.js';
const $=id=>document.getElementById(id);
const result=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
const grades={prekinder:'Prekínder',kinder:'Kínder',transicion:'Transición'};
export async function pagesRegister(input){
 try{
  await requireStaff();
  if(!grades[input.level]||!['pendiente','aprobado','compromiso','negado'].includes(input.decision)||!validateRatings(input.level,input.assessment?.ratings))return result({error:'Completa los indicadores de la valoración.'},400);
  const checked=validateCloudStudent({student:input.student,age:Number($('cloud-age').value),grade:grades[input.level],guardian:$('cloud-guardian').value,phone:$('cloud-phone').value,previous_school:$('cloud-school').value});
  if(checked.error)return result({error:checked.error},400);
  const placement=normalizePlacement(input.level,input.placement);
  const selected=new URLSearchParams(location.search).get('student');
  const row=await saveStudent(checked.value,selected&&/^[0-9a-f-]{36}$/i.test(selected)?selected:null,input.requestId);
  const record={id:input.requestId,cloud_student_id:row.id,student:input.student,level:input.level,decision:input.decision,teacher:input.teacher,period:input.period,created_at:new Date().toISOString(),assessment:JSON.stringify(input.assessment),observations:JSON.stringify(input.observations),placement:JSON.stringify(placement||{})};
  return result({record,analysis:buildAssessmentReport(input.level,input.assessment.ratings,input.observations.general,input.decision)});
 }catch(error){return result({error:error.message||'No se pudo guardar el registro. Reintenta con conexión a internet.'},503);}
}
export async function pagesConcept(previous,decision){
 try{
  await requireStaff();
  if(previous.decision!=='pendiente'||!['aprobado','compromiso','negado'].includes(decision))return result({error:'El concepto ya fue confirmado o no es válido.'},409);
  const record={...previous,id:crypto.randomUUID(),decision,prior_report_id:previous.id};
  const assessment=JSON.parse(record.assessment),notes=JSON.parse(record.observations);
  return result({record,analysis:buildAssessmentReport(record.level,assessment.ratings,notes.general||'',decision)});
 }catch(error){return result({error:error.message},503);}
}
export async function pagesPdf(record){
 await requireStaff();
 const {createPreschoolResultPdf}=await import('./pages-pdf.js');
 const bytes=await createPreschoolResultPdf(record);
 return new Response(bytes,{headers:{'Content-Type':'application/pdf'}});
}

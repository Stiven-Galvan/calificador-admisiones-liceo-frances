import{requireStaff,rest,saveEvaluation}from'./cloud-client.js';
const $=id=>document.getElementById(id);let student=null,pending=null,busy=false;const ids=new Map();
const grades={prekinder:'Prekínder',kinder:'Kínder',transicion:'Transición'};
const box=document.createElement('section');box.className='card cloud-controls';box.innerHTML='<button class="button subtle" id="cloud-preschool-save" disabled>Guardar informe en historial compartido</button><p id="cloud-preschool-status" role="status">Los informes de estudiantes registrados se guardan en el historial compartido. Puedes generar y descargar el informe antes de completar Registro.</p>';document.querySelector('main').append(box);
window.addEventListener('admission-preschool-ready',e=>{const key=e.detail.record.id+':'+e.detail.record.decision;if(!ids.has(key))ids.set(key,crypto.randomUUID());pending={...e.detail,id:ids.get(key),content:$('generated-report').innerHTML};$('cloud-preschool-save').disabled=false;save();});
$('cloud-preschool-save').onclick=save;
window.addEventListener('admission-preschool-new',()=>{student=null;pending=null;$('cloud-preschool-save').disabled=true;});
async function save(){
 if(!pending||busy)return;const work=pending,grade=grades[work.record.level];busy=true;$('cloud-preschool-save').disabled=true;
 try{
  await requireStaff();let row=student?.student===work.record.student&&student.grade===grade?student:null;
  if(!row){const rows=await rest('admission_students',new URLSearchParams({student:'eq.'+work.record.student,grade:'eq.'+grade,select:'id,student,grade',limit:'2'}));
   if(rows.length!==1){$('cloud-preschool-status').textContent=rows.length?'Informe generado. Hay varios registros con este nombre. Abre al estudiante correcto desde Registro para guardar el informe.':'Informe generado. Para guardarlo en el historial, registra al estudiante en Registro y abre su prueba desde allí. Puedes descargar este informe.';return;}
   row=rows[0];
  }
  student=row;const responses=await Promise.all(['style.css','preescolar.css'].map(x=>fetch(x)));
  const css=(await Promise.all(responses.map(x=>x.ok?x.text():Promise.reject(Error('No fue posible preparar el informe.'))))).join('\n');
  await saveEvaluation({id:work.id,student_id:row.id,grade,percentage:null,answers:JSON.parse(work.record.assessment||'{}'),snapshot:{record:work.record,analysis:work.report},report_html:'<!doctype html><html lang="es"><meta charset="utf-8"><title>Informe de preescolar</title><style>'+css+'.report-actions,.confirm-concept{display:none}body{display:block}main{max-width:1100px;margin:auto}</style><main>'+work.content+'</main></html>'});
  if(pending===work)$('cloud-preschool-status').textContent='Informe guardado en el historial compartido.';
 }catch(e){if(pending===work)$('cloud-preschool-status').textContent=e.message+' El informe sigue abierto; reintenta guardar antes de cerrar.';}
 finally{busy=false;$('cloud-preschool-save').disabled=!pending;if(pending!==work&&pending)save();}
}
(async()=>{try{await requireStaff();const id=new URLSearchParams(location.search).get('student');if(!id||!/^[0-9a-f-]{36}$/i.test(id))return;
 const rows=await rest('admission_students',new URLSearchParams({id:'eq.'+id,select:'id,student,grade'}));if(!rows[0])return;student=rows[0];
 const level=Object.keys(grades).find(key=>grades[key]===student.grade);if(level){$('preschool-level').value=level;$('preschool-level').dispatchEvent(new Event('change'));}
 $('registration-name').value=student.student;
}catch{}})();

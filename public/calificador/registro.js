import {GRADES,validateRegistration,defaultMessage,whatsappLink} from './registration-data.js';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let records=[],editing=null,requestId=crypto.randomUUID(),next=null,query='',loading=false,contact=null,searchVersion=0;
for(const grade of GRADES){const option=document.createElement('option');option.value=grade;option.textContent=grade;$('student-grade').append(option);}
function status(id,text,error=false){$(id).textContent=text;$(id).className=error?'error':'success';}
async function api(url,options){const response=await fetch(url,{...options,headers:{'Content-Type':'application/json',...options?.headers}});let data;try{data=await response.json();}catch{throw Error('No se pudo leer la respuesta. Revisa tu sesión e intenta de nuevo.');}if(!response.ok)throw Error(data.error||'No fue posible completar la solicitud.');return data;}
function render(){
 $('records-table').hidden=!records.length;
 $('records').innerHTML=records.map(r=>`<tr><td><strong>${esc(r.student)}</strong><small>Registro #${r.id}</small></td><td>${r.age} años</td><td>${esc(r.grade)}</td><td>${esc(r.guardian)}</td><td>+${esc(r.phone)}</td><td><div class="row-actions"><button class="button subtle" type="button" data-edit="${r.id}">Editar</button><button class="button whatsapp" type="button" data-contact="${r.id}">WhatsApp</button></div></td></tr>`).join('');
 $('load-more').hidden=!next;
}
async function load(append=false){
 const version=++searchVersion;loading=true;$('load-more').disabled=true;
 status('list-status',append?'Cargando más estudiantes…':'Cargando registros…');
 try{const params=new URLSearchParams({q:query});if(append&&next)params.set('before',next);const data=await api('/api/registro?'+params);if(version!==searchVersion)return;records=append?[...records,...data.records]:data.records;next=data.next;render();status('list-status',records.length?`${records.length} estudiante(s) en esta lista${next?' · hay más registros disponibles':''}.`:query?'No encontramos registros con esa búsqueda.':'Aún no hay estudiantes registrados. Agrega el primero en el formulario.');}
 catch(e){if(version===searchVersion)status('list-status',e.message,true);}
 finally{if(version===searchVersion){loading=false;$('load-more').disabled=false;}}
}
function clearForm(){editing=null;requestId=crypto.randomUUID();$('registration-form').reset();$('form-title').textContent='Nuevo estudiante';$('save-registration').textContent='Guardar registro';$('cancel-edit').hidden=true;}
$('registration-form').addEventListener('submit',async e=>{
 e.preventDefault();const input={student:$('student-name').value,age:Number($('student-age').value),grade:$('student-grade').value,guardian:$('guardian-name').value,phone:$('guardian-phone').value};
 const checked=validateRegistration(input);if(checked.error){status('form-status',checked.error,true);return;}
 const id=editing;const controls=[...$('registration-form').elements];controls.forEach(el=>el.disabled=true);status('form-status','Guardando registro…');
 try{await api('/api/registro'+(id?'/'+id:''),{method:id?'PUT':'POST',body:JSON.stringify({...input,requestId})});clearForm();status('form-status',id?'Cambios guardados.':'Estudiante registrado correctamente.');query='';$('search').value='';await load();}
 catch(error){status('form-status',error.message,true);}
 finally{controls.forEach(el=>el.disabled=false);}
});
$('cancel-edit').onclick=()=>{clearForm();status('form-status','');};
$('records').onclick=e=>{const edit=e.target.closest('[data-edit]'),button=e.target.closest('[data-contact]');const r=records.find(r=>r.id===Number(edit?.dataset.edit||button?.dataset.contact));if(!r)return;
 if(edit){editing=r.id;$('student-name').value=r.student;$('student-age').value=r.age;$('student-grade').value=r.grade;$('guardian-name').value=r.guardian;$('guardian-phone').value='+'+r.phone;$('form-title').textContent='Editar estudiante · #'+r.id;$('save-registration').textContent='Guardar cambios';$('cancel-edit').hidden=false;status('form-status','');$('student-name').focus();$('registration-form').scrollIntoView({behavior:'smooth',block:'center'});}
 if(button){contact=r;$('contact-recipient').textContent=`${r.guardian} · +${r.phone}\nAcudiente de ${r.student}`;$('contact-message').value=defaultMessage(r);updateLink();$('contact-dialog').showModal();}
};
function updateLink(){if(contact)$('open-whatsapp').href=whatsappLink(contact,$('contact-message').value);}
$('contact-message').addEventListener('input',updateLink);
$('close-contact').onclick=()=>$('contact-dialog').close();
$('search-form').onsubmit=e=>{e.preventDefault();query=$('search').value.trim();load();};
$('refresh-records').onclick=()=>{query=$('search').value.trim();load();};
$('load-more').onclick=()=>{if(!loading)load(true);};
load();

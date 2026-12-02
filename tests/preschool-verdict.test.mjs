import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import * as assessment from '../public/calificador/preschool-assessment.js';
test('preescolar permite elegir el veredicto al terminar y conserva el checklist',async()=>{
 for(const [button,decision] of [['verdict-accept','aprobado'],['verdict-commitment','compromiso'],['verdict-deny','negado']]){
  const nodes={},events=[],downloads=[];
  const get=id=>nodes[id]??={value:'',innerHTML:'',disabled:false,hidden:false,style:{},classList:{add(){},remove(){}},addEventListener(){},setCustomValidity(){},reportValidity(){return true},focus(){},scrollIntoView(){},showModal(){this.open=true},close(){this.open=false}};
  const context=vm.createContext({...assessment,URL:{createObjectURL:()=> 'blob:pdf',revokeObjectURL(){}},setTimeout(){},pagesPdf:async()=>new Response('pdf',{headers:{'Content-Type':'application/pdf'}}),URLSearchParams,Intl,Date,Uint8Array,crypto:webcrypto,Response,location:{search:''},document:{getElementById:get,querySelectorAll(){return []},body:{appendChild(){}},createElement(){return {click(){downloads.push(this.download)},remove(){}}}},window:{dispatchEvent:e=>events.push(e)},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail}},pagesRegister:async input=>new Response(JSON.stringify({record:{...input,id:input.requestId,created_at:'2026-12-02T17:00:00Z',assessment:JSON.stringify(input.assessment),placement:'{}'},analysis:assessment.buildAssessmentReport(input.level,input.assessment.ratings,'',input.decision)})),pagesConcept:async(record,decision)=>new Response(JSON.stringify({record:{...record,decision},analysis:assessment.buildAssessmentReport(record.level,JSON.parse(record.assessment).ratings,'',decision)}))});
  const source=(await readFile('docs/preescolar.js','utf8')).replace(/^import .*;\n/gm,'');vm.runInContext(source,context);
  get('registration-name').value='Estudiante de prueba';get('registration-date').value='2026-11-24';get('registration-teacher').value='Docente';
  vm.runInContext("ratings=Object.fromEntries(ASSESSMENTS.prekinder.map(item=>[item.id,'apoyo']))",context);
  await vm.runInContext("register('pendiente')",context);assert.equal(get('verdict-dialog').open,true);assert.equal(get('verdict-student').textContent,'Estudiante: Estudiante de prueba');assert.match(get('generated-report').innerHTML,/Estudiante: Estudiante de prueba/);
  const before=vm.runInContext('currentRecord.assessment',context);
  await get(button).onclick();assert.equal(get('verdict-dialog').open,false);assert.equal(vm.runInContext('currentRecord.decision',context),decision);assert.equal(vm.runInContext('currentRecord.assessment',context),before);assert.match(get('generated-report').innerHTML,/Estudiante: Estudiante de prueba/);
  assert.equal(events.at(-1).detail.record.decision,decision);assert(events.at(-1).detail.report.needs.length>0);await vm.runInContext('downloadPdf()',context);assert.deepEqual(downloads,['Informe_Estudiante_de_prueba.pdf']);
 }
});

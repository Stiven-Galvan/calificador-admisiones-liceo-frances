import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PDFDocument} from 'pdf-lib';
import {ASSESSMENTS} from '../public/calificador/preschool-assessment.js';
test('Pages genera sin datos familiares, conserva la fecha y no modifica Registro',async()=>{
 const fields={'cloud-age':'5','cloud-guardian':'Acudiente de prueba','cloud-phone':'3001234567','cloud-school':'Colegio de prueba'};
 const previous={document:globalThis.document,location:globalThis.location,state:globalThis.__pagesTest};
 const calls=[];globalThis.__pagesTest={active:false,calls};
 globalThis.document={getElementById(){throw Error('No debe pedir campos familiares');}};
 globalThis.location={search:'?student=00000000-0000-4000-8000-000000000009'};
 try{
  let source=await readFile(new URL('../docs/pages-preschool.js',import.meta.url),'utf8');
  const auth='data:text/javascript,'+encodeURIComponent('export async function requireStaff(){if(!globalThis.__pagesTest.active)throw Error("Inicia sesión");} export async function saveStudent(value,id,request){globalThis.__pagesTest.calls.push({value,id,request});return {id:id||request};}');
  source=source.replace("'./cloud-client.js'",JSON.stringify(auth));
  for(const name of ['cloud-student.js','preschool-assessment.js','pages-pdf.js'])source=source.replace(JSON.stringify('./'+name+(name==='pages-pdf.js'?'?v=20261202-1708':'')).replaceAll('"',"'"),JSON.stringify(new URL('../docs/'+name,import.meta.url).href));
  const adapter=await import('data:text/javascript,'+encodeURIComponent(source));
  const input={requestId:'00000000-0000-4000-8000-000000000007',student:'Estudiante de prueba',level:'transicion',decision:'pendiente',teacher:'Docente de prueba',period:'2026',assessment:{version:1,date:'2026-11-24',ratings:Object.fromEntries(ASSESSMENTS.transicion.map(row=>[row.id,'autonomo']))}};
  assert.equal((await adapter.pagesRegister(input)).status,503);assert.equal(calls.length,0);
  globalThis.__pagesTest.active=true;
  const response=await adapter.pagesRegister(input);assert.equal(response.status,200);
  const {record,analysis}=await response.json();assert.equal(calls.length,0);assert.equal(JSON.parse(record.assessment).date,'2026-11-24');assert(analysis.rows.length);
  const final=await (await adapter.pagesConcept(record,'aprobado')).json();assert.equal(final.record.decision,'aprobado');assert.equal(final.record.prior_report_id,record.id);assert.notEqual(final.record.id,record.id);
  let revised=final;
  for(const decision of ['compromiso','negado','aprobado']){
   const response=await adapter.pagesConcept(revised.record,decision);assert.equal(response.status,200);
   const next=await response.json();assert.equal(next.record.decision,decision);assert.equal(next.record.assessment,record.assessment);assert.deepEqual(next.analysis.rows,analysis.rows);assert.deepEqual(next.analysis.needs,analysis.needs);revised=next;
  }
  assert.equal((await adapter.pagesConcept(revised.record,'inventado')).status,409);
  const pdfResponse=await adapter.pagesPdf(revised.record);const pdf=await PDFDocument.load(await pdfResponse.arrayBuffer());assert(pdf.getPageCount()>0);assert.match(pdf.getTitle(),/Informe de resultado/);
 }finally{globalThis.document=previous.document;globalThis.location=previous.location;globalThis.__pagesTest=previous.state;}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('Calificar prueba solicita solo nombre, fecha y evaluador',async()=>{
 const html=await readFile('public/calificador/index.html','utf8');
 const form=html.match(/<form id="student-form">([\s\S]*?)<\/form>/)[1];
 assert.deepEqual([...form.matchAll(/<input id="([^"]+)"/g)].map(m=>m[1]),['student','date','teacher']);
});
test('guarda con un registro existente sin modificarlo y permite generar informes sin registro',async()=>{
 const previous={document:globalThis.document,window:globalThis.window,location:globalThis.location,fetch:globalThis.fetch,state:globalThis.__gradingFieldsTest};
 const source=await readFile('public/calificador/cloud-assessment.js','utf8');
 try{
  for(const count of [1,0,2]){
   const state={rows:Array.from({length:count},(_,i)=>({id:'student-'+i,student:'Estudiante de prueba',grade:'10°'})),saved:[],queries:[]};globalThis.__gradingFieldsTest=state;
   const events={},nodes={};const get=id=>nodes[id]??={value:'',textContent:'',disabled:false,addEventListener(){},append(){}};
   get('student').value='Estudiante de prueba';get('grade-select').value='10';
   globalThis.document={getElementById:get,createElement:()=>({}),querySelector:()=>({append(){}})};
   globalThis.window={addEventListener:(name,fn)=>events[name]=fn,reportContent:()=>'<p>Informe</p>'};
   globalThis.location={search:''};globalThis.fetch=async()=>({ok:true,text:async()=>''});
   const client='data:text/javascript,'+encodeURIComponent('export async function requireStaff(){} export async function rest(table,query){globalThis.__gradingFieldsTest.queries.push({table,query});return globalThis.__gradingFieldsTest.rows;} export async function saveEvaluation(value){globalThis.__gradingFieldsTest.saved.push(value);} export async function saveDraft(){} export async function getDraft(){return null;} export async function clearDraft(){}');
   await import('data:text/javascript,'+encodeURIComponent(source.replace("'./cloud-client.js'",JSON.stringify(client))+'\n// case '+count));
   await new Promise(setImmediate);
   events['admission-report-ready']({detail:{report:{student:'Estudiante de prueba',grade:10,percentage:100},answers:{1:'A'}}});
   for(let n=0;n<5;n++)await new Promise(setImmediate);
   assert.equal(state.saved.length,count===1?1:0);assert(state.queries.every(q=>q.table==='admission_students'));
   if(count===1){assert.equal(state.saved[0].student_id,'student-0');assert.equal(state.saved[0].percentage,100);}
   else assert.match(get('cloud-status').textContent,/Informe generado/);
  }
 }finally{globalThis.document=previous.document;globalThis.window=previous.window;globalThis.location=previous.location;globalThis.fetch=previous.fetch;globalThis.__gradingFieldsTest=previous.state;}
});

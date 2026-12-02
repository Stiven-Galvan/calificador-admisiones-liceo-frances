import { buildAssessmentReport, describePlacement } from '../public/calificador/preschool-assessment.js';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { REPORT_FONT_REGULAR, REPORT_FONT_BOLD } from './report-fonts';
export type PreschoolRecord={id:number;student:string;level:string;decision:string;created_at:string;teacher?:string;period?:string;observations?:string;assessment?:string;placement?:string};
const levels:Record<string,string>={prekinder:'Prekínder',kinder:'Kínder',transicion:'Transición'};
const decisions:Record<string,string>={aprobado:'Aceptado',compromiso:'Aceptado con compromiso',negado:'No aceptado',pendiente:'Concepto institucional pendiente'};
export function preschoolReference(record:PreschoolRecord){
 const year=new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'America/Bogota'}).format(new Date(record.created_at));
 return `PRE-${year}-${String(record.id).padStart(6,'0')}`;
}
export async function createPreschoolResultPdf(record:PreschoolRecord){
 if(!levels[record.level]||!decisions[record.decision])throw new Error('Invalid admission result');
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);
 const decode=(value:string)=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
 const font=await pdf.embedFont(decode(REPORT_FONT_REGULAR),{subset:true}),bold=await pdf.embedFont(decode(REPORT_FONT_BOLD),{subset:true});
 const ink=rgb(.12,.16,.18),green=rgb(.07,.25,.22),muted=rgb(.36,.4,.42),line=rgb(.8,.84,.83);
 const left=50,width=512,bottom=78,top=700;
 let page!:ReturnType<typeof pdf.addPage>,y=top;
 pdf.setTitle('Informe de resultado prueba de admisión '+preschoolReference(record));pdf.setAuthor('Liceo Francés Jean Du Plessis');
 // Separate text objects and explicit line wrapping avoid justified/expanded text and clipped rows.
 const safe=(value:string)=>Array.from(String(value).normalize('NFC')).map(c=>{try{font.encodeText(c);return c;}catch{return '?';}}).join('');
 const draw=(value:string,x:number,baseline:number,size=10,heavy=false,color=ink)=>page.drawText(safe(value),{x,y:baseline,size,font:heavy?bold:font,color,lineHeight:size*1.35});
 function wrap(value:string,maxWidth:number,size=10,heavy=false){
  const face=heavy?bold:font,lines:string[]=[];
  for(const part of safe(value).replace(/\r\n?/g,'\n').split('\n')){
   let row='';
   for(const word of part.split(/\s+/).filter(Boolean)){
    const candidate=row?row+' '+word:word;
    if(face.widthOfTextAtSize(candidate,size)<=maxWidth){row=candidate;continue;}
    if(row){lines.push(row);row='';}
    for(const char of word){if(face.widthOfTextAtSize(row+char,size)>maxWidth&&row){lines.push(row);row='';}row+=char;}
   }
   lines.push(row);
  }
  return lines;
 }
 function newPage(continuation=false){
  page=pdf.addPage([612,792]);y=top;
  draw('Liceo Francés Jean Du Plessis',left,747,12,true,green);draw('Proceso de admisión',left,732,9,false,muted);
  page.drawLine({start:{x:left,y:720},end:{x:left+width,y:720},color:line,thickness:.6});
  if(continuation){draw('INFORME DE ADMISIÓN · '+levels[record.level]+' · Continuación',left,y,10,true,green);y-=17;for(const row of wrap(record.student,width,10)){draw(row,left,y,10);y-=14;}y-=11;}
 }
 function ensure(height:number){if(y-height<bottom)newPage(true);}
 function paragraph(value:string,size=10,heavy=false){for(const row of wrap(value,width,size,heavy)){ensure(15);draw(row,left,y,size,heavy);y-=size*1.4;}y-=7;}
 function heading(title:string){ensure(65);y-=5;draw(title,left,y,11,true,green);y-=21;}
 function rule(){page.drawLine({start:{x:left,y:y+4},end:{x:left+width,y:y+4},color:line,thickness:.6});}
 newPage();
 const title='INFORME DE RESULTADO PRUEBA DE ADMISIÓN';draw(title,(612-bold.widthOfTextAtSize(title,12))/2,y,12,true,green);y-=25;
 paragraph('Estudiante: '+record.student,11,true);
 const observations=JSON.parse(record.observations||'{}'),assessment=JSON.parse(record.assessment||'{}');
 const date=new Intl.DateTimeFormat('es-CO',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'America/Bogota'}).format(new Date(assessment.date?assessment.date+'T12:00:00-05:00':record.created_at));
 paragraph('Grado: '+levels[record.level]+'    |    Fecha: '+date+(record.period?'    |    Periodo: '+record.period:''));
 if(record.teacher)paragraph('Docente: '+record.teacher);
 paragraph((record.decision==='pendiente'?'Admisión: ':'Concepto final: ')+decisions[record.decision],10,true);rule();y-=8;
 if(assessment.version===1){
  const report=buildAssessmentReport(record.level,assessment.ratings,observations.general||'',record.decision);
  paragraph(`Autónomo: ${report.counts.autonomo}  |  Con apoyo: ${report.counts.apoyo}  |  En proceso: ${report.counts.proceso}  |  No observado: ${report.counts.no_observado}`,9);
  paragraph(report.overview,10);
  const areas=[...new Set(report.rows.map((row:{area:string})=>row.area))];
  for(const area of areas){
   heading(String(area));
   const narrative=report.areas.find((item:{name:string})=>item.name===area)?.narrative;if(narrative)paragraph(narrative,10);
   ensure(70);
   const tableHeader=()=>{page.drawRectangle({x:left,y:y-23,width,height:23,color:rgb(.92,.95,.94)});draw('Indicador observado',left+8,y-15,9,true);draw('Desempeño',left+397,y-15,9,true);y-=23;};
   tableHeader();
   for(const row of report.rows.filter((item:{area:string})=>item.area===area)){
    const lines=wrap(row.label,370,10),height=Math.max(35,lines.length*14+17);
    if(y-height<bottom){newPage(true);draw(String(area)+' (continuación)',left,y,11,true,green);y-=20;tableHeader();}
    page.drawRectangle({x:left,y:y-height,width,height,borderWidth:.5,borderColor:line});
    page.drawLine({start:{x:left+389,y},end:{x:left+389,y:y-height},thickness:.5,color:line});
    lines.forEach((text:string,i:number)=>draw(text,left+8,y-16-i*14,10));draw(row.ratingLabel,left+397,y-16,9,true);y-=height;
   }
   y-=16;
  }
  heading('Ejercicios de mejora y refuerzo');
  if(report.needs.length){
   paragraph('Comiencen por los indicadores En proceso y continúen con los que requieren apoyo. Elijan una actividad por ocasión y ajusten el tiempo a la respuesta del estudiante.');
   for(const [index,item] of report.needs.entries()){
    ensure(100);paragraph(`${index+1}. ${item.area}: ${item.title}`,10,true);paragraph('Registro: '+item.status,9);
    paragraph('Ejercicio de refuerzo: '+item.practice);
    paragraph('Cómo acompañarlo: '+item.support);
    paragraph('Cómo revisar el avance: '+item.progressCheck);
   }
  }else paragraph(report.observed?'No se registraron indicadores Con apoyo o En proceso. Continúen practicando las habilidades logradas con ejemplos diferentes.':'Primero se necesita completar la observación de los indicadores para seleccionar ejercicios de refuerzo.');
  if(report.pending.length)paragraph('Los indicadores No observados requieren una nueva oportunidad de valoración; no generan ejercicios por una supuesta dificultad.',9);
  heading('Síntesis pedagógica');paragraph(report.conclusion);
  if(report.generalNotes){heading('Observaciones extra del docente');paragraph(report.generalNotes);}
 }else{
  // Preserve access to previously saved records created before the indicator form.
  for(const [key,label] of [['language','Lenguaje'],['math','Matemáticas'],['strengthening','Aspectos por fortalecer'],['recommendations','Recomendaciones pedagógicas'],['concept','Observaciones del concepto final'],['general','Observaciones extra del docente']]){
   if(observations[key]?.trim()){heading(label);paragraph(observations[key].trim());}
  }
 }
 const placement=describePlacement(record.level,JSON.parse(record.placement||'{}'));
 if(placement){heading('Recomendación del grado de ingreso');paragraph(placement.text);if(placement.reason)paragraph(placement.reason);}
 const pages=pdf.getPages();
 pages.forEach((current,i)=>{page=current;page.drawLine({start:{x:left,y:63},end:{x:left+width,y:63},color:line,thickness:.5});draw('Liceo Francés Jean Du Plessis - Informe de admisión',left,48,8,false,muted);draw(preschoolReference(record),left,35,8,false,muted);const label=`Página ${i+1} de ${pages.length}`;draw(label,left+width-font.widthOfTextAtSize(label,8),35,8,false,muted);});
 return pdf.save();
}

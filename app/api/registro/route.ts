import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { validateRegistration } from '../../../public/calificador/registration-data.js';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(request:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'Inicia sesión para consultar el registro.'},401);
 const url=new URL(request.url),q=(url.searchParams.get('q')||'').trim().slice(0,150),before=url.searchParams.get('before');
 if(before&&!/^[1-9]\d{0,14}$/.test(before))return json({error:'Página no válida.'},400);
 try{
  const clauses=['created_by = ?'],params:any[]=[user.userId];
  if(q){clauses.push("(student LIKE ? ESCAPE '\\' OR guardian LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR grade = ?)");const pattern='%'+q.replace(/[\\%_]/g,'\\$&')+'%';params.push(pattern,pattern,pattern,q);}
  if(before){clauses.push('id < ?');params.push(Number(before));}
  const result=await env.DB!.prepare('SELECT id,student,age,grade,guardian,phone,created_at,updated_at FROM student_registrations WHERE '+clauses.join(' AND ')+' ORDER BY id DESC LIMIT 51').bind(...params).all();
  const rows=result.results;return json({records:rows.slice(0,50),next:rows.length>50?rows[49].id:null});
 }catch{return json({error:'No fue posible cargar el registro. Intenta de nuevo.'},503);}
}
export async function POST(request:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'Inicia sesión para guardar el registro.'},401);
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Solicitud no autorizada.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Formato no válido.'},415);
 try{
  const raw=await request.text();if(raw.length>4000)return json({error:'Solicitud demasiado extensa.'},413);
  let input;try{input=JSON.parse(raw);}catch{return json({error:'Solicitud no válida.'},400);}
  const checked=validateRegistration(input);if(checked.error)return json({error:checked.error},400);
  if(typeof input.requestId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.requestId))return json({error:'Identificador de solicitud no válido. Recarga el formulario.'},400);
  const r=checked.value!,now=new Date().toISOString();
  await env.DB!.prepare('INSERT INTO student_registrations (request_id,student,age,grade,guardian,phone,created_at,updated_at,created_by) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(request_id) DO NOTHING').bind(input.requestId,r.student,r.age,r.grade,r.guardian,r.phone,now,now,user.userId).run();
  const saved=await env.DB!.prepare('SELECT * FROM student_registrations WHERE request_id = ?').bind(input.requestId).first<any>();
  if(!saved||saved.created_by!==user.userId||['student','age','grade','guardian','phone'].some(k=>saved[k]!==r[k as keyof typeof r]))return json({error:'Esta solicitud ya corresponde a otro registro. Recarga el formulario.'},409);
  const {created_by,request_id,...record}=saved;return json({record},201);
 }catch{return json({error:'No pudimos confirmar el guardado. Reintenta sin cerrar el formulario; no se duplicará.'},503);}
}

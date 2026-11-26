import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../../chatgpt-auth';
import { validateRegistration } from '../../../../public/calificador/registration-data.js';
export const dynamic='force-dynamic';
export async function PUT(request:Request,context:{params:Promise<{id:string}>}){
 const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
 const user=await getChatGPTUser();if(!user)return json({error:'Inicia sesión para editar el registro.'},401);
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Solicitud no autorizada.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Formato no válido.'},415);
 const {id}=await context.params;if(!/^[1-9]\d{0,14}$/.test(id))return json({error:'Registro no válido.'},400);
 try{
  const raw=await request.text();if(raw.length>4000)return json({error:'Solicitud demasiado extensa.'},413);
  let input;try{input=JSON.parse(raw);}catch{return json({error:'Solicitud no válida.'},400);}
  const checked=validateRegistration(input);if(checked.error)return json({error:checked.error},400);
  const r=checked.value!;
  const result=await env.DB!.prepare('UPDATE student_registrations SET student=?,age=?,grade=?,guardian=?,phone=?,updated_at=? WHERE id=? AND created_by=?').bind(r.student,r.age,r.grade,r.guardian,r.phone,new Date().toISOString(),Number(id),user.userId).run();
  if(!result.meta.changes)return json({error:'No se encontró el registro.'},404);
  return json({ok:true});
 }catch{return json({error:'No fue posible guardar los cambios. Intenta de nuevo.'},503);}
}

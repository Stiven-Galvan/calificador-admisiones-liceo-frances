import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../../../chatgpt-auth';
import { confirmPreschoolConcept } from '../../../../../lib/preschool-registry';
export const dynamic='force-dynamic';
export async function POST(request:Request,context:{params:Promise<{id:string}>}){
 const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
 const user=await getChatGPTUser();if(!user)return json({error:'Inicia sesión para confirmar el concepto.'},401);
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Solicitud no autorizada.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Formato no válido.'},415);
 const {id}=await context.params;if(!/^[1-9]\d{0,14}$/.test(id))return json({error:'Informe no válido.'},400);
 try{
  const raw=await request.text();if(raw.length>1000)return json({error:'Solicitud demasiado extensa.'},413);
  let input;try{input=JSON.parse(raw);}catch{return json({error:'Solicitud no válida.'},400);}
  const result=await confirmPreschoolConcept(env.DB!,Number(id),input?.decision,user.userId);return json(result.body,result.status);
 }catch{return json({error:'No fue posible confirmar el concepto. Reintenta la misma selección.'},503);}
}

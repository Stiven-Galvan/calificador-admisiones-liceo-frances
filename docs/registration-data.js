export const GRADES = ['Prekínder','Kínder','Transición',...Array.from({length:11},(_,i)=>String(i+1)+'°')];
export function normalizePhone(input) {
 if(typeof input!=='string'||input.length>40||!/^[+\d\s().-]+$/.test(input))return null;
 let digits=input.replace(/\D/g,'');
 if(!input.trim().startsWith('+')&&/^3\d{9}$/.test(digits))digits='57'+digits;
 return /^[1-9]\d{7,14}$/.test(digits)?digits:null;
}
export function validateRegistration(input) {
 const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' '):'';
 const student=clean(input?.student),guardian=clean(input?.guardian),grade=input?.grade,age=input?.age,phone=normalizePhone(input?.phone);
 if(!student||student.length>150||!guardian||guardian.length>150||/[\u0000-\u001f\u007f]/.test(student+guardian))return {error:'Escribe el nombre del estudiante y del acudiente (máximo 150 caracteres).'};
 if(!Number.isInteger(age)||age<1||age>99)return {error:'Escribe una edad entre 1 y 99 años cumplidos.'};
 if(!GRADES.includes(grade))return {error:'Selecciona el curso al que aspira.'};
 if(!phone)return {error:'Revisa el número del acudiente. Para otros países incluye + y el indicativo.'};
 return {value:{student,age,grade,guardian,phone}};
}
export function whatsappLink(record,message) {
 const phone=normalizePhone('+'+record.phone);
 if(!phone)throw new Error('Número no válido');
 return 'https://wa.me/'+phone+'?text='+encodeURIComponent(message);
}
export function defaultMessage(record) {
 return `Hola, ${record.guardian}. Te saludamos del Liceo Francés Jean Du Plessis para dar seguimiento al proceso de admisión de ${record.student}, aspirante a ${record.grade}.`;
}

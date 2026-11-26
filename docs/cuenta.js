import{account,signIn,signOut}from'./cloud-client.js';
const $=id=>document.getElementById(id);let busy=false;
async function showAccount(){const a=await account();$('signed-in').hidden=!a;$('account-form').hidden=!!a;if(a){$('signed-email').textContent=a.user.email;$('status').textContent=a.active?'Cuenta autorizada. Puedes consultar los registros compartidos.':'La cuenta todavía no está habilitada. Contacta a la administración.';$('signed-in').querySelectorAll('a').forEach(aLink=>aLink.hidden=!a.active);}}
async function action(fn){if(busy)return;busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);$('status').textContent='Procesando…';try{await fn();}catch(e){$('status').textContent=e.message;}finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false);}}
$('account-form').onsubmit=e=>{e.preventDefault();action(async()=>{await signIn($('email').value.trim(),$('password').value);$('password').value='';await showAccount();});};
$('signout').onclick=()=>action(async()=>{await signOut();await showAccount();$('status').textContent='Sesión cerrada.';});
showAccount().catch(e=>$('status').textContent=e.message);

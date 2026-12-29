'use strict';
const guest='visitante';
function localAwards(uid){
 const saved=loadLocal('awards.'+uid,[]);
 const valid=new Set(Array.isArray(saved)?saved.filter(id=>book.required.includes(id)):[]);
 if(valid.size===book.required.length)valid.add(book.pixelId);
 return valid;
}
let needsProfile=false,historyPending=false;

let sdk,owner=guest,awards=localAwards(owner),connecting,playing=false;
function earn(id){
 if(!book.required.includes(id)||awards.has(id))return;
 awards.add(id);
 const full=book.required.every(k=>awards.has(k));
 if(full)awards.add(book.pixelId);
 storeLocal('awards.'+owner,[...awards]);chime(880);
 toast('✦ '+(full?'Medalha Pixel · ': 'Conquista · ')+book.medals.find(m=>m.id===(full?book.pixelId:id)).name);
 queueSync()
}
function milestones(n){for(let i=1;i<=Math.min(n,15);i++)earn('liora_'+String(i).padStart(2,'0'))}
function medals(){
 openSheet('Conquistas','<p>'+awards.size+' de '+book.medals.length+' · '+(owner===guest?'Visitante':'Pixel ID')+'</p><progress max="'+book.medals.length+'" value="'+awards.size+'"></progress>');
 for(const m of book.medals){
 const unlocked=awards.has(m.id),row=document.createElement('div');
 row.className='medal'+(unlocked?'':' locked');
 row.style.setProperty('--tone',({bronze:'#e1a272',silver:'#dce9ff',gold:'#ffda65',pixel:'#efa8ff'})[m.rank]);
 row.innerHTML='<b>'+(unlocked?'✦':'◇')+'</b><span><strong>'+m.name+'</strong><small>'+m.description+'</small><small>'+({bronze:'Bronze',silver:'Prata',gold:'Ouro',pixel:'Pixel'})[m.rank]+' · '+(unlocked?'Conquistada':'Bloqueada')+'</small></span>';
 content.append(row)
 }
 item('Voltar',()=>panel.close())
}
$l('trophies').onclick=medals;
let syncTimer,syncStatus='',syncSequence=0;
function switchUser(u){
 const next=u?.emailVerified?u.uid:guest;
 if(next===owner)return;
 needsProfile=false;historyPending=false;owner=next;awards=localAwards(owner);syncStatus='';syncSequence++;
 if(owner!==guest){historyPending=playing;queueSync()}
 if(panel.open&&$l('heading').textContent==='Conquistas')medals()
}
function queueSync(){if(owner===guest)return;clearTimeout(syncTimer);syncTimer=setTimeout(syncMedals,500)}
function setStatus(msg){syncStatus=msg;const p=$l('syncText');if(p)p.textContent=msg}
async function syncMedals(){
 if(!sdk||owner===guest)return;
 const who=owner,seq=++syncSequence,valid=()=>seq===syncSequence&&owner===who&&sdk.currentUser?.uid===who;
 setStatus('Sincronizando conquistas…');
 try{
 const profile=await sdk.getProfile(who);if(!valid())return;
 needsProfile=!profile;
 if(!profile){
  setStatus('Crie seu perfil Pixel ID para sincronizar.');
  if(panel.open&&$l('syncText')&&!$l('profileName'))account();
  return;
 }
 const entry=(await sdk.loadCatalog()).liora;
 if(!valid())return;
 if(!entry||entry.pixelId!==book.pixelId||!book.required.every(id=>entry.required.includes(id)))return setStatus('Catálogo da Liora indisponível. Conquistas salvas localmente.');
 const remote=await sdk.collection('liora',who,entry);if(!valid())return;
 for(const id of remote.earned)if(book.medals.some(m=>m.id===id))awards.add(id);
 storeLocal('awards.'+who,[...awards]);
 const pending=book.required.filter(id=>awards.has(id)&&!remote.earned.includes(id));
 if(pending.length||(book.required.every(id=>awards.has(id))&&!remote.earned.includes(book.pixelId)))await sdk.unlockAchievements('liora',pending);
 if(!valid())return;
 if(book.required.every(id=>awards.has(id)))awards.add(book.pixelId);
 storeLocal('awards.'+who,[...awards]);if(panel.open&&$l('heading').textContent==='Conquistas')medals();
 if(historyPending){await sdk.recordPlay('liora');if(!valid())return;historyPending=false}
 setStatus('Conquistas sincronizadas. Os saves ficam neste dispositivo.')
 }catch(e){if(valid())setStatus(e.code==='pixel/catalog'?'Catálogo da Liora diferente do publicado. Conquistas mantidas neste dispositivo.':'Sincronização pendente. Confira sua conexão e as regras do Firebase.')}
}
function recordSession(){playing=true;if(owner!==guest){historyPending=true;queueSync()}}
async function connect(){
 if(sdk)return sdk;
 if(!connecting)connecting=window.initLioraID().then(api=>{
 sdk=api;switchUser(api.currentUser);api.observe(switchUser);return api
 }).finally(()=>connecting=null);
 return connecting
}
function account(){
 openSheet('Pixel ID');
 const user=sdk?.currentUser;
 if(user){
 note(user.email||'Conta Pixel ID');
 if(user.emailVerified){
 const p=note(syncStatus||'Conquistas locais prontas.');p.id='syncText';
 if(needsProfile){
 const field=document.createElement('input');field.id='profileName';field.placeholder='Apelido (2 a 24 caracteres)';field.maxLength=24;field.autocomplete='nickname';content.append(field);
 item('Criar perfil privado',async()=>{
  const nickname=field.value.trim();
  if(nickname.length<2||/[<>]/.test(nickname))return setStatus('Escolha um apelido válido de 2 a 24 caracteres.');
  if(owner!==user.uid||sdk.currentUser?.uid!==user.uid)return;
  try{await sdk.saveProfile({nickname,avatar:'Liora',visible:false});if(owner!==user.uid)return;needsProfile=false;if(panel.open&&field.isConnected)account();syncMedals()}
  catch{setStatus('Não foi possível criar o perfil. Confira sua conexão e tente novamente.')}
 })
 }
 item('Sincronizar conquistas',syncMedals);
 if(loadLocal('awards.'+guest,[]).some(id=>!awards.has(id)))item('Importar conquistas de visitante',()=>{
 openSheet('Importar conquistas?');note('As medalhas de visitante deste dispositivo serão adicionadas a '+user.email+'.');
 item('Confirmar importação',()=>{if(owner===user.uid){for(const id of loadLocal('awards.'+guest,[]))earn(id);syncMedals()}account()});item('Cancelar',account)
 })
 }else{note('Confirme seu e-mail para sincronizar.');item('Já confirmei',()=>authTask(()=>sdk.refresh()));item('Reenviar verificação',()=>authTask(()=>sdk.resend()))}
 item('Desconectar',()=>authTask(()=>sdk.logout()))
 }else{
 note('Entre para sincronizar suas conquistas. Saves de campanha são locais.');
 const f=document.createElement('form');
 f.innerHTML='<input type="email" required aria-label="E-mail" placeholder="E-mail" autocomplete="username"><input type="password" required aria-label="Senha" placeholder="Senha" autocomplete="current-password"><button class="item">Entrar</button>';
 content.append(f);
 f.onsubmit=e=>{e.preventDefault();const email=f.elements[0].value,password=f.elements[1].value;f.reset();authTask(async()=>{const api=await connect();if(!api.currentUser)await api.login(email,password)})};
 item('Criar conta Pixel ID',()=>{
 if(!f.reportValidity())return;
 const email=f.elements[0].value,password=f.elements[1].value;f.reset();
 authTask(async()=>{const api=await connect();if(!api.currentUser)await api.register(email,password)})
 });
 item('Entrar com Google',()=>authTask(async()=>{const api=await connect();if(!api.currentUser)await api.google()}));
 item('Jogar como visitante',()=>panel.close())
 }
}
async function authTask(fn){
 openSheet('Pixel ID');const msg=note('Conectando…');
 try{
 await Promise.race([fn(),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),30000))]);switchUser(sdk.currentUser);storeLocal('linked',!!sdk.currentUser);
 if(panel.open&&msg.isConnected)account()
 }catch(e){if(panel.open&&msg.isConnected){msg.textContent=({'auth/email-already-in-use':'Este e-mail já tem uma conta. Use Entrar.','auth/weak-password':'Escolha uma senha mais forte.','auth/popup-closed-by-user':'Login cancelado.','auth/unauthorized-domain':'Autorize o domínio do jogo no Firebase Authentication.'})[e.code]||(e.code==='auth/invalid-credential'?'E-mail ou senha inválidos.':'Não foi possível conectar. Confira a internet e o domínio autorizado da Pixel ID.');item('Voltar',account)}}
}
$l('account').onclick=()=>authTask(connect);
window.addEventListener('online',()=>owner!==guest?queueSync():loadLocal('linked',false)&&connect().catch(()=>{}));
if(loadLocal('linked',false))connect().catch(()=>{});
else if(!loadLocal('migrated',false)){milestones(Math.max(0,...slots.map(s=>s?.done||0)));storeLocal('migrated',true)}

refreshMenu();

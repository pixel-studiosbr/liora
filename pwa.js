(()=>{
 let pending=null, state='Aguardando conexão segura',registration;
 const update=s=>{state=s;const el=document.getElementById('offlineStatus');if(el)el.textContent=s};
 window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();pending=ev});
 window.addEventListener('appinstalled',()=>{pending=null;toast('Liora instalada')});
 window.lioraInstallMenu=()=>{
   if(!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone){
    item('Instalar Liora',async()=>{
      if(!pending){toast(/iPhone|iPad|iPod/.test(navigator.userAgent)?'Safari → Compartilhar → Adicionar à Tela de Início':'Abra o menu do navegador e escolha Instalar ou Adicionar à tela inicial.');return}
      const e=pending;pending=null;
      try{await e.prompt();await e.userChoice}catch{toast('Use a opção Instalar do navegador.')}
    })
   }
   const info=note(state);info.id='offlineStatus';
   if(state.startsWith('Falha'))item('Tentar baixar novamente',register);
 };
 function watch(worker){
  if(!worker)return;
  const check=()=>{if(worker.state==='activated')update('Campanha disponível offline');
    else if(worker.state==='installed')update('Feche as abas do jogo para ativar a atualização.');
    else if(worker.state==='redundant')update('Falha no download offline. Verifique a conexão.');
    else update('Baixando campanha para jogar offline…')};
  worker.addEventListener('statechange',check);check()
 }
 async function register(){
  if(!window.isSecureContext||!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
  try{
   update('Preparando campanha offline…');
   registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
   registration.addEventListener('updatefound',()=>watch(registration.installing));
   watch(registration.installing||registration.waiting||registration.active)
  }catch{update('Falha no download offline. Verifique a conexão.')}
 }
 window.addEventListener('load',register);
})();

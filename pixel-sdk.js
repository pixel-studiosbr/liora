'use strict';
window.initLioraID=(()=>{const CONFIG={
  "apiKey": "AIzaSyD-5atgmkdA0Z1-Ii4dQXo4XQxi8LJnXVI",
  "authDomain": "pixel-id-bd00c.firebaseapp.com",
  "projectId": "pixel-id-bd00c",
  "storageBucket": "pixel-id-bd00c.firebasestorage.app",
  "messagingSenderId": "327861589774",
  "appId": "1:327861589774:web:1d043266accfffe6f2295f",
  "measurementId": "G-GHG0QGEFT8"
};
const sdkVersion='3.0.0'
function summarize(game,entry,current={},old={}){
 const {medals,legacy={}}=entry
 const unlocked=m=>current[m.id]===true || Object.entries(legacy).some(([key,id])=>id===m.id && old[key]===true)
 const complete=medals.every(m=>m.rank==='pixel'||unlocked(m))
 const rows=medals.map(m=>({...m,unlocked:m.rank==='pixel'?complete:unlocked(m)}))
 const earned=rows.filter(m=>m.unlocked).map(m=>m.id)
 const counts=Object.fromEntries(ranks.map(r=>[r,rows.filter(m=>m.unlocked&&m.rank===r).length]))
 return {game,entry,medals:rows,earned,counts,total:rows.length,percent:Math.floor(100*earned.length/rows.length),historic:old.pixel===true&&!legacy.pixel}
}
const avatars=Object.freeze(['Ayla','Lili','Liora','Archie & Millie','Ginga','Canto','Bruma','Redemoinho','Argila','Asa','Avesso','Estio','Marulho']);
const ranks=Object.freeze(['bronze','silver','gold','pixel']);

const fail=code=>{throw Object.assign(new Error(code),{code})};
let boot;
function createPixelID(){
 return boot??=init().catch(e=>{boot=null;throw e})
}
async function init(){
 const root='https://www.gstatic.com/firebasejs/13.5.1/';
 const [app,A]=await Promise.all(['app','auth'].map(m=>import(root+'firebase-'+m+'.js')));
 const demo=false;
 const client=app.initializeApp(demo?{apiKey:'demo-key',projectId:'demo-pixel-id',appId:'1:123:web:demo',authDomain:'localhost'}:CONFIG,demo?'pixel-test':'pixel-id');
 const auth=A.getAuth(client);
 if(demo)A.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
 auth.languageCode='pt-BR';
 let F,db,loading;
 async function connectDatabase(){
  if(db)return;
  loading??=import(root+'firebase-firestore.js').then(mod=>{
   F=mod;
   const store=F.getFirestore(client);
   if(demo)F.connectFirestoreEmulator(store,'127.0.0.1',8088);
   db=store;
  }).catch(e=>{loading=null;throw e});
  return loading
 }
 async function refresh(){
  const u=user();
  await A.reload(u);
  if(!u.emailVerified)return false;
  await u.getIdToken(true);
  const token=await u.getIdTokenResult();
  if(auth.currentUser?.uid!==u.uid)fail('auth/user-mismatch');
  if(token.claims.email_verified!==true)fail('pixel/verify');
  return true
 }
 await auth.authStateReady();
 const user=()=>auth.currentUser||fail('auth/required');
 const verified=()=>user().emailVerified?user():fail('pixel/verify');
 const doc=(uid,...path)=>F.doc(db,'players',uid,...path);
 const read=async ref=>(await F.getDocFromServer(ref)).data();
 const google=new A.GoogleAuthProvider();
 google.setCustomParameters({prompt:'select_account'});
 async function list(uid,path){
  await connectDatabase()
  return (await F.getDocsFromServer(F.collection(db,'players',uid,path))).docs
 }
 let catalogOwner=null;
 async function loadCatalog(){
  const uid=verified().uid;
  await connectDatabase();
  if(catalogOwner===uid)return {liora:book};
  const ref=F.doc(db,'pixelReleases','liora'),payload=JSON.stringify(book);
  await F.runTransaction(db,async tx=>{
   const existing=await tx.get(ref);
   if(verified().uid!==uid)fail('auth/user-mismatch');
   if(!existing.exists())tx.set(ref,{payload});
   else if(existing.data().payload!==payload)fail('pixel/catalog');
  });
  catalogOwner=uid;return {liora:book};
 }
 async function entryFor(game){
  const entry=(await loadCatalog())[game]
  if(!entry)fail('pixel/game')
  return entry
 }
 async function collection(game,uid=user().uid,entry=null){
  await connectDatabase()
  entry??=await entryFor(game)
  const [modern,old]=await Promise.all([read(doc(uid,'achievementsV2',game)),Object.keys(entry.legacy||{}).length?read(doc(uid,'collections',game)):undefined])
  return summarize(game,entry,modern,old)
 }
 async function unlockAchievements(game,requested){
  await connectDatabase();const uid=verified().uid, entry=game==='liora'?book:await entryFor(game);if(uid!==verified().uid)fail('auth/user-mismatch')
  const ref=doc(uid,'achievementsV2',game)
  const added=await F.runTransaction(db,async tx=>{
   const flags=(await tx.get(ref)).data()||{}, delta=[]
   for(const id of requested){
    if(!entry.required.includes(id))fail('pixel/achievement')
    if(flags[id]!==true){flags[id]=true;delta.push(id)}
   }
   if(entry.required.every(k=>flags[k]===true)&&!flags[entry.pixelId]){
    flags[entry.pixelId]=true;delta.push(entry.pixelId)
   }
   if(delta.length)tx.set(ref,flags)
   return delta
  })
  for(const id of added)window.dispatchEvent(new CustomEvent('pixel:medal',{detail:{game,id,rank:entry.medals.find(m=>m.id===id).rank}}))
  return added
 }
 async function deleteAccount(password){
  const u=user();
  if(u.providerData.some(x=>x.providerId==='password'))await A.reauthenticateWithCredential(u,A.EmailAuthProvider.credential(u.email,password));
  else await A.reauthenticateWithPopup(u,google);
  await connectDatabase();
  for(const path of ['history','collections','achievementsV2']){
   const docs=await list(u.uid,path)
   while(docs.length){
    const batch=F.writeBatch(db)
    docs.splice(0,400).forEach(d=>batch.delete(d.ref))
    await batch.commit()
   }
  }
  await F.deleteDoc(doc(u.uid))
  try{await A.deleteUser(u)}catch(e){e.pixelDeleted=true;throw e}
 }
 return Object.freeze({
  get currentUser(){return auth.currentUser},
  observe:fn=>A.onAuthStateChanged(auth,fn),
  login:(email,password)=>A.signInWithEmailAndPassword(auth,email.trim(),password),
  google:()=>A.signInWithPopup(auth,google),
  async register(email,password){
   const {user:u}=await A.createUserWithEmailAndPassword(auth,email.trim(),password);
   auth.languageCode='pt-BR';
   try{await A.sendEmailVerification(u)}
   catch(error){error.pixelAccountCreated=true;throw error}
   return u
  },
  async resend(){
   const u=user();
   if(await refresh())return false;
   if(auth.currentUser?.uid!==u.uid)fail('auth/user-mismatch');
   auth.languageCode='pt-BR';
   await A.sendEmailVerification(u);
   return true
  },
  refresh,
  reset:email=>A.sendPasswordResetEmail(auth,email.trim()),
  logout:()=>A.signOut(auth),deleteAccount,
  async getProfile(uid=user().uid){await connectDatabase();return read(doc(uid))},
  async saveProfile({nickname,avatar,visible}){
   nickname=nickname.trim();
   if(!avatars.includes(avatar)||nickname.length<2||nickname.length>24||/[<>\r\n]/.test(nickname))fail('pixel/name');
   const uid=verified().uid;
   await connectDatabase();
   await F.runTransaction(db,async tx=>{
    const ref=doc(uid),snap=await tx.get(ref);
    if(uid!==verified().uid)fail('auth/user-mismatch');
    if(!snap.exists())tx.set(ref,{nickname,avatar,visible:visible===true});
   })
  },
  loadCatalog,collection,achievements:collection,unlockAchievements,
  unlock:(game,id)=>unlockAchievements(game,[id]),
  async history(){
   return (await list(verified().uid,'history')).map(d=>({game:d.id,when:d.data().lastPlayed?.toDate()})).filter(x=>x.when).sort((a,b)=>b.when-a.when)
  },
  async recordPlay(game){
   const uid=verified().uid;await connectDatabase();if(uid!==verified().uid)fail('auth/user-mismatch');await F.setDoc(doc(uid,'history',game),{lastPlayed:F.serverTimestamp()})
  }
 })
}

;return createPixelID})();

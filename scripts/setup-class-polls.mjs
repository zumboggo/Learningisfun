import { Client, Databases } from 'node-appwrite';
const db = new Databases(new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY));
const databaseId = process.env.APPWRITE_DATABASE_ID || 'main';
for (const [collectionId, fields] of Object.entries({class_polls: {roundId:36,question:500,optionsJson:2048,status:16}, class_poll_votes: {classId:36,roundId:36,userId:36,choice:0}})) {
  const target = {databaseId,collectionId};
  try { const c = await db.getCollection(target); if(c.$permissions.length || !c.documentSecurity) throw Error('Unexpected poll collection permissions'); }
  catch(e) { if(e.code!==404) throw e; await db.createCollection({...target,name:collectionId,permissions:[],documentSecurity:true}); }
  for(const [key,size] of Object.entries(fields)) {
    try { await db.getAttribute({...target,key}); }
    catch(e) { if(e.code!==404) throw e; if(size) await db.createStringAttribute({...target,key,size,required:true}); else await db.createIntegerAttribute({...target,key,required:true,min:0,max:3}); }
  }
  for(let attempt=0;attempt<30;attempt++) {
    const attrs=await db.listAttributes(target);
    if(attrs.attributes.some(a=>a.status==='failed')) throw Error('Poll attribute failed');
    if(attrs.attributes.length===Object.keys(fields).length && attrs.attributes.every(a=>a.status==='available')) break;
    if(attempt===29) throw Error('Poll attributes still provisioning');
    await new Promise(r=>setTimeout(r,1000));
  }
  if(collectionId==='class_poll_votes') {
    try { await db.createIndex({...target,key:'by_round',type:'key',attributes:['roundId']}); } catch(e) { if(e.code!==409) throw e; }
    for(let attempt=0;attempt<30;attempt++) {
      const index=await db.getIndex({...target,key:'by_round'});
      if(index.status==='available') break;
      if(index.status==='failed'||attempt===29) throw Error('Poll index not ready');
      await new Promise(r=>setTimeout(r,1000));
    }
  }
}
console.log('Poll collections ready: no public permissions; server-only writes.');

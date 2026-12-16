import {Client,Databases} from 'node-appwrite';
const db = new Databases(new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY));
const databaseId = process.env.APPWRITE_DATABASE_ID || 'main';
for (const collectionId of ['classes','users']) {
  const field = {databaseId,collectionId,key:'reviewDays'};
  try { await db.createIntegerAttribute({...field,required:false,min:0,max:127}); }
  catch(error) { if(error.code!==409) throw error; }
  for(let attempt=0;;attempt++) {
    const attribute = await db.getAttribute(field);
    if(attribute.status==='available' && attribute.type==='integer') break;
    if(attribute.status==='failed' || attempt===30) throw new Error(collectionId+' reviewDays is unavailable');
    await new Promise(resolve=>setTimeout(resolve,1000));
  }
  console.log(collectionId+' reviewDays ready');
}

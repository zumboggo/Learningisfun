// Read-only by default. Notification receipts are explicit and contain no student answers.
import {loadEnvFile} from 'node:process';
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Client,Databases} from 'node-appwrite';
import {englishCornerWeeklyReport} from '../functions/learning-content/src/english-corner.js';
import {ENGLISH_CORNER_CLASS_ID,deadlineFor} from '../functions/learning-content/src/english-corner-model.js';
import {readRecord,writeRecord,atomic} from '../functions/learning-content/src/teacher-workspace.js';
export function latestDeadlineDate(now=new Date()) {
 const local=new Date(now.getTime()+8*3600000);
 local.setUTCDate(local.getUTCDate()-(local.getUTCDay()-3+7)%7);
 if(now.getTime()<Date.parse(deadlineFor(local.toISOString().slice(0,10))))local.setUTCDate(local.getUTCDate()-7);
 return local.toISOString().slice(0,10);
}
export async function main(argv=process.argv.slice(2)) {
 const allowed=['--date=','--register-automation=','--record-email=','--record-error='];
 if(argv.some(a=>!allowed.some(prefix=>a.startsWith(prefix))))throw Error('Unknown option.');
 if(!process.env.APPWRITE_API_KEY)loadEnvFile(join(homedir(),'.config/learningisfun/appwrite.env'));
 const client=new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY),db=new Databases(client),databaseId=process.env.APPWRITE_DATABASE_ID||'main';
 const cls=await db.getDocument(databaseId,'classes',ENGLISH_CORNER_CLASS_ID),owner=cls.teacherId;
 const option=name=>argv.find(a=>a.startsWith(name+'='))?.slice(name.length+1);
 const date=option('--date')||latestDeadlineDate();deadlineFor(date);
 const automationId=option('--register-automation'),emailId=option('--record-email'),error=option('--record-error');
 if([automationId,emailId,error].filter(Boolean).length>1)throw Error('Record only one notification action at a time.');
 if(automationId||emailId||error){
  if((automationId||emailId||'').length>160||(error||'').length>500)throw Error('Receipt is too long.');
  await atomic({db,databaseId,userId:owner},async({db})=>{
   const current=await readRecord(db,databaseId,owner,'ec-delivery');
   const patch=automationId?{automationId,ready:true,status:'AI check scheduled for Thursday 6:30 a.m. China time. Keep your Mac online with Codex running.'}:emailId?{ready:true,status:`Gmail accepted the report for ${date}, addressed to david.hepting@cdischina.com.`,lastEmail:{dueDate:date,messageId:emailId,sentAt:new Date().toISOString()}}:{ready:false,status:'Scheduled report needs attention: '+error};
   await writeRecord(db,databaseId,owner,'ec-delivery',{...current.value,...patch},current.revision);
  });
  console.log(JSON.stringify({recorded:true,action:automationId?'automation':emailId?'email':'error',dueDate:date}));return;
 }
 const report=await englishCornerWeeklyReport({db,databaseId},date);
 const delivery=await readRecord(db,databaseId,owner,'ec-delivery');
 console.log(JSON.stringify({...report,previousEmail:delivery.value?.lastEmail?.dueDate===date?delivery.value.lastEmail:null},null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error('English Corner report failed:',e.message);process.exitCode=1;});

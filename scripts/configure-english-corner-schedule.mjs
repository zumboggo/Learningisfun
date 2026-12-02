import {loadEnvFile} from 'node:process';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {Client,Functions} from 'node-appwrite';
if(!process.env.APPWRITE_API_KEY)loadEnvFile(join(homedir(),'.config/learningisfun/appwrite.env'));
const functions=new Functions(new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY));
const old=await functions.get({functionId:'learning-content'});
if(old.entrypoint!=='src/main.js'||old.schedule&&!['*/5 * * * *'].includes(old.schedule))throw Error('Unexpected function or existing schedule; review it before changing.');
// Preserve access, scopes and deployment configuration. No account permissions are added.
const keys=['name','runtime','execute','events','timeout','enabled','logging','entrypoint','commands','scopes','installationId','providerRepositoryId','providerBranch','providerSilentMode','providerRootDirectory','providerBranches','providerPaths','buildSpecification','runtimeSpecification','deploymentRetention'];
const preserved=Object.fromEntries(keys.filter(k=>old[k]!==undefined).map(k=>[k,old[k]]));
const updated=await functions.update({functionId:'learning-content',...preserved,schedule:'*/5 * * * *'});
if(updated.schedule!=='*/5 * * * *'||JSON.stringify(updated.execute)!==JSON.stringify(old.execute))throw Error('Schedule or existing access was not preserved.');
console.log('English Corner assessment catch-up scheduled every five minutes. Notifications are handled separately by the AI automation.');

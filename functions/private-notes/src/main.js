import { Client, Databases } from 'node-appwrite';
import { handleNotes } from './handler.js';
export default async ({req,res,error}) => {
 try {
  const client=new Client().setEndpoint(process.env.APPWRITE_ENDPOINT||process.env.APPWRITE_FUNCTION_API_ENDPOINT).setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID).setKey(req.headers['x-appwrite-key']||process.env.APPWRITE_API_KEY);
  const body=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.bodyJson||req.body||{});
  return res.json(await handleNotes({db:new Databases(client),userId:req.headers['x-appwrite-user-id'],allowedUser:process.env.NOTES_OWNER_ID,enabled:process.env.NOTES_ENABLED!=='false',body}));
 } catch(err) {
  const code=[400,401,403,404,409].includes(err.code)?err.code:500;
  if(code===500)error('Private Notes request failed');
  return res.json({error:code===500?'Notes sync is unavailable. Your local writing is retained.':err.message},code);
 }
};

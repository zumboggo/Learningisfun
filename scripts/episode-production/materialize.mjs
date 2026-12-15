// Author-time only. Select existing location geometry and the approved vector cast.
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const slug=/^[a-z][a-z0-9-]*$/;
async function readJson(file){return JSON.parse(await readFile(file,'utf8'));}
export async function productionPack(publicRoot,brief,script){
 const {set,location,cast,title,description}=brief;
 if(!slug.test(set)||!slug.test(location)||!cast?.length||cast.some(id=>!/^[A-Za-z][A-Za-z0-9_-]*$/.test(id)))throw Error('Choose a named set, scene and cast from the destination.');
 const room=await readJson(join(publicRoot,'stories/animated/sets',set,'set.json'));
 const characters={};
 for(const id of cast){
  const asset=await readJson(join(publicRoot,'stories/animated/rigs',id.toLowerCase()+'-cartoon.json'));
  characters[id]=asset;
 }
 return {format:2,title,description,notice:description,profile:'standalone',assessmentMode:'none',quiz:[],script,
  assets:{backgrounds:{[location]:room},characters}};
}

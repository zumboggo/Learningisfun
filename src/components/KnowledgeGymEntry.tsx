import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {executeLearningContent} from '@/services/learning-content.service';
import {useAuth} from '@/contexts/AuthContext';
export function KnowledgeGymEntry({classId}:{classId?:string}){
 const {user,isTeacher}=useAuth();const [visibleFor,setVisibleFor]=useState('');const scope=`${user?.$id}:${classId||''}`;
 useEffect(()=>{let live=true;if(user&&['student','teacher','admin'].includes(user.role))void executeLearningContent<{items:{id:string;enabled:boolean}[]}>({action:'gymLibrary'}).then(r=>{if(live)setVisibleFor(r.items.some(c=>(!classId||c.id===classId))?scope:'');}).catch(()=>{});return()=>{live=false;};},[classId,user,scope]);
 if(visibleFor!==scope||!user)return null;return <section className="my-4 rounded-2xl border border-teal-200 bg-teal-50 p-5"><p className="text-xs font-semibold uppercase tracking-wider text-teal-800">Reading & writing · This week</p><h2 className="my-2 text-xl font-semibold">Knowledge Gym</h2><p>{isTeacher?'Review training and student growth in your reading and writing classes.':'Train across seven skill areas. Stronger recall earns longer spacing; familiar skills return when it is time to review.'}</p><Link className="mt-3 inline-block font-semibold text-teal-800 underline" to="/knowledge-gym">{isTeacher?'Open teacher studio':'Train Now'} →</Link></section>;
}

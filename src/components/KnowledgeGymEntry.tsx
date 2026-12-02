import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {executeLearningContent} from '@/services/learning-content.service';
import {useAuth} from '@/contexts/AuthContext';
export function KnowledgeGymEntry({classId}:{classId?:string}){
 const {user,isTeacher}=useAuth();const [visible,setVisible]=useState(false);
 useEffect(()=>{let live=true;setVisible(false);if(user&&['student','teacher','admin'].includes(user.role))void executeLearningContent<{items:{id:string;enabled:boolean}[]}>({action:'gymLibrary'}).then(r=>{if(live)setVisible(r.items.some(c=>(!classId||c.id===classId)&&(isTeacher||c.enabled)));}).catch(()=>{});return()=>{live=false;};},[classId,user,isTeacher]);
 if(!visible)return null;return <section className="my-4 rounded-2xl border border-teal-200 bg-teal-50 p-5"><p className="text-xs font-semibold uppercase tracking-wider text-teal-800">AP Lang · This week</p><h2 className="my-2 text-xl font-semibold">Knowledge Gym</h2><p>{isTeacher?'Review activities and evidence for the AP Lang pilot.':'Your AP Lang skills homework: three short workouts, opening Monday, Wednesday, and Friday. Use the lesson library when you need extra teaching.'}</p><Link className="mt-3 inline-block font-semibold text-teal-800 underline" to="/knowledge-gym">{isTeacher?'Open teacher studio':'Open your workout'} →</Link></section>;
}

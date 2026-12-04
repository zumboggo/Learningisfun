// These two authored experiences retain their original player and local drafts.
// Add them only to a class already returned by the authenticated Lessons library.
export const SOCIAL_LESSON_CLASS = '88421c66-9cda-4002-8e15-086312b7805e';
export const socialLessons = [
 {id:'ap-lang-shopping-cart',workoutId:'shopping-cart',title:'Shopping Cart',objective:'Read a real argument, choose your audience, and write and revise a thoughtful response.'},
 {id:'ap-lang-generous-camera',workoutId:'generous-camera',title:'The Camera Was Also Feeling Generous',objective:'Separate a helpful act from assumptions about motives, then write and revise a response.'},
] as const;
export function socialWorkoutId(id:string){return socialLessons.find(l=>l.id===id)?.workoutId;}
export function withSocialLessons<T extends {id:string;classId:string;className:string;courseName?:string;title:string;objective:string;minutes:number|string}>(items:T[],previousVersions=false){
 const cls=items.find(i=>i.classId===SOCIAL_LESSON_CLASS);
 if(previousVersions||!cls)return items;
 return [...items,...socialLessons.filter(l=>!items.some(i=>i.id===l.id&&i.classId===cls.classId)).map(l=>({id:l.id,classId:cls.classId,className:cls.className,courseName:cls.courseName,title:l.title,objective:l.objective,minutes:12}))];
}

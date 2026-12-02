export interface EnglishCornerStudentStatus {minSentences:number;dueDate:string;deadline:string;status:string;reason:string}
export function checkEnglishCornerSubmission(args:Record<string,unknown>,assignmentId:string,userId:string):Promise<EnglishCornerStudentStatus|null>;
export function studentEnglishCorner(args:Record<string,unknown>,assignmentId:string,userId:string):Promise<EnglishCornerStudentStatus|null>;

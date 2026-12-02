export const ENGLISH_CORNER_CLASS_ID:string;
export const ENGLISH_CORNER_EMAIL:string;
export function periodCount(text?:string):number;
export function sentenceCount(text?:string):number;
export function nextWednesday(now?:Date):string;
export function deadlineFor(date:string):string;

export function chinaDate(instant:string):string;
export function formatTrackingDeadline(deadline?:string,dueDate?:string):string;
export function reportAtFor(reportDate:string):string;
export function reportDateForDeadline(deadline:string):string;
export function latestReportDate(now?:Date):string;

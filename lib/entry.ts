import {validRanges,type HighlightRange} from "./highlights";

export const types = ["摘要","引言","研究背景","相关工作","方法描述","实验结果","讨论分析","总结展望","其他"] as const;
export type Entry = {
  text: string; source: string; cite: string; page: string; url: string; note: string;
  category: string; tags: string[]; highlight: string; highlights?: HighlightRange[];
  favorite: boolean; created: number; updated: number; deleted: number;
};
export type Item = {id:string; doc:Entry|null; rev:number; op:string};
export type RecordLine = Entry & {id:string};
export const blank:Entry = {
  text:"",source:"",cite:"",page:"",url:"",note:"",category:"其他",tags:[],highlight:"",highlights:[],
  favorite:false,created:0,updated:0,deleted:0
};
export const textLimits = {text:20000,source:500,cite:300,page:120,url:2000,note:10000,category:50,highlight:2000};
export function validDoc(x:unknown): x is Entry {
  if (!x || typeof x!=="object") return false;
  const y = x as Entry;
  return Object.keys(y).every(k=>Object.hasOwn(blank,k))
    && Object.entries(textLimits).every(([k,n])=>{const v=y[k as keyof Entry];return typeof v==="string" && v.length<=n})
    && !!y.text.trim() && !!y.category.trim() && typeof y.favorite==="boolean"
    && (y.highlights===undefined||validRanges(y.text,y.highlights))
    && Array.isArray(y.tags) && y.tags.length<=30 && y.tags.every(s=>typeof s==="string" && s.length<=60 && !!s.trim())
    && [y.created,y.updated,y.deleted].every(d=>Number.isSafeInteger(d)&&d>=0&&d<8640000000000000)
}
export const isId=(s:unknown):s is string=>typeof s==="string" && /^[a-z0-9-]{8,64}$/i.test(s);
export function uid(){
  if(typeof globalThis.crypto?.randomUUID==="function") return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
}
export function day(d:number,join="."){
  const z=new Date(d);
  return [z.getFullYear(),String(z.getMonth()+1).padStart(2,"0"),String(z.getDate()).padStart(2,"0")].join(join);
}
export function link(value:string){
  if(/^https?:\/\//i.test(value)) return value;
  if(/^10\.\d{4,9}\//.test(value)) return "https://doi.org/"+value;
}
export function splitTags(raw:string) {
  return Array.from(new Set(raw.split(/[，,、;；#\n]/).map(s=>s.trim()).filter(Boolean)));
}

import {type Entry,type Item, type RecordLine,uid,validDoc,isId} from "./entry";
import {rangesOf} from "./highlights";
export type Status = "loading"|"synced"|"pending"|"offline"|"portable"|"blocked"|"auth"|"memory";
export type Seed = {version:1, entries:RecordLine[], snapshot?:string};
export function readBackup(data:unknown):RecordLine[]{
  const seed=data as Seed;
  if(seed?.version!==1||!Array.isArray(seed.entries)) throw Error("请选择由拾句导出的 JSON 备份文件");
  for(const row of seed.entries) {
    if(!row||!isId(row.id)) throw Error("文件中的摘录编号无效");
    const {id,...doc}=row;
    if(!validDoc(doc)) throw Error("备份中的摘录格式不完整");
  }
  return seed.entries;
}
export function mergeEntries(current:RecordLine[], incoming:RecordLine[]){
  const signature=(row:RecordLine)=>{
    const {text,category,tags,note,url,source,cite,page,favorite,deleted}=row;
    return JSON.stringify([text,source,category,tags,note,url,cite,page,rangesOf(row),favorite,!!deleted]);
  };
  const seen=new Set(current.map(signature));
  return incoming.flatMap(row=>{
    if(seen.has(signature(row)))return [];
    seen.add(signature(row));
    // Imports always get a new id so they cannot resurrect a cloud tombstone or overwrite edits.
    return [{...row,id:uid()}];
  });
}

function database(key:string):Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open("paperlines-v1-"+key,1);
    open.onupgradeneeded=()=>open.result.createObjectStore("library",{keyPath:"id"});
    open.onsuccess=()=>resolve(open.result);
    open.onerror=()=>reject(open.error);
    open.onblocked=()=>reject(Error("数据库被占用"));
  });
}
type Result={owner:string;items:Item[];more?:boolean};
async function connect(after:number,owner?:string,items?:Item[]):Promise<Result>{
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
    const r=await fetch("/api/library?after="+after,{
      signal:controller.signal,cache:"no-store",redirect:"error",
      ...(items?{method:"POST",headers:{"content-type":"application/json","x-paperlines":"1"},body:JSON.stringify({owner,items})}:{})
    });
    if(r.status===401||r.status===403)throw Error("authentication");
    if(!r.ok)throw Error("server");
    const data=await r.json() as Result;
    if(!data.owner||!Array.isArray(data.items)||owner&&data.owner!==owner)throw Error("authentication");
    return data;
  }finally{clearTimeout(timer)}
}
export class Library {
  private db?:IDBDatabase;
  private memory=new Map<string,Item>();
  private owner="";
  private cursor=0;
  private timer?:ReturnType<typeof setTimeout>;
  private polling=false;
  private again=false;
  private closed=false;
  private bus?:BroadcastChannel;
  portable=location.protocol==="file:"||location.pathname.endsWith("/portable.html");
  onview:(rows:RecordLine[],status:Status,key:string)=>void;
  notify:(msg:string)=>void;
  private status:Status="loading";
  constructor(view:Library["onview"],notify:Library["notify"]){this.onview=view;this.notify=notify}
  private async all():Promise<Item[]>{
    if(!this.db)return Array.from(this.memory.values());
    return new Promise((resolve,reject)=>{
      const r=this.db!.transaction("library").objectStore("library").getAll();
      r.onsuccess=()=>resolve(r.result);
      r.onerror=()=>reject(r.error);
    });
  }
  // Every read/modify/write happens in one transaction, including changes from another tab.
  private async change(ids:string[],update:(old:Item|undefined,index:number)=>Item[]){
    if(!this.db){
      ids.forEach((id,i)=>update(this.memory.get(id),i).forEach(x=>this.memory.set(x.id,x)));
      return;
    }
    await new Promise<void>((resolve,reject)=>{
      const tx=this.db!.transaction("library","readwrite");
      const s=tx.objectStore("library");
      ids.forEach((id,i)=>{
        const r=s.get(id);
        r.onsuccess=()=>update(r.result,i).forEach(x=>s.put(x));
      });
      tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);
    });
  }
  private async view(status?:Status){
    if(status)this.status=status;
    if(this.closed)return;
    const data=await this.all();
    if(!this.closed)this.onview(data.flatMap(({id,doc})=>doc?[{id,...doc}]:[]),!this.db&&this.owner?"memory":this.status,this.owner);
  }
  async start(){
    let initial:Result|undefined, seed:Seed|undefined;
    if(this.portable){
      seed=JSON.parse(document.getElementById("library-seed")?.textContent||"null");
      this.owner="local-"+(seed?.snapshot||"base");
    }else{
      try {
        initial=await connect(0);
        this.owner=initial.owner;
        try{localStorage.setItem("paperlines:last",this.owner)}catch{}
      } catch(err){
        if((err as Error).message==="authentication")return this.view("auth");
        try{this.owner=localStorage.getItem("paperlines:last")||""}catch{}
        if(!this.owner)return this.view("blocked");
      }
    }
    if(this.closed)return;
    try{this.db=await database(this.owner)}catch{}
    if(this.closed){this.db?.close();return}
    try{
      this.bus=new BroadcastChannel("paperlines-"+this.owner);
      this.bus.onmessage=()=>{void this.view()};
    }catch{}
    if(this.portable){
      if(seed){
        const rows=readBackup(seed);
        await this.change(rows.map(r=>r.id),(old,i)=>{
          const {id,...doc}=rows[i];
          return old?[]:[{id,doc,rev:0,op:""}];
        });
      }
      return this.view("portable");
    }
    if(initial)await this.accept(initial);
    await this.view(initial?"pending":"offline");
    void this.sync();
  }
  private async accept(res:Result){
    if(res.items.length){
      await this.change(res.items.map(x=>x.id),(old,i)=>{
        const remote=res.items[i];
        if(old?.op||old&&old.rev>=remote.rev)return [];
        return [{...remote,op:""}];
      });
      this.cursor=res.items[res.items.length-1].rev;
      this.bus?.postMessage(1);
    }
  }
  async save(rows:RecordLine[],purge=false,editing?:RecordLine){
    if(!this.owner||this.closed)throw Error("资料库尚未载入");
    let conflict=false;
    await this.change(rows.map(r=>r.id),(old,i)=>{
      const {id,...doc}=rows[i];
      const changed=editing&&old?.doc?.updated!==editing.updated;
      if(changed)conflict=true;
      return [{id:changed?uid():id,doc:purge?null:doc,rev:changed?0:old?.rev??0,op:this.portable?"":uid()}];
    });
    await this.view(this.portable?"portable":"pending");
    this.bus?.postMessage(1);
    if(conflict)this.notify("原摘录有新改动，已将这次编辑另存为副本");
    void this.sync();
  }
  sync=async()=>{
    if(this.closed||this.portable||!this.owner)return;
    if(this.polling){this.again=true;return}
    this.polling=true;
    clearTimeout(this.timer);
    try{
      let conflicts=false;
      for(;;){
        const dirty=(await this.all()).filter(x=>x.op).slice(0,15);
        if(this.closed)return;
        if(!dirty.length)break;
        const result=await connect(0,this.owner,dirty);
        await this.change(dirty.map(x=>x.id),(old,i)=>{
          const incoming=result.items[i];
          if(!old||!old.op||old.rev>dirty[i].rev)return [];
          if(incoming.op===dirty[i].op){
            return [{...old,rev:incoming.rev,op:old.op===incoming.op?"":old.op}];
          }
          const merged:Item[]=[{...incoming,op:""}];
          if(old.doc&&JSON.stringify(old.doc)!==JSON.stringify(incoming.doc)){
            conflicts=true;
            merged.push({...old,rev:0,id:uid(),op:uid()});
          }else if(old.doc===null&&incoming.doc)conflicts=true;
          return merged;
        });
        this.bus?.postMessage(1);
      }
      if(conflicts)this.notify("检测到其他设备的修改，已保留新版本和本地可用的副本");
      let res:Result;
      do{
        res=await connect(this.cursor,this.owner);
        if(this.closed)return;
        await this.accept(res);
      }while(res.more);
      await this.view(this.again?"pending":"synced");
    }catch(err){
      await this.view((err as Error).message==="authentication"?"auth":"offline");
    }finally{
      this.polling=false;
      if(!this.closed){
        // Some browsers miss the online event after loading a cached page offline.
        const interval=document.hidden?90000:this.status==="offline"?5000:25000;
        this.timer=setTimeout(this.sync,this.again?250:interval);
        this.again=false;
      }
    }
  }
  stop(){
    this.closed=true;clearTimeout(this.timer);this.bus?.close();this.db?.close();
  }
}

"use client";
import React,{useState,useEffect,useRef,type ReactNode} from "react";
import {X,FileDown,Highlighter,WandSparkles,Copy,Check,Pencil,ExternalLink,Star,Trash2,RotateCcw,FileText,Printer,FileJson,Upload,PanelsTopLeft,BookOpen,Download} from "lucide-react";
import {type RecordLine,type Entry,blank,uid,types,day,splitTags,link,validDoc} from "../lib/entry";
import {directPdf,markdown,backup,portableCopy} from "../lib/exports";
import {readBackup,mergeEntries} from "../lib/library";
import {addRange,cleanText,editText,findLiteral,markedText,rangesOf} from "../lib/highlights";

export function Dialog({title,children,close,small=false}:{title:string,children:ReactNode,close:()=>void,small?:boolean}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const d=ref.current!;
    d.showModal();
    return ()=>d.close();
  },[]);
  return <dialog ref={ref} className={small?"small":""} aria-label={title} onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===ref.current&&title!=="添加摘录"&&title!=="编辑摘录")close()}}>
    <div className="modal-inner">
      <div className="modal-head"><h2>{title}</h2><button className="icon" aria-label="关闭" onClick={close}><X/></button></div>
      {children}
    </div>
  </dialog>
}
export function Highlight({line,query=""}:{line:Entry,query?:string}){
  const {text}=line;
  const saved=rangesOf(line), hits=findLiteral(text,query);
  if(!saved.length&&!hits.length)return <>{text}</>;
  // Split only at boundaries, so a search hit can cross a saved highlight.
  const boundaries=Array.from(new Set([0,...saved.flat(),...hits.flat(),text.length])).sort((a,b)=>a-b);
  let markIndex=0,hitIndex=0;
  const parts:ReactNode[]=[];
  for(let i=1;i<boundaries.length;i++){
    const start=boundaries[i-1], part=text.slice(start,boundaries[i]);
    while(saved[markIndex]?.[1]<=start)markIndex++;
    while(hits[hitIndex]?.[1]<=start)hitIndex++;
    const marked=saved[markIndex]?.[0]<=start, hit=hits[hitIndex]?.[0]<=start;
    parts.push(marked||hit?<mark key={start} className={hit?(marked?"match saved":"match"):undefined}>{part}</mark>:part);
  }
  return <>{parts}</>;
}

export function Editor({row,categories,sources,save,close,draftKey,rows,initialCategory=blank.category}:{row?:RecordLine,categories:string[],sources:string[],save:(r:RecordLine)=>Promise<void>,close:()=>void,draftKey:string,rows:RecordLine[],initialCategory?:string}){
  const exampleEdit=!!row?.id.startsWith("sample-");
  const draft=()=>{
    if(!row)try{return JSON.parse(sessionStorage.getItem(draftKey)||"null")}catch{}
  }
  const [d,set]=useState<Entry>(()=>row||draft()?.d||{...blank,category:initialCategory});
  const [tags,setTags]=useState(()=>row?.tags.join("，")||draft()?.tags||"");
  const [custom,setCustom]=useState(false);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const txt=useRef<HTMLTextAreaElement>(null);
  const mirror=useRef<HTMLDivElement>(null);
  const ranges=rangesOf(d);
  const [markHint,setMarkHint]=useState("");
  useEffect(()=>{txt.current?.focus()},[]);
  useEffect(()=>{
    if(row)return;
    try{
      if(!tags&&!d.favorite&&![d.text,d.source,d.cite,d.page,d.url,d.note].some(s=>s.trim())){
        sessionStorage.removeItem(draftKey);
      }else sessionStorage.setItem(draftKey,JSON.stringify({d,tags}));
    }catch{}
  },[d,tags,row,draftKey]);
  function change(values:Partial<Entry>){set({...d,...values});setError("");setMarkHint("")}
  function mark(){
    const t=txt.current!;
    const next=addRange(d,t.selectionStart,t.selectionEnd);
    if(!next)return setMarkHint("先在原句中选中要标记的短语，再点「划重点」");
    change(next);
    t.setSelectionRange(t.selectionEnd,t.selectionEnd);
  }
  async function commit(){
    if(busy)return;
    const now=Date.now();
    const edited={...d,...cleanText(d),tags:splitTags(tags),category:d.category.trim()||"其他",source:d.source.trim(),url:d.url.trim(),note:d.note.trim(),page:d.page.trim(),cite:d.cite.trim(),created:row?.created||now,updated:now};
    const doc=Object.fromEntries(Object.keys(blank).map(k=>[k,edited[k as keyof Entry]]));
    if(!edited.text){txt.current?.focus();return setError("请先填写想收藏的原句")}
    if(edited.url&&!link(edited.url))return setError("请填写以 https:// 开头的链接，或 10. 开头的 DOI");
    if(!validDoc(doc))return setError("请检查字段长度。最多添加 30 个标签，每个不超过 60 字。");
    setBusy(true);
    try{
      await save(exampleEdit?{...doc,id:uid(),created:now}:{id:row?.id||uid(),...doc});
      if(!row)try{sessionStorage.removeItem(draftKey)}catch{}
    }catch{setBusy(false);setError("保存失败，请检查浏览器的存储空间。已保留输入内容。")}
  }
  return <Dialog title={row?"编辑摘录":"添加摘录"} close={close}>
    <form onSubmit={e=>{e.preventDefault();void commit()}} onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();void commit()}}}>
      <div className="modal-body editor">
        {exampleEdit&&<p className="hint">当前内容是虚构示例。请替换原句和出处，保存后将作为新摘录加入个人库。</p>}
        <div>
          <div className="field-top"><label htmlFor="sentence">原句 <b>*</b></label>
            <button type="button" className="quiet" onClick={()=>change(cleanText(d,true))}><WandSparkles/>整理换行</button>
            <button type="button" className="quiet" title="可多次选中不同短语，逐段标记" onMouseDown={e=>e.preventDefault()} onClick={mark}><Highlighter/>划重点</button>
          </div>
          <div className="sentence-field">
            <div className="mark-layer" aria-hidden="true" ref={mirror}><Highlight line={d}/>{"\n"}</div>
            <textarea id="sentence" ref={txt} rows={4} maxLength={20000} value={d.text}
              onScroll={e=>{if(mirror.current)mirror.current.scrollTop=e.currentTarget.scrollTop}}
              onChange={e=>change(editText(d,e.target.value,e.target.selectionStart))}
              placeholder="粘贴论文原文，支持中英文…"/>
          </div>
          {markHint&&<p className="hint" role="status">{markHint}</p>}
          {!!ranges.length&&<div className="marks" role="group" aria-label="已标记的重点">
            {ranges.map(([start,end],index)=>{
              const phrase=d.text.slice(start,end);
              return <button key={start} type="button" className="marked"
                title={"取消高亮 · "+phrase} aria-label={"取消第 "+(index+1)+" 处高亮 "+phrase}
                onClick={()=>change(markedText(d.text,ranges.filter((_,i)=>i!==index)))}>
                <span>{phrase}</span><X/>
              </button>
            })}
          </div>}
          {rows.some(r=>r.id!==row?.id&&r.text===d.text.trim())&&<p className="hint">库中已有相同原句，仍可继续保存。</p>}
        </div>
        <label>论文标题<input value={d.source} list="source-list" maxLength={500} placeholder="输入标题或选择已有论文" onChange={e=>{
          const s=e.target.value,prev=rows.find(x=>x.source===s);
          change({source:s,...(prev?{cite:prev.cite,url:prev.url}:{})});
        }}/></label>
        <datalist id="source-list">{sources.map(s=><option value={s} key={s}/>)}</datalist>
        <div className="pair">
          <label>作者与年份<input maxLength={300} placeholder="如 Zhang et al., 2025" value={d.cite} onChange={e=>change({cite:e.target.value})}/></label>
          <label>原文位置<input maxLength={120} placeholder="如 p. 6 或 Section 3.1" value={d.page} onChange={e=>change({page:e.target.value})}/></label>
        </div>
        <label>DOI 或链接<input maxLength={2000} placeholder="10.… 或 https://…" value={d.url} onChange={e=>change({url:e.target.value})}/></label>
        <div className="pair">
          <label>写作分类{custom?<input autoFocus maxLength={50} placeholder="填写自定义分类" value={d.category} onChange={e=>change({category:e.target.value})}/>:<select value={d.category} onChange={e=>{const v=e.target.value;setCustom(v==="");change({category:v})}}>{Array.from(new Set([...types,...categories,d.category])).map(c=><option key={c}>{c}</option>)}<option value="">＋ 自定义分类</option></select>}</label>
          <label>标签<input placeholder="多个标签用逗号分开" value={tags} onChange={e=>setTags(e.target.value)}/></label>
        </div>
        <label>我的批注<textarea rows={2} maxLength={10000} value={d.note} onChange={e=>change({note:e.target.value})} placeholder="译文、表达亮点或可借鉴的句式…"/></label>
        {error&&<p role="alert">{error}</p>}
      </div>
      <div className="modal-foot"><button type="button" className={"quiet first"+(d.favorite?" starred":"")} onClick={()=>change({favorite:!d.favorite})}><Star/>{d.favorite?"已收藏":"收藏"}</button><button className="btn" type="button" onClick={close}>取消</button><button className="btn primary" type="submit" disabled={busy}>{busy?"保存中…":exampleEdit?"存为新摘录":row?"保存修改":"保存摘录"}</button></div>
    </form>
  </Dialog>
}

export function Detail({r,action,close,demo}:{r:RecordLine,action:(a:string)=>void,close:()=>void,demo:boolean}){
  return <Dialog title="摘录详情" close={close}>
    <div className="modal-body detail">
      <div className="between"><span>{r.category}　·　{day(r.created)}</span>{!r.deleted&&<button className={"icon "+(r.favorite?"starred":"")} aria-label="切换收藏" onClick={()=>action("star")}><Star/></button>}</div>
      <blockquote><Highlight line={r}/></blockquote>
      {(r.source||r.cite||r.page||r.url)&&<div className="citation"><BookOpen/><div><strong>{r.source||"未填写论文标题"}</strong><p>{[r.cite,r.page].filter(Boolean).join(" · ")}</p>{link(r.url)&&<a href={link(r.url)} target="_blank" rel="noopener noreferrer">{r.url} <ExternalLink/></a>}</div></div>}
      {!!r.tags.length&&<div className="chips">{r.tags.map(t=><span key={t}>#{t}</span>)}</div>}
      {r.note&&<div><h3>我的批注</h3><p className="preserve">{r.note}</p></div>}
      {demo&&<p className="hint">这是虚构的示例原句与论文，供体验使用。保存第一条摘录后，示例会自动隐藏。</p>}
    </div>
    <div className="modal-foot">
      {r.deleted?<><button className="btn danger" onClick={()=>action("purge")}><Trash2/>彻底删除</button><button className="btn primary" onClick={()=>action("restore")}><RotateCcw/>恢复</button></>:<>
        <button className="icon first" aria-label="导出此条" title="导出此条" onClick={()=>action("export")}><FileDown/></button>
        <button className="btn" onClick={()=>action("copy")}><Copy/>复制原句</button>
        <button className="btn primary" onClick={()=>action("edit")}><Pencil/>编辑</button>
      </>}
    </div>
  </Dialog>
}

export function ExportDialog({all,current,one,close,print,notify,demo}:{all:RecordLine[],current:RecordLine[],one?:RecordLine,close:()=>void,print:(rows:RecordLine[],notes:boolean)=>void,notify:(m:string)=>void,demo:boolean}){
  const [scope,setScope]=useState(one?"one":current.length?"current":"all");
  const [format,setFormat]=useState("md");
  const [notes,setNotes]=useState(true),[busy,setBusy]=useState(false);
  const rows=scope==="one"&&one?[one]:scope==="current"?current:all;
  async function run(){
    setBusy(true);
    try{
      if(format==="pdf")await directPdf(rows,notes,demo);
      else if(format==="md")markdown(rows,notes,demo);
      else return print(rows,notes);
      close();notify("已生成 "+(format==="md"?"Markdown":"PDF")+" 文件");
    }catch{notify("导出失败，请缩小范围或使用系统打印")}finally{setBusy(false)}
  }
  return <Dialog title="导出摘录" close={close} small>
    <div className="modal-body">
      <label>导出范围<select value={scope} onChange={e=>setScope(e.target.value)}>
        {one&&<option value="one">选中摘录（1 条）</option>}
        <option value="current" disabled={!current.length}>当前结果（{current.length} 条）</option>
        <option value="all">全部摘录（{all.length} 条）</option>
      </select></label>
      <div className="choices">
        {([["md",FileText,"Markdown (.md)","保存为可编辑的纯文本"],["pdf",FileDown,"PDF (.pdf)","直接下载，按 A4 纸张排版，图像版"],["print",Printer,"打印 / 另存为 PDF","使用系统打印，保留可选择的文字"]] as const).map(([key,Icon,name,desc])=>
          <button key={key} className={format===key?"choice active":"choice"} onClick={()=>setFormat(key)}><Icon/><span><strong>{name}</strong><small>{desc}</small></span>{format===key&&<Check/>}</button>)}
      </div>
      <label className="check"><input type="checkbox" checked={notes} onChange={e=>setNotes(e.target.checked)}/>包含我的批注</label>
      {demo&&<p className="hint">当前为示例库，导出文件将注明示例。</p>}
    </div>
    <div className="modal-foot"><button className="btn" onClick={close}>取消</button><button className="btn primary" disabled={!rows.length||busy} onClick={()=>void run()}><Download/>{busy?"生成中…":format==="print"?"打开打印":"确认导出"}</button></div>
  </Dialog>
}

export function DataDialog({rows,portable,close,save,notify,showDemo}:{rows:RecordLine[],portable:boolean,close:()=>void,save:(rows:RecordLine[])=>Promise<void>,notify:(m:string)=>void,showDemo?:()=>void}){
  const input=useRef<HTMLInputElement>(null);
  const [incoming,setIncoming]=useState<RecordLine[]>();
  const [error,setError]=useState(""),[busy,setBusy]=useState(false);
  async function read(f:File){
    setError("");setIncoming(undefined);
    try{
      const more=mergeEntries(rows,readBackup(JSON.parse(await f.text())));
      if(!more.length)return setError("备份中没有需要新增的摘录。");
      setIncoming(more);
    }catch{setError("无法读取文件，请选择拾句导出的完整 JSON 备份。")}
  }
  async function merge(){
    if(!incoming)return;
    setBusy(true);
    try{await save(incoming);notify("已合并 "+incoming.length+" 条摘录");close()}catch{setError("导入失败，请检查本机剩余空间。")}finally{setBusy(false)}
  }
  return <Dialog title="数据与备份" close={close} small>
    <div className="modal-body">
      <div className="info"><strong>个人数据 · {rows.filter(x=>!x.deleted).length} 条摘录</strong>
        <p>{portable?"随身版仅保存在当前浏览器。更换设备、移动文件或清理浏览器前，请保存新版随身文件或导出备份。":"联网后会自动同步到当前账号。此浏览器会保留离线副本，请只在可信设备使用。"} 备份含回收站，不含示例。</p>
      </div>
      <div className="choices">
        <button className="choice" onClick={()=>backup(rows)}><FileJson/><span><strong>下载 JSON 备份</strong><small>保存个人数据，供恢复或迁移</small></span><Download/></button>
        <button className="choice" onClick={()=>input.current?.click()}><Upload/><span><strong>从备份导入</strong><small>自动去重，保留已有的摘录</small></span></button>
        <input hidden type="file" ref={input} accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void read(f);e.target.value=""}}/>
        <button className="choice" onClick={()=>void portableCopy(rows).catch(()=>setError("暂时无法读取随身版模板，请联网重试。"))}><PanelsTopLeft/><span><strong>下载随身版 HTML</strong><small>网页和当前数据打包带走，可离线打开</small></span><Download/></button>
      </div>
      {incoming&&<button className="btn primary" disabled={busy} onClick={()=>void merge()}>确认合并 {incoming.length} 条摘录</button>}
      {error&&<p role="alert">{error}</p>}
      <p className="hint">随身文件含个人摘录，内容不会随网页同步更新。请妥善保管并定期重新下载。</p>
      {showDemo&&<button className="quiet" onClick={showDemo}>重新查看示例</button>}
    </div>
  </Dialog>
}

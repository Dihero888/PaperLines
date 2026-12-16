"use client";
import React,{useCallback,useEffect,useRef,useState} from "react";
import {BookOpen,BookOpenText,LibraryBig,Star,Trash2,DatabaseBackup,CloudCheck,CloudOff,
 Download,Plus,LayoutGrid,List,Search,ChevronDown,ArrowDownWideNarrow,RefreshCw,
 Copy,Ellipsis,Menu,X,RotateCcw,FileText,FileDown,Pencil,Monitor,LoaderCircle,Check,
 FolderOpen,MessageSquareText,Quote,ChevronRight} from "lucide-react";
import {Library,type Status} from "../lib/library";
import {type RecordLine,types,day} from "../lib/entry";
import {examples} from "../lib/examples";
import {Brand,Landscape} from "./art";
import {DataDialog,Detail,Dialog,Editor,ExportDialog,Highlight} from "./dialogs";

const statusMap:Record<Status,[typeof CloudCheck,string,string]>={
  loading:[LoaderCircle,"正在载入","载入个人摘录库"],
  synced:[CloudCheck,"已同步","已同步到个人账号，点击刷新"],
  pending:[RefreshCw,"同步中","已保存到本机，等待同步"],
  offline:[CloudOff,"离线保存","暂时无法同步。摘录已保存在此设备，点击重试"],
  portable:[Monitor,"本机保存","打开数据与备份"],
  auth:[CloudOff,"需要登录","重新登录后继续同步"],
  blocked:[CloudOff,"连接失败","点击重新连接"],
  memory:[CloudOff,"无法持久保存","当前浏览器禁用了本机存储，请立即下载备份"]
};
type Modal="detail"|"edit"|"export"|"data"|"purge"|"hide"|null;
const names:Record<string,string>={all:"全部摘录",star:"我的收藏",papers:"论文索引",trash:"回收站"};
const palette: Record<typeof types[number], string> = {
  摘要:"#089bb9", 引言:"#db6356", 研究背景:"#7362e8", 相关工作:"#4694e6", 方法描述:"#14a587",
  实验结果:"#ed9143", 讨论分析:"#d068a1", 总结展望:"#829346", 其他:"#8b91a3"
};
function tint(category:string){
  const tone=Object.hasOwn(palette,category)?palette[category as keyof typeof palette]:palette.其他;
  return {"--tone":tone} as React.CSSProperties;
}
const sorts=["最新添加","最早添加","最近修改","论文标题"];
const categoryLabel=(category:string)=>category==="引言"?"引言（Introduction）":category;
const sorted=(rows:RecordLine[],sort=0)=>[...rows].sort((a,b)=>
  sort===1?a.created-b.created:sort===2?b.updated-a.updated:sort===3?a.source.localeCompare(b.source,"zh"):b.created-a.created);
const unique=(a:string[])=>Array.from(new Set(a.filter(Boolean)));
function preference(key:string,value?:string){try{if(value!==undefined)localStorage.setItem("paperlines:"+key,value);return localStorage.getItem("paperlines:"+key)}catch{return null}}

export default function LibraryApp(){
  const [real,setReal]=useState<RecordLine[]>([]),[samples,setSamples]=useState<RecordLine[]>([]);
  const [state,setState]=useState<Status>("loading"),[owner,setOwner]=useState("");
  const [hidden,hide]=useState(false),[mobile,setMobile]=useState(false);
  const [section,setSection]=useState("all"),[filter,setFilter]=useState(""),[text,setText]=useState("");
  const [sort,setSort]=useState(0),[list,setList]=useState(false),[limit,setLimit]=useState(36);
  const [pop,setPop]=useState(""),[modal,setModal]=useState<Modal>(null),[selected,select]=useState("");
  const [editing,setEditing]=useState<RecordLine>(),[toast,setToast]=useState("");
  const [printing,setPrinting]=useState<{rows:RecordLine[],notes:boolean}>();
  const [review,setReview]=useState(0),[expanded,setExpanded]=useState(false);
  const search=useRef<HTMLInputElement>(null),lib=useRef<Library|null>(null),timer=useRef<number>(0);
  const notify=useCallback((message:string)=>{
    window.clearTimeout(timer.current);setToast(message);timer.current=window.setTimeout(()=>setToast(""),3600);
  },[]);
  useEffect(()=>{
    const now=Date.now();
    setSamples(examples(now));
    setList(preference("view")==="list");
    const service=new Library((rows,status,key)=>{
      setReal(rows);setState(status);setOwner(key);
      if(rows.length)preference("hide-"+key,"1");
      hide(preference("hide-"+key)==="1");
    },notify);
    lib.current=service;
    void service.start().catch(()=>setState("blocked"));
    const wake=()=>{if(!document.hidden)void service.sync()};
    window.addEventListener("online",wake);document.addEventListener("visibilitychange",wake);
    if(!service.portable&&"serviceWorker" in navigator&&window.isSecureContext){
      navigator.serviceWorker.register("/sw.js").then(()=>navigator.serviceWorker.ready)
        .then(reg=>reg.active?.postMessage("refresh")).catch(()=>{});
    }
    return ()=>{service.stop();window.removeEventListener("online",wake);document.removeEventListener("visibilitychange",wake)};
  },[notify]);
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.key==="Escape"){setPop("");setMobile(false)}
      if(modal||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))return;
      if(e.key==="/"){e.preventDefault();search.current?.focus()}
      if(e.key.toLowerCase()==="n"&&owner){e.preventDefault();newLine()}
    }
    function outside(e:Event){if(!(e.target as HTMLElement).closest("[data-pop]"))setPop("")}
    document.addEventListener("keydown",key);document.addEventListener("pointerdown",outside);
    return ()=>{document.removeEventListener("keydown",key);document.removeEventListener("pointerdown",outside)}
  },[modal,owner]);
  useEffect(()=>{setLimit(36)},[section,text,sort,filter]);
  useEffect(()=>{
    if(!printing)return;
    const after=()=>setPrinting(undefined);
    window.addEventListener("afterprint",after);
    const id=window.setTimeout(()=>{document.title="拾句-"+day(Date.now(),"-");window.print();document.title="拾句 · 论文摘录库"},150);
    return ()=>{clearTimeout(id);window.removeEventListener("afterprint",after)}
  },[printing]);
  const demo=!!owner&&!real.length&&!hidden&&state!=="loading";
  const rows=demo?samples:real;
  const active=sorted(rows.filter(r=>!r.deleted));
  const trash=rows.filter(r=>r.deleted);
  const categories=unique([...types.filter(c=>c!=="其他"),...active.map(x=>x.category)]);
  const tags=unique(active.flatMap(r=>r.tags));
  const sources=unique(active.map(r=>r.source));
  const favorite=active.filter(x=>x.favorite);
  const current=rows.find(x=>x.id===selected);
  const q=text.trim().toLowerCase();
  const main=section==="trash"?trash:section==="star"?favorite:active;
  const matches=sorted(main.filter(r=>{
    if(section==="category"&&r.category!==filter||section==="tag"&&!r.tags.includes(filter)||section==="source"&&r.source!==filter)return false;
    return !q||[r.text,r.note,categoryLabel(r.category),r.source,r.cite,r.url,r.page,...r.tags].join(" ").toLowerCase().includes(q)
  }),sort);
  const papers=unique(matches.map(x=>x.source));
  const title=names[section]||(section==="tag"?"# "+filter:filter);
  const daily=active[((demo?6:Math.floor(Date.now()/86400000))+review)%(active.length||1)];
  const [StatusIcon,statusText,statusHint]=statusMap[state];
  function go(next:string,value=""){
    setSection(next);setFilter(value);setText("");setMobile(false);setPop("");window.scrollTo(0,0)
  }
  function dialog(m:Modal,id=""){setPop("");select(id);setModal(m);setMobile(false)}
  const close=()=>dialog(null);
  function newLine(){
    setEditing(undefined);dialog("edit")
  }
  function hideDemo(hideIt:boolean){preference("hide-"+owner,hideIt?"1":"0");hide(hideIt);close();go("all")}
  async function store(edited:RecordLine[],purge=false,previous?:RecordLine){
    if(!lib.current)throw Error();
    await lib.current.save(edited,purge,previous)
  }
  async function copy(value:string){
    try{await navigator.clipboard.writeText(value)}
    catch{
      const area=document.createElement("textarea");area.value=value;
      (document.querySelector("dialog[open]")||document.body).appendChild(area);area.select();
      const ok=document.execCommand("copy");area.remove();
      if(!ok)return notify("浏览器未授权复制，请选中原文手动复制");
    }
    notify("已复制原句")
  }
  async function action(r:RecordLine,a:string){
    setPop("");
    if(a==="copy")return copy(r.text);
    if(a==="export"||a==="detail"||a==="purge")return dialog(a,r.id);
    if(a==="edit"){setEditing(r);return dialog("edit",r.id)}
    const updated=Date.now();
    const next={...r,updated,...(a==="star"?{favorite:!r.favorite}:{deleted:a==="remove"?updated:0})};
    try{
      if(demo)setSamples(rows.flatMap(x=>x.id!==r.id?[x]:a==="delete"?[]:[next]));
      else await store([next],a==="delete",a==="delete"?undefined:r);
      if(a!=="star"){close();notify(a==="remove"?"已移至回收站":a==="restore"?"已恢复摘录":"已彻底删除")}
      else if(demo)notify("仅用于体验，示例不会写入个人资料库")
    }catch{notify("保存失败，请检查浏览器的本机存储空间")}
  }
  function menu(key:string){setPop(pop===key?"":key)}
  function switchView(value:boolean){setList(value);preference("view",value?"list":"grid")}
  function nav(key:string,Icon:typeof Star,count:number){
    return <button className={section===key?"nav active":"nav"} onClick={()=>go(key)}><Icon/>{names[key]}<span>{count}</span></button>
  }
  function status(){
    if(state==="auth")location.href="/signin-with-chatgpt?return_to=/";
    else if(state==="blocked")location.reload();
    else if(state==="portable"||state==="memory")dialog("data");
    else {void lib.current?.sync();notify(state==="offline"?statusHint:"正在检查最新摘录")}
  }
  const headerCount=section==="papers"?papers.length:matches.length;
  return <>
    <div className="shell">
      {mobile&&<button className="scrim" aria-label="关闭导航" onClick={()=>setMobile(false)}/>}
      <aside className={mobile?"open":""}>
        <Brand/>
        <div className="side-scroll">
          <nav>{nav("all",LibraryBig,active.length)}{nav("star",Star,favorite.length)}{nav("papers",BookOpen,sources.length)}</nav>
          <section className="side-group">
            <h3>写作分类</h3>
            {categories.map(c=><button key={c} title={categoryLabel(c)} className={"nav category"+(section==="category"&&c===filter?" active":"")} onClick={()=>go("category",c)} style={tint(c)}>
              <i/><span className="crop">{c}</span><span>{active.filter(r=>r.category===c).length}</span></button>)}
          </section>
          {!!tags.length&&<section className="side-group tag-group">
            <h3>我的标签</h3>
            <div className="chips">{tags.slice(0,expanded?tags.length:6).map(t=><button key={t} className={section==="tag"&&t===filter?"active":""} onClick={()=>go("tag",t)}># {t}</button>)}</div>
            {tags.length>6&&<button className="more-tags" onClick={()=>setExpanded(!expanded)}>{expanded?"收起标签":"全部标签"}<ChevronDown className={expanded?"flipped":""}/></button>}
          </section>}
        </div>
        <div className="side-bottom">
          {nav("trash",Trash2,trash.length)}
          <button className="nav" onClick={()=>dialog("data")}><DatabaseBackup/>数据与备份</button>
        </div>
      </aside>
      <main>
        <header>
          <button className="icon mobile" aria-label="打开导航" onClick={()=>setMobile(true)}><Menu/></button>
          <div className="heading"><h1 title={title}>{title}</h1><span className="total">{headerCount}</span></div>
          {demo&&<button className="demo" title="虚构示例，首次保存后会自动隐藏" onClick={()=>dialog("hide")}>示例<X/></button>}
          <div className="actions">
            <button className={"status "+state} onClick={status} title={statusHint} aria-label={statusText}><StatusIcon/><span>{statusText}</span></button>
            <button className="btn" disabled={!active.length&&section!=="trash"||section==="trash"&&!matches.length} aria-label="导出" onClick={()=>dialog("export")}><Download/><span>导出</span></button>
            <button className="btn primary" onClick={newLine} disabled={!owner} title="添加摘录 (N)"><Plus/>添加摘录</button>
          </div>
        </header>
        {(state==="auth"||state==="memory"||state==="blocked"||state==="offline")&&<button className="warning" onClick={status}>{state==="blocked"?"首次使用需联网载入资料库，点击重试":statusHint}</button>}
        {section==="all"&&!q&&!!owner&&
          <section className="hero">
            <Landscape/>
            <div className="hero-text">
              <div className="eyebrow"><Quote fill="currentColor" strokeWidth={0}/>{daily?"每日回顾":"开始摘录"}
                {active.length>1&&<button onClick={()=>setReview(x=>x+1)}><RefreshCw/>换一句</button>}
              </div>
              {daily?<><button className="review" onClick={()=>dialog("detail",daily.id)}><Highlight line={daily}/></button>
                <div className="hero-source crop">—　{daily.source||daily.cite||daily.category}</div></>:<>
                <h2>留下值得回读的句子</h2><p>添加论文原句和出处，下次打开时在这里回顾。</p>
              </>}
            </div>
          </section>}
        <div className="tools">
          <div className="search"><Search/><input type="search" ref={search} value={text} onChange={e=>setText(e.target.value)} placeholder="搜索摘录、论文、标签或批注…" aria-label="搜索摘录"/>{!text&&<kbd>/</kbd>}</div>
          <div className="sort" data-pop="">
            <button className="btn" aria-label="排序" onClick={()=>menu("sort")}><ArrowDownWideNarrow/><span>{sorts[sort]}</span><ChevronDown/></button>
            {pop==="sort"&&<div className="popover">{sorts.map((s,i)=><button key={s} onClick={()=>{setSort(i);setPop("")}}>{s}{sort===i&&<Check/>}</button>)}</div>}
          </div>
          {section!=="papers"&&<div className="views">
            <button aria-label="卡片视图" aria-pressed={!list} onClick={()=>switchView(false)}><LayoutGrid/></button>
            <button aria-label="列表视图" aria-pressed={list} onClick={()=>switchView(true)}><List/></button>
          </div>}
        </div>
        {section==="source"&&<button className="quiet back" onClick={()=>go("papers")}><BookOpen/>返回论文索引</button>}
        {state==="loading"?<div className="empty"><LoaderCircle className="loading-icon"/>正在打开摘录库…</div>:
          !headerCount?<div className="empty"><FolderOpen/><h2>{q?"没有找到匹配的摘录":section==="trash"?"回收站为空":section==="star"?"还没有收藏":section==="papers"?"还没有收录论文":"暂时没有摘录"}</h2>
            <p>{q?"可以试试更短的关键词。":section==="star"?"点击摘录上的星标，即可在这里找到它。":section==="papers"?"添加摘录时填写论文标题，就能在这里按论文查阅。":section==="trash"?"删除的摘录会暂存在这里。":"只需一条原句，就能开始收集。"}</p>
            {q?<button className="btn" onClick={()=>setText("")}>清除搜索</button>:section!=="trash"&&section!=="star"&&<button className="btn" onClick={newLine} disabled={!owner}><Plus/>添加摘录</button>}</div>:
          section==="papers"?<div className="papers">{papers.slice(0,limit).map(s=>{
            const bySource=active.filter(r=>r.source===s);
            return <button key={s} onClick={()=>go("source",s)}><BookOpenText/><span>{s}{bySource[0].cite&&<small>{bySource[0].cite}</small>}</span><small>{bySource.length} 条</small><ChevronRight/></button>
          })}</div>:
          <div className={"cards"+(list?" list":"")}>
            {matches.slice(0,limit).map(r=><article key={r.id} className={"card"+(pop===r.id?" on-top":"")} style={tint(r.category)}>
              <div className="card-head">
                <button className="badge" onClick={()=>go("category",r.category)}><i/>{r.category}</button>
                <time dateTime={day(r.created,"-")}>{day(r.created)}</time>
                <div className="card-actions">
                  {!r.deleted?<button className={"icon"+(r.favorite?" starred":"")} title={r.favorite?"取消收藏":"收藏"} aria-label={r.favorite?"取消收藏":"收藏"} onClick={()=>void action(r,"star")}><Star/></button>:
                  <button className="icon" title="恢复" aria-label="恢复" onClick={()=>void action(r,"restore")}><RotateCcw/></button>}
                  <div data-pop=""><button className="icon" aria-label="更多操作" onClick={()=>menu(r.id)}><Ellipsis/></button>
                    {pop===r.id&&<div className="popover">
                      {!r.deleted&&<button onClick={()=>void action(r,"edit")}><Pencil/>编辑摘录</button>}
                      <button onClick={()=>void action(r,"copy")}><Copy/>复制原句</button>
                      <button onClick={()=>void action(r,"export")}><FileDown/>单条导出</button>
                      <button className="danger" onClick={()=>void action(r,r.deleted?"purge":"remove")}><Trash2/>{r.deleted?"彻底删除":"移至回收站"}</button>
                    </div>}
                  </div>
                </div>
              </div>
              <button className="sentence" onClick={()=>dialog("detail",r.id)}><span><Highlight line={r} query={q}/></span></button>
              {list&&r.note&&<div className="list-note"><MessageSquareText/><span className="crop">{r.note}</span></div>}
              <div className="card-foot">
                <button className="source" onClick={()=>r.source?go("source",r.source):dialog("detail",r.id)} title={r.source||"查看详情"}><FileText/><span className="crop">{r.source||r.cite||"未填写来源"}</span></button>
                <button className="icon" aria-label="复制原句" title="复制原句" onClick={()=>void action(r,"copy")}><Copy/></button>
              </div>
            </article>)}
          </div>}
        {headerCount>limit&&<button className="btn load" onClick={()=>setLimit(n=>n+36)}>加载更多</button>}
      </main>
      {toast&&<div role="status" className="toast">{toast}</div>}
    </div>
    {modal==="detail"&&current&&<Detail r={current} demo={demo} close={close} action={a=>void action(current,a)}/>}
    {modal==="edit"&&<Editor row={editing} rows={demo?[]:active} initialCategory={section==="category"?filter:undefined} draftKey={"draft-"+owner} categories={categories} sources={demo?[]:sources} close={close} save={async r=>{
      const exampleEdit=editing?.id.startsWith("sample-");
      await store([r],false,exampleEdit?undefined:editing);close();if(!editing||exampleEdit)go("all");
      notify(editing&&!exampleEdit?"修改已保存":"已添加摘录");
    }}/>}
    {modal==="data"&&<DataDialog rows={real} portable={!!lib.current?.portable} close={close} notify={notify} save={async r=>{await store(r);go("all")}} showDemo={!demo&&!real.length?()=>{setSamples(examples(Date.now()));hideDemo(false)}:undefined}/>}
    {modal==="export"&&<ExportDialog one={current} current={matches} all={active} demo={demo} close={close} notify={notify} print={(rows,notes)=>{close();setPrinting({rows,notes})}}/>}
    {modal==="hide"&&<Dialog title="隐藏示例摘录？" close={close} small>
      <div className="modal-body"><p>示例中的原句和论文均为虚构，不会存入你的资料库。保存第一条个人摘录后，示例也会自动隐藏。</p></div>
      <div className="modal-foot"><button className="btn" onClick={close}>继续查看</button><button className="btn primary" onClick={()=>hideDemo(true)}>隐藏示例</button></div></Dialog>}
    {modal==="purge"&&current&&<Dialog title="彻底删除这条摘录？" close={close} small>
      <div className="modal-body"><p>彻底删除后无法从回收站恢复。</p></div>
      <div className="modal-foot"><button className="btn" onClick={close}>取消</button><button className="btn danger" onClick={()=>void action(current,"delete")}>彻底删除</button></div></Dialog>}
    {printing&&<div className="printout">
      <h1>拾句 · 论文摘录{demo?"（虚构示例）":""}</h1>
      <p>{day(Date.now())}　共 {printing.rows.length} 条</p>
      {printing.rows.map((r,i)=><section key={r.id}>
        <h3>{i+1}. {r.category}　{r.favorite?"★ ":""}{day(r.created)}</h3>
        <blockquote><Highlight line={r}/></blockquote>
        <p>{[r.source,r.cite,r.page,r.url].filter(Boolean).join(" · ")}</p>
        <p>{r.tags.map(s=>"#"+s).join("　")}</p>
        {printing.notes&&r.note&&<p className="preserve">批注　{r.note}</p>}
      </section>)}
    </div>}
  </>
}

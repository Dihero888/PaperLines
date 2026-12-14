import {day,type RecordLine} from "./entry";
import {phrasesOf,rangesOf,type HighlightRange} from "./highlights";

export function download(data:Blob|string,type:string,name:string){
  const a=document.createElement("a");
  const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
  a.download=name;a.href=url;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export const filename=()=> "拾句-"+day(Date.now(),"-");
export function backup(entries:RecordLine[]){
  download(JSON.stringify({version:1,entries},null,2),"application/json",filename()+"-备份.json");
}
export async function portableCopy(entries:RecordLine[]){
  let source:string;
  if(location.protocol==="file:" || location.pathname.endsWith("portable.html")){
    const root=document.documentElement.cloneNode(true) as HTMLHtmlElement;
    root.querySelector("#root")!.replaceChildren();
    root.querySelector("#library-seed")!.textContent="null";
    root.querySelectorAll("body>div:not(#root),body>dialog,body>link").forEach(e=>e.remove());
    source="<!doctype html>"+root.outerHTML;
  }else{
    const r=await fetch("/portable.html");
    if(!r.ok)throw Error();
    source=await r.text();
  }
  const key='id="library-seed" type="application/json">null</script>';
  if(!source.includes(key))throw Error("离线模板未就绪");
  const data=JSON.stringify({version:1,snapshot:crypto.getRandomValues(new Uint32Array(4)).join("-"),entries}).replaceAll("<","\\u003c");
  download(source.replace(key,() =>key.replace("null",()=>data)),"text/html;charset=utf-8",filename()+"-随身版.html");
}

export function markdown(rows:RecordLine[],notes:boolean,demo:boolean) {
  const escape=(s:string)=>s.replace(/([\\`*_{}[\]<>|~#$])/g,"\\$1");
  const quote=(s:string)=>s.split("\n").map(line=>"> "+escape(line)).join("  \n");
  const text=["# 拾句 · 论文摘录"+(demo?"（虚构示例）":""),day(Date.now(),"-")+" · 共 "+rows.length+" 条",
    ...rows.map((r,i)=>[
      "## "+(i+1)+". "+escape(r.category)+(r.favorite?" ★":""),
      quote(r.text),
      [r.source&&"- 论文："+escape(r.source),r.cite&&"- 作者与年份："+escape(r.cite),r.page&&"- 位置："+escape(r.page),
       r.url&&"- DOI / 链接："+escape(r.url),
       ...phrasesOf(r).map(s=>"- 重点表达："+escape(s).replaceAll("\n"," ")),
       r.tags.length?"- 标签："+r.tags.map(t=>"#"+escape(t)).join("  "):"","- 摘录日期："+day(r.created,"-")].filter(Boolean).join("\n"),
      notes&&r.note?"**批注**\n\n"+quote(r.note):""
    ].filter(Boolean).join("\n\n"))].join("\n\n")+"\n";
  download(text,"text/markdown;charset=utf-8",filename()+".md");
}

// Paginate in CSS pixels, then rasterize each page separately with the device's own CJK fonts.
// This fallback also works in mobile browsers without a print-to-PDF destination.
export async function directPdf(rows:RecordLine[],notes:boolean,demo:boolean){
  const canvas=document.createElement("canvas");
  const w=794,h=1123,margin=60,limit=h-82;
  canvas.width=w*2;canvas.height=h*2;
  const c=canvas.getContext("2d")!;
  c.scale(2,2);
  const pages:Blob[]=[];
  let y=0;
  const sans='Arial, "Microsoft YaHei", "PingFang SC", sans-serif';
  const serif='Georgia, "Songti SC","SimSun", serif';
  const rule=(y:number)=>{c.fillStyle="#dedde8";c.fillRect(margin,y,w-margin*2,1)};
  function start(){
    c.fillStyle="white";c.fillRect(0,0,w,h);
    c.fillStyle="#5548ba";c.font="bold 19px "+sans;
    c.fillText("拾句  /  论文摘录"+(demo?"（虚构示例）":""),margin,62);
    c.font="14px "+sans;c.textAlign="right";c.fillStyle="#60647c";
    c.fillText(day(Date.now(),"-")+"    ·    "+rows.length+" 条",w-margin,62);
    rule(82);rule(h-60);
    c.fillText(String(pages.length+1),w-margin,h-32);
    c.textAlign="left";y=110;
  }
  async function finish(){
    pages.push(await new Promise<Blob>((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error()),"image/jpeg",0.95)));
  }
  type Line={value:string;font:string;color:string;height:number;marks:HighlightRange[]};
  function wrap(t:string,font:string,color:string,height:number,ranges:HighlightRange[]=[]){
    const lines:Line[]=[];
    if(!t)return lines;
    c.font=font;
    let lineStart=0,rangeIndex=0;
    for(const line of t.split("\n")){
      let start=lineStart;
      let value="";
      const emit=()=>{
        const marks:HighlightRange[]=[];
        const end=start+value.length;
        while(ranges[rangeIndex]?.[1]<=start)rangeIndex++;
        for(let i=rangeIndex;i<ranges.length&&ranges[i][0]<end;i++){
          const [a,b]=ranges[i];
          marks.push([Math.max(a,start)-start,Math.min(b,end)-start]);
        }
        lines.push({value,font,color,height,marks});
        start=end;
        value="";
      };
      for(const word of line.match(/[a-zA-Z0-9'’_-]+|./gu)||[]){
        if(value&&c.measureText(value+word).width>w-2*margin)emit();
        if(c.measureText(word).width>w-2*margin){
          for(const ch of word){if(c.measureText(value+ch).width>w-2*margin)emit();value+=ch}
        }else if(value||word.trim())value+=word;
        else start+=word.length;
      }
      emit();
      lineStart+=line.length+1;
    }
    return lines;
  }
  start();
  for(const [idx,r] of rows.entries()){
    const meta=[r.source,r.cite,r.page].filter(Boolean).join("   ·   ");
    const lines=[
      ...wrap((idx+1)+".  "+r.category+(r.favorite?"  ★":"")+"      "+day(r.created),"bold 15px "+sans,"#5847af",29),
      ...wrap(r.text,"21px "+serif,"#17192e",32,rangesOf(r)),
      ...wrap(meta,"15px "+sans,"#505669",24),
      ...wrap(r.url,"14px "+sans,"#505669",21),
      ...wrap(r.tags.map(s=>"#"+s).join("    "),"14px "+sans,"#5946a8",23),
      ...phrasesOf(r).flatMap(s=>wrap("重点表达　"+s,"15px "+sans,"#5946a8",24)),
      ...wrap(notes&&r.note?"批注　"+r.note:"","16px "+sans,"#414456",26)
    ];
    const height=lines.reduce((a,v)=>a+v.height,0);
    if(y>110&&y+Math.min(height,limit-110)>limit){await finish();start()}
    for(const l of lines){
      if(y+l.height>limit){await finish();start()}
      c.font=l.font;
      for(const [a,b] of l.marks){
        const left=c.measureText(l.value.slice(0,a)).width;
        const right=c.measureText(l.value.slice(0,b)).width;
        c.fillStyle="#e6e1ff";
        c.fillRect(margin+left,y+l.height*.36,right-left,l.height*.47);
      }
      c.fillStyle=l.color;c.fillText(l.value,margin,y+l.height*.72);y+=l.height;
    }
    y+=15;if(y+35<limit)rule(y);y+=20;
  }
  await finish();
  const parts:BlobPart[]=[];let size=0;
  const offsets:number[]=[];
  function push(part:string|Blob){
    parts.push(part);size+=typeof part==="string"?part.length:part.size;
  }
  function object(n:number,body:string,stream?:Blob){
    offsets[n]=size;push(n+" 0 obj\n"+body);
    if(stream){push("\nstream\n");push(stream);push("\nendstream")}
    push("\nendobj\n");
  }
  push("%PDF-1.4\n");
  object(1,"<< /Type /Catalog /Pages 2 0 R >>");
  object(2,"<< /Type /Pages /Count "+pages.length+" /Kids ["+pages.map((_,i)=>3+i*3+" 0 R").join(" ")+"] >>");
  pages.forEach((page,i)=>{
    const n=3+i*3;
    object(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`);
    object(n+1,`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.size} >>`,page);
    const content=new Blob(["q 595 0 0 842 0 0 cm /I Do Q"]);
    object(n+2,"<< /Length "+content.size+" >>",content);
  });
  const xref=size;
  push("xref\n0 "+offsets.length+"\n0000000000 65535 f \n");
  for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,"0")+" 00000 n \n");
  push("trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
  download(new Blob(parts,{type:"application/pdf"}),"application/pdf",filename()+".pdf");
}

// Offsets use the same UTF-16 units as textarea.selectionStart and selectionEnd.
export type HighlightRange = [start: number, end: number];
type MarkedText = { text: string; highlight: string; highlights?: HighlightRange[] };

export function validRanges(text:string, ranges:unknown): ranges is HighlightRange[] {
  if(!Array.isArray(ranges) || ranges.length>text.length)return false;
  let cursor=0;
  for(const pair of ranges){
    if(!Array.isArray(pair)||pair.length!==2)return false;
    const [a,b]=pair;
    if(!Number.isInteger(a)||!Number.isInteger(b)||a<cursor||a>=b||b>text.length||!text.slice(a,b).trim())return false;
    cursor=b;
  }
  return true;
}

export function findLiteral(text:string, phrase:string):HighlightRange[]{
  if(!phrase)return [];
  const re=new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"gi");
  return Array.from(text.matchAll(re),m=>[m.index!,m.index!+m[0].length]);
}

export function rangesOf(line:MarkedText):HighlightRange[]{
  // Older records highlighted every occurrence of a single phrase.
  return line.highlights?.length ? line.highlights : findLiteral(line.text,line.highlight);
}

export function phrasesOf(line:MarkedText){
  return rangesOf(line).map(([a,b])=>line.text.slice(a,b));
}

export function markedText(text:string, highlights:HighlightRange[]):MarkedText{
  // Keep the first phrase readable in previous versions of the app.
  const first=highlights[0];
  const highlight=first && first[1]-first[0]<=2000 ? text.slice(...first) : "";
  return {text,highlights,highlight};
}

function trimmedRange(text:string,start:number,end:number):HighlightRange|null{
  const slice=text.slice(start,end);
  if(!slice.trim())return null;
  return [end-slice.trimStart().length,start+slice.trimEnd().length];
}

export function addRange(line:MarkedText,start:number,end:number){
  const selection=trimmedRange(line.text,start,end);
  if(!selection)return null;
  const ranges=[...rangesOf(line),selection].sort(([a],[b])=>a-b);
  const merged:HighlightRange[]=[];
  for(const [a,b] of ranges){
    const previous=merged[merged.length-1];
    // Merge overlaps, leaving adjacent selections individually removable.
    if(previous&&a<previous[1])previous[1]=Math.max(previous[1],b);
    else merged.push([a,b]);
  }
  return markedText(line.text,merged);
}

// Track a single textarea edit. The caret disambiguates repeated text at a boundary.
export function editText(line:MarkedText,text:string,caret=text.length){
  const old=line.text;
  let start=0;
  while(start<caret && start<old.length && old[start]===text[start])start++;
  let oldEnd=old.length, end=text.length;
  while(oldEnd>start && end>start && old[oldEnd-1]===text[end-1]){oldEnd--;end--}
  const delta=text.length-old.length;
  const ranges:HighlightRange[]=[];
  for(const [a,b] of rangesOf(line)){
    if(b<=start)ranges.push([a,b]);
    else if(a>=oldEnd)ranges.push([a+delta,b+delta]);
    else if(a<start||b>oldEnd){
      // Preserve the parts of a phrase that survive the edit.
      const range=trimmedRange(text,a<start?a:end,b>oldEnd?b+delta:start);
      if(range)ranges.push(range);
    }
  }
  return markedText(text,ranges);
}

// PDF line-break cleanup and final trimming can change many offsets at once.
export function cleanText(line:MarkedText,joinLines=false){
  const source=line.text;
  const offsets=new Uint32Array(source.length+1);
  let text="", cursor=0;
  const copyTo=(end:number)=>{
    while(cursor<end){
      offsets[cursor]=text.length;
      text+=source[cursor++];
    }
  };
  const breaks=joinLines ? /-?\s+/g : /^\s+|\s+$/g;
  for(const match of source.matchAll(breaks)){
    if(joinLines&&!match[0].includes("\n"))continue;
    const start=match.index!;
    const end=start+match[0].length;
    const hyphen=match[0].startsWith("-");
    const neighbors=(source[start-1]??"")+(source[end]??"");
    const joinWord=hyphen&&/^[a-zA-Z]{2}$/.test(neighbors);
    const joinCJK=!hyphen&&/^[\u3400-\u9fff]{2}$/.test(neighbors);
    copyTo(hyphen&&!joinWord?start+1:start);
    while(cursor<end)offsets[cursor++]=text.length;
    if(joinLines&&!joinWord&&!joinCJK)text+=" ";
  }
  copyTo(source.length);
  offsets[cursor]=text.length;
  const ranges:HighlightRange[]=[];
  for(const [a,b] of rangesOf(line)){
    const range=trimmedRange(text,offsets[a],offsets[b]);
    if(range)ranges.push(range);
  }
  return markedText(text,ranges);
}

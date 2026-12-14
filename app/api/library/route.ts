import {env} from "cloudflare:workers";
import {validDoc, isId, type Item} from "../../../lib/entry";

export const dynamic = "force-dynamic";
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
type Row = {id:string, body:string|null, revision:number, mutation:string};
function unpack(x:Row) {
  return {id:x.id,doc:x.body===null?null:JSON.parse(x.body),rev:x.revision,op:x.mutation};
}
export async function GET(request: Request) {
  const owner=request.headers.get("oai-authenticated-user-id");
  if(!owner) return reply({},401);
  const cursor=Number(new URL(request.url).searchParams.get("after")||0);
  if(!Number.isSafeInteger(cursor)||cursor<0) return reply({},400);
  const rows=await env.DB.prepare("SELECT id,body,revision,mutation FROM excerpts WHERE owner=? AND revision>? ORDER BY revision LIMIT 100")
    .bind(owner,cursor).all<Row>();
  return reply({owner,items:rows.results.map(unpack),more:rows.results.length===100});
}
export async function POST(request:Request) {
  const owner=request.headers.get("oai-authenticated-user-id");
  if(!owner) return reply({},401);
  if(request.headers.get("x-paperlines")!=="1" || (request.headers.get("sec-fetch-site")||"same-origin")!=="same-origin") return reply({},403);
  if(Number(request.headers.get("content-length"))>4_000_000) return reply({},413);
  const data=await request.json().catch(()=>null) as {owner:string,items:Item[]}|null;
  if(!data||data.owner!==owner) return reply({},403);
  const items=data.items;
  if(!Array.isArray(items)||!items.length||items.length>20||!items.every(i=>i&&isId(i.id)&&isId(i.op)&&
    Number.isSafeInteger(i.rev)&&i.rev>=0&&(i.doc===null||validDoc(i.doc))))return reply({},400);
  // One transaction. A stale writer receives the newer row, never overwrites it.
  const stmts=items.flatMap(i=>[
    env.DB.prepare(`INSERT INTO excerpts(owner,id,body,revision,mutation)
      VALUES (?,?,?,(SELECT COALESCE(MAX(revision),0)+1 FROM excerpts WHERE owner=?),?)
      ON CONFLICT(owner,id) DO UPDATE SET body=excluded.body,revision=excluded.revision,mutation=excluded.mutation
      WHERE excerpts.revision=?`).bind(owner,i.id,i.doc===null?null:JSON.stringify(i.doc),owner,i.op,i.rev),
    env.DB.prepare("SELECT id,body,revision,mutation FROM excerpts WHERE owner=? AND id=?").bind(owner,i.id)
  ]);
  const results=await env.DB.batch<Row>(stmts);
  return reply({owner,items:items.map((_,i)=>unpack(results[2*i+1].results[0]))});
}

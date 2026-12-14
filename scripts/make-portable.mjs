import { build } from "vite";
import { readFile,writeFile,mkdir } from "node:fs/promises";
const result=await build({
  configFile:false,publicDir:false,define:{"process.env.NODE_ENV":JSON.stringify("production")},
  build:{target:"es2020",minify:true,write:false,lib:{entry:"scripts/portable.tsx",formats:["iife"],name:"PaperLines"}}
});
const code=(Array.isArray(result)?result[0]:result).output.find(x=>x.type==="chunk").code;
const css=await readFile("app/globals.css","utf8");
const icon=await readFile("public/favicon.svg","utf8");
const notices=await Promise.all(["react","react-dom","scheduler","lucide-react"].map(async name=>{
  const terms=await readFile("node_modules/"+name+"/LICENSE","utf8");
  return name+"\n"+terms.trim().replaceAll("\r\n","\n");
}));
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>拾句 · 论文摘录库</title><link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}">
<style>${css}</style></head><body><div id="root"></div>
<script id="third-party-notices" type="text/plain">${notices.join("\n\n").replace(/<\/script/gi,"<\\/script")}</script>
<script id="library-seed" type="application/json">null</script>
<script>${code.replace(/<\/script/gi,"<\\/script")}</script></body></html>`;
await mkdir("outputs",{recursive:true});
await writeFile("public/portable.html",html);
await writeFile("outputs/拾句-离线版.html",html);
if(process.argv.includes("--download")){
  await mkdir("download",{recursive:true});
  await writeFile("download/PaperLines.html",html);
}

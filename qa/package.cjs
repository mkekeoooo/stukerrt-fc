const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),JSZip=require("jszip");
const {createHash}=require("node:crypto");
const root=path.resolve(__dirname,"../Stukerrt-FC"),out=path.dirname(root);
function addPriorRelease(zip,folder){
 const prefix="reference/previous-release/",manifest=fs.readFileSync(path.join(folder,"SHA256SUMS.txt"),"utf8");
 const rows=manifest.trim().split(/\r?\n/);
 for(const row of rows){
  const parsed=/^([\da-f]{64})\s+(.+)$/.exec(row);assert(parsed,"invalid checksum row");
  const [,expected,name]=parsed;
  assert(!path.isAbsolute(name)&&!name.split(/[\\/]/).includes(".."));
  const bytes=fs.readFileSync(path.join(folder,name));
  assert.equal(createHash("sha256").update(bytes).digest("hex"),expected,name);
  zip.file(prefix+name,bytes);
 }
 zip.file(prefix+"SHA256SUMS.txt",manifest);
 console.log("Included",rows.length,"verified prior-release files and their checksum manifest.");
}
async function pack(){
 const zip=new JSZip(),handoff=process.argv.includes("--handoff"),windows=process.argv.includes("--windows");
 const prefix=handoff||windows?"Stukerrt-FC/":"";
 const runtime=["Start-provesending.cmd","LES-MEG.md","host.cjs","twitch.cjs","build.cjs"];
 if(!windows||handoff)runtime.push("test.cjs");
 for(const name of [...runtime,...["src","dist"].flatMap(dir=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).filter(f=>f.isFile()).map(f=>dir+"/"+f.name))]){
  let bytes=fs.readFileSync(path.join(root,name));
  if(name.endsWith(".cmd"))bytes=Buffer.from(bytes.toString().replace(/\r?\n/g,"\r\n"));
  zip.file(prefix+name,bytes);
 }
 const preview=fs.readFileSync(path.join(out,"Stukerrt-FC-preview.html"));
 zip.file("Stukerrt-FC-preview.html",preview);
 if(handoff||windows)zip.file("Start-provesending.cmd","@echo off\r\ncall \"%~dp0Stukerrt-FC\\Start-provesending.cmd\"\r\n");
 if(handoff){
  zip.file("CLAUDE.md",fs.readFileSync(path.join(out,"CLAUDE.md")));
  for(const name of [".gitattributes",".gitignore"])zip.file(name,fs.readFileSync(path.join(out,name)));
  const tests=fs.readdirSync(__dirname).filter(n=>n.endsWith(".cjs")||n==="limited-node.ps1");
  for(const name of tests)zip.file("qa/"+name,fs.readFileSync(path.join(__dirname,name)));
  const results=path.join(__dirname,"playtest-results.json");
  if(fs.existsSync(results))zip.file("qa/playtest-results.json",fs.readFileSync(results));
  const matchdayResults=path.join(__dirname,"matchday-results.json");
  if(fs.existsSync(matchdayResults))zip.file("qa/matchday-results.json",fs.readFileSync(matchdayResults));
  if(process.argv.includes("--matchday")){
   const records=["manager-season-watch/results.ndjson","manager-host-watch/results.ndjson","manager-hourly-rounds/results.ndjson","manager-hourly-rounds/restart-result.json",
    ...["chrome-first-season","club-matchweeks-fixed","rejoined-matches","stadium-broadcast","obs-1080","followed-players"].map(n=>"manager-season-watch/"+n+".ndjson")];
   for(const name of records){
    const file=path.join(__dirname,name);
    if(fs.existsSync(file))zip.file("qa/"+name,fs.readFileSync(file));
   }
  }
  const flag=process.argv.indexOf("--prior");
  const prior=flag<0?path.join(out,"reference/previous-release"):path.resolve(process.argv[flag+1]);
  if(flag>=0||fs.existsSync(prior))addPriorRelease(zip,prior);
  const hashes=[];
  for(const name of Object.keys(zip.files).sort()){
   if(zip.files[name].dir)continue;
   const bytes=await zip.file(name).async("nodebuffer");
   hashes.push(createHash("sha256").update(bytes).digest("hex")+"  "+name);
  }
  zip.file("SHA256SUMS.txt",hashes.join("\n")+"\n");
 }
 const bundle=await zip.generateAsync({type:"nodebuffer",compression:"DEFLATE",compressionOptions:{level:9}});
 const check=await JSZip.loadAsync(bundle,{checkCRC32:true});
 assert((await check.file("Stukerrt-FC-preview.html").async("nodebuffer")).equals(preview));
 assert((await check.file(prefix+"dist/game.js").async("nodebuffer")).equals(fs.readFileSync(path.join(root,"dist/game.js"))));
 assert(!Object.keys(check.files).some(key=>key.split("/").includes("data")));
 const name=process.argv.includes("--matchday")?"Stukerrt-FC-Matchday.zip":handoff?"Stukerrt-FC-Playtest.zip":windows?"Stukerrt-FC-Windows.zip":"Stukerrt-FC-OBS.zip";
 fs.writeFileSync(path.join(out,name),bundle);
 console.log("Verified",Object.keys(check.files).filter(key=>!check.files[key].dir).length,"files and",bundle.length,"bytes.");
}
pack().catch(e=>{console.error(e);process.exitCode=1});

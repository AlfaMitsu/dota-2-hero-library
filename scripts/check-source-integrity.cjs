const fs=require("node:fs"),path=require("node:path");
const directories=["app","components","lib","public","scripts"],extensions=/\.(?:js|jsx|cjs|mjs|ts|tsx|css|json|md|yaml|yml)$/i;
const skip=new Set(["node_modules",".next",".git"]),errors=[];let count=0;
const marker=String.fromCharCode(0x00b6,0x00bb,0x00a7,0x0071,0x00ab,0x005e,0x0074);
const clipped="["+"truncated"+"]";
function scan(dir){
 if(!fs.existsSync(dir))return;
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const name=path.join(dir,entry.name);
  if(entry.isDirectory()){if(!skip.has(entry.name))scan(name);continue}
  if(!entry.isFile()||!extensions.test(entry.name))continue;
  const bytes=fs.readFileSync(name),text=bytes.toString("utf8");count++;
  if(bytes.includes(0))errors.push(name+": NUL byte detected");
  if(text.includes(marker)||text.includes(clipped))errors.push(name+": source truncation detected");
  if(name.endsWith(".json")){try{JSON.parse(text)}catch{errors.push(name+": invalid JSON")}}
 }
}
for(const directory of directories)scan(directory);

// Phase 24: guard the complete roster before GitHub-triggered Vercel builds.
try {
 const heroes=JSON.parse(fs.readFileSync(path.join("lib","heroes.json"),"utf8"));
 if(!Array.isArray(heroes)||heroes.length!==127)errors.push("lib/heroes.json: expected exactly 127 heroes");
 else {
  const ids=new Set(),names=new Set(),images=new Set();
  const types=new Set(["Strength","Agility","Intelligence","Universal"]);
  for(const hero of heroes){
   if(!hero||typeof hero.id!=="string"||!hero.id.trim()||
      typeof hero.name!=="string"||!hero.name.trim()||
      typeof hero.image!=="string"||!hero.image.trim()||
      !types.has(hero.attribute)){
    errors.push("lib/heroes.json: invalid hero record");continue;
   }
   if(ids.has(hero.id))errors.push("lib/heroes.json: duplicate id "+hero.id);
   if(names.has(hero.name))errors.push("lib/heroes.json: duplicate hero "+hero.name);
   if(images.has(hero.image))errors.push("lib/heroes.json: duplicate portrait "+hero.image);
   ids.add(hero.id);names.add(hero.name);images.add(hero.image);
  }
 }
} catch(e){errors.push("lib/heroes.json: roster could not be validated: "+e.message)}
if(errors.length){console.error("SOURCE_INTEGRITY_FAILED\n"+errors.join("\n"));process.exit(1)}
console.log("SOURCE_INTEGRITY_PASSED",count,"files");

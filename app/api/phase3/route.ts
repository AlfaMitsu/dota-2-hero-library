import {NextResponse} from "next/server";
import heroes from "@/lib/heroes.json";
import profiles from "@/lib/profiles.json";
import slugs from "@/lib/slugs.json";
export const runtime="nodejs";
const ROOT="https://raw.githubusercontent.com/odota/dotaconstants/master/build/";
const key=(s:string)=>(slugs as Record<string,string>)[s]||s.toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"_");
export async function GET(){
 try{
 const [a,b,c,d]=await Promise.all(["heroes","hero_abilities","abilities","items"].map(async n=>{
  const response=await fetch(ROOT+n+".json",{next:{revalidate:14400},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error("OpenDota constants unavailable");
  return response.json() as Promise<Record<string,any>>;
 }));
 const bySlug=new Map(Object.values(a).map(x=>[x.name,x]));
 const roster=heroes.map(h=>{
  const slug=key(h.name),info=bySlug.get("npc_dota_hero_"+slug)||{},profile=(profiles as Record<string,any>)[h.name]||{};
  const roles:string[]=info.roles||profile.roles||[];
  const abilityKeys:string[]=b["npc_dota_hero_"+slug]?.abilities||[];
  const names=abilityKeys.filter(id=>id!=="generic_hidden"&&c[id]?.dname).map(id=>c[id].dname);
  const descriptions=abilityKeys.map(id=>c[id]?.desc||"").join(" ").toLowerCase();
  const tagSet=new Set<string>();
  if(roles.includes("Disabler"))tagSet.add("disable");
  if(roles.includes("Initiator"))tagSet.add("initiation");
  if(roles.includes("Support"))tagSet.add("support");
  if(roles.includes("Carry"))tagSet.add("carry");
  if(roles.includes("Durable"))tagSet.add("durable");
  if(roles.includes("Nuker"))tagSet.add("magic");
  if(roles.includes("Pusher"))tagSet.add("push");
  if(roles.includes("Escape")||/blink|teleport|leap|charge/.test(descriptions))tagSet.add("mobility");
  if(/heal|regenerate|restor/.test(descriptions))tagSet.add("healing");
  if(/save|protect|shield|barrier/.test(descriptions))tagSet.add("save");
  if(/stun|silence|root|hex/.test(descriptions))tagSet.add("disable");
  if(/summon|illusion|clone/.test(descriptions))tagSet.add("summon");
  if(/invisib/.test(descriptions))tagSet.add("invisibility");
  if(/damage|spell|nuke/.test(descriptions))tagSet.add("burst");
  return{name:h.name,slug,attribute:h.attribute,attackType:info.attack_type||profile.attack||"Melee",roles,tags:[...tagSet],primary:info.primary_attr||"str",portrait:"/"+h.image,abilityNames:names,baseStr:info.base_str||0,baseAgi:info.base_agi||0,baseInt:info.base_int||0};
 });
 const recommended=["tango","branches","quelling_blade","magic_stick","circlet","gauntlets","slippers","mantle","smoke_of_deceit","dust","bottle","boots","bracer","wraith_band","null_talisman","magic_wand","phase_boots","power_treads","arcane_boots","tranquil_boots","travel_boots","blink","force_staff","glimmer_cape","blade_mail","vanguard","crimson_guard","pipe","black_king_bar","manta","desolator","maelstrom","mjollnir","radiance","heart","butterfly","skadi","satanic","assault","lotus_orb","shivas_guard","guardian_greaves","mekansm","pavise","solar_crest","aether_lens","octarine_core","ultimate_scepter","aghanims_shard","diffusal_blade","nullifier","orchid","bloodthorn","refresher","monkey_king_bar","hurricane_pike","echo_sabre","harpoon","dragon_lance","mask_of_madness"];
 const items=recommended.map(id=>({id,raw:d[id]})).filter(x=>x.raw&&typeof x.raw.cost==="number").map(({id,raw:v})=>({id,name:v.dname||id,cost:v.cost,icon:v.img||""}));
 return NextResponse.json({heroes:roster,items,source:"OpenDota dotaconstants",updatedAt:new Date().toISOString(),method:"Role and ability-tag heuristics"},{headers:{"Cache-Control":"public,s-maxage=3600,stale-while-revalidate=10800"}});
 }catch{return NextResponse.json({heroes:[],items:[],source:"OpenDota dotaconstants",method:"Data temporarily unavailable"},{headers:{"Cache-Control":"public,s-maxage=300"}})}
}

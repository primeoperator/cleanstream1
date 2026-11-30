import {supabase,$,setMessage,requireUser,validateSlug,money,CREATOR_PRICE_DEFAULT_CENTS} from "./app.js";
const ctx=await requireUser({streamer:true});if(ctx){
 const {user,profile}=ctx;let creator=null;const msg=$("creatorMessage");
 async function load(){const {data,error}=await supabase.from("creators").select("*").eq("user_id",user.id).maybeSingle();if(error)throw error;creator=data;if(data){$("creatorName").value=data.display_name||"";$("slug").value=data.slug||"";$("description").value=data.description||"";$("twitch").value=data.twitch_channel||"";$("price").value=((data.monthly_price_cents||0)/100).toFixed(2);$("creatorStatus").textContent=data.status;$("creatorSlug").textContent="/"+data.slug;$("creatorPrice").textContent=money(data.monthly_price_cents,data.currency);$("publicLink").href=`./creator.html?slug=${encodeURIComponent(data.slug)}`;}else{$("creatorStatus").textContent="Не создан";$("creatorSlug").textContent="—";$("creatorPrice").textContent="—";}}
 try{await load();}catch(e){setMessage(msg,e.message,"error");}
 async function save(status=creator?.status||"draft"){
  const display_name=$("creatorName").value.trim(),slug=$("slug").value.trim().toLowerCase(),description=$("description").value.trim(),twitch_channel=$("twitch").value.trim().replace(/^@/,""),price=Number($("price").value);
  if(!display_name)throw new Error("Укажи имя канала.");if(!validateSlug(slug))throw new Error("Slug: латиница, цифры и дефис; от 3 до 40 символов.");if(!Number.isFinite(price)||price<0||price>999)throw new Error("Цена должна быть от 0 до 999 EUR.");
  const payload={user_id:user.id,display_name,slug,description,twitch_channel:twitch_channel||null,monthly_price_cents:Math.round(price*100),currency:"EUR",status,updated_at:new Date().toISOString()};
  let result;if(creator){result=await supabase.from("creators").update(payload).eq("user_id",user.id).select().single();}else{result=await supabase.from("creators").insert(payload).select().single();}
  if(result.error)throw result.error;creator=result.data;await load();setMessage(msg,status==="published"?"Профиль опубликован.":"Изменения сохранены.","success");
 }
 $("creatorForm").addEventListener("submit",async e=>{e.preventDefault();$("saveCreator").disabled=true;try{await save();}catch(err){setMessage(msg,err.message,"error");}finally{$("saveCreator").disabled=false;}});
 $("publishCreator").addEventListener("click",async()=>{try{await save("published");}catch(err){setMessage(msg,err.message,"error");}});
 $("unpublishCreator").addEventListener("click",async()=>{if(!creator)return;try{await save("draft");}catch(err){setMessage(msg,err.message,"error");}});
}

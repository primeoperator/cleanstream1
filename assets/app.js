import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, AVATAR_BUCKET, DEFAULT_WHEP_URL, CREATOR_PRICE_DEFAULT_CENTS } from "./config.js";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
});
export const $ = (id) => document.getElementById(id);
export const money = (cents, currency="EUR") => new Intl.NumberFormat("ru-RU",{style:"currency",currency}).format((Number(cents)||0)/100);
export const initials = (name="CS") => name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase() || "CS";
export function setMessage(el, message="", kind=""){ if(el){el.textContent=message;el.dataset.kind=kind;} }
export function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
export function avatarMarkup(url,name){return url?`<span class="avatar"><img src="${escapeHtml(url)}" alt=""></span>`:`<span class="avatar">${escapeHtml(initials(name||"CS"))}</span>`;}
export async function getProfile(user){
  const {data,error}=await supabase.from("profiles").select("id,display_name,account_type,avatar_url,created_at,updated_at").eq("id",user.id).maybeSingle();
  if(error) throw error;
  if(data) return data;
  const display_name=(user.email||"user").split("@")[0].slice(0,40);
  const {data:created,error:insertError}=await supabase.from("profiles").insert({id:user.id,display_name,account_type:"viewer"}).select().single();
  if(insertError) throw insertError;
  return created;
}
export async function requireUser({streamer=false}={}){
  const {data:{session}}=await supabase.auth.getSession();
  if(!session?.user){location.href="./login.html?next="+encodeURIComponent(location.pathname+location.search);return null;}
  const profile=await getProfile(session.user);
  if(streamer && profile.account_type!=="streamer"){location.href="./profile.html?notice=streamer";return null;}
  return {user:session.user,profile};
}
export function basePath(){const p=location.pathname;const marker="/";const idx=p.lastIndexOf("/");return p.slice(0,idx+1)||marker;}
export function setNav(){
  const {data:{subscription}}=supabase.auth.onAuthStateChange(async(_event,session)=>{
    const el=$("topActions"); if(!el)return;
    if(session?.user){el.innerHTML=`<span class="user-chip">${escapeHtml(session.user.email||"")}</span><a class="small-btn" href="./profile.html"><button class="small-btn">Аккаунт</button></a>`;}
    else el.innerHTML=`<a href="./login.html"><button class="small-btn">Войти</button></a><a href="./register.html"><button class="small-btn primary">Регистрация</button></a>`;
  });
  supabase.auth.getSession().then(({data:{session}})=>{
    const el=$("topActions");if(!el)return;
    if(session?.user)el.innerHTML=`<span class="user-chip">${escapeHtml(session.user.email||"")}</span><a href="./profile.html"><button class="small-btn">Аккаунт</button></a>`;
    else el.innerHTML=`<a href="./login.html"><button class="small-btn">Войти</button></a><a href="./register.html"><button class="small-btn primary">Регистрация</button></a>`;
  });
  return subscription;
}
export function toast(message){const t=document.createElement("div");t.className="toast";t.textContent=message;document.body.append(t);setTimeout(()=>t.remove(),3000);}
export async function signOut(){const {error}=await supabase.auth.signOut();if(error)throw error;location.href="./index.html";}
export function pageShell(){
  setNav();
  const path=location.pathname.split("/").pop();
  document.querySelectorAll(".nav a").forEach(a=>{if(a.getAttribute("href")===`./${path}`)a.classList.add("active");});
}
export function getQuery(name){return new URLSearchParams(location.search).get(name)||"";}
export function validateSlug(s){return /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/.test(s);}
export async function loadPublishedCreators(){
  const {data,error}=await supabase.from("creators").select("id,slug,display_name,description,monthly_price_cents,currency,status,twitch_channel").eq("status","published").order("created_at",{ascending:false}).limit(60);
  if(error) throw error;return data||[];
}
export async function uploadAvatar(user,file){
  if(!file)return null;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>2*1024*1024)throw new Error("Аватар: JPG, PNG или WebP до 2 МБ.");
  const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
  const path=`${user.id}/avatar.${ext}`;
  const {data,error}=await supabase.storage.from(AVATAR_BUCKET).upload(path,file,{upsert:true,contentType:file.type,cacheControl:"3600"});
  if(error)throw error;
  const {data:pub}=supabase.storage.from(AVATAR_BUCKET).getPublicUrl(data.path);
  return `${pub.publicUrl}?v=${Date.now()}`;
}
export function renderCreatorCard(c){
  return `<article class="card creator-card"><div class="creator-card-top"><span class="avatar">${escapeHtml(initials(c.display_name))}</span><div><h3>${escapeHtml(c.display_name)}</h3><span class="tiny muted">/${escapeHtml(c.slug)}</span></div></div><p>${escapeHtml(c.description||"Стример CleanStream")}</p><div class="card-bottom"><span class="tag"><span class="dot"></span>${money(c.monthly_price_cents,c.currency)} / мес.</span><a href="./creator.html?slug=${encodeURIComponent(c.slug)}"><button class="small-btn">Открыть профиль</button></a></div></article>`;
}

const $ = s => document.querySelector(s);
let playerId = null;
async function api(url, options={}) {
  const r = await fetch(url,{headers:{"Content-Type":"application/json"},...options});
  const data = await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(data.error || "Có lỗi xảy ra.");
  return data;
}
async function loadConfig(){
  try{const c=await api("/api/config");$("#shop").textContent=c.shopName+" chúc bạn năm mới an khang!";$("#count").textContent=`Đã có ${c.count}/${c.max} lượt đăng ký`;}
  catch(e){$("#count").textContent="Máy chủ chưa sẵn sàng";}
}
$("#join").addEventListener("click",async()=>{
  const username=$("#username").value.trim(); if(!username){alert("Nhập Discord username trước nha!");return;}
  const b=$("#join");b.disabled=true;b.textContent="ĐANG ĐĂNG KÝ...";
  try{const d=await api("/api/register",{method:"POST",body:JSON.stringify({discordName:username})});playerId=d.id;$("#register").classList.add("hidden");$("#envelope").classList.remove("hidden");}
  catch(e){alert(e.message);b.disabled=false;b.textContent="ĐĂNG KÝ NHẬN LÌ XÌ";}
});
$("#open").addEventListener("click",async()=>{
  const b=$("#open");b.disabled=true;b.textContent="ĐANG MỞ BAO...";
  try{const d=await api("/api/open",{method:"POST",body:JSON.stringify({id:playerId})});$("#envelope").classList.add("hidden");$("#result").classList.remove("hidden");$("#prize").textContent=d.prize.name;$("#detail").textContent=d.prize.detail;}
  catch(e){alert(e.message);b.disabled=false;b.textContent="MỞ BAO LÌ XÌ";}
});
loadConfig();

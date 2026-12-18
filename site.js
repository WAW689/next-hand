const $=s=>document.querySelector(s)
const on=(s,f)=>document.querySelectorAll(s).forEach(el=>el.addEventListener('click',f))
const root=new URL('./',location.href).href
const url=root
on('.x',e=>e.currentTarget.closest('dialog').close())
on('dialog',e=>{if(e.target===e.currentTarget){let b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}})
on('[data-contract]',()=>$('#contract').showModal())
on('[data-play]',()=>{$('#film').showModal();$('video').play().catch(()=>{})})
$('#film').onclose=()=>$('video').pause()
on('[data-feedback]',()=>$('#feedback').showModal())
on('#shareBtn',()=>$('#share').showModal())
on('[data-copy]',async e=>{
 const btn=e.currentTarget,old=btn.textContent
 try{await navigator.clipboard.writeText(url);btn.textContent='链接已复制';setTimeout(()=>btn.textContent=old,2200)}
 catch{prompt('复制试玩链接',url)}
})
let saved
on('#download',async()=>{
 const btn=$('#download'),label=btn.querySelector('span'),state=$('#dlStatus'),bar=$('#progress')
 btn.disabled=true;state.replaceChildren()
 try{
 if(!saved){
 bar.hidden=false;bar.value=0;label.textContent='正在获取游戏包…'
  const manifest=await fetch(root+'release.json',{cache:'no-store'}).then(r=>r.json())
 let next=0,total=0,parts=[]
 async function task(){
  while(next<manifest.parts.length){
   const id=next++,p=manifest.parts[id]
   for(let i=0;i<3;i++){
    try{
      const response=await fetch(root+p.file,{signal:AbortSignal.timeout(120000)})
     if(!response.ok)throw Error()
     const buf=await response.arrayBuffer()
     if(buf.byteLength!==p.size)throw Error()
     parts[id]=buf;total+=buf.byteLength
     bar.value=total/manifest.size*100
     label.textContent='正在下载　'+(total/1e6).toFixed(1)+' / 67.5 MB'
     break
    }catch(err){if(i===2)throw err;await new Promise(ok=>setTimeout(ok,800))}
   }
  }
 }
 const results=await Promise.allSettled([task(),task(),task()])
 if(results.some(t=>t.status==='rejected'))throw Error()
 label.textContent='正在校验完整性…'
 const zip=new Blob(parts,{type:'application/zip'})
 if(zip.size!==manifest.size||!crypto.subtle)throw Error()
 const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await zip.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('')
 if(sha!==manifest.sha)throw Error()
 saved=URL.createObjectURL(zip)
 }
 const a=document.createElement('a');a.href=saved;a.download='NextHand-v2.31-Windows-x64.zip';a.textContent='手动保存 ZIP'
 state.append('校验通过。若浏览器没有自动保存，请',a,'。');a.click();label.textContent='再次保存游戏'
 }catch{state.textContent='下载未完成。请用电脑上的 Edge 或 Chrome 打开本站，检查网络后重试。';label.textContent='重新下载'}
 finally{bar.hidden=true;btn.disabled=false}
})
const form=$('form')
let ticket
form.oninput=()=>{ticket=null;$('#msg').textContent=''}
form.onsubmit=async e=>{
 e.preventDefault()
 const msg=$('#msg'),btn=form.querySelector('button')
 const data=Object.fromEntries(new FormData(form))
 if(data.body.trim().length<2){msg.textContent='请写下至少两个字。';return}
 btn.disabled=true;msg.textContent='正在提交…'
 try{
  ticket=ticket||crypto.randomUUID()
   const resp=await fetch(root+'api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,ticket}),signal:AbortSignal.timeout(20000)})
  if(!resp.ok||!(await resp.json()).ok)throw Error()
  form.reset();ticket=null;msg.textContent='反馈已送达制作组。感谢参与实验。'
 }catch{msg.textContent='暂时无法提交，你的文字已保留。请稍后重试。'}
 finally{btn.disabled=false}
}

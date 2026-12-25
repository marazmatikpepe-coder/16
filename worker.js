export default{async fetch(r){
  const h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'X-API-Key','Access-Control-Allow-Methods':'POST,OPTIONS'};
  if(r.method!=='POST')return new Response(null,{headers:h});
  const x=await fetch('https://allwebs.ru/api/1/upload',{method:'POST',headers:{'X-API-Key':'chv_r5Xs_403ed2217a5d8f9a0c91ddd73ffb57aeab6bfdb5429c9b9bcb486b71c650342e_7862479806d58b6e668cb8259cbef60ce6d6f73cbcfbc5f41f41db8e38f61d7c'},body:await r.formData()});
  return new Response(x.body,{status:x.status,headers:h});
}};

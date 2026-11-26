import { upload } from '@vercel/blob/client';
const $=id=>document.getElementById(id);
let items=[],uploads=[],busy=false;
function message(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function signedIn(yes){$('login-panel').hidden=yes;$('dashboard').hidden=!yes;$('logout').hidden=!yes;}
async function api(body){
  const response=await fetch('/api/admin',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  const result=await response.json();
  if(!response.ok){if(response.status===401)signedIn(false);throw new Error(result.error||'Request failed.');}
  return result;
}
function mediaElement(item){
  if(!item.media_url && !item.url)return null;
  const element=document.createElement(item.media_type==='video'?'video':'img');
  element.src=item.media_url||item.url;
  if(element.tagName==='VIDEO'){element.controls=true;element.preload='metadata';element.playsInline=true;}
  else {element.alt=item.name?`Testimonial from ${item.name}`:'Uploaded photo';element.loading='lazy';}
  return element;
}
function preview(){ $('media-preview').replaceChildren(); const file=uploads.find(x=>x.pathname===$('media').value);if(file)$('media-preview').append(mediaElement(file)); }
function fillMedia(){
  const selected=$('media').value;$('media').replaceChildren(new Option('Text only — no media',''));
  // Retain the media for an older story even if it falls outside the recent uploads list.
  for(const item of items)if(item.media_path&&!uploads.some(x=>x.pathname===item.media_path))uploads.push({pathname:item.media_path,url:item.media_url,media_type:item.media_type});
  for(const file of uploads)$('media').add(new Option(`${file.media_type==='video'?'Video':'Photo'} · ${file.pathname.split('/').pop()}`,file.pathname));
  $('media').value=selected;preview();
}
function clearEditor(){ $('testimonial-form').reset();$('testimonial-id').value='';$('year').value=new Date().getFullYear();$('editor-title').textContent='New testimonial';$('upload-status').textContent='';preview(); }
function edit(item){
  $('testimonial-id').value=item.id;$('client-name').value=item.name;$('destination').value=item.destination;
  $('description').value=item.description;$('year').value=item.year;$('published').checked=item.published;$('media').value=item.media_path||'';
  $('editor-title').textContent='Edit testimonial';preview();$('client-name').focus();$('editor-title').scrollIntoView({behavior:'smooth',block:'start'});
}
function render(){
  $('count').textContent=`(${items.length})`;$('items').replaceChildren();
  const term=$('search').value.toLowerCase();
  for(const item of items.filter(x=>`${x.name} ${x.destination} ${x.year}`.toLowerCase().includes(term))){
    const row=document.createElement('article');row.className='item';const media=mediaElement(item);if(media)row.append(media);
    const content=document.createElement('div');content.className='item-body';
    const title=document.createElement('h3');title.textContent=item.name;
    const sub=document.createElement('p');sub.textContent=[item.destination,item.year].filter(Boolean).join(' · ');
    const desc=document.createElement('p');desc.textContent=item.description;
    const badge=document.createElement('span');badge.className=`badge ${item.published?'':'draft'}`;badge.textContent=item.published?'Published':'Hidden';
    const actions=document.createElement('div');
    const editButton=document.createElement('button');editButton.textContent='Edit';editButton.onclick=()=>edit(item);
    const deleteButton=document.createElement('button');deleteButton.textContent='Delete';deleteButton.className='danger';
    deleteButton.onclick=async()=>{
      if(!confirm(`Delete the testimonial for ${item.name}? The uploaded media will remain available for reuse.`))return;
      deleteButton.disabled=true;
      try{await api({action:'delete',id:item.id});if($('testimonial-id').value===item.id)clearEditor();await refresh();message('Testimonial deleted.');}
      catch(error){message(error.message,true);}finally{deleteButton.disabled=false;}
    };
    actions.append(editButton,deleteButton);content.append(title,sub,desc,badge,actions);row.append(content);$('items').append(row);
  }
  if(!$('items').children.length){const empty=document.createElement('p');empty.textContent=items.length?'No matching testimonials.':'No testimonials yet. Add your first client story.';$('items').append(empty);}
}
async function refresh(){const data=await api();items=data.items;uploads=data.uploads;signedIn(true);fillMedia();render();}
$('login-form').onsubmit=async event=>{event.preventDefault();const button=event.submitter;button.disabled=true;try{await api({action:'login',password:$('password').value});$('password').value='';await refresh();message('Signed in.');}catch(error){message(error.message,true);}finally{button.disabled=false;}};
$('logout').onclick=async()=>{try{await api({action:'logout'});signedIn(false);items=[];uploads=[];clearEditor();message('Signed out.');}catch(error){message(error.message,true);}};
$('testimonial-form').onsubmit=async event=>{
  event.preventDefault();if(busy)return;
  const button=event.submitter;button.disabled=true;
  try{
    await api({action:'save',id:$('testimonial-id').value||undefined,name:$('client-name').value,destination:$('destination').value,description:$('description').value,year:Number($('year').value),published:$('published').checked,media_path:$('media').value||null});
    clearEditor();await refresh();message('Testimonial saved. Published stories are now visible on the website.');
  }catch(error){message(error.message,true);}finally{button.disabled=false;}
};
$('upload').onclick=async()=>{
  const file=$('file').files[0];if(!file){message('Choose a photo or video first.',true);return;}
  const formats={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/webm':'webm'};
  const ext=formats[file.type];const max=file.type.startsWith('video/')?100*1024*1024:10*1024*1024;
  if(!ext||file.size>max||!file.size){message('Choose a supported photo up to 10 MB or video up to 100 MB.',true);return;}
  busy=true;$('upload').disabled=true;$('testimonial-form').querySelector('[type=submit]').disabled=true;$('progress').hidden=false;$('progress').value=0;
  const pathname=`testimonials/${crypto.randomUUID()}.${ext}`;
  try{
    $('upload-status').textContent='Uploading… Keep this page open.';
    await upload(pathname,file,{access:'public',handleUploadUrl:'/api/upload',multipart:true,contentType:file.type,onUploadProgress:({percentage})=>{$('progress').value=percentage;}});
    $('upload-status').textContent='Upload finished. Waiting for storage confirmation…';
    let confirmed=false;
    for(let attempt=0;attempt<30;attempt++){
      const data=await api();uploads=data.uploads;fillMedia();
      if(uploads.some(x=>x.pathname===pathname)){confirmed=true;break;}
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
    if(!confirmed)throw new Error('Storage confirmation is delayed. Click Refresh media shortly and select the new file. If it never appears, check the upload callback setup in README.');
    $('media').value=pathname;preview();$('file').value='';$('upload-status').textContent='Media ready. Click Save testimonial to attach it.';message('Upload complete.');
  }catch(error){$('upload-status').textContent=error.message;message(error.message,true);}
  finally{busy=false;$('upload').disabled=false;$('testimonial-form').querySelector('[type=submit]').disabled=false;$('progress').hidden=true;}
};
$('refresh-media').onclick=()=>refresh().catch(error=>message(error.message,true));
$('refresh').onclick=()=>refresh().catch(error=>message(error.message,true));
$('new').onclick=()=>{clearEditor();$('client-name').focus();};$('cancel').onclick=clearEditor;
$('search').oninput=render;$('media').onchange=preview;
clearEditor();refresh().catch(error=>{if(!error.message.includes('sign in'))message(error.message,true);});

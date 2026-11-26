(async()=>{
  const list=document.getElementById('testimonial-list');
  const status=document.getElementById('testimonial-status');
  const years=document.getElementById('testimonial-years');
  try{
    const response=await fetch('/api/testimonials');
    if(!response.ok)throw new Error();
    const {items}=await response.json();
    const availableYears=[...new Set(items.map(x=>x.year))].sort((a,b)=>a-b);
    let selectedYear=availableYears[0];
    for(const year of availableYears){
      const button=document.createElement('button');button.type='button';button.className='testimonial-year';
      button.setAttribute('role','tab');button.id=`testimonial-tab-${year}`;button.setAttribute('aria-controls','testimonial-list');
      const icon=document.createElement('span');icon.className='testimonial-calendar';icon.setAttribute('aria-hidden','true');
      const label=document.createElement('span');label.textContent=year;button.append(icon,label);
      button.onclick=()=>{selectedYear=year;render();};
      button.onkeydown=event=>{
        const index=availableYears.indexOf(year);let target;
        if(event.key==='ArrowRight')target=(index+1)%availableYears.length;
        if(event.key==='ArrowLeft')target=(index-1+availableYears.length)%availableYears.length;
        if(event.key==='Home')target=0;
        if(event.key==='End')target=availableYears.length-1;
        if(target!==undefined){event.preventDefault();selectedYear=availableYears[target];render();years.children[target].focus();}
      };
      years.append(button);
    }
    function render(){
      list.replaceChildren();
      for(const button of years.children){const active=button.id===`testimonial-tab-${selectedYear}`;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;}
      if(selectedYear)list.setAttribute('aria-labelledby',`testimonial-tab-${selectedYear}`);
      const filtered=items.filter(x=>x.year===selectedYear);
      for(const item of filtered){
        const card=document.createElement('article');card.className='testimonial-card';
        if(item.media_url){
          const media=document.createElement(item.media_type==='video'?'video':'img');
          media.src=item.media_url;media.className='testimonial-media';
          if(item.media_type==='video'){media.controls=true;media.preload='metadata';media.playsInline=true;media.setAttribute('aria-label',`Video testimonial from ${item.name}`);media.addEventListener('play',()=>{for(const other of list.querySelectorAll('video'))if(other!==media)other.pause();});}
          else {media.alt=`Testimonial from ${item.name}`;media.loading='lazy';}
          card.append(media);
        }else{
          const placeholder=document.createElement('div');placeholder.className='testimonial-media testimonial-no-media';
          const label=document.createElement('span');label.textContent='Video coming soon';placeholder.append(label);card.append(placeholder);
        }
        const details=document.createElement('div');details.className='testimonial-details';
        const heading=document.createElement('h3');heading.textContent=item.name;
        const meta=document.createElement('p');meta.textContent=item.destination;
        const text=document.createElement('p');text.className='testimonial-description';text.textContent=item.description;
        details.append(heading,meta,text);card.append(details);list.append(card);
      }
      status.textContent=filtered.length?'':'No testimonials to display yet.';
    }
    render();
  }catch{status.textContent='Testimonials are temporarily unavailable. Please try again shortly.';}
})();

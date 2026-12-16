(() => {
 const urls={termsUrl:'/terms.html',privacyUrl:'/privacy.html'};
 for (const [id,path] of Object.entries(urls)) document.getElementById(id).value=new URL(path,window.location.origin).href;
 for (const button of document.querySelectorAll('[data-copy]')) button.addEventListener('click',async()=>{
  const input=document.getElementById(button.dataset.copy);
  const status=document.getElementById('legalCopyStatus');
  try {await navigator.clipboard.writeText(input.value);status.textContent='URL copied.';}
  catch {input.focus();input.select();status.textContent='Select and copy the highlighted URL.';}
 });
})();

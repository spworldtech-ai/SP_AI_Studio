// Loaded before the dashboard scripts. Avoid indefinite loading and unreadable HTML errors.
window.studioFetch=async function(url,options={}){
 try{return await fetch(url,{...options,signal:AbortSignal.timeout(25000)});}
 catch(error){throw new Error(error.name==='TimeoutError'||error.name==='AbortError'?'Request timed out. Check your worker and network, then retry.':'Network request failed. Check your connection and retry.');}
};
window.studioJSON=async function(response){
 try{return await response.json();}catch{throw new Error('Server returned an unexpected response (HTTP '+response.status+'). Check deployment and retry.');}
};

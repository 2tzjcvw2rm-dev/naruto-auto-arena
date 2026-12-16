/* Register only the install worker; no offline gameplay or model caching. */
(()=>{
 if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
 const boot=()=>navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(err=>console.warn('Install worker unavailable',err));
 if(document.readyState==='complete')boot();else window.addEventListener('load',boot,{once:true});
})();

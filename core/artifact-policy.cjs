'use strict';
function validateInventory(entries){
 const seen=new Set(),required=["app.js","theory-v661.js","index.html","sw.js","manifest.webmanifest","version.json","icon.svg","emblem.svg","constitution.json","notices.json","media/campus-approved.css","audio/sereno-v1/index.json","leyes/index.json","leyes-ampliadas/index.json"];
 const rootNames=new Set(required.filter(x=>!x.includes("/")));
 for(const x of entries){
  if(typeof x.path!=="string"||!(rootNames.has(x.path)||/^audio\/(?:(?:neural-v1|sereno-v1)\/)?(?:index\.json|tema-(?:0[1-9]|[1-3][0-9]|40)\.mp3)$/.test(x.path)||/^leyes(?:-ampliadas)?\/[a-z-]+\.json$/.test(x.path)||/^media\/(?:[a-z-]+\.webp|credits\.json|campus-approved\.css)$/.test(x.path)))throw Error("Disallowed path: "+x.path);
  if(seen.has(x.path))throw Error("Duplicate path "+x.path);
  if(!/^[a-f0-9]{40}$/.test(x.sha)||!Number.isSafeInteger(x.size)||x.size<1||x.mode!=="100644")throw Error("Invalid file metadata: "+x.path);
  seen.add(x.path);
 }
 for(const p of required)if(!seen.has(p))throw Error("Missing required file "+p);
 return seen;
}
function validateRuntime(read,paths,profile){
 const manifest=JSON.parse(read("manifest.webmanifest")),version=JSON.parse(read("version.json"));
 if(manifest.name!==profile.name||manifest.short_name!==profile.shortName||manifest.id!==profile.manifestId||manifest.scope!==profile.scope||manifest.start_url!==profile.startUrl)throw Error("Wrong manifest identity");
 const requirePath=p=>{const x=p.replace(/^\.\//,"").split("?")[0];if(x&&!paths.has(x))throw Error("Missing runtime dependency "+x)};
 for(const icon of manifest.icons)requirePath(icon.src);
 const html=read("index.html"),app=read("app.js"),sw=read("sw.js");
 if(!html.includes("<title>"+profile.name+"</title>")||!app.includes("const STORAGE_KEY='"+profile.storageKey+"'")||!app.includes("caches.open('"+profile.audioCache+"')")||!sw.includes("CACHE='"+profile.cachePrefix)||!app.includes("APP_BUILD="+version.build+","))throw Error("Runtime identity mismatch");
 if(/policia-nacional\/(?:index\.html|campus\.js)|national-candidates\.json|national-review\.json/.test(html+"\n"+app))throw Error("Foreign edition reference");
 const m=sw.match(/const FILES=\[([^\]]*)\]/);if(!m)throw Error("Offline inventory missing");
 for(const item of m[1].matchAll(/'([^']+)'/g))requirePath(item[1]);
 for(const match of html.matchAll(/(?:src|href)="((?:\.\/)?(?:media\/|[a-z-]+\.(?:js|svg|webmanifest))[^"]*)"/g))requirePath(match[1]);
 return version;
}
module.exports={validateInventory,validateRuntime};

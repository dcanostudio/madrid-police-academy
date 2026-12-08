const assert=require('node:assert/strict'),fs=require('node:fs'),zlib=require('node:zlib');
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8')),html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
assert.equal(manifest.id,'./');assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');
const expected=[['media/icon-192.png',192,'any'],['media/icon-512.png',512,'any'],['media/icon-maskable-512.png',512,'maskable'],['media/icon-apple-180.png',180,null]];
for(const [path,size,purpose] of expected){
 const b=fs.readFileSync(path);assert.deepEqual([...b.subarray(0,8)],[137,80,78,71,13,10,26,10]);assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size);assert.equal(b[24],4);assert.equal(b[25],3);
 let at=8,parts=[],ended=false;while(at<b.length){const n=b.readUInt32BE(at),tag=b.toString('ascii',at+4,at+8);assert.ok(at+12+n<=b.length);if(tag==='IDAT')parts.push(b.subarray(at+8,at+8+n));if(tag==='IEND')ended=true;at+=12+n}
 assert.ok(ended);const pixels=zlib.inflateSync(Buffer.concat(parts));assert.equal(pixels.length,size*(1+Math.ceil(size/2)));assert.ok(sw.includes("'./"+path+"'"));
 if(purpose)assert.ok(manifest.icons.some(i=>i.src===path&&i.sizes===size+'x'+size&&i.type==='image/png'&&i.purpose===purpose));else assert.ok(html.includes('rel="apple-touch-icon" sizes="180x180" href="'+path+'"'));
 if(purpose==='maskable'){for(let y=0;y<size;y++){for(let x=0;x<size;x++){const byte=pixels[y*(1+size/2)+1+(x>>1)],p=x%2?byte&15:byte>>4;if(p)assert.ok(Math.hypot(x-size/2,y-size/2)<=size*.4+1,'maskable foreground exceeds safe zone')}}}
}
console.log('PWA icon dimensions, data, safe zone, manifest and offline inventory OK');

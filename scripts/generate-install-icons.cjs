// Deterministic vector approximation of existing OP/book icon for raster installation assets.
const fs=require('node:fs');
function makeIcon(size,mask=false){
 const bg=[12,35,71],fg=[234,195,109],scale=mask?0.68:1;
 const book=(x,y)=>{if(x<92||x>420||y<164)return false;if(y<=382){if(y<188&&Math.abs(x-256)<20){let dx=Math.abs(x-256);if(y<164+24*(1-dx/20)**2)return false}return !(Math.abs(x-256)<4&&y>=188&&y<=369)}return y<=401&&Math.abs(x-256)<=(401-y)*20/19};
 const oval=(x,y,cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1;
 const glyph=(x,y)=>{const O=oval(x,y,226,100,29,33)&&!oval(x,y,226,100,15,20);const P=(x>=264&&x<=279&&y>=67&&y<=132)||((x>=272&&x<=314&&y>=67&&y<=109)&&oval(x,y,286,88,28,21)&&!oval(x,y,284,88,15,9));return O||P};
 const rows=[];for(let y=0;y<size;y++){rows.push(0);for(let x=0;x<size;x+=2){let byte=0;for(let k=0;k<2;k++){let count=0;if(x+k<size)for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){const a=((x+k+(dx+.5)/4)*512/size-256)/scale+256,b=((y+(dy+.5)/4)*512/size-256)/scale+256;if(book(a,b)||glyph(a,b))count++}byte|=Math.round(count*15/16)<<(k===0?4:0)}rows.push(byte)}}
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255],crc=data=>{let c=0xffffffff;for(const b of data){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0};
 const chunk=(tag,data)=>{const t=[...tag].map(c=>c.charCodeAt(0)),body=t.concat(data);return be(data.length).concat(body,be(crc(body)))};
 const z=[0x78,0x01];for(let i=0;i<rows.length;i+=65535){const block=rows.slice(i,i+65535),n=block.length;z.push(i+n===rows.length?1:0,n&255,n>>>8,(~n)&255,((~n)>>>8)&255);for(const b of block)z.push(b)}
 let a=1,b=0;for(const v of rows){a=(a+v)%65521;b=(b+a)%65521}z.push(...be((b<<16)|a));
 const palette=[];for(let i=0;i<16;i++)for(let k=0;k<3;k++)palette.push(Math.round(bg[k]+(fg[k]-bg[k])*i/15));
 return [137,80,78,71,13,10,26,10].concat(chunk('IHDR',be(size).concat(be(size),[4,3,0,0,0])),chunk('PLTE',palette),chunk('IDAT',z),chunk('IEND',[]));
}
for(const [file,size,mask] of [["icon-192.png",192,false],["icon-512.png",512,false],["icon-maskable-512.png",512,true],["icon-apple-180.png",180,false]])fs.writeFileSync('media/'+file,Buffer.from(makeIcon(size,mask)));

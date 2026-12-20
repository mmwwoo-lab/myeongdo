// ZIP store format. Each file is small enough for an ordinary browser upload.
const enc=new TextEncoder();
const table=Uint32Array.from({length:256},(_,a)=>{for(let i=0;i<8;i++)a=(a>>>1)^((a&1)?0xedb88320:0);return a});
function header(n,words){let a=new Uint8Array(n),v=new DataView(a.buffer);for(const [at,x,len] of words)if(len===4)v.setUint32(at,x,true);else v.setUint16(at,x,true);return a}
async function archive(items){
 let buf=[],central=[],offset=0;
 for(const [key,blob] of items){
 const name=enc.encode(key),size=blob.size;let c=-1;
 for(const v of new Uint8Array(await blob.arrayBuffer()))c=table[(c^v)&255]^(c>>>8);
 const attrs=[[4,20],[6,2048],[12,33],[14,~c,4],[18,size,4],[22,size,4],[26,name.length]];
 buf.push(header(30,[[0,0x04034b50,4],...attrs]),name,blob);
 central.push(header(46,[[0,0x02014b50,4],[4,20],...attrs.map(([a,x,b])=>[a+2,x,b]),[42,offset,4]]),name);
 offset+=30+name.length+size
 }
 const dir=new Blob(central);return new Blob([...buf,dir,header(22,[[0,0x06054b50,4],[8,items.length],[10,items.length],[12,dir.size,4],[16,offset,4]])],{type:'application/zip'})
}
export async function pack(b,current){
 if(current.some(o=>o.title===b.title||o.id===b.id))throw Error('이미 공개 등록된 작품입니다.');
 const {id,title,cat,author,sub,audio,url,kind,intro,date}=b;
 const entry={id,title,cat,author,sub,audio,url,kind,intro,date,parts:[]};
 const items=[],chunk=18*1024*1024;
 if(b.art){
 const ext={'image/webp':'webp','image/png':'png','image/jpeg':'jpg','image/gif':'gif'}[b.art.type];
 if(!ext||b.art.size>chunk)throw Error('18MB 이하의 표지를 선택해 주세요.');
 const name=id+'.'+ext;items.push([name,b.art]);entry.cover='additions/'+name
 }
 for(const [index,file] of b.files.entries()){
 const part={name:'book-'+index+'.'+file.name.split('.').pop().toLowerCase(),paths:[],type:file.type};
 for(let i=0;i<file.size;i+=chunk){
 const name=id+'-'+index+'-'+(i/chunk)+'.bin';items.push([name,file.slice(i,i+chunk)]);part.paths.push(name)
 }
 entry.parts.push(part)
 }
 if(items.length>98)throw Error('한 번에 올릴 파일이 너무 많습니다. HTML이나 PDF 한 권으로 묶어 주세요.');
 items.push(['books.json',new Blob([JSON.stringify([entry,...current],null,2)])]);
 const data=await archive(items),link=document.createElement('a');link.href=URL.createObjectURL(data);link.download=title+'_공개등록.zip';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}

// Render the same articulated figures used on the field into transparent hall portraits.
const {chromium}=require(process.env.MARCHWARD_PLAYWRIGHT||'playwright-core');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.MARCHWARD_CHROMIUM});
  try{
    const page=await browser.newPage({viewport:{width:1260,height:440}});
    for(const name of ['engine','spirit-figures','figures'])await page.addScriptTag({path:path.join(__dirname,'dist',name+'.js')});
    const files=await page.evaluate(()=>{
      const angles={wolf:.78,fox:-.72,crane:.51,automaton:-.42,tortoise:.57,ray:-.39,dragon:-.66};
      const files={};
      document.body.style='margin:0;background:radial-gradient(#385e69,#101c30);display:flex;align-items:center;height:100vh';
      for(const [kind,turn] of Object.entries(angles)){
        const c=document.createElement('canvas');c.width=c.height=1400;
        const ctx=c.getContext('2d',{willReadFrequently:true});
        FieldFigures.draw({w:1400,horizon:kind==='ray'?-1240:kind==='crane'?565:314,f:3060,yaw:0,g:{elapsed:kind==='crane'?.29:.12}},
          {kind,heading:Math.PI+turn,action:'idle',portrait:true},{x:700,y:1040,z:9},ctx);
        const data=ctx.getImageData(0,0,1400,1400).data;
        let x=1400,y=1400,r=0,b=0;
        for(let i=3;i<data.length;i+=4)if(data[i]>100){
          const u=((i-3)/4)%1400,v=Math.floor(i/5600);
          x=Math.min(x,u);r=Math.max(r,u);y=Math.min(y,v);b=Math.max(b,v);
        }
        if(x<=0||r>=1399||y<=0||b>=1399||r<x)throw Error(kind+' clipped');
        const out=document.createElement('canvas'),w=r-x+6,h=b-y+6,ratio=650/Math.max(w,h);
        out.width=Math.round(w*ratio);out.height=Math.round(h*ratio);
        const pen=out.getContext('2d');pen.imageSmoothingQuality='high';
        pen.drawImage(c,x-2,y-2,w,h,0,0,out.width,out.height);
        out.style='width:180px;filter:drop-shadow(0 0 8px #80ffe773)';document.body.append(out);
        files[kind]=out.toDataURL('image/webp',.97).split(',')[1];
      }
      return files;
    });
    for(const [kind,data] of Object.entries(files))fs.writeFileSync(path.join(__dirname,'dist','assets',kind+'.webp'),Buffer.from(data,'base64'));
    if(process.env.MARCHWARD_PREVIEW_DIR)await page.screenshot({path:path.join(process.env.MARCHWARD_PREVIEW_DIR,'creatures.png')});
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

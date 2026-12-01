import {chromium} from 'playwright';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs/promises';
const source=fileURLToPath(new URL('../assets/social-card.html',import.meta.url));
const target=fileURLToPath(new URL('../social-preview.png',import.meta.url));
const chrome=process.env.CHROME_BIN;
const browser=await chromium.launch({headless:true,...(chrome?{executablePath:chrome}:{})});
try{
  const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
  await page.goto('file://'+source,{waitUntil:'load'});
  await page.screenshot({path:target,animations:'disabled'});
  const png=await fs.readFile(target);
  if(png.subarray(1,4).toString()!=='PNG'||png.readUInt32BE(16)!==1200||png.readUInt32BE(20)!==630)throw new Error('Social preview needs a 1200 x 630 PNG');
  console.log('Generated social-preview.png, 1200 x 630 pixels');
}finally{await browser.close();}

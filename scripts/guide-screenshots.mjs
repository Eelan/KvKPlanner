// Run with the local dev server open. Use a fresh browser context for each locale.
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch();
try {
for(const lang of ['fr','en','ru','de']){
const page=await browser.newPage({locale:lang,viewport:{width:1250,height:2100}});
page.setDefaultTimeout(10000);
await page.goto('http://127.0.0.1:5173/kvk/',{waitUntil:'networkidle'});
const dir='static/guide/'+lang;
await mkdir(dir,{recursive:true});
const find=s=>page.locator(s);
const shot=async(name,locator)=>{
await page.mouse.move(1,1);
await locator.screenshot({path:dir+'/'+name+'.png',animations:'disabled'});
};
await find('header select').selectOption(lang);
await find('.catalog summary').click();
for(const tag of ['AoA','RAVN'])await find('.roster').getByText(tag,{exact:true}).click();
await shot('alliances',find('#list').locator('..'));
await find('.split-mode button').last().click();
await find('.kingdoms input').last().fill('285');
await find('.kingdoms input').last().blur();
await shot('agreement',find('.agreement'));
await shot('presets',find('.templates'));
await find('.lock').click();
await find('.modes button').first().click();
const box=await find('canvas').boundingBox();
const point=(x,y)=>[box.x+box.width*(108+48*x)/1848,box.y+box.height*(108+48*y)/1848];
for(const [i,x,y,endX,endY] of [[0,2,2,5,4],[1,6,2,9,4],[2,2,5,9,6]]){
await find('#list .row').nth(i).locator('button').first().click();
await page.mouse.move(...point(x,y));
await page.mouse.down();
await page.mouse.move(...point(endX,endY));
await page.mouse.up();
}
await page.mouse.move(...point(3,3));
const nav=await find('article nav').last().boundingBox();
await page.screenshot({path:dir+'/map.png',clip:{x:nav.x,y:nav.y,width:nav.width,height:box.y-nav.y+box.width*0.25}});
await shot('exports',find('header'));
await find('.account button').click();
await shot('account',find('dialog[open]'));
await page.close();
}
}finally{await browser.close()}

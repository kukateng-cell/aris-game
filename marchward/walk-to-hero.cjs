// Approach a plinth using the same controls as the player.
module.exports=async function walkToHero(page,type='guard',touch=false){
  const click=sel=>touch?page.tap(sel):page.click(sel);
  if(await page.isVisible('#resume-walk'))await click('#resume-walk');
  await page.waitForSelector('#hall-walk');
  const hero='[data-hero="'+type+'"]';
  if(!await page.isVisible(hero+'.in-reach')){
    if(await page.isVisible('#hall-entrance')){
      await click('#hall-entrance');
      await page.waitForSelector('#hall-entrance',{state:'hidden'});
      await page.waitForFunction(()=>!document.querySelector('#walk-hint').textContent.includes('正在'));
    }
    await click(hero);
    await page.waitForSelector(hero+'.in-reach');
  }
  await click('#sync-hero');
  await page.waitForSelector('#resume-walk');
};

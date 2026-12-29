module.exports={
title:['How to use DealandFlip · Video 5 of 5','Get alerts about new houses','Alerts watch your saved lists and tell you when something changes.'],
end:['Video 5 of 5 · Done','You are all set','Questions? Click Ask Flippy, or read the guides on the Learn page.'],
async run(h){const p=h.p;
  await h.say('Alerts work from your saved lists. First, save a list for the area you want.');
  const st=p.locator('select').filter({has:p.locator('option',{hasText:'All States'})}).first();
  await h.scrollTo(st,'center');await h.select(st,await st.locator('option',{hasText:'Mississippi'}).first().innerText());
  const cty=p.locator('select').filter({has:p.locator('option',{hasText:/counties/})}).first();
  await h.select(cty,await cty.locator('option',{hasText:'DeSoto'}).first().innerText());
  await h.cap('Click Save list, give it a name, and click Save.',600);
  const save=p.locator('#save-list');await h.scrollTo(save,'center');await h.click(save,{wait:800});
  const nm=p.locator('#sl-name');await nm.fill('');await h.type(nm,'DeSoto houses');
  await h.click(p.locator('#savebar button[type=submit]'),{wait:1200});
  await h.point(p.locator('#side-all a[href="#alerts"]'));
  await h.cap('To see your alerts, go to the menu on the left and click Alerts.');
  await h.click(p.locator('#side-all a[href="#alerts"]'),{wait:1200});
  await h.cap('Alerts watch for new houses, sales that are seven days away, and houses taken off the list.',1200);
  await h.scrollTo(p.locator('#feed-sum'),'center');await h.point(p.locator('#feed-sum'));
  await h.cap('Right now there is nothing new.',800);await h.unhl();
  await h.say('DealandFlip checks for new houses on its own. Watch what happens when one is filed.');
  await p.evaluate(()=>window.__DEMO_ADD_LEAD());await h.sleep(1500);
  await h.scrollTo(p.locator('#feed-sum'),'center');await h.point(p.locator('#feed .alert-item').first());
  await h.cap('A new house that fits your list shows up here, and the Alerts button shows a number.',1200);await h.unhl();
  await h.cap('To open that house, click the alert.');
  await h.click(p.locator('#feed .alert-item').first(),{wait:2500});
  await h.cap('When you are done, go back to Alerts and click Mark all as seen.',300);
  await h.scrollTo(p.locator('#d-close'),'center');await h.click(p.locator('#d-close'),{wait:1000});
  await h.click(p.locator('#side-all a[href="#alerts"]'),{wait:1000});
  await h.scrollTo(p.locator('#al-seen'),'center');await h.click(p.locator('#al-seen'),{wait:2000});
}};

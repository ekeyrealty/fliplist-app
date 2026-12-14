module.exports={
title:['How to use FlipList · Video 6 of 6','Get alerts about new houses','Alerts watch your saved lists and tell you when something changes.'],
end:['Video 6 of 6 · Done','You are all set','Questions? Click Ask Flippy, or read the guides on the Learn page.'],
async run(h){const p=h.p;
  await h.say('Alerts work from your saved lists. First, save a list for the area you want.',1500);
  const st=p.locator('select').filter({has:p.locator('option',{hasText:'Both states'})}).first();
  await h.scrollTo(st,'center');await h.select(st,await st.locator('option',{hasText:'Mississippi'}).first().innerText());
  const cty=p.locator('select').filter({has:p.locator('option',{hasText:/counties/})}).first();
  await h.select(cty,await cty.locator('option',{hasText:'DeSoto'}).first().innerText());await h.sleep(1000);
  await h.cap('Click Save list, give it a name, and click Save.',800);
  const save=p.locator('#save-list');await h.scrollTo(save,'center');await h.click(save,{wait:900});
  const nm=p.locator('#sl-name');await nm.fill('');await h.type(nm,'DeSoto houses');
  await h.click(p.locator('#savebar button[type=submit]'),{wait:1500});
  await h.cap('Now click Alerts in the menu on the left.',1000);
  await h.click(p.locator('#side-all a[href="#alerts"]'),{wait:1500});
  await h.cap('This page says what alerts watch for: new filings, sales within 7 days, and houses taken off the list.',5500);
  await h.scrollTo(p.locator('#feed-sum'),'center');
  await h.cap('Right now there is nothing new.',300);await h.point(p.locator('#feed-sum'));await h.sleep(3000);await h.unhl();
  await h.say('FlipList checks for new houses on its own every few minutes. Watch what happens when one is filed.',4000);
  await p.evaluate(()=>window.__DEMO_ADD_LEAD());await h.sleep(1800);
  await h.scrollTo(p.locator('#feed-sum'),'center');
  await h.cap('A new house that fits your list shows up here, and the Alerts button shows a number.',300);
  await h.point(p.locator('#feed .alert-item').first());await h.sleep(4500);await h.unhl();
  await h.cap('Click an alert to open that house.',800);
  await h.click(p.locator('#feed .alert-item').first(),{wait:3000});
  await h.cap('When you are done, go back to Alerts and click Mark all as seen.',800);
  await h.scrollTo(p.locator('#d-close'),'center');await h.click(p.locator('#d-close'),{wait:1200});
  await h.click(p.locator('#side-all a[href="#alerts"]'),{wait:1200});
  await h.scrollTo(p.locator('#al-seen'),'center');await h.click(p.locator('#al-seen'),{wait:2500});
}};

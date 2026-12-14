module.exports={
title:['How to use FlipList · Video 5 of 6','Save a list and download a spreadsheet','Keep the houses you care about, and take them into Excel or Google Sheets.'],
end:['Video 5 of 6 · Done','Your list is saved','Next video: get alerts about new houses.'],
async run(h){const p=h.p;
  await h.say('First, pick the houses you want. Here we choose Mississippi.',1500);
  const st=p.locator('select').filter({has:p.locator('option',{hasText:'Both states'})}).first();
  await h.scrollTo(st,'center');await h.select(st,await st.locator('option',{hasText:'Mississippi'}).first().innerText());await h.sleep(1800);
  const save=p.locator('#save-list');
  await h.cap('Click Save list.',1000);
  await h.scrollTo(save,'center');await h.click(save,{wait:1200});
  await h.cap('Give the list a name you will remember.',800);
  const nm=p.locator('#sl-name');await nm.fill('');await h.type(nm,'My Mississippi houses');await h.sleep(1000);
  await h.cap('Click Save.',900);
  await h.click(p.locator('#savebar button[type=submit]'),{wait:2000});
  await h.cap('To keep just one house, check the Save box on its card.',800);
  const pick=p.locator('article.card').first().locator('[data-pick]');
  await h.scrollTo(pick,'center');await h.click(pick,{wait:2500});
  await h.cap('To open your lists, click Saved lists in the menu on the left.',1000);
  await h.click(p.locator('#side-all a[href="#lists"]'),{wait:1500});
  await h.cap('Here are your lists. Your team sees the same lists.',300);
  await h.point(p.locator('#lists .list-card',{hasText:'My Mississippi'}));await h.sleep(3500);await h.unhl();
  await h.cap('Open shows the houses on that list.',300);
  await h.point(p.locator('#lists .list-card',{hasText:'My Mississippi'}).locator('[data-lopen]'));await h.sleep(2800);await h.unhl();
  await h.cap('Export CSV downloads the list as a spreadsheet file.',800);
  await h.click(p.locator('#lists .list-card',{hasText:'My Mississippi'}).locator('[data-lcsv]'),{wait:1500});
  await h.say('The file goes to your Downloads folder. Open it with Excel or Google Sheets.',4500);
  await h.say('You can also click Export CSV on the Leads page to download whatever is on screen.',4200);
}};

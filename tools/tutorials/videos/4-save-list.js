module.exports={
title:['How to use DealandFlip · Video 4 of 5','Save a list and download a spreadsheet','Keep the houses you care about, and take them into Excel or Google Sheets.'],
end:['Video 4 of 5 · Done','Your list is saved','Next video: get alerts about new houses.'],
async run(h){const p=h.p;
  const st=p.locator('select').filter({has:p.locator('option',{hasText:'All States'})}).first();
  await h.scrollTo(st,'center');
  await h.say('First, pick the houses you want. Here we choose Mississippi.');
  await h.select(st,await st.locator('option',{hasText:'Mississippi'}).first().innerText());
  const save=p.locator('#save-list');
  await h.scrollTo(save,'center');await h.point(save);
  await h.cap('To save these houses as a list, click Save list.');
  await h.click(save,{wait:1000});
  await h.cap('Give the list a name you will remember.');
  const nm=p.locator('#sl-name');await nm.fill('');await h.type(nm,'My Mississippi houses');
  await h.cap('Then click Save.');
  await h.click(p.locator('#savebar button[type=submit]'),{wait:1500});
  const pick=p.locator('article.card').first().locator('[data-pick]');
  await h.scrollTo(pick,'center');await h.point(pick);
  await h.cap('To keep just one house, check the Save box on its card.');
  await h.click(pick,{wait:1800});
  await h.point(p.locator('#side-all a[href="#lists"]'));
  await h.cap('To see your lists, go to the menu on the left and click Saved lists.');
  await h.click(p.locator('#side-all a[href="#lists"]'),{wait:1200});
  const li=p.locator('#lists .list-card',{hasText:'My Mississippi'});
  await h.point(li);
  await h.cap('Here are your lists. Your team sees the same lists.',800);await h.unhl();
  await h.point(li.locator('[data-lopen]'));
  await h.cap('To see the houses on a list, click Open.',600);await h.unhl();
  await h.point(li.locator('[data-lcsv]'));
  await h.cap('To download a list as a spreadsheet, click Export CSV.');
  await h.click(li.locator('[data-lcsv]'),{wait:1200});
  await h.say('The file goes to your Downloads folder. Open it with Excel or Google Sheets.',1000);
}};

module.exports={
title:['How to use DealandFlip · Video 2 of 5','Find houses by state, county and city','Use the Where box to see only the places you work.'],
end:['Video 2 of 5 · Done','Now you can narrow the list','Next video: call an owner and keep notes.'],
async run(h){const p=h.p;
  await h.say('The list starts with houses in both Mississippi and Georgia.');
  const st=p.locator('select').filter({has:p.locator('option',{hasText:'All States'})}).first();
  await h.scrollTo(st,'center');await h.point(st);
  await h.cap('To pick a state, go to the box called Where, and choose from the State list.');
  await h.select(st,await st.locator('option',{hasText:'Mississippi'}).first().innerText());
  await h.say('The list changes right away.',1500);
  const cty=p.locator('select').filter({has:p.locator('option',{hasText:/counties/})}).first();
  await h.point(cty);
  await h.cap('To pick a county, use the County list. Here we pick DeSoto.');
  await h.select(cty,await cty.locator('option',{hasText:'DeSoto'}).first().innerText());await h.sleep(1200);
  const city=p.locator('select').filter({has:p.locator('option',{hasText:/Any city/})}).first();
  await h.point(city);
  await h.cap('To pick one town, use the City or ZIP list.');
  await h.select(city,await city.locator('option',{hasText:'Southaven'}).first().innerText());
  await h.scrollTo(p.locator('#leads'),'start');
  await h.cap('Now only the houses in that town are on the list.',1500);
  await h.cap('To start over and see every house again, click Show all.');
  await h.click(p.getByRole('button',{name:'Show all'}).first(),{wait:1500});
  const q=p.locator('#q-search');
  await h.scrollTo(q,'center');
  await h.cap('To find a street, city, or ZIP code, type it in the Find a house box.');
  await h.type(q,'Clinton');await p.keyboard.press('Escape');
  await h.scrollTo(p.locator('#leads'),'start');
  await h.cap('The list shows only the houses that match.',1500);
  await h.scrollTo(q,'center');
  await h.cap('To clear the search, click the X in the box.');
  await h.click(p.locator('#q-x'),{wait:1500});
}};

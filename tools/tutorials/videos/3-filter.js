module.exports={
title:['How to use FlipList · Video 3 of 6','Find houses by state, county and city','Use the Where box to see only the places you work.'],
end:['Video 3 of 6 · Done','Now you can narrow the list','Next video: call an owner and keep notes.'],
async run(h){const p=h.p;
  await h.say('The list starts with houses in both Mississippi and Georgia.',3500);
  await h.scrollTo(p.locator('#leads'),'start');
  await h.cap('Find the box called Where. It has three choices.',800);
  const st=p.locator('select').filter({has:p.locator('option',{hasText:'Both states'})}).first();
  await h.scrollTo(st,'center');await h.point(st);await h.sleep(2800);
  await h.cap('Under State, pick Mississippi. The list changes right away.',1500);
  await h.select(st,await st.locator('option',{hasText:'Mississippi'}).first().innerText());await h.sleep(2500);
  const cty=p.locator('select').filter({has:p.locator('option',{hasText:/counties/})}).first();
  await h.cap('Under County, pick the county you want. Here we pick DeSoto.',1500);
  await h.select(cty,await cty.locator('option',{hasText:'DeSoto'}).first().innerText());await h.sleep(2500);
  const city=p.locator('select').filter({has:p.locator('option',{hasText:/Any city/})}).first();
  await h.cap('Under City or ZIP, you can narrow it to one town.',1500);
  await h.select(city,await city.locator('option',{hasText:'Southaven'}).first().innerText());await h.sleep(2500);
  await h.cap('Only houses in that town are left on the list.',300);
  await h.scrollTo(p.locator('#leads'),'start');await h.sleep(3500);
  await h.cap('To start over and see every house again, click Show all.',1200);
  await h.click(p.getByRole('button',{name:'Show all'}).first(),{wait:2500});
  const q=p.locator('#q-search');
  await h.cap('You can also type a street, city, ZIP code or county in the Find a house box.',800);
  await h.scrollTo(q,'center');
  await h.type(q,'Clinton');await p.keyboard.press('Escape');await h.sleep(800);
  await h.cap('The list shows only the houses that match what you typed.',300);
  await h.scrollTo(p.locator('#leads'),'start');await h.sleep(3800);
  await h.cap('To clear the search, click the X in the box.',800);
  await h.scrollTo(q,'center');
  await h.click(p.locator('#q-x'),{wait:2500});
}};

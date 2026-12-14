module.exports={
title:['How to use FlipList · Video 4 of 6','Call an owner and keep notes','Call from the card, write down how it went, and your team sees it too.'],
end:['Video 4 of 6 · Done','Your calls are tracked','Next video: save a list and download a spreadsheet.'],
async run(h){const p=h.p;const card=p.locator('article.card').nth(3);
  await h.scrollTo(card,'center');
  await h.cap('On any lead card, click the green Call button.',1200);
  await h.click(card.locator('[data-call]'),{wait:1500});
  await h.cap('You see the owner\'s name and phone numbers. Numbers found in 2 sources are the most reliable.',300);
  await h.point(p.locator('#callsheet .cs-num').first());await h.sleep(4800);
  await h.cap('On a phone, tap Call to dial. On a computer, dial the number from your phone.',4500);
  await h.unhl();
  await h.cap('After the call, pick how it went. Here we pick Call back.',1200);
  await h.select(p.locator('#cs-out'),'Call back');await h.sleep(1200);
  await h.cap('Click Save. The card now shows Call back.',1000);
  await h.click(p.locator('#cs-save'),{wait:1200});
  await h.scrollTo(card,'center');await h.point(card.locator('.status'));await h.sleep(3200);await h.unhl();
  await h.cap('To write notes, click the card to open the house\'s page.',1200);
  await h.click(card.locator('.lc-addr'),{wait:1800});
  const note=p.locator('#d-note');
  await h.cap('Scroll down to Notepad.',300);
  await h.scrollTo(p.locator('#drawer .outcomes'),'center');await h.sleep(1500);
  await h.cap('These buttons record how the call went, the same as before.',300);
  await h.point(p.locator('#drawer .outcomes'));await h.sleep(3500);await h.unhl();
  await h.cap('In the Notepad, type who you talked to and when to call back.',800);
  await h.type(note,'Spoke with owner. Call back Thursday after 5 PM.');await h.sleep(1500);
  await h.say('Notes save by themselves. Your teammates see them too.',3500);
  await h.cap('Open Talking points for a simple, friendly way to start the call.',800);
  await h.click(p.locator('#drawer details.script > summary').filter({hasText:'Talking points'}).first(),{wait:4500});
  await h.cap('Under Assigned to, pick who on your team will make the next call.',800);
  await h.scrollTo(p.locator('#drawer input[name=who]').first(),'center');
  await h.click(p.locator('#drawer label').filter({has:p.locator('input[name=who]')}).nth(1),{wait:2500});
}};

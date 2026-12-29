module.exports={
title:['How to use DealandFlip · Video 3 of 5','Call an owner and keep notes','Call from the card, write down how it went, and your team sees it too.'],
end:['Video 3 of 5 · Done','Your calls are tracked','Next video: save a list and download a spreadsheet.'],
async run(h){const p=h.p;const card=p.locator('article.card').filter({has:p.locator('[data-call]:not(.nonum)')}).nth(3);
  await h.scrollTo(card,'center');await h.point(card.locator('[data-call]'));
  await h.cap('To call an owner, go to the house\'s card and click the green Call button.');
  await h.click(card.locator('[data-call]'),{wait:1200});
  await h.point(p.locator('#callsheet .cs-num').first());
  await h.cap('You will see the owner\'s name and phone numbers. Numbers found in two sources are the most reliable.',1200);
  await h.unhl();
  await h.cap('On a phone, tap Call to dial. On a computer, dial the number from your phone.');
  await h.point(p.locator('#cs-out'));
  await h.cap('After the call, choose how it went from the list. Here we pick Call back.');
  await h.select(p.locator('#cs-out'),'Call back');
  await h.cap('Then click Save.');
  await h.click(p.locator('#cs-save'),{wait:1000});
  await h.scrollTo(card,'center');await h.point(card.locator('.status'));
  await h.say('The card now shows Call back.',1200);await h.unhl();
  await h.cap('To write notes, click the card to open the house\'s page.');
  await h.click(card.locator('.lc-addr'),{wait:1500});
  await h.scrollTo(p.locator('#drawer .outcomes'),'center');await h.point(p.locator('#drawer .outcomes'));
  await h.cap('These buttons also record how the call went.',800);await h.unhl();
  const note=p.locator('#d-note');
  await h.scrollTo(note,'center');
  await h.cap('To keep notes, go to the Notepad and type who you talked to and when to call back.');
  await h.type(note,'Spoke with owner. Call back Thursday after 5 PM.');
  await h.say('Notes save by themselves, and your teammates see them too.',800);
  await h.cap('For a friendly way to start the call, open Talking points.');
  await h.click(p.locator('#drawer details.script > summary').filter({hasText:'Talking points'}).first(),{wait:3500});
  await h.scrollTo(p.locator('#drawer input[name=who]').first(),'center');
  await h.cap('To choose who makes the next call, pick a name under Assigned to.');
  await h.click(p.locator('#drawer label').filter({has:p.locator('input[name=who]')}).nth(1),{wait:2000});
}};

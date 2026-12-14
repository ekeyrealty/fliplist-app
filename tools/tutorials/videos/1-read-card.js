module.exports={
title:['How to use FlipList · Video 1 of 5','How to read a lead card','Each card is one house. Here is what every number means.'],
end:['Video 1 of 5 · Done','Now you can read a card','Next video: find houses by state, county and city.'],
async run(h){const p=h.p;const card=p.locator('article.card').nth(1);
  await h.scrollTo(card,'center');
  await h.say('Each card on the Leads page is one house that is headed to a foreclosure sale.');
  await h.point(card.locator('.lc-price b'));
  await h.cap('To see how good a deal is, look at the big number. It shows how far below its area value the house is.',1500);
  await h.point(card.locator('.lc-vals b').first());
  await h.cap('Area is what homes in this neighborhood are usually worth.',800);
  await h.point(card.locator('.lc-vals b').nth(1));
  await h.cap('This house is the value of this one house, from county records.',800);
  await h.point(card.locator('.lc-days'));
  await h.cap('To see how much time is left, look at the tag on the photo. It counts the days until the sale.',800);
  await h.point(card.locator('.lc-addr'));
  await h.cap('Below that you will find the beds, baths, size, address, and the sale date.',800);
  await h.point(card.locator('.lc-score'));
  await h.cap('The Score puts it all into one number. Higher scores are listed first.',800);
  await h.unhl();
  await h.cap('To see everything about a house, click its card.');
  await h.click(card.locator('.lc-addr'),{wait:1500});
  await h.say('This page shows the sale details, the owner, the phone numbers and the property facts.',1000);
  await h.scrollBy(700,'#d-scroll');
  await h.cap('If a box is blank, no public record had that fact. FlipList never guesses.',1500);
  await h.scrollTo(p.locator('#d-close'),'center');
  await h.cap('To go back to the list, click Back to leads.');
  await h.click(p.locator('#d-close'),{wait:1500});
}};

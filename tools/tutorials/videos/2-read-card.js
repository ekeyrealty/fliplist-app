module.exports={
title:['How to use FlipList · Video 2 of 6','How to read a lead card','Each card is one house. Here is what every number means.'],
end:['Video 2 of 6 · Done','Now you can read a card','Next video: find houses by state, county and city.'],
async run(h){const p=h.p;const card=p.locator('article.card').nth(1);
  await h.scrollTo(card,'center');
  await h.say('Each card on the Leads page is one house that is headed to a foreclosure sale.',4500);
  await h.cap('The big number shows how far below its area value this house is. Bigger is better.',300);
  await h.point(card.locator('.lc-price b'));await h.sleep(4500);
  await h.cap('Area value is what homes in this neighborhood are usually worth.',300);
  await h.point(card.locator('.lc-vals b').first());await h.sleep(4200);
  await h.cap('This house is the value of this one house, from county records.',300);
  await h.point(card.locator('.lc-vals b').nth(1));await h.sleep(4200);
  await h.cap('The tag on the photo counts the days left until the sale.',300);
  await h.point(card.locator('.lc-days'));await h.sleep(3800);
  await h.cap('Below that: beds, baths, size, the address, and the sale date and time.',300);
  await h.point(card.locator('.lc-addr'));await h.sleep(4200);
  await h.cap('The Score rolls everything into one number. Higher scores are listed first.',300);
  await h.point(card.locator('.lc-score'));await h.sleep(4200);
  await h.cap('Click anywhere on the card to see the full page for this house.',1200);
  await h.unhl();
  await h.click(card.locator('.lc-addr'),{wait:2000});
  await h.say('Here you see the sale details, the owner, phone numbers and the property facts.',4000);
  await h.scrollBy(700,'#d-scroll');
  await h.cap('A blank box means no public record had that fact. FlipList never guesses.',4500);
  await h.cap('Click Back to leads to go back to the list.',1200);

  await h.scrollTo(p.locator('#d-close'),'center');await h.click(p.locator('#d-close'),{wait:1500});
}};

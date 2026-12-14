module.exports={start:'?signedout',
title:['How to use FlipList · Video 1 of 6','Sign in and change your password','Open FlipList, sign in with your email, and pick a password only you know.'],
end:['Video 1 of 6 · Done','You are signed in','Next video: how to read a lead card.'],
async run(h){const p=h.p;
  await h.cap('Open FlipList in your web browser. You will see the sign-in box.',4000);
  await h.cap('Click the Email box and type the email address you signed up with.',1500);
  await h.type(p.locator('#fl-email'),'you@example.com');await h.sleep(1200);
  await h.cap('Click the Password box and type your password. It shows as dots.',1500);
  await h.type(p.locator('#fl-pass'),'samplepass');await h.sleep(1500);
  await h.cap('Click the green Sign in button.',1500);
  await h.click(p.locator('#fl-form button[type=submit]'),{wait:2000});
  await h.cap('You are in. This week\'s leads open right away.',4000);
  await h.cap('To pick your own password, scroll down the menu on the left and click Change password.',2000);
  await h.click(p.locator('.side .fl-acct',{hasText:'Change password'}),{wait:1500});
  await h.cap('Type a new password. Use at least 8 characters.',1500);
  await h.type(p.locator('#fl-new'),'my-new-pass');await h.sleep(1500);
  await h.cap('Click Save password.',1500);
  await h.click(p.locator('#fl-pw button[type=submit]'),{wait:800});
  await h.say('Saved! Use your new password the next time you sign in.',3500);
  await h.cap('Click Back to FlipList to return to your leads.',1500);
  await h.click(p.locator('#fl-cancel'),{wait:1500});
  await h.say('Forgot your password? On the sign-in box, click "Email me a sign-in link instead".',5000);
}};

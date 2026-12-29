/* About and Learn pages: if this browser is already signed in to DealandFlip, swap the
   "Log in" / "Create an account" buttons for "Open my list". Reads only the saved sign-in
   flag that the app keeps in this browser; it sends nothing anywhere. */
(function () {
  var signedIn = false;
  try {
    var raw = localStorage.getItem('sb-jlpebcuzzqlisgmzcjyf-auth-token');
    if (raw) { var s = JSON.parse(raw); s = s && (s.currentSession || s); signedIn = !!(s && (s.refresh_token || s.access_token)); }
  } catch (e) {}
  if (!signedIn) return;
  document.documentElement.classList.add('signed-in');
  var links = document.querySelectorAll('a[href="./"], a[href="./#signup"]');
  for (var i = 0; i < links.length; i++) {
    var a = links[i];
    if (a.getAttribute('href') === './#signup') {
      // The CTA pair keeps one button: drop "Create an account", keep the other as "Open my list".
      a.remove(); continue;
    }
    if (!/log in/i.test(a.textContent)) continue;
    a.textContent = a.closest('nav[aria-label="Footer"]') ? 'My list' : 'Open my list';
  }
  var ctas = document.querySelectorAll('[data-cta-note]');
  for (var j = 0; j < ctas.length; j++) ctas[j].textContent = "You're signed in. Open your list to filter by county or ZIP and start calling.";
  var outl = document.querySelectorAll('.cta .acts .btn.outline');
  for (var k = 0; k < outl.length; k++) outl[k].classList.remove('outline', 'on-photo');
})();

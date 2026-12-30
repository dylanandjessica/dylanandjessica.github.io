/* The box: hover, tap, swipe or scroll to it and the tape pulls out with a surprise title. Each pull is a new one. */
(function () {
  var box = document.getElementById('vhs');
  if (!box) return;
  var say = document.getElementById('vhs-title');
  var eggs = [].slice.call(box.querySelectorAll('.egg'));
  var at = -1, out = false, timer;

  function next() {
    at = (at + 1) % eggs.length;
    eggs.forEach(function (e, i) { e.classList.toggle('is-on', i === at); });
  }
  function pull(hold) {
    clearTimeout(timer);
    if (!out) { next(); out = true; box.classList.remove('is-in'); box.classList.add('is-out'); }
    if (hold) timer = setTimeout(stow, hold);
  }
  function stow() {
    clearTimeout(timer);
    if (!out) return;
    out = false; box.classList.remove('is-out'); box.classList.add('is-in');
  }

  box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pull(); });
  box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') stow(); });
  box.addEventListener('blur', stow);

  /* Touch: a sideways swipe slides the tape back in the sleeve, or pulls it out if it's already in */
  var from = null, swiped = false;
  box.addEventListener('touchstart', function (e) {
    var t = e.touches[0];
    from = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
    swiped = false;
  }, { passive: true });
  box.addEventListener('touchmove', function (e) {
    if (!from) return;
    var x = Math.abs(e.touches[0].clientX - from.x), y = Math.abs(e.touches[0].clientY - from.y);
    if (x < 24 || x < y) return;
    from = null; swiped = true;
    if (out) stow(); else pull(6000);
  }, { passive: true });

  box.addEventListener('click', function () {
    if (swiped) { swiped = false; return; }
    if (out) next();
    pull(6000);
    say.textContent = 'The tape says: ' + eggs[at].dataset.title;
  });

  /* once, when someone scrolls and the whole box is in view */
  if ('IntersectionObserver' in window) {
    var seen = false;
    var io = new IntersectionObserver(function (e) { seen = e[0].isIntersecting; go(); }, { threshold: 0.75 });
    var go = function () {
      if (!seen || window.scrollY < 40) return;
      io.disconnect(); window.removeEventListener('scroll', go);
      if (!out) pull(5000);
    };
    io.observe(box);
    window.addEventListener('scroll', go, { passive: true });
  }
})();

/* The first line of the letter types itself, once, when it scrolls into view */
(function () {
  var line = document.querySelector('.intro__first');
  if (!line || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (line.getBoundingClientRect().top < 0) return;
  var text = line.textContent, keys = [];
  var full = document.createElement('span'); full.className = 'sr'; full.textContent = text;
  var show = document.createElement('span'); show.setAttribute('aria-hidden', 'true');
  text.split(' ').forEach(function (w, i) {
    if (i) show.appendChild(document.createTextNode(' '));
    var word = document.createElement('span'); word.className = 'word';
    w.split('').forEach(function (c) {
      var k = document.createElement('span'); k.className = 'typebar'; k.textContent = c;
      word.appendChild(k); keys.push(k);
    });
    show.appendChild(word);
  });
  line.textContent = ''; line.appendChild(full); line.appendChild(show);
  var at = 0;
  function hit() {
    if (at) keys[at - 1].classList.remove('is-last');
    if (at === keys.length) return;
    var k = keys[at++]; k.classList.add('is-hit', 'is-last');
    setTimeout(hit, /[,.]/.test(k.textContent) ? 330 : 38 + Math.random() * 50);
  }
  var io = new IntersectionObserver(function (e) {
    if (!e[0].isIntersecting) return;
    io.disconnect(); setTimeout(hit, 250);
  }, { threshold: 0.6 });
  io.observe(line);
})();

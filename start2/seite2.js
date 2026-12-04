/* Polpino Startseite «Vom Zettel zum Anruf» (Projektdokument 66).
   Ohne dieses Skript bleibt die Seite vollständig lesbar: Standbilder, alle Texte, alle Knöpfe.
   Bildfolgen: start2/film/<name>.bin = uint32 n, n+1 uint32 Versätze, danach n WebP-Bilder mit Alpha. */
(function () {
  'use strict';
  var wurzel = document.documentElement;
  wurzel.classList.add('js');
  var ruhig = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var kann = !!(window.fetch && window.Promise && window.Blob && window.requestAnimationFrame && window.DataView);
  var bewegt = kann && !ruhig;
  if (bewegt) wurzel.classList.add('bewegt');
  var englisch = /^en/i.test(wurzel.getAttribute('lang') || '');

  /* Schalter (66, Abschnitt 6): erst an, wenn der Kern den Wunsch-Satz kennt (Paket L3). Aus = heutiger Wartelisten-Satz. */
  var WUNSCH_TEXT = true; /* Kern versteht den Satz mit Schalter testanleitung (P190, aigency #167, #168) */
  if (WUNSCH_TEXT) {
    Array.prototype.forEach.call(document.querySelectorAll('a[data-wunsch]'), function (a) {
      var w = a.getAttribute('data-wunsch');
      var t = englisch ? "Hey Polpino, I'd like to join the waitlist! 🐙" + (w ? ' I want to test: ' + w + '.' : '') : 'Hey Polpino, ich will Alpha-Tester werden! 🐙' + (w ? ' Testen will ich: ' + w + '.' : '');
      a.href = 'https://wa.me/41445055667?text=' + encodeURIComponent(t);
    });
  }

  /* ---------- Bildfolgen ---------- */
  var filme = {};
  function Film(url) { this.url = url; this.n = 0; this.bilder = []; this.lade = null; }
  Film.prototype.laden = function () {
    var f = this;
    if (!f.lade) f.lade = fetch(f.url).then(function (r) { if (!r.ok) throw new Error(f.url); return r.arrayBuffer(); }).then(function (buf) {
      var dv = new DataView(buf), n = dv.getUint32(0, true), basis = 4 + 4 * (n + 1), i;
      f.buf = buf; f.vers = [];
      for (i = 0; i <= n; i++) f.vers.push(basis + dv.getUint32(4 + 4 * i, true));
      f.n = n;
      return f;
    });
    return f.lade;
  };
  /* Entpackt wird nur, was gebraucht wird; höchstens MERKE Bilder je Film bleiben im Speicher (Handys). */
  var MERKE = 18;
  Film.prototype.bild = function (i) {
    var f = this;
    if (!f.bilder[i]) {
      var blob = new Blob([f.buf.slice(f.vers[i], f.vers[i + 1])], { type: 'image/webp' });
      f.bilder[i] = window.createImageBitmap ? createImageBitmap(blob) : new Promise(function (ok, nein) {
        var im = new Image(), u = URL.createObjectURL(blob);
        im.onload = function () { URL.revokeObjectURL(u); ok(im); }; im.onerror = nein; im.src = u;
      });
      f.reihe = f.reihe || []; f.reihe.push(i);
      while (f.reihe.length > MERKE) {
        var alt = f.reihe.shift();
        if (f.bilder[alt]) { f.bilder[alt].then(function (b) { if (b.close) b.close(); }, function () {}); f.bilder[alt] = null; }
      }
    }
    return f.bilder[i];
  };
  /* Die nächsten Bilder schon entpacken, damit Abspielen und Scrollen nicht stocken. */
  Film.prototype.voraus = function (i, wie) { for (var k = 1; k <= (wie || 3); k++) if (i + k < this.n) this.bild(i + k); };
  function film(url) { return filme[url] || (filme[url] = new Film(url)); }

  /* Zeichnet Bild i auf die Bühne. Nur das zuletzt verlangte Bild wird gezeichnet (kein Zurückspringen beim Scrollen). */
  function zeige(buehne, f, i) {
    var c = buehne.querySelector('canvas');
    i = Math.max(0, Math.min(f.n - 1, i));
    var marke = f.url + '#' + i;
    if (c._ist === marke) return;
    c._soll = marke;
    f.bild(i).then(function (b) {
      if (c._soll !== marke) return;
      f.voraus(i);
      if (c.width !== b.width) { c.width = b.width; c.height = b.height; }
      var x = c.getContext('2d');
      try { x.clearRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0); } catch (e) { return; } /* Bild schon wieder freigegeben */
      c._ist = marke;
      buehne.classList.add('laeuft');
    }, function () {});
  }
  /* Spielt eine Folge von Bildnummern ab (fps Bilder je Sekunde). */
  function folge(buehne, f, liste, fps, jedesBild, fertig) {
    var lauf = (buehne._lauf = (buehne._lauf || 0) + 1), start = null;
    (function schritt(jetzt) {
      if (buehne._lauf !== lauf) return;
      if (start === null) start = jetzt;
      var k = Math.min(liste.length - 1, Math.floor((jetzt - start) / (1000 / fps)));
      zeige(buehne, f, liste[k]);
      if (jedesBild) jedesBild(liste[k], k);
      if (k < liste.length - 1) requestAnimationFrame(schritt); else if (fertig) fertig();
    })(performance.now());
  }
  function reihe(von, bis) { var l = [], i, d = von <= bis ? 1 : -1; for (i = von; i !== bis + d; i += d) l.push(i); return l; }
  /* Spielt einen Film einmal von vorn bis hinten ab. */
  function spiele(buehne, f, fps, jedesBild, fertig) { folge(buehne, f, reihe(0, f.n - 1), fps, jedesBild, fertig); }
  function sichtbar(el, rand, einmal, tu) {
    if (!('IntersectionObserver' in window)) { tu(); return; }
    var io = new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { tu(); if (einmal) io.disconnect(); }
    }, { rootMargin: rand });
    io.observe(el);
  }

  /* ---------- 0 und 1. Auftakt und Auftrag am Scrollrad (66, Abschnitt 15) ----------
     Eine Bühne für beides. Beim Laden faltet sich der Zettel zu Polpino (auftakt.bin). Danach hängt die Bühne am Scrollrad:
     lauf.bin ist ein durchgehender Film von Polpino aus dem Auftakt über Brief, Kalender und Telefonat bis zu den Sternen.
     Die Schlüsselbilder (data-teile am Film, sonst gleich verteilt) gehören zu den vier Schritten, deren Titel nacheinander oben kleben. */
  (function () {
    var b = document.getElementById('b-auftakt'), abschnitt = document.getElementById('film');
    var schritte = Array.prototype.slice.call(document.querySelectorAll('#schritte li'));
    var chat = Array.prototype.slice.call(document.querySelectorAll('#chat > div'));
    if (!b || !abschnitt) return;
    if (!bewegt) { schritte.forEach(function (li) { li.classList.add('an'); }); chat.forEach(function (d) { d.classList.add('an'); }); return; }
    var zettel = document.getElementById('zettel-text'), du = document.getElementById('blase-du'), p = document.getElementById('blase-p');
    var lage = document.getElementById('lage'), lageText = lage.querySelector('span'), rechts = document.getElementById('lauf-rechts');
    var fa = film(b.getAttribute('data-film')), fl = film(b.getAttribute('data-lauf'));
    var LAMPE = 85 / 120; /* ab diesem Anteil ist die Lampe grün (Bild 85 von 121 im Clip) */
    var auftaktLaeuft = false, laufBereit = false, wartet = false, letzterSchritt = -2, letztesBild = -1, teile = null;

    function endstand() { du.classList.remove('an'); p.classList.add('an'); lage.classList.add('an', 'gruen'); lageText.textContent = 'Alles paletti'; zettel.style.opacity = '0'; }
    function ablauf() {
      var meins = (b._auftakt = (b._auftakt || 0) + 1);
      auftaktLaeuft = true;
      du.classList.remove('an'); p.classList.remove('an'); lage.classList.remove('an', 'gruen');
      zettel.style.opacity = '1';
      zeige(b, fa, 0);
      setTimeout(function () { if (meins === b._auftakt) du.classList.add('an'); }, 500);
      setTimeout(function () {
        if (meins !== b._auftakt) return;
        spiele(b, fa, 12, function (i) {
          var a = i / (fa.n - 1);
          if (a > 0.03) zettel.style.opacity = '0';
          if (a > 0.47) { lage.classList.add('an'); lageText.textContent = a >= LAMPE ? (englisch ? 'On the call' : 'Gespräch läuft') : (englisch ? 'Polpino is dialling' : 'Polpino wählt'); }
          if (a >= LAMPE) lage.classList.add('gruen');
        }, function () {
          auftaktLaeuft = false;
          setTimeout(function () { if (meins === b._auftakt) { du.classList.remove('an'); p.classList.add('an'); lageText.textContent = 'Alles paletti'; } }, 1300);
        });
      }, 1500);
    }
    /* Bricht den Auftakt ab, sobald gescrollt wird: der Lauf übernimmt die Bühne. */
    function abbrechen() {
      if (!auftaktLaeuft) return;
      b._auftakt++; b._lauf = (b._lauf || 0) + 1; auftaktLaeuft = false; endstand();
    }

    /* Die Titel der Schritte kleben fest (CSS sticky), bis der nächste sie wegschiebt (66, Abschnitt 16).
       Anker k = Scrollstand, an dem Titel k oben ankommt. Solange Titel k klebt, spielt Polpino die Szene zu Schritt k
       (Übergang vom Schlüsselbild k-1 zu k) und hält das Schlüsselbild, bis der nächste Titel kommt. */
    function einspaltig() { return rechts.getBoundingClientRect().width > abschnitt.getBoundingClientRect().width * 0.8; }
    function oben() { /* am Handy kleben die Titel unter der klebenden Bühne */
      var v = einspaltig() ? rechts.offsetHeight + 'px' : '';
      if (abschnitt.style.getPropertyValue('--oben') !== v) abschnitt.style.setProperty('--oben', v);
    }
    function anker() {
      var y = window.pageYOffset, l = schritte.map(function (li) {
        var d = li.firstElementChild, top = parseFloat(getComputedStyle(d).top) || 0;
        return y + li.getBoundingClientRect().top - top;
      });
      var letzte = schritte[schritte.length - 1];
      l.push(y + letzte.getBoundingClientRect().bottom - letzte.firstElementChild.offsetHeight - (parseFloat(getComputedStyle(letzte.firstElementChild).top) || 0));
      return l; /* l[k] = Ankunft von Titel k+1, l[n] = der letzte Titel wird weggeschoben */
    }
    function glatt(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
    function rolle() {
      wartet = false;
      oben();
      var y = window.pageYOffset, a = anker(), k, s = -1;
      for (k = 0; k < schritte.length; k++) if (y >= a[k] - 2) s = k;
      if (s !== letzterSchritt) {
        letzterSchritt = s;
        schritte.forEach(function (li, i) { li.classList.toggle('an', i === s); });
        chat.forEach(function (d, i) { d.classList.toggle('an', i === s); });
        abschnitt.classList.toggle('im-lauf', s >= 0);
      }
      if (!laufBereit) return;
      /* Bild: während Titel s klebt, läuft der Übergang ins Schlüsselbild s+1 und steht dann bis zum nächsten Titel still */
      var bild;
      if (s < 0) bild = teile[0];
      else {
        var t = (y - a[s]) / Math.max(1, a[s + 1] - a[s]);
        bild = Math.round(teile[s] + glatt((t - 0.04) / 0.62) * (teile[s + 1] - teile[s]));
      }
      if (bild > 0) abbrechen();
      if (auftaktLaeuft) return; /* oben, solange sich der Zettel noch faltet */
      if (bild !== letztesBild) {
        var zurueck = bild < letztesBild; letztesBild = bild;
        zeige(b, fl, bild);
        for (k = 1; k <= 4; k++) fl.bild(Math.max(0, Math.min(fl.n - 1, bild + (zurueck ? -k : k))));
      }
    }
    function anstoss() { if (!wartet) { wartet = true; requestAnimationFrame(rolle); } }

    function laufLaden() {
      fl.laden().then(function () {
        var d = (b.getAttribute('data-teile') || '').split(' ').map(Number).filter(function (x) { return !isNaN(x) && x >= 0; });
        if (d.length !== schritte.length + 1) { d = []; for (var k = 0; k <= schritte.length; k++) d.push(Math.round(k * (fl.n - 1) / schritte.length)); }
        teile = d; laufBereit = true; letztesBild = -1; rolle();
      }, function () {});
    }
    var obenBeimLaden = window.pageYOffset < 40;
    fa.laden().then(function () { return fa.bild(0); }).then(function () {
      if (obenBeimLaden && window.pageYOffset < 40) ablauf(); else endstand();
      setTimeout(laufLaden, obenBeimLaden ? 600 : 0);
    }, function () { wurzel.classList.remove('bewegt'); });
    b.addEventListener('click', function () { if (fa.n && letzterSchritt < 0 && window.pageYOffset < 40) { letztesBild = -1; ablauf(); } });
    window.addEventListener('scroll', anstoss, { passive: true });
    window.addEventListener('resize', anstoss);
    rolle();
  })();

  /* ---------- 3. Acht Arme ---------- */
  (function () {
    var reihe = document.getElementById('zettel-reihe');
    if (!reihe) return;
    var knoepfe = Array.prototype.slice.call(reihe.querySelectorAll('.zettel'));
    var zahl = document.getElementById('arm-zahl'), titel = document.getElementById('arm-titel'), unter = document.getElementById('arm-unter');
    var du = document.getElementById('arm-du'), lage = document.getElementById('arm-lage'), ergebnis = document.getElementById('arm-ergebnis');
    var teile = [du, lage.parentNode, ergebnis], uhren = [];
    function waehle(k, mitFilm) {
      var kn = knoepfe[k];
      knoepfe.forEach(function (x, i) { x.setAttribute('aria-pressed', i === k ? 'true' : 'false'); });
      zahl.textContent = 'Arm ' + (k + 1) + (englisch ? ' of ' : ' von ') + knoepfe.length;
      titel.textContent = kn.querySelector('.name').textContent;
      unter.textContent = kn.parentNode.querySelector('.arm-text').textContent;
      du.textContent = kn.getAttribute('data-du');
      lage.textContent = kn.getAttribute('data-lage');
      ergebnis.textContent = kn.getAttribute('data-ergebnis');
      uhren.forEach(clearTimeout); uhren = [];
      teile.forEach(function (t) { t.classList.remove('an'); });
      teile.forEach(function (t, i) { uhren.push(setTimeout(function () { t.classList.add('an'); }, bewegt ? 150 + i * 650 : 0)); });
      if (bewegt && mitFilm) falte(kn);
    }
    function falte(kn) {
      var f = film(kn.getAttribute('data-film')), b = kn.querySelector('.buehne');
      f.laden().then(function () { spiele(b, f, 16); }, function () {});
    }
    knoepfe.forEach(function (kn, k) {
      kn.addEventListener('click', function () { waehle(k, true); });
      if (bewegt && window.matchMedia('(hover: hover) and (pointer: fine)').matches) kn.addEventListener('mouseenter', function () { falte(kn); });
    });
    waehle(0, false);
    if (bewegt) sichtbar(reihe, '0px 0px -30% 0px', true, function () {
      knoepfe.forEach(function (kn, k) { setTimeout(function () { falte(kn); }, k * 140); });
    });
  })();

  /* ---------- 4. Karteikasten: spielt, wenn er ins Bild kommt, und beim Antippen ---------- */
  (function () {
    var b = document.getElementById('b-kartei');
    if (!b || !bewegt) return;
    var f = film(b.getAttribute('data-film'));
    function los() { f.laden().then(function () { spiele(b, f, 12); }, function () {}); }
    sichtbar(b, '0px 0px -25% 0px', true, los);
    b.addEventListener('click', los);
  })();

  /* ---------- 5. Lernt dazu: Zettel im Test falten sich beim Antippen fertig und zurück; geplante machen nur die erste Falte ---------- */
  (function () {
    if (!bewegt) return;
    var HALB = 0.42; /* Anteil des Clips, bei dem «im Test» stehen bleibt; je Zettel in data-halb, gleiches Bild wie das Standbild */
    Array.prototype.forEach.call(document.querySelectorAll('button.falter[data-film]'), function (b) {
      var f = film(b.getAttribute('data-film'));
      /* data-halb: Ruhebild (im Test rund 0.42, geplant 0 = flaches Blatt); data-bis: wie weit der Zettel faltet (geplant nur die erste Falte) */
      var von = parseFloat(b.getAttribute('data-halb')), bis = parseFloat(b.getAttribute('data-bis'));
      if (isNaN(von)) von = HALB;
      if (isNaN(bis)) bis = 1;
      function pendel() {
        f.laden().then(function () {
          var h = Math.round(von * (f.n - 1)), o = Math.round(bis * (f.n - 1)), l = reihe(h, o), i;
          for (i = 0; i < (bis < 1 ? 6 : 10); i++) l.push(o); /* kurz stehen lassen */
          folge(b, f, l.concat(reihe(o, h)), bis < 1 ? 12 : 16);
        }, function () {});
      }
      b.addEventListener('click', pendel);
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) b.addEventListener('mouseenter', pendel);
    });
  })();

  /* ---------- 6. Stempel: Polpino stempelt, die drei Regeln landen nacheinander ---------- */
  (function () {
    var b = document.getElementById('b-stempel'), liste = document.getElementById('stempel');
    if (!b || !liste || !bewegt) return;
    var regeln = Array.prototype.slice.call(liste.children), f = film(b.getAttribute('data-film'));
    var DRUCK = (b.getAttribute('data-druck') || '0.3 0.55 0.8').split(' ').map(parseFloat); /* Anteile des Clips, bei denen der Stempel aufsetzt */
    liste.classList.add('wartet');
    function los() {
      regeln.forEach(function (li) { li.classList.remove('an'); });
      f.laden().then(function () {
        spiele(b, f, 12, function (i) {
          var a = i / (f.n - 1);
          regeln.forEach(function (li, k) { if (a >= DRUCK[k]) li.classList.add('an'); });
        }, function () { regeln.forEach(function (li) { li.classList.add('an'); }); });
      }, function () { liste.classList.remove('wartet'); });
    }
    sichtbar(liste, '0px 0px -20% 0px', true, los);
    b.addEventListener('click', los);
  })();

  /* ---------- 8. Schluss: Polpino faltet sich zurück zum Zettel vom Anfang ---------- */
  (function () {
    var b = document.getElementById('b-schluss'), ruf = document.getElementById('zettel-ruf');
    if (!b || !bewegt) return;
    var f = film(b.getAttribute('data-film'));
    function los() {
      ruf.classList.remove('an');
      f.laden().then(function () {
        zeige(b, f, f.n - 1);
        setTimeout(function () { folge(b, f, reihe(f.n - 1, 0), 14, null, function () { ruf.classList.add('an'); }); }, 700);
      }, function () { ruf.classList.add('an'); });
    }
    sichtbar(b, '0px 0px -25% 0px', true, los);
    b.addEventListener('click', los);
  })();
})();

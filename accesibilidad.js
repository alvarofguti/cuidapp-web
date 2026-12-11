// Barra «Accesibilidad» de tutelia.app (paso 66): tamaño de la letra y más contraste.
// Se carga en el <head> sin `defer` para aplicar lo guardado antes de pintar la página.
// Sin JavaScript no hay barra y la página funciona igual. Se guarda en este navegador, sin cookies.
(function () {
  'use strict';
  var root = document.documentElement;
  var MIN = 100, MAX = 200, STEP = 25;

  // Textos de la barra en el idioma de la página (<html lang>): es, ca, ca-valencia, gl, eu.
  var TEXTS = {
    es: { bar: 'Accesibilidad', smaller: 'Letra más pequeña', bigger: 'Letra más grande', more: 'Más contraste',
      less: 'Menos contraste', moreOn: 'Más contraste activado', normal: 'Contraste normal', size: 'Letra al %s %',
      listen: 'Escuchar', fromHere: 'Escuchar desde aquí', stop: 'Parar', stopped: 'Lectura parada',
      shortcut: 'Atajo: Alt+Mayús+L lee desde donde estás', speech: 'es-ES' },
    ca: { bar: 'Accessibilitat', smaller: 'Lletra més petita', bigger: 'Lletra més gran', more: 'Més contrast',
      less: 'Menys contrast', moreOn: 'Més contrast activat', normal: 'Contrast normal', size: 'Lletra al %s %',
      listen: 'Escolta', fromHere: "Escolta des d'aquí", stop: 'Para', stopped: 'Lectura aturada',
      shortcut: "Drecera: Alt+Maj+L llegeix des d'on ets", speech: 'ca-ES' },
    va: { bar: 'Accessibilitat', smaller: 'Lletra més menuda', bigger: 'Lletra més gran', more: 'Més contrast',
      less: 'Menys contrast', moreOn: 'Més contrast activat', normal: 'Contrast normal', size: 'Lletra al %s %',
      listen: 'Escolta', fromHere: "Escolta des d'ací", stop: 'Para', stopped: 'Lectura parada',
      shortcut: "Drecera: Alt+Maj+L llig des d'on estàs", speech: 'ca-ES' },
    gl: { bar: 'Accesibilidade', smaller: 'Letra máis pequena', bigger: 'Letra máis grande', more: 'Máis contraste',
      less: 'Menos contraste', moreOn: 'Máis contraste activado', normal: 'Contraste normal', size: 'Letra ao %s %',
      listen: 'Escoitar', fromHere: 'Escoitar desde aquí', stop: 'Parar', stopped: 'Lectura parada',
      shortcut: 'Atallo: Alt+Maiús+L le desde onde estás', speech: 'gl-ES' },
    eu: { bar: 'Irisgarritasuna', smaller: 'Letra txikiagoa', bigger: 'Letra handiagoa', more: 'Kontraste handiagoa',
      less: 'Kontraste txikiagoa', moreOn: 'Kontraste handiagoa aktibatuta', normal: 'Kontraste arrunta', size: 'Letra: % %s',
      listen: 'Entzun', fromHere: 'Entzun hemendik', stop: 'Gelditu', stopped: 'Irakurketa geldituta',
      shortcut: 'Lasterbidea: Alt+Maius+L zauden lekutik irakurtzen du', speech: 'eu-ES' },
  };
  var lang = (root.lang || 'es').toLowerCase();
  var T = TEXTS[lang === 'ca-valencia' ? 'va' : lang.split('-')[0]] || TEXTS.es;
  function sizeText(n) { return T.size.replace('%s', n); }

  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function write(key, value) {
    try {
      if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
    } catch (e) { /* navegación privada: vale solo para esta página */ }
  }

  var size = parseInt(read('tutelia.letra'), 10);
  if (!(size >= MIN && size <= MAX)) size = MIN;
  var contrast = read('tutelia.contraste') === 'mas';

  function apply() {
    root.style.fontSize = size === MIN ? '' : size + '%';
    if (contrast) root.setAttribute('data-contraste', 'mas'); else root.removeAttribute('data-contraste');
  }
  apply();

  document.addEventListener('DOMContentLoaded', function () {
    var header = document.querySelector('.cabecera');
    if (!header) return;

    var bar = document.createElement('div');
    bar.className = 'ajustes';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', T.bar);

    var status = document.createElement('p');
    status.className = 'solo-lector';
    status.setAttribute('aria-live', 'polite');

    function button(text, label) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      if (label) b.setAttribute('aria-label', label);
      bar.appendChild(b);
      return b;
    }
    var smaller = button('A−', T.smaller);
    var bigger = button('A+', T.bigger);
    var high = button(T.more);

    function refresh(message) {
      // aria-disabled y no disabled: un botón desactivado pierde el foco del teclado.
      smaller.setAttribute('aria-disabled', size <= MIN ? 'true' : 'false');
      bigger.setAttribute('aria-disabled', size >= MAX ? 'true' : 'false');
      // El nombre dice lo que hará el botón (sin aria-pressed: el lector diría «Menos contraste, activado»).
      high.textContent = contrast ? T.less : T.more;
      if (message) status.textContent = message;
    }
    function setSize(next) {
      next = Math.min(MAX, Math.max(MIN, next));
      if (next === size) return refresh(sizeText(size));
      size = next;
      write('tutelia.letra', size === MIN ? null : String(size));
      apply();
      refresh(sizeText(size));
    }
    smaller.addEventListener('click', function () { setSize(size - STEP); });
    bigger.addEventListener('click', function () { setSize(size + STEP); });
    high.addEventListener('click', function () {
      contrast = !contrast;
      write('tutelia.contraste', contrast ? 'mas' : null);
      apply();
      refresh(contrast ? T.moreOn : T.normal);
    });

    // «Escuchar»: lee el contenido de la página con la voz del navegador (Web Speech API).
    // No sale nada del equipo. Si el navegador no tiene voz, no hay botón.
    if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
      var speech = window.speechSynthesis;
      var listen = button(T.listen);
      var queue = [], reading = null, playing = false;

      var BLOCKS = 'h1,h2,h3,h4,p,li,dt,dd,figcaption,summary,caption,th,td,blockquote';
      function readable(el) {
        if (el.closest('.solo-lector, [aria-hidden="true"], .no-leer, .migas, .navegacion')) return false;
        var closed = el.closest('details:not([open])');
        if (closed && el.tagName !== 'SUMMARY') return false;
        if (el.querySelector(BLOCKS)) return false; // lo leen sus hijos
        return (el.innerText || el.textContent).trim().length > 0;
      }
      // Trozos de una o pocas frases: Chrome corta las lecturas muy largas.
      function pieces(text) {
        var out = [], current = '';
        (text.replace(/\s+/g, ' ').match(/[^.!?…:;]+[.!?…:;]*\s*/g) || [text]).forEach(function (s) {
          if ((current + s).length > 200 && current) { out.push(current); current = ''; }
          current += s;
        });
        if (current.trim()) out.push(current);
        return out;
      }
      function voice() {
        var voices = speech.getVoices();
        var full = T.speech.toLowerCase().replace('_', '-'), base = full.split('-')[0];
        for (var i = 0; i < voices.length; i++) if (voices[i].lang.toLowerCase().replace('_', '-') === full) return voices[i];
        for (i = 0; i < voices.length; i++) if (voices[i].lang.toLowerCase().indexOf(base) === 0) return voices[i];
        return null;
      }
      function mark(el) {
        if (reading) reading.classList.remove('leyendo');
        reading = el;
        if (el) {
          el.classList.add('leyendo');
          if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
        }
      }
      // «Leer desde aquí»: el párrafo o título que se pulsa es el punto de partida.
      var start = null;
      function setStart(el) {
        if (start) start.classList.remove('desde-aqui');
        start = el;
        if (el) el.classList.add('desde-aqui');
        listen.textContent = playing ? T.stop : el ? T.fromHere : T.listen;
      }
      // Cada lectura lleva su número: al saltar a otro párrafo, la anterior ya no sigue.
      var round = 0;
      function stop(message) {
        playing = false;
        round++;
        queue = [];
        speech.cancel();
        mark(null);
        setStart(null);
        if (message) status.textContent = message;
      }
      function next(mine) {
        if (!playing || mine !== round) return;
        var item = queue.shift();
        if (!item) return stop();
        mark(item.el);
        var u = new SpeechSynthesisUtterance(item.text);
        u.lang = T.speech;
        var v = voice();
        if (v) u.voice = v;
        u.onend = function () { next(mine); };
        u.onerror = function (e) { if (e.error !== 'interrupted' && e.error !== 'canceled') stop(); };
        speech.speak(u);
      }
      function play(from) {
        var main = document.querySelector('main');
        if (!main) return;
        var blocks = Array.prototype.filter.call(main.querySelectorAll(BLOCKS), readable);
        var at = from ? blocks.indexOf(from) : 0;
        queue = [];
        blocks.slice(at < 0 ? 0 : at).forEach(function (el) {
          pieces(el.innerText || el.textContent).forEach(function (text) { queue.push({ el: el, text: text }); });
        });
        round++;
        speech.cancel();
        playing = true;
        setStart(null);
        next(round);
      }
      listen.addEventListener('click', function () {
        if (playing) return stop(T.stopped);
        play(start);
      });
      // Con el teclado: Alt+Mayús+L lee desde donde está el foco (o para); Escape para.
      listen.setAttribute('aria-keyshortcuts', 'Alt+Shift+L');
      listen.title = T.shortcut;
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && playing) return stop(T.stopped);
        if (!(event.altKey && event.shiftKey && !event.ctrlKey && event.code === 'KeyL')) return;
        event.preventDefault();
        if (playing) return stop(T.stopped);
        var focused = document.activeElement;
        var block = focused && focused.closest && focused.closest('main') ? focused.closest(BLOCKS) : null;
        play(block && readable(block) ? block : start);
      });
      // Pulsar texto (no un enlace ni un botón): leyendo, salta ahí; si no, lo marca como inicio.
      document.addEventListener('click', function (event) {
        var target = event.target;
        if (!target.closest || target.closest('a, button, input, textarea, select, summary, label')) return;
        var block = target.closest(BLOCKS);
        if (!block || !block.closest('main') || !readable(block)) return;
        if (playing) play(block);
        else setStart(block === start ? null : block);
      });
      window.addEventListener('pagehide', function () { speech.cancel(); });
    }

    refresh();
    bar.appendChild(status);
    header.appendChild(bar);
  });
})();

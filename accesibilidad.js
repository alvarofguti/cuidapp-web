// Barra «Accesibilidad» de tutelia.app (paso 66): tamaño de la letra y más contraste.
// Se carga en el <head> sin `defer` para aplicar lo guardado antes de pintar la página.
// Sin JavaScript no hay barra y la página funciona igual. Se guarda en este navegador, sin cookies.
(function () {
  'use strict';
  var root = document.documentElement;
  var MIN = 100, MAX = 200, STEP = 25;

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
    bar.setAttribute('aria-label', 'Accesibilidad');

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
    var smaller = button('A−', 'Letra más pequeña');
    var bigger = button('A+', 'Letra más grande');
    var high = button('Más contraste');

    function refresh(message) {
      // aria-disabled y no disabled: un botón desactivado pierde el foco del teclado.
      smaller.setAttribute('aria-disabled', size <= MIN ? 'true' : 'false');
      bigger.setAttribute('aria-disabled', size >= MAX ? 'true' : 'false');
      high.setAttribute('aria-pressed', contrast ? 'true' : 'false');
      if (message) status.textContent = message;
    }
    function setSize(next) {
      next = Math.min(MAX, Math.max(MIN, next));
      if (next === size) return refresh('Letra al ' + size + ' %');
      size = next;
      write('tutelia.letra', size === MIN ? null : String(size));
      apply();
      refresh('Letra al ' + size + ' %');
    }
    smaller.addEventListener('click', function () { setSize(size - STEP); });
    bigger.addEventListener('click', function () { setSize(size + STEP); });
    high.addEventListener('click', function () {
      contrast = !contrast;
      write('tutelia.contraste', contrast ? 'mas' : null);
      apply();
      refresh(contrast ? 'Más contraste activado' : 'Más contraste desactivado');
    });

    // «Escuchar»: lee el contenido de la página con la voz del navegador (Web Speech API).
    // No sale nada del equipo. Si el navegador no tiene voz, no hay botón.
    if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
      var speech = window.speechSynthesis;
      var listen = button('Escuchar');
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
        for (var i = 0; i < voices.length; i++) if (/^es[-_]ES/i.test(voices[i].lang)) return voices[i];
        for (i = 0; i < voices.length; i++) if (/^es/i.test(voices[i].lang)) return voices[i];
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
      function stop(message) {
        playing = false;
        queue = [];
        speech.cancel();
        mark(null);
        listen.textContent = 'Escuchar';
        if (message) status.textContent = message;
      }
      function next() {
        if (!playing) return;
        var item = queue.shift();
        if (!item) return stop();
        mark(item.el);
        var u = new SpeechSynthesisUtterance(item.text);
        u.lang = 'es-ES';
        var v = voice();
        if (v) u.voice = v;
        u.onend = next;
        u.onerror = function (e) { if (e.error !== 'interrupted' && e.error !== 'canceled') stop(); };
        speech.speak(u);
      }
      listen.addEventListener('click', function () {
        if (playing) return stop('Lectura parada');
        var main = document.querySelector('main');
        if (!main) return;
        queue = [];
        Array.prototype.forEach.call(main.querySelectorAll(BLOCKS), function (el) {
          if (!readable(el)) return;
          pieces(el.innerText || el.textContent).forEach(function (text) { queue.push({ el: el, text: text }); });
        });
        speech.cancel();
        playing = true;
        listen.textContent = 'Parar';
        next();
      });
      window.addEventListener('pagehide', function () { speech.cancel(); });
    }

    refresh();
    bar.appendChild(status);
    header.appendChild(bar);
  });
})();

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

    refresh();
    bar.appendChild(status);
    header.appendChild(bar);
  });
})();

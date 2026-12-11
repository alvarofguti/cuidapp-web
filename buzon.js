// Buzón de la portada (paso 28d): manda el mensaje a la Edge Function `web-feedback`, que comprueba
// el «no soy un robot» de Cloudflare Turnstile y lo envía por correo a hola@tutelia.app.
(function () {
  var config = window.CUIDAPP || {};
  var form = document.getElementById('form-buzon');
  if (!form) return;

  // Botones que llevan al buzón con el mensaje empezado («Pedir el enlace de descarga»).
  Array.prototype.forEach.call(document.querySelectorAll('a[data-buzon]'), function (link) {
    link.addEventListener('click', function () {
      var text = form.elements.message;
      if (!text.value.trim()) text.value = link.getAttribute('data-buzon');
      setTimeout(function () {
        text.focus();
        text.setSelectionRange(text.value.length, text.value.length);
      }, 0);
    });
  });
  var button = form.querySelector('button[type="submit"]');
  var status = document.getElementById('buzon-estado');
  var widget = null;

  // Textos en el idioma de la página (<html lang>): es, ca, ca-valencia, gl, eu.
  var TEXTS = {
    es: {
      invalid_message: 'Escribe tu mensaje (como mucho 2.000 caracteres).',
      invalid_email: 'Revisa el correo: parece que no está bien escrito.',
      captcha_failed: 'No hemos podido comprobar que no eres un robot. Vuelve a intentarlo.',
      rate_limited: 'Has enviado varios mensajes seguidos. Espera un minuto y vuelve a intentarlo.',
      generic: 'No se ha podido enviar. Inténtalo más tarde o escríbenos a hola@tutelia.app.',
      soon: 'El buzón estará disponible muy pronto. Mientras, escríbenos a hola@tutelia.app.',
      wait: 'Espera a que termine la comprobación de que no eres un robot (o marca la casilla) y vuelve a enviar.',
      thanks: '¡Gracias! Hemos recibido tu mensaje y lo leeremos con calma.',
    },
    ca: {
      invalid_message: 'Escriu el teu missatge (com a màxim 2.000 caràcters).',
      invalid_email: 'Revisa el correu: sembla que no està ben escrit.',
      captcha_failed: 'No hem pogut comprovar que no ets un robot. Torna-ho a provar.',
      rate_limited: 'Has enviat diversos missatges seguits. Espera un minut i torna-ho a provar.',
      generic: "No s'ha pogut enviar. Prova-ho més tard o escriu-nos a hola@tutelia.app.",
      soon: 'La bústia estarà disponible molt aviat. Mentrestant, escriu-nos a hola@tutelia.app.',
      wait: 'Espera que acabi la comprovació que no ets un robot (o marca la casella) i torna a enviar.',
      thanks: "Gràcies! Hem rebut el teu missatge i el llegirem amb calma.",
    },
    va: {
      invalid_message: 'Escriu el teu missatge (com a màxim 2.000 caràcters).',
      invalid_email: 'Revisa el correu: pareix que no està ben escrit.',
      captcha_failed: 'No hem pogut comprovar que no eres un robot. Torna-ho a provar.',
      rate_limited: 'Has enviat diversos missatges seguits. Espera un minut i torna-ho a provar.',
      generic: "No s'ha pogut enviar. Prova-ho més tard o escriu-nos a hola@tutelia.app.",
      soon: 'La bústia estarà disponible molt prompte. Mentrestant, escriu-nos a hola@tutelia.app.',
      wait: 'Espera que acabe la comprovació que no eres un robot (o marca la casella) i torna a enviar.',
      thanks: 'Gràcies! Hem rebut el teu missatge i el llegirem amb calma.',
    },
    gl: {
      invalid_message: 'Escribe a túa mensaxe (como moito 2.000 caracteres).',
      invalid_email: 'Revisa o correo: parece que non está ben escrito.',
      captcha_failed: 'Non puidemos comprobar que non es un robot. Volve intentalo.',
      rate_limited: 'Enviaches varias mensaxes seguidas. Agarda un minuto e volve intentalo.',
      generic: 'Non se puido enviar. Inténtao máis tarde ou escríbenos a hola@tutelia.app.',
      soon: 'A caixa de suxestións estará dispoñible moi pronto. Mentres, escríbenos a hola@tutelia.app.',
      wait: 'Agarda a que remate a comprobación de que non es un robot (ou marca a caixa) e volve enviar.',
      thanks: 'Grazas! Recibimos a túa mensaxe e lerémola con calma.',
    },
    eu: {
      invalid_message: 'Idatzi zure mezua (gehienez 2.000 karaktere).',
      invalid_email: 'Begiratu helbide elektronikoa: badirudi ez dagoela ondo idatzita.',
      captcha_failed: 'Ezin izan dugu egiaztatu robot bat ez zarenik. Saiatu berriro.',
      rate_limited: 'Hainbat mezu bidali dituzu jarraian. Itxaron minutu bat eta saiatu berriro.',
      generic: 'Ezin izan da bidali. Saiatu geroago edo idatzi hola@tutelia.app helbidera.',
      soon: 'Iradokizun-postontzia laster egongo da erabilgarri. Bitartean, idatzi hola@tutelia.app helbidera.',
      wait: 'Itxaron robot bat ez zarela egiaztatu arte (edo markatu laukia) eta bidali berriro.',
      thanks: 'Eskerrik asko! Zure mezua jaso dugu eta lasai irakurriko dugu.',
    },
  };
  var lang = (document.documentElement.lang || 'es').toLowerCase();
  var key = lang === 'ca-valencia' ? 'va' : lang.split('-')[0];
  var T = TEXTS[key] || TEXTS.es;
  var errors = {
    invalid_message: T.invalid_message,
    invalid_email: T.invalid_email,
    captcha_failed: T.captcha_failed,
    rate_limited: T.rate_limited,
  };
  var generic = T.generic;

  function show(text, ok) {
    status.textContent = text;
    status.className = 'mensaje ' + (ok ? 'ok' : 'error');
    status.hidden = false;
  }

  if (!config.turnstileSiteKey) {
    button.disabled = true;
    show(T.soon, false);
    return;
  }

  // Lo llama el script de Turnstile al cargar (parámetro onload de su URL).
  window.tuteliaTurnstile = function () {
    widget = window.turnstile.render('#buzon-robot', {
      sitekey: config.turnstileSiteKey,
      language: key === 'es' ? 'es' : 'auto', // Turnstile no tiene catalán, gallego ni euskera: el del navegador
      theme: 'auto',
    });
  };
  // El script de Cloudflare solo se carga si el buzón está configurado.
  var script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=tuteliaTurnstile';
  script.async = true;
  document.head.appendChild(script);

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    status.hidden = true;
    var token = widget !== null && window.turnstile ? window.turnstile.getResponse(widget) : '';
    if (!token) {
      show(T.wait, false);
      return;
    }
    button.disabled = true;
    fetch(config.supabaseUrl + '/functions/v1/web-feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: form.elements.message.value,
        email: form.elements.email.value,
        website: form.elements.website.value,
        token: token,
      }),
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (result.ok) {
          form.reset();
          show(T.thanks, true);
        } else {
          show(errors[result.data && result.data.error] || generic, false);
        }
      })
      .catch(function () {
        show(generic, false);
      })
      .then(function () {
        button.disabled = false;
        if (window.turnstile && widget !== null) window.turnstile.reset(widget);
      });
  });
})();

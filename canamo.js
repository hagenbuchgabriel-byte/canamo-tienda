/*
 * CANAMO - funciones extra para la tienda (canamo.com.ar, Empretienda)
 *
 * Se publica con GitHub Pages y se carga desde Etiquetas HTML <head> con una sola linea:
 *   <script src="https://hagenbuchgabriel-byte.github.io/canamo-tienda/canamo.js" defer></script>
 *
 * Que hace, solo en las paginas de producto:
 *   1. Solapas: "Descripcion" (abierta), "Tipo de horma" (abierta, segun el producto: ver HORMAS),
 *      "Entregas" y "Cambios".
 *      Los textos de Entregas y Cambios salen de las paginas /entregas y /cambios-y-devoluciones
 *      (Mi tienda > Editar paginas). Para cambiar esos textos se editan esas paginas, no este archivo.
 *   2. Bloque "Combina con": 1 cinturon + 1 calzado de otro modelo + 1 collar,
 *      cada uno con boton "Sumar" que agrega al carrito.
 *   3. Datos para Google (no se ven): precio, stock, fotos y categoria de cada producto,
 *      para que aparezcan en los resultados de busqueda.
 *   4. Compra confirmada (pagina /order): avisa a Tag Manager con monto y numero de pedido,
 *      para medir ventas reales en Google Analytics y Google Ads.
 *
 * Para hacer un cambio: editar este archivo en GitHub y guardar con "Commit changes".
 * GitHub Pages lo publica en 1-2 minutos y los navegadores lo renuevan en 10 minutos como maximo.
 */
(function () {
  'use strict';
  // Productos renombrados: la direccion vieja manda a la nueva (Empretienda cambia la URL al renombrar)
  var MOVIDOS = { '/borcegos/borcego-moto': '/borcegos/borcego-negro-moto-para-moto-con-puntera-reforzada' };
  var nuevaUrl = MOVIDOS[location.pathname.replace(/\/$/, '')];
  if (nuevaUrl) { location.replace(nuevaUrl + location.search + location.hash); return; }
  // Modo oscuro del celular: la pagina es solo clara, asi el navegador no la oscurece por su cuenta
  // (si la oscurece, los cuadrados negros quedan con letra oscura y no se lee)
  try {
    if (!document.querySelector('meta[name="color-scheme"]')) {
      var mcs = document.createElement('meta'); mcs.name = 'color-scheme'; mcs.content = 'only light';
      document.head.appendChild(mcs);
    }
    document.documentElement.style.colorScheme = 'only light';
  } catch (e) {}
  // Se ejecuta cuando la pagina termino de cargar (el archivo se pide de forma asincronica)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', canamo);
  } else {
    canamo();
  }

  /* Orden de productos en las categorias (10/12). Empretienda ordena "del mas nuevo al mas viejo" y en
     /borcegos el Tison Negro (el mas vendido) quedaba 8.o, detras de collares y un pendulo. Aca se ponen
     primero los mas vendidos (export de ventas) y los accesorios al final. Revisar con cada export mensual. */
  function ordenCategoria() {
    // Ventas: export del 9/12 (nov. completo + 1-9/12). Zapatos: tornasolado al final (decision del usuario).
    var ORDEN = {
      '/borcegos': ['borcego-tison-negro', 'borcego-tison-camel', 'borcego-tison-roble', 'borcego-tison-tostado',
        'borcego-negro-milan', 'borcego-negro-moto'],
      '/zapatillas': ['zueco-coco-color-suela', 'pancha-canamo-lona-tostado', 'zueco-coco-negro', 'pancha-canamo-lona-negra',
        'dc-negra-cosida', 'zapatilla-dolce-negra', 'zapatillas-londres-blancas'],
      '/zapatos': ['zapato-nazare-negro', 'zapato-nazare-negro-base-negra', 'zapatos-botita-tolhuin-acordonado-negro',
        'zapato-nazare-marron-chocolate', 'zapatos-botita-tolhuin-acordonado-marron', 'zapato-holbox-marron']
    };
    var ULTIMOS = /tornasolado/;
    var lista = ORDEN[location.pathname.replace(/\/$/, '')];
    if (!lista) return;
    var grid = document.querySelector('.products-feed__products');
    if (!grid) return;
    var puesto = function (el) {
      var a = el.querySelector('a[href]');
      var h = a ? a.getAttribute('href') : '';
      var slug = h.replace(/[?#].*$/, '').replace(/\/$/, '').split('/').pop();
      var i;
      for (i = 0; i < lista.length; i++) if (slug === lista[i]) return i;        // primero exacto
      var mejor = -1;                                                                // despues por comienzo (el mas largo)
      for (i = 0; i < lista.length; i++) if (slug.indexOf(lista[i]) === 0 && (mejor < 0 || lista[i].length > lista[mejor].length)) mejor = i;
      if (mejor > -1) return mejor;
      if (/\/accesorios\//.test(h)) return 1000;                                     // accesorios al final
      return ULTIMOS.test(slug) ? 900 : 500;                                        // el resto en el medio
    };
    var ordenar = function () {
      var items = [].slice.call(grid.children).filter(function (el) { return el.classList.contains('products-feed__product'); });
      items.map(function (el, i) { return { el: el, p: puesto(el), i: i }; })
        .sort(function (x, y) { return x.p - y.p || x.i - y.i; })
        .forEach(function (o) { grid.appendChild(o.el); });
      try { if (window.UIkit && UIkit.update) UIkit.update(grid); } catch (e) {}
      window.dispatchEvent(new Event('resize'));
    };
    // Si hay "ver mas" (Zapatillas muestra 12 y las panchas quedaban escondidas), cargar todo y despues ordenar
    var vueltas = 0;
    var cargar = function () {
      var b = document.getElementById('products_feed-btn');
      if (b && b.offsetParent !== null && vueltas < 6) {
        var antes = grid.children.length;
        vueltas++;
        b.click();
        var t = 0, espera = setInterval(function () {
          t++;
          if (grid.children.length > antes || t > 30) { clearInterval(espera); setTimeout(cargar, 150); }
        }, 100);
      } else {
        ordenar();
      }
    };
    ordenar();
    cargar();
  }

  /* Listado del blog: la portada (960x600) se veia con alto fijo y recortada (sin cabezas ni zapatos). Se muestra entera. */
  function portadasBlog() {
    var st = document.createElement('style');
    st.textContent = '.blog-articles__article-image{height:auto!important;max-height:none!important;aspect-ratio:960/600;object-fit:contain!important;background:#f4efe8}';
    document.head.appendChild(st);
  }

  function canamo() {
  try { portadasBlog(); } catch (e) {}
  try { ordenCategoria(); } catch (e) {}
  try { medirCompra(); } catch (e) {}
  try { avisarCompraWeb(); } catch (e) {}
  try { avisarCheckout(); } catch (e) {}
  try { textosCategoria(); } catch (e) {}
  try { seoProducto(); } catch (e) {}
  try { datosEmpresa(); } catch (e) {}
  try { guiaTalles(); } catch (e) {}
  try { historia(); } catch (e) {}
  try { finNavidad(); } catch (e) {}
  try { notaBlog(); } catch (e) {}
  try { opiniones(); } catch (e) {}
  try { enDatos(); } catch (e) {}
  try { fabrica(); } catch (e) {}
  try { numerosHome(); } catch (e) {}
  try { novedadHome(); } catch (e) {}
  try { localHome(); } catch (e) {}
  try { piePagina(); } catch (e) {}
  try { navidad(); } catch (e) {}
  try { vacaciones(); } catch (e) {}
  try { avisoTransferencia(); } catch (e) {}
  try { zoomFotos(); } catch (e) {}
  var form = document.getElementById('add_to_cart-form');
  if (typeof stock === 'undefined') return; // no es una pagina de producto
  if (!form) { // producto sin stock: la tienda saca el formulario, pero la ficha conserva solapas, opiniones y datos para Google
    if (!document.querySelector('.product-vip__title')) return;
    form = document.createElement('form');
  }
  if (etapaVacaciones() == 2) form = document.createElement('form'); // de vacaciones: sin botones de compra en la ficha ni en las fotos

  try { datosParaGoogle(); } catch (e) {}
  try { envioDirecto(form); } catch (e) {}
  try { visorCompra(form); } catch (e) {}
  try { barraCompra(form); } catch (e) {}
  try { cuotasRapidas(); } catch (e) {}

  /* ------------------------------------------------------------------ */
  /* Estilos                                                            */
  /* ------------------------------------------------------------------ */
  var css = [
    /* Combina con */
    '.cx{margin:28px 0 8px}',
    '.cx h4{font-size:1.1rem;font-weight:700;text-transform:uppercase;margin:0 0 12px}',
    '.cx-c{display:flex;gap:12px;align-items:center;border:1px solid #0002;border-radius:6px;padding:10px;margin-bottom:10px;background:#fff}',
    '.cx-c img{width:84px;height:84px;object-fit:cover;border-radius:4px}',
    '.cx-c>div{flex:1;min-width:0}',
    '.cx-t{font-size:.72rem;text-transform:uppercase;opacity:.7;margin:0}',
    '.cx-n{font-weight:600;display:block;color:inherit}',
    '.cx-c p{margin:2px 0 6px}',
    '.cx-c s{opacity:.5;margin-left:6px}',
    '.cx-c select{height:36px;border:1px solid #0004;border-radius:4px;margin-right:6px;max-width:150px}',
    '.cx-b{height:36px;padding:0 18px;border:0;border-radius:4px;font-weight:600}',
    /* Celular: version compacta (filas finitas) para que quepa justo debajo del boton de compra */
    '@media(max-width:700px){.cx{margin:16px 0 4px}.cx h4{font-size:.95rem;margin:0 0 8px}.cx-c{padding:8px 10px;margin-bottom:8px}.cx-c img{width:56px;height:56px}' +
    '.cx-c>div{display:grid;grid-template-columns:1fr auto;column-gap:8px;align-items:center}.cx-c>div>*{grid-column:1}.cx-t{font-size:.62rem}.cx-n{font-size:.85rem;line-height:1.2}' +
    '.cx-c p{margin:1px 0 3px;font-size:.85rem}.cx-c select{height:30px;font-size:.8rem;max-width:130px;margin:0}.cx-b{grid-column:2!important;grid-row:1/6;height:34px;padding:0 14px}.cx-m{grid-column:1/3!important}}',
    /* Solapas */
    '.cxa{border-top:1px solid #0002}',
    '.cxw .cxa:last-child,.cxd{border-bottom:1px solid #0002}',
    '.cxa>button{width:100%;display:flex;justify-content:space-between;align-items:center;background:none;border:0;padding:16px 0;font-size:1.15rem;font-weight:600;color:inherit;text-align:left;cursor:pointer}',
    '.cxa>button:after{content:"";width:9px;height:9px;border:solid;border-width:0 2px 2px 0;transform:rotate(45deg);margin:0 6px 4px}',
    '.cxa>button.on:after{transform:rotate(-135deg);margin:4px 6px 0}',
    '.cxa>div{padding-bottom:12px}',
    '.cxw{margin-top:32px}',
    /* Calcula el envio: en iPhone el campo se veia con la esquina redondeada y quedaba una linea rara */
    '#shipment_cost-form input,#shipment_cost-form button{-webkit-appearance:none;appearance:none;box-shadow:none}',
    '#shipment_cost-form input{border-radius:6px 0 0 6px!important}#shipment_cost-form button{border-radius:0 6px 6px 0!important}',
    /* Celular: Descripcion pegada a Tipo de horma/Entregas/Cambios, sin doble linea ni hueco */
    '@media(max-width:959px){[class~="uk-hidden@m"]:has(>.cxd){margin-top:0!important}[class~="uk-hidden@m"]>.cxd{border-top:0}}',
    '.cxw p{margin:0 0 10px}'
  ].join('');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var path = location.pathname.replace(/\/$/, '');

  /* ------------------------------------------------------------------ */
  /* 1. Solapas                                                         */
  /* ------------------------------------------------------------------ */
  function solapa(titulo, abierta) {
    var d = document.createElement('div');
    var b = document.createElement('button');
    var c = document.createElement('div');
    d.className = 'cxa';
    b.type = 'button';
    b.textContent = titulo;
    b.className = abierta ? 'on' : '';
    c.hidden = !abierta;
    b.addEventListener('click', function () {
      c.hidden = !c.hidden;
      b.className = c.hidden ? '' : 'on';
    });
    d.appendChild(b);
    d.appendChild(c);
    return { caja: d, contenido: c };
  }

  // Descripcion: envuelve la descripcion que ya trae la tienda (hay una para compu y otra para celular)
  document.querySelectorAll('.product-vip__description').forEach(function (desc) {
    var s = solapa('Descripción', true);
    s.caja.className += ' cxd';
    if (desc.classList.contains('uk-visible@m')) s.caja.classList.add('uk-visible@m');
    desc.parentNode.insertBefore(s.caja, desc);
    s.contenido.appendChild(desc);
    var g = guiaBlog(desc);
    if (g) desc.insertAdjacentHTML('beforeend', g);
  });
  try { resenasProducto(); } catch (e) {}

  // Tipo de horma: depende del producto. Para cambiar un texto o agregar un producto, editar HORMAS.
  var HORMAS = {
    borcego: {
      titulo: 'Horma normal - amplia',
      texto: ['Pedí el talle que usás habitualmente. Ej.: si calzás 43, pedí 43.',
              '¿Dudás entre dos talles? Elegí el más chico. Ej.: si calzás 39 o 40, pedí 39.']
    },
    zapato: {
      titulo: 'Horma angosta - chica',
      texto: ['Te recomendamos pedir un talle más del que usás habitualmente.',
              'Ej.: si calzás 41, en este modelo pedí 42.']
    },
    normal: {
      titulo: 'Horma normal',
      texto: ['Elegí el talle que usás habitualmente.']
    },
    chica: {
      titulo: 'Horma chica',
      texto: ['¿Dudás entre dos talles? Elegí el más grande.']
    },
    angosta: {
      titulo: 'Horma angosta',
      texto: ['Pedí el talle que usás habitualmente.',
              '¿Dudás entre dos talles? Elegí el más grande.']
    },
    panchaLona: {
      titulo: 'Horma angosta',
      texto: ['Pedí el talle que usás habitualmente.',
              'Si tenés pie ancho, pedí un talle más.',
              '¿Dudás entre dos talles? Elegí el más grande.']
    },
    panchaJean: {
      titulo: 'Horma chica',
      texto: ['Si tenés pie ancho, pedí un talle más.',
              '¿Dudás entre dos talles? Elegí el más grande.']
    }
  };
  function hormaDe(p) {
    if (p.indexOf('/borcegos/') === 0) return HORMAS.borcego;
    if (p.indexOf('/zapatos/') === 0 && /nazare|tolhuin|holbox/.test(p)) return HORMAS.zapato;
    var z = p.replace('/zapatillas/', '');
    if (['zapatilla-dolce-negra-gamuza', 'zapatilla-canamo-estilo-urbano-blanca-gris',
         'dc-negra-cosida-zapatilla-urbana-base-negra'].indexOf(z) > -1) return HORMAS.normal;
    if (/zueco/.test(z)) return HORMAS.normal; // zuecos: horma normal desde la tanda nueva (usuario, 10/12)
    if (z === 'pancha-azul-jean') return HORMAS.panchaJean;
    if (['pancha-canamo-lona-tostado', 'pancha-canamo-lona-negra'].indexOf(z) > -1) return HORMAS.panchaLona;
    if (['zapatillas-londres-blancas', 'londres-negra-cosida-zapatilla-urbana'].indexOf(z) > -1) return HORMAS.chica;
    if (['nautico-kansas-tostado', 'nautico-kansas-negro-gris-lona'].indexOf(z) > -1) return HORMAS.angosta;
    return null;
  }

  // Junto al boton de compra (10/12): la horma arriba de los talles y envio/cambios debajo del boton.
  // Antes estaba todo debajo de "Combina con" y la gente elegia el talle sin leerlo.
  try {
    var hc = hormaDe(path);
    // Empretienda vuelve a dibujar los talles despues de cargar: se re-agrega si desaparece
    var ponerHorma = function () {
      if (!hc || document.querySelector('.cx-hc')) return;
      var tl = [].slice.call(document.querySelectorAll('.product-vip__attribute-name')).filter(function (x) { return x.textContent.trim() === 'Talle'; })[0];
      if (!tl) return;
      tl.insertAdjacentHTML('afterend', '<p class="cx-hc" style="margin:-4px 0 10px;font-size:14px;line-height:1.4">👟 <b>' + hc.titulo + ':</b> ' + hc.texto[0].split(' Ej.:')[0] +
        ' <a href="/guia-de-talles" style="text-decoration:underline">Medidas en cm</a></p>');
    };
    ponerHorma();
    if (hc && window.MutationObserver) new MutationObserver(ponerHorma).observe(form, { childList: true, subtree: true });
    var comprar = [].slice.call(form.querySelectorAll('button')).filter(function (x) { return /agregar al carrito/i.test(x.textContent); })[0];
    if (comprar && !document.querySelector('.cx-confianza')) {
      comprar.insertAdjacentHTML('afterend', '<div class="cx-confianza" style="margin-top:12px;font-size:14px;line-height:1.45;background:#f6f1ea;border-radius:10px;padding:10px 14px;text-align:left">' +
        '<div>🚚 <b>Envíos a todo el país.</b> Lo preparamos en 2 a 8 días hábiles y te avisamos por WhatsApp.</div>' +
        '<div style="margin-top:4px">🔁 <b>Cambios en 10 días</b> si no te queda.</div>' +
        '<div style="margin-top:4px">📍 O retiralo en nuestra fábrica de Mataderos.</div></div>');
    }
  } catch (e) {}

  // Tipo de horma, Entregas y Cambios: debajo de "Calcula el costo de envio"
  var envio = document.getElementById('shipment_cost-form');
  if (envio) {
    var grupo = document.createElement('div');
    grupo.className = 'cxw';
    envio.parentNode.appendChild(grupo);
    var horma = hormaDe(path);
    if (horma) {
      var sh = solapa('Tipo de horma', true);
      var h = '<p><strong>' + horma.titulo + '</strong></p>';
      horma.texto.forEach(function (t) { h += '<p>' + t + '</p>'; });
      h += '<p><a href="/guia-de-talles" style="text-decoration:underline">Ver guía de talles con medidas en cm</a></p>';
      sh.contenido.innerHTML = h;
      grupo.appendChild(sh.caja);
    }
    [
      ['Entregas', '/entregas'],
      ['Cambios', '/cambios-y-devoluciones']
    ].forEach(function (x) {
      var s = solapa(x[0], false);
      grupo.appendChild(s.caja);
      fetch(x[1]).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
        var cont = new DOMParser().parseFromString(html, 'text/html').querySelector('.page__content');
        if (cont) s.contenido.innerHTML = cont.innerHTML;
        else s.caja.remove();
      }).catch(function () { s.caja.remove(); });
    });
  }

  /* ------------------------------------------------------------------ */
  /* 2. Combina con                                                     */
  /* ------------------------------------------------------------------ */
  var B = '/borcegos/borcego-tison-', Z = '/zapatos/', A = '/accesorios/', W = '/zapatillas/';
  var TISON_N = B + 'negro', TISON_R = B + 'roble', TISON_T = B + 'tostado', TISON_C = B + 'camel-edicion-limitada';
  var CINTO_N = A + 'cinturon-negro-cuero-vacuno', CINTO_M = A + 'cinturon-marron-cuero-vacuno-chocolate-p4';
  var PENDULO = A + 'pendulo-de-cuarzo-cristal', ONIX = A + 'collar-de-amatista';
  var NAZ_N = Z + 'zapato-nazare-negro', NAZ_M = Z + 'zapato-nazare-marron-chocolate';
  var TOL_N = Z + 'zapatos-botita-tolhuin-acordonado-negro', TOL_M = Z + 'zapatos-botita-tolhuin-acordonado-marron';
  var LON_N = W + 'londres-negra-cosida-zapatilla-urbana', LON_B = W + 'zapatillas-londres-blancas';
  var PAN_N = W + 'pancha-canamo-lona-negra', PAN_T = W + 'pancha-canamo-lona-tostado';
  var KAN_N = W + 'nautico-kansas-negro-gris-lona', KAN_T = W + 'nautico-kansas-tostado';
  var MOTO = '/borcegos/borcego-negro-moto-para-moto-con-puntera-reforzada', MILAN = '/borcegos/borcego-negro-milan-con-cierre';
  var ZUE_S = W + 'zueco-coco-color-suela', ZUE_N = W + 'zueco-coco-negro';

  var OTRO_COLOR = 'Mismo modelo, otro color';
  var JUNTOS = 'Se lleva mucho con este modelo';
  var COMBINA = 'Combina en color';
  var OTRO_NEGRO = 'Otro borcego negro';

  // Los 2 productos principales que se compran junto con cada uno (ventas abril-noviembre 2026)
  var REGLAS = {};
  function regla(p, a, ta, b, tb) { REGLAS[p] = [[a, ta], [b, tb]]; }
  regla(TISON_N, TISON_T, OTRO_COLOR, TISON_R, OTRO_COLOR);
  regla(TISON_R, TISON_T, OTRO_COLOR, TISON_N, OTRO_COLOR);
  regla(TISON_T, TISON_N, OTRO_COLOR, TISON_R, OTRO_COLOR);
  regla(TISON_C, TISON_N, OTRO_COLOR, TISON_R, OTRO_COLOR);
  regla('/borcegos/borcego-negro-milan-con-cierre', TISON_T, JUNTOS, TISON_R, JUNTOS);
  regla(MOTO, TISON_N, OTRO_NEGRO, MILAN, OTRO_NEGRO); // nuevo (29/11): sin ventas todavia
  regla(NAZ_N, NAZ_M, OTRO_COLOR, TISON_T, JUNTOS);
  regla(Z + 'zapato-nazare-negro-base-negra-acordonado', NAZ_M, OTRO_COLOR, TISON_N, JUNTOS);
  regla(NAZ_M, NAZ_N, OTRO_COLOR, TISON_R, JUNTOS);
  regla(Z + 'nazare-chocolate-tornasolado', NAZ_N, OTRO_COLOR, TISON_R, JUNTOS);
  regla(TOL_N, TOL_M, OTRO_COLOR, TISON_T, JUNTOS);
  regla(TOL_M, TOL_N, OTRO_COLOR, TISON_N, JUNTOS);
  regla(Z + 'zapato-holbox-marron', NAZ_N, JUNTOS, TISON_R, JUNTOS);
  regla(LON_N, LON_B, OTRO_COLOR, TISON_N, JUNTOS);
  regla(LON_B, LON_N, OTRO_COLOR, TISON_N, JUNTOS);
  regla(PAN_N, PAN_T, OTRO_COLOR, TISON_N, JUNTOS);
  regla(PAN_T, PAN_N, OTRO_COLOR, TISON_T, JUNTOS);
  regla(KAN_N, KAN_T, OTRO_COLOR, TISON_N, JUNTOS);
  regla(KAN_T, KAN_N, OTRO_COLOR, TISON_T, JUNTOS);
  regla(ZUE_S, ZUE_N, OTRO_COLOR, PAN_T, JUNTOS);
  regla(ZUE_N, ZUE_S, OTRO_COLOR, PAN_N, JUNTOS); // nuevo (7/12): sin ventas todavia
  regla(CINTO_N, TISON_N, COMBINA, NAZ_N, COMBINA);
  regla(CINTO_M, TISON_R, COMBINA, NAZ_M, COMBINA);
  // Si un producto no tiene regla o falta alguno, se completa con estos
  var RESERVA = [[TISON_N, JUNTOS], [TISON_T, JUNTOS], [TISON_R, JUNTOS], [TISON_C, JUNTOS], [LON_N, JUNTOS]];

  // "Lo viste recien": el ultimo producto que miro esta persona (se guarda en su navegador)
  var visto = null;
  try {
    visto = localStorage.getItem('cxv');
    localStorage.setItem('cxv', path);
  } catch (e) {}
  if (visto === path) visto = null;

  var usados = [path];
  function libre(u) { return u && usados.indexOf(u) === -1; }

  // Un solo calzado, y de otro modelo (no el mismo en otro color)
  function modelo(u) { var m = u.match(/tison|milan|moto|nazare|tolhuin|holbox|londres|pancha|kansas|cinturon|zueco/); return m ? m[0] : u; }
  var esMarron = /marron|roble|tostado|camel|chocolate|suela/.test(path);
  var lista = [];
  (REGLAS[path] || []).concat([[esMarron ? NAZ_M : NAZ_N, COMBINA]], RESERVA).forEach(function (x) {
    if (lista.length < 1 && libre(x[0]) && modelo(x[0]) !== modelo(path) && x[1] !== OTRO_COLOR) {
      lista.push(x);
      usados.push(x[0]);
    }
  });
  var collar = [PENDULO, ONIX].filter(libre)[0];
  var cinto = (esMarron ? [CINTO_M, CINTO_N] : [CINTO_N, CINTO_M]).filter(libre)[0];
  if (cinto) lista.unshift([cinto, 'Completá el look']);
  if (collar) lista.push([collar, 'Sumale un collar']);

  function leer(html, nombre) {
    var m = html.match(new RegExp('var ' + nombre + ' = (.*?);\\s*\\n'));
    try { return JSON.parse(m[1]); } catch (e) { return null; }
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
  }
  function precio(n) { return '$' + Math.round(n).toLocaleString('de-DE'); }

  // Lee de la pagina de cada producto recomendado: id, variantes con stock, atributos, precio, nombre, foto
  function cargar(item) {
    return fetch(item[0]).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      var id = (html.match(/name="product" value="(\d+)"/) || [])[1];
      var variantes = leer(html, 'stock'), info = leer(html, 's_producto');
      if (!id || !variantes || !info || !info.stock) return null;
      variantes = variantes.filter(function (v) { return v.s_ilimitado == 1 || v.s_cantidad > 0; });
      if (!variantes.length) return null;
      return {
        url: item[0], etiqueta: item[1], id: id, variantes: variantes,
        atributos: leer(html, 'atributos') || [], info: info,
        nombre: leer(html, 'p_nombre'), foto: leer(html, 'i_link_principal')
      };
    }).catch(function () { return null; });
  }

  function tarjeta(p, i) {
    var ids = p.variantes.map(function (v) { return v.idStock; });
    var selects = '';
    p.atributos.forEach(function (a) {
      var valores = Object.keys(a.valores).filter(function (k) {
        return a.valores[k].some(function (id) { return ids.indexOf(id) > -1; });
      });
      if (valores.length > 1) {
        selects += '<select data-a="' + a.idAtributos + '" data-n="' + esc(a.at_nombre) + '"><option value="">' + esc(a.at_nombre) + '</option>' +
          valores.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select>';
      }
    });
    var antes = p.info.precio_anterior > p.info.precio ? '<s>' + precio(p.info.precio_anterior) + '</s>' : '';
    return '<div class="cx-c" data-i="' + i + '">' +
      '<a href="' + p.url + '"><img src="' + esc(p.foto) + '" alt="' + esc(p.nombre) + '" loading="lazy"></a>' +
      '<div><p class="cx-t text--primary">' + esc(p.etiqueta) + '</p>' +
      '<a class="cx-n" href="' + p.url + '">' + esc(p.nombre) + '</a>' +
      '<p>' + precio(p.info.precio) + antes + '</p>' + selects +
      '<button type="button" class="cx-b background--primary contrast_text--primary">Sumar</button>' +
      '<p class="cx-m"></p></div></div>';
  }

  function sumar(p, el) {
    var boton = el.querySelector('.cx-b'), msg = el.querySelector('.cx-m');
    var ids = p.variantes.map(function (v) { return v.idStock; }), falta = '';
    msg.textContent = '';
    el.querySelectorAll('select').forEach(function (s) {
      if (!s.value) { falta = falta || s.getAttribute('data-n'); return; }
      var a = p.atributos.filter(function (x) { return x.idAtributos == s.getAttribute('data-a'); })[0];
      var ok = a.valores[s.value] || [];
      ids = ids.filter(function (id) { return ok.indexOf(id) > -1; });
    });
    if (falta) { msg.textContent = 'Elegí ' + falta.toLowerCase(); return; }
    if (!ids.length) { msg.textContent = 'Sin stock'; return; }
    var datos = new FormData();
    datos.append('product', p.id);
    datos.append('stock', ids[0]);
    datos.append('quantity', 1);
    boton.disabled = true;
    boton.textContent = 'Sumando…';
    $.ajax({
      headers: { 'X-CSRF-TOKEN': csrf_token }, url: '/v4/cart/add', method: 'POST',
      dataType: 'JSON', data: datos, contentType: false, processData: false
    }).done(function (r) {
      boton.textContent = '¡Sumado!';
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'combina_sumar', cx_sumado: p.nombre, cx_tipo: p.etiqueta, cx_desde: path, cx_valor: Number(p.info.precio) });
      volarAlCarrito(el.querySelector('img'), function () { build_cart(r.data, true, r.message && r.message.description); });
      setTimeout(function () { boton.disabled = false; boton.textContent = 'Sumar'; }, 2500);
    }).fail(function (x) {
      var j = x.responseJSON || {};
      msg.textContent = (j.message && j.message.description) || 'No se pudo sumar';
      boton.disabled = false;
      boton.textContent = 'Sumar';
    });
  }

  if (etapaVacaciones() == 2) return; // de vacaciones no se ofrece sumar otros productos
  Promise.all(lista.slice(0, 5).map(cargar)).then(function (productos) {
    productos = productos.filter(Boolean);
    var campos = document.querySelector('.product-vip__fields');
    if (!productos.length || !campos) return;
    // Justo debajo del boton "Agregar al carrito" (antes iba despues de los campos y en celular quedaba casi una pantalla mas abajo)
    var btnCompra = form.querySelector('button[type=submit], input[type=submit]');
    var ancla = btnCompra && (btnCompra.closest('.uk-grid-margin') || btnCompra.parentNode);
    var bloque = document.createElement('div');
    bloque.className = 'cx';
    bloque.innerHTML = '<h4 class="text--primary">Combiná con</h4>' + productos.map(tarjeta).join('');
    if (ancla && ancla.parentNode && form.contains(ancla)) ancla.insertAdjacentElement('afterend', bloque);
    else campos.parentNode.insertBefore(bloque, campos.nextSibling);

    // Si el cliente toca un talle arriba, se copia en los calzados recomendados (no en cinturones)
    var attrs = document.getElementById('product-vip__attributes');
    if (attrs) attrs.addEventListener('click', function () {
      setTimeout(function () {
        var id = +form.querySelector('[name=stock]').value;
        var v = stock.filter(function (x) { return x.idStock == id; })[0];
        var talle = v && v.valoratributo.filter(function (a) { return a.at_nombre == 'Talle'; })[0];
        if (!talle) return;
        bloque.querySelectorAll('select[data-n="Talle"]:not([data-x])').forEach(function (s) {
          if ([].some.call(s.options, function (o) { return o.value == talle.valor.vat_valor; })) s.value = talle.valor.vat_valor;
        });
      }, 100);
    });

    bloque.querySelectorAll('.cx-c').forEach(function (el) {
      var p = productos[el.getAttribute('data-i')];
      el.querySelectorAll('select').forEach(function (s) {
        s.addEventListener('change', function () { s.setAttribute('data-x', 1); });
      });
      el.querySelector('.cx-b').addEventListener('click', function () { sumar(p, el); });
    });
  });
  } // fin de canamo()

  /* ------------------------------------------------------------------ */
  /* Compra confirmada: avisa a Tag Manager (evento "compra_confirmada") */
  /* con el monto y el numero de pedido, para Google Analytics y Ads.   */
  /* Solo en la pagina /order que ve el cliente al terminar la compra.  */
  /* ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ */
  /* Texto y preguntas frecuentes debajo de las categorias (SEO)         */
  /* ------------------------------------------------------------------ */
  function datosCategorias() { // dentro de una funcion: canamo() puede correr antes que estas lineas
  var ENVIO = ['¿Hacen envíos?', 'Sí, a todo el país. Calculá el costo y el plazo con tu código postal en la página de cada producto.'];
  var RETIRO = ['¿Puedo retirar en persona?', 'Sí, sin cargo en nuestro taller de Av. Larrazábal 1642 (CABA), coordinando antes por WhatsApp.'];
  var CAMBIO = ['¿Puedo cambiarlos?', 'Sí, tenés hasta 10 días desde que recibís la compra.'];
  return {
    '/borcegos': {
      // Palabras que buscamos (5/12): "borcegos de hombre", "borcegos para hombre", "borcego hombre", "borcegos"
      seo: ['Borcegos de hombre hechos a mano | Fábrica en Mataderos | Canamo',
        'Borcegos para hombre directo de fábrica: Tison, Milan con cierre y MOTO, de cuero sintético. Talles 35 al 46, envíos a todo el país y cambios en 10 días.'],
      titulo: 'Borcegos de hombre hechos a mano en Mataderos',
      texto: 'Los <strong>borcegos de hombre</strong> de Canamo se fabrican a mano en nuestro taller de Mataderos (CABA), de cuero sintético y con horma normal-amplia, en talles del 35 al 46 según el modelo. Los vendemos directo de fábrica, con envíos a todo el país y 10 días para cambiarlos.</p>' +
        '<ul style="margin:0 0 16px;padding-left:20px">' +
        '<li><strong>Borcego Tison:</strong> el clásico borcego para hombre de cordones, en <a href="/borcegos/borcego-tison-negro">negro</a>, <a href="/borcegos/borcego-tison-roble">roble</a>, <a href="/borcegos/borcego-tison-tostado">tostado</a> y <a href="/borcegos/borcego-tison-camel-edicion-limitada">camel (edición limitada)</a>.</li>' +
        '<li><strong><a href="/borcegos/borcego-negro-milan-con-cierre">Borcego Negro Milan</a>:</strong> con cierre, para ponértelo y sacártelo en un segundo.</li>' +
        '<li><strong><a href="/borcegos/borcego-negro-moto-para-moto-con-puntera-reforzada">Borcego Negro MOTO</a>:</strong> con refuerzo en la puntera para pasar los cambios y protecciones en los tobillos. Talles 39 al 46.</li>' +
        '</ul>' +
        '<p style="margin:0 0 20px">¿Dudás cuál elegir? Leé <a href="/blog/borcegos-de-hombre-como-elegir-el-tuyo-modelos-colores-y-talles">Borcegos de hombre: cómo elegir el tuyo</a>, ' +
        '<a href="/blog/borcegos-negros-de-hombre-tison-o-milan-cual-elegir-y-como-usarlos">borcegos negros</a>, ' +
        '<a href="/blog/borcegos-marrones-y-camel-para-hombre-roble-tostado-o-camel-cual-elegir">borcegos marrones</a> y ' +
        '<a href="/blog/como-combinar-borcegos-de-hombre-looks-para-cada-ocasion">cómo combinar borcegos de hombre</a>.',
      faq: [
        ['¿Qué borcego de hombre elijo?', 'Si vas a tener uno solo, el Tison Negro: va con todo. Para un look más relajado, el Roble, el Tostado o el Camel. Si querés practicidad, el Milan con cierre, y si andás en moto, el Borcego MOTO.'],
        ['¿Qué talle pido?', 'Todos nuestros borcegos tienen horma normal-amplia: pedí el talle que usás siempre y, si dudás entre dos, elegí el más chico. Las medidas en cm están en la <a href="/guia-de-talles">Guía de talles</a>.'],
        ['¿De qué material son?', 'De cuero sintético: resistente y fácil de limpiar con un paño húmedo.'],
        ENVIO, RETIRO, CAMBIO]
    },
    '/zapatos': {
      titulo: 'Zapatos de hombre hechos a mano',
      texto: 'Zapatos Nazare y Tolhuin fabricados en nuestro taller de Buenos Aires, con base de Spanzor antideslizante. Modelos elegantes para la oficina o un evento, en negro y marrón chocolate. También armamos combos de zapato + cinturón de cuero vacuno.',
      faq: [['¿Cómo calzan los Nazare?', 'Tienen horma chica: te recomendamos pedir un talle más del que usás habitualmente.'],
        ENVIO, RETIRO, CAMBIO]
    },
    '/zapatillas': {
      titulo: 'Zapatillas urbanas de diseño propio',
      texto: 'Zapatillas urbanas diseñadas y fabricadas por Canamo en Buenos Aires: modelos Dolce, Londres y más, para usar todos los días.',
      faq: [['¿Qué talle pido?', 'Cada producto tiene la solapa "Tipo de horma" con la recomendación de talle.'],
        ENVIO, RETIRO, ['¿Puedo cambiarlas?', CAMBIO[1]]]
    }
  };
  }
  /* Titulo y descripcion para Google de productos que aparecen arriba pero no reciben clics
     (Search Console 5/12). No cambia el nombre ni la direccion del producto. Piedras: sin afirmaciones de salud. */
  function seoProducto() {
    var A = '/accesorios/', ENV = ' Envíos a todo el país y cambios en 10 días.';
    var SEO = {};
    SEO[A + 'cinturon-negro-cuero-vacuno'] = ['Cinturón negro de cuero vacuno para hombre, 3,5 cm | Canamo',
      'Cinto negro 100% cuero vacuno de 3,5 cm de ancho, con costura negra. Largos de 90 a 120 cm según tu talle de pantalón.' + ENV];
    SEO[A + 'cinturon-marron-cuero-vacuno-chocolate-p4'] = ['Cinturón marrón de cuero vacuno, 4 cm, color chocolate | Canamo',
      'Cinto marrón chocolate 100% cuero vacuno de 4 cm de ancho, ideal con zapatos de vestir. Largos de 90 a 120 cm.' + ENV];
    SEO[A + 'pendulo-de-cuarzo-cristal'] = ['Péndulo de cuarzo cristal, piedra natural | Canamo',
      'Péndulo de cuarzo cristal, piedra natural transparente. Ideal para tener cerca o para regalar.' + ENV];
    SEO[A + 'pulsera-de-los-7-chakras'] = ['Pulsera de los 7 chakras con piedras naturales | Canamo',
      'Pulsera 7 chakras de piedras naturales de colores, en medidas de 16, 18 y 20 cm. Cada pulsera es única. Para uso diario o para regalar.' + ENV];
    SEO[A + 'collar-de-cuarzo-rojo'] = ['Collar de cuarzo rojo, piedra natural y su significado | Canamo',
      'Collar de cuarzo rojo natural. Por tradición, el cuarzo rojo se asocia con la energía, el coraje y la acción. Para usar o para regalar.' + ENV];
    SEO[A + 'pulsera-ojo-de-tigre-piedra-natural'] = ['Pulsera de ojo de tigre, piedra natural | Canamo',
      'Pulsera de ojo de tigre natural, en tonos dorados y marrones, en medidas de 16, 18 y 20 cm. Cada pulsera es única. Para uso diario o para regalar.' + ENV];
    SEO[A + 'collar-de-cuarzo-verde'] = ['Collar de cuarzo verde, piedra natural | Canamo',
      'Collar de cuarzo verde natural, de un verde suave. Por tradición se asocia con la renovación y la estabilidad. Un detalle distinto para tu look.' + ENV];
    SEO[A + 'collar-de-amatista'] = ['Collar de amatista, piedra natural violeta | Canamo',
      'Collar de amatista natural, de color púrpura. Por tradición se asocia con la claridad y el equilibrio. Para usar o para regalar.' + ENV];
    SEO[A + 'collar-de-citrino-piedra-del-sol'] = ['Collar de citrino, la piedra del sol, 60 cm | Canamo',
      'Collar de cuarzo citrino 100% natural, de tono dorado brillante. Largo: 60 cm. Elegante y combinable, para uso diario o para regalar.' + ENV];
    // 9/12: los 7 accesorios que faltaban (sin afirmaciones de salud)
    SEO[A + 'collar-de-cuarzo-rosa-piedra-del-amor'] = ['Collar de cuarzo rosa, la piedra del amor, con estuche | Canamo',
      'Collar de cuarzo rosa 100% natural, elegido a mano, con estuche de regalo incluido. Largo: 60 cm. Un regalo con significado.' + ENV];
    SEO[A + 'collar-de-onix-cielo-paz'] = ['Collar de ónix cielo, piedra natural de tonos suaves | Canamo',
      'Collar de ónix cielo, piedra natural de tonos celestes suaves. Por tradición se asocia con la calma. Delicado, para usar todos los días o para regalar.' + ENV];
    SEO[A + 'collar-de-perlas-de-ojo-de-tigre-piedra-natural'] = ['Collar de perlas de ojo de tigre, piedra natural, 45 a 55 cm | Canamo',
      'Collar de perlas de ojo de tigre natural, en tonos marrón, dorado y miel, con hilo encerado y cierre mosquetón. Largos de 45, 50 y 55 cm.' + ENV];
    SEO[A + 'collar-ojo-de-tigre-intuicion'] = ['Collar de ojo de tigre, piedra natural, 60 cm | Canamo',
      'Collar de ojo de tigre 100% natural, en tonos dorados y marrones. Por tradición se asocia con la fuerza interior y la protección. Largo: 60 cm.' + ENV];
    SEO[A + 'combo-x3-collar-acero-quirurgico-piedras-naturales'] = ['Combo de 3 collares de acero quirúrgico con piedras naturales | Canamo',
      'Combo de 3 collares con cadena de acero quirúrgico y piedras naturales: citrino, ojo de tigre y ónix cielo. Largo: 60 cm. Ideal para regalar.' + ENV];
    SEO[A + 'pulsera-de-piedra-volcanica-proteccion'] = ['Pulsera de piedra volcánica natural, 16 a 20 cm | Canamo',
      'Pulsera de piedra volcánica natural, simple y combinable para todos los días. Por tradición se asocia con la protección. Medidas de 16, 18 y 20 cm.' + ENV];
    SEO[A + 'pulsera-piedra-de-la-luna'] = ['Pulsera de piedra de la luna natural, 16 a 20 cm | Canamo',
      'Pulsera de piedra de la luna natural, de brillo suave, para uso diario o para regalar. Medidas de 16, 18 y 20 cm.' + ENV];
    // 10/12: los 4 mas vendidos de diciembre (el nombre del producto no se toca: cambiaria la URL)
    SEO['/zapatillas/zueco-coco-color-suela'] = ['Zueco de hombre color suela (mule) Zueco Coco | Canamo',
      'Zueco de hombre tipo mule, color suela, sin talón y con base de goma EVA ultraliviana. Hecho a mano en Mataderos, talles del 39 al 45 con medidas en cm.' + ENV];
    SEO['/borcegos/borcego-tison-negro'] = ['Borcego negro de hombre Tison, con cordones | Canamo',
      'Borcego negro de hombre con cordones y caña alta, de cuero sintético, hecho a mano en Mataderos. Talles del 35 al 46 con medidas en cm.' + ENV];
    SEO['/borcegos/borcego-tison-camel-edicion-limitada'] = ['Borcego camel de hombre Tison, edición limitada | Canamo',
      'Borcego camel de hombre con cordones, interior acolchado y suela de alta resistencia, de cuero sintético. Hecho a mano en Mataderos, talles del 35 al 46.' + ENV];
    SEO['/zapatillas/pancha-canamo-lona-tostado'] = ['Pancha de hombre de lona color tostado | Canamo',
      'Pancha de hombre de lona tostado, sin cordones y ultraliviana, con base de Spanzor y EVA. Hecha a mano en Mataderos, talles del 39 al 45 con medidas en cm.' + ENV];
    // Pagina de todos los productos (Search Console 8/12: 645 impresiones con titulo generico)
    SEO['/productos'] = ['Calzado de hombre de fábrica: borcegos, zapatos y zuecos | Canamo',
      'Todos los productos de Canamo, fábrica de calzado en Mataderos: borcegos de hombre Tison, Milan y MOTO, zapatos Nazare y Tolhuin, zuecos, panchas y cinturones de cuero.' + ENV];
    // Pagina de inicio (Search Console 8/12: "canamo calzado" en el puesto 20; el titulo era "Tienda online de Canamo")
    SEO[''] = ['Canamo: calzado de hombre de fábrica | Borcegos hechos en Mataderos',
      'Canamo es una fábrica de calzado de hombre en Mataderos (CABA): borcegos Tison, Milan y MOTO, zapatos, zuecos y panchas hechos a mano, de cuero sintético.' + ENV];
    var s = SEO[location.pathname.replace(/\/$/, '').toLowerCase()];
    if (!s) return;
    document.title = s[0];
    var md = document.querySelector('meta[name="description"]');
    if (!md) { md = document.createElement('meta'); md.name = 'description'; document.head.appendChild(md); }
    md.content = s[1];
  }

  function textosCategoria() {
    var cat = datosCategorias()[location.pathname.replace(/\/$/, '').toLowerCase()];
    var feed = document.querySelector('section.category-feed');
    if (!cat || !feed || document.querySelector('.cx-cat')) return;
    var s = document.createElement('section');
    s.className = 'cx-cat uk-container';
    s.style.cssText = 'max-width:820px;margin:32px auto 40px;line-height:1.55';
    var h = '<h1 style="font-size:1.5rem;font-weight:700;margin:0 0 12px">' + cat.titulo + '</h1>' +
      '<p style="margin:0 0 20px">' + cat.texto + '</p>' +
      '<h2 style="font-size:1.15rem;font-weight:700;margin:0 0 10px">Preguntas frecuentes</h2>';
    cat.faq.forEach(function (q) {
      h += '<h3 style="font-size:1rem;font-weight:600;margin:14px 0 4px">' + q[0] + '</h3><p style="margin:0">' + q[1] + '</p>';
    });
    s.innerHTML = '<style>.cx-cat a{text-decoration:underline;text-underline-offset:2px}.cx-cat ul{list-style:disc}</style>' + h;
    feed.parentNode.insertBefore(s, feed.nextSibling);
    // Titulo y descripcion para Google (la direccion de la categoria no cambia)
    if (cat.seo) {
      document.title = cat.seo[0];
      var md = document.querySelector('meta[name="description"]');
      if (!md) { md = document.createElement('meta'); md.name = 'description'; document.head.appendChild(md); }
      md.content = cat.seo[1];
    }
    // Preguntas frecuentes como datos para Google y las IA
    var ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.className = 'cx-cat-faq';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: cat.faq.map(function (q) {
        return { '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1].replace(/<[^>]+>/g, '') } };
      }) });
    document.head.appendChild(ld);
  }

  /* ------------------------------------------------------------------ */
  /* Parte de abajo de la pagina (25/12). piePagina: pie oscuro en todas */
  /* las paginas con direccion, horarios, WhatsApp, redes y links.       */
  /* localHome: en la home, looks, tarjetas de envios/cambios y bloque   */
  /* del local con foto y mapa (reemplaza las 2 imagenes de Instagram).  */
  /* Si cambian los horarios: tocar datosLocal() aca y datosEmpresa().          */
  /* ------------------------------------------------------------------ */
  // Va como funcion porque canamo() arranca antes de que se carguen las variables de mas abajo
  /* ------------------------------------------------------------------ */
  /* Vacaciones de enero 2027 (usuario, 26/12). Etapas por fecha:        */
  /*  0 = sin cartel (el stock ya esta en 0 desde el 29/12 a la noche)    */
  /*  2 = desde el 30/12 a las 18 h: "cerrado por vacaciones" + mail     */
  /*  1 = aviso previo "compra hasta..." (se uso del 26 al 29/12)         */
  /* Stock para reponer: seo/modelos/vacaciones/stock-antes-de-vacaciones.md */
  /* igual, en la etapa 2 la ficha esconde la compra.                    */
  /* Al volver: cambiar VUELTA (etapa 0 desde ese dia) y reponer stock.  */
  /* ------------------------------------------------------------------ */
  function etapaVacaciones() {
    var hoy = Date.now(), CORTE = Date.parse('2026-12-30T18:00:00-03:00'), VUELTA = Date.parse('2027-03-01T00:00:00-03:00');
    return hoy < CORTE ? 0 : hoy < VUELTA ? 2 : 0;
  }

  /* Cartel emergente de vacaciones: una vez por dia, no sale en el pago ni en el pedido. */
  /* En el celular es una tarjeta abajo: Google castiga los que tapan toda la pantalla.  */
  function avisoVacaciones() {
    var K = 'canamo_vacaciones', hoy = new Date().toDateString();
    if (/^\/(checkout|order|cart|carrito)/.test(location.pathname) || document.querySelector('.cxw')) return;
    try { if (localStorage.getItem(K) == hoy) return; } catch (x) {}
    var st = document.createElement('style');
    st.textContent = '.cxw{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:20px;animation:cxw .25s ease}' +
      '@keyframes cxw{from{opacity:0}}' +
      '.cxw-in{position:relative;display:grid;grid-template-columns:1.2fr 1fr;width:100%;max-width:760px;background:#f6f1ea;border-radius:22px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.3)}' +
      '.cxw-t{padding:46px 38px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}' +
      '.cxw h2{font-size:32px;font-weight:700;line-height:1.15;margin:0 0 12px;color:#111;text-transform:none;letter-spacing:0;text-align:left}' +
      '.cxw p{font-size:16px;line-height:1.55;margin:0 0 22px;color:#3b362f}' +
      '.cxw-f{min-height:380px;background:url(https://hagenbuchgabriel-byte.github.io/canamo-tienda/mules-de-hombre-look-lino-pantalon-blanco.jpg) 50% 100%/cover}' +
      '.cxw button{font-family:inherit;cursor:pointer}' +
      '.cxw-m{background:#111;color:#fff;border:0;border-radius:999px;padding:14px 28px;font-size:16px;font-weight:700}.cxw-m:hover{background:#333}' +
      '.cxw-x{position:absolute;top:12px;right:12px;width:44px;height:44px;border:0;border-radius:50%;background:#fff;color:#111;font-size:26px;line-height:1;padding:0;z-index:1}' +
      '@media(max-width:800px){.cxw{inset:auto 12px calc(12px + var(--cookie-banner-offset,0px)) 12px;background:none;padding:0;display:block}.cxw-in{grid-template-columns:1fr;border-radius:18px}.cxw-f{display:none}' +
      '.cxw-t{padding:22px 20px}.cxw h2{font-size:22px;margin:0 48px 8px 0}.cxw p{font-size:15px;margin:0 0 16px}.cxw-m{width:100%}.cxw-x{top:8px;right:8px;background:transparent}}';
    document.head.appendChild(st);
    setTimeout(function () {
      var d = document.createElement('div'), antes = document.activeElement;
      d.className = 'cxw';
      d.innerHTML = '<div class="cxw-in" role="dialog" aria-labelledby="cxw-h"><button type="button" class="cxw-x" aria-label="Cerrar">&times;</button>' +
        '<div class="cxw-t"><h2 id="cxw-h">Salimos de vacaciones</h2><p><b>Volvemos en febrero.</b> Dejanos tu mail y te avisamos apenas haya stock.</p>' +
        '<button type="button" class="cxw-m">Dejar mi mail</button></div><div class="cxw-f"></div></div>';
      var tecla = function (ev) { if (ev.key == 'Escape') cerrar(); };
      var cerrar = function () {
        try { localStorage.setItem(K, hoy); } catch (x) {}
        document.removeEventListener('keydown', tecla);
        d.remove();
        if (antes && antes.focus) antes.focus({ preventScroll: true });
      };
      d.addEventListener('click', function (ev) {
        if (ev.target.className == 'cxw-m') {
          cerrar();
          var f = document.getElementById('newsletter-form'), i = f && f.querySelector('input:not([type=hidden])');
          if (i) { i.focus({ preventScroll: true }); f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        } else if (ev.target == d || ev.target.className == 'cxw-x') cerrar();
      });
      document.addEventListener('keydown', tecla);
      document.body.appendChild(d);
      d.querySelector('.cxw-x').focus({ preventScroll: true });
    }, 1500);
  }

  function vacaciones() {
    var e = etapaVacaciones(), p = location.pathname.replace(/\/$/, '');
    if (!e || document.querySelector('.cxv,.cxv-t')) return;
    if (e == 2) avisoVacaciones();
    var FOTO = 'https://hagenbuchgabriel-byte.github.io/canamo-tienda/mules-de-hombre-look-lino-pantalon-blanco.jpg';
    var st = document.createElement('style');
    st.textContent = '.cxv{max-width:1100px;margin:10px auto 40px;padding:0 16px}' +
      '.cxv-in{display:grid;grid-template-columns:1.25fr 1fr;background:#f6f1ea;border-radius:22px;overflow:hidden}' +
      '.cxv-x{padding:44px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}' +
      '.cxv h2{font-size:38px;font-weight:700;line-height:1.12;margin:0 0 14px;color:#111;text-transform:none;letter-spacing:0}' +
      '.cxv p{font-size:16px;line-height:1.6;color:#3b362f;margin:0 0 20px}' +
      '.cxv-b{background:#111;color:#fff!important;border-radius:999px;padding:14px 28px;font-weight:700;text-decoration:none}.cxv-b:hover{background:#333}' +
      '.cxv p.cxv-n{font-size:14px;margin:16px 0 0;color:#6b655c}' +
      '.cxv-f{position:relative;min-height:360px}.cxv-f img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 100%}' +
      '.cxv-t{background:#f6f1ea;border-left:4px solid #c98a1b;border-radius:8px;padding:13px 16px;margin:14px 0;font-size:15px;line-height:1.5;color:#111}' +
      '.cxv-p{background:#f6f1ea;border-radius:12px;padding:22px 20px;margin:4px 0 12px}' +
      '.cxv-p h3{font-size:20px;font-weight:700;margin:0 0 8px;color:#111;text-transform:none;letter-spacing:0}.cxv-p p{font-size:15px;line-height:1.5;margin:0 0 14px;color:#3b362f}' +
      '.cxv-m{width:100%;max-width:460px}.cxv-m .newsletter__container__form{display:flex;gap:8px;align-items:flex-start;width:100%;margin:0}' +
      '.cxv-m .newsletter__container__input{flex:1;width:auto;margin:0;min-width:0}.cxv-m .field{margin:0}.cxv-m .field__input{width:100%;height:48px;background:#fff;border:1px solid #b9b1a4;font-size:16px}' +
      '.cxv-m .newsletter__container__button{margin:0;width:auto}.cxv-m #newsletter-btn{height:48px;min-width:110px;background:#111!important;color:#fff!important}' +
      '.cxv-m .field--error .field__message{display:block!important;position:static;font-size:14px;line-height:1.4;margin:8px 0 0;color:#b3261e}.cxv .cxv-ok,.cxv-p .cxv-ok{background:#e6f1e4;border-radius:10px;padding:14px 16px;margin:0;font-size:15px;color:#1d4d1a}.cxv .cxv-er,.cxv-p .cxv-er{color:#b3261e;font-size:14px;margin:8px 0 0}' +
      '@media(max-width:800px){.cxv-in{grid-template-columns:1fr}.cxv-f{min-height:300px;order:-1}.cxv-x{padding:28px 22px}.cxv h2{font-size:29px}.cxv-b{align-self:stretch;text-align:center}}';
    document.head.appendChild(st);

    // Se usa el mismo formulario de novedades de la tienda (el del pie): se muda de lugar, no se copia
    var mudarForm = function (a) {
      var f = document.getElementById('newsletter-form'), pie = document.querySelector('.newsletter');
      if (!f || !a) return;
      a.appendChild(f);
      if (pie) pie.style.display = 'none';
      var b = document.getElementById('newsletter-btn');
      if (b) { b.textContent = 'Avisame'; b.setAttribute('data-label', 'Avisame'); }
      // La tienda escribe el "ya te anotaste" en el pie, que aca esta escondido: se muestra en la caja
      if (!pie) return;
      new MutationObserver(function () {
        var al = pie.querySelector('.alert');
        if (!al) return;
        if (/success/.test(al.className)) {
          a.innerHTML = '<p class="cxv-ok" role="status"><b>¡Listo! Ya tenemos tu mail.</b> Te avisamos apenas haya stock.</p>';
          this.disconnect();
        } else {
          var m = a.querySelector('.cxv-er') || a.appendChild(document.createElement('p'));
          m.className = 'cxv-er';
          m.textContent = 'No pudimos guardar tu mail. Probá de nuevo en un ratito.';
        }
      }).observe(pie, { childList: true, subtree: true });
      var men = f.querySelector('.field__message');
      if (men) new MutationObserver(function () {
        var txt = 'Tu mail ya estaba anotado: te avisamos apenas haya stock.';
        if (/ya se encuentra/i.test(men.textContent) && men.textContent != txt) men.textContent = txt;
      }).observe(men, { childList: true, characterData: true, subtree: true });
    };
    var CAMBIOS = 'Los cambios que pidas en enero los resolvemos en febrero.';
    var tira = function (ref, donde, html) {
      if (!ref) return;
      ref.insertAdjacentHTML(donde, '<div class="cxv-t">' + html + '</div>');
    };

    if (p === '') {
      var ref = document.querySelector('.block-products-set');
      if (!ref) return;
      var box = document.createElement('section');
      box.className = 'cxv';
      box.innerHTML = '<div class="cxv-in"><div class="cxv-x">' + (e == 1 ?
        '<h2>Nos vamos de vacaciones</h2><p><b>Comprá hasta el miércoles 30 de diciembre</b> y lo despachamos antes de irnos. Volvemos en febrero.</p>' +
        '<a class="cxv-b" href="/productos">Ver todo el calzado</a>' +
        '<p class="cxv-n">Último día de retiro en el local: miércoles 30, de 13 a 19 h. ' + CAMBIOS + '</p>' :
        '<h2>Salimos de vacaciones</h2><p><b>Volvemos en febrero.</b> Dejanos tu mail y te avisamos apenas haya stock.</p><div class="cxv-m"></div>' +
        '<p class="cxv-n">¿Ya compraste y querés un cambio? Escribinos por WhatsApp dentro de los 10 días de recibirlo y lo resolvemos en febrero.</p>') +
        '</div><div class="cxv-f"><img src="' + FOTO + '" alt="Zueco Coco color suela de hombre con pantalón de lino, de Canamo"></div></div>';
      ref.insertAdjacentElement('beforebegin', box);
      if (e == 2) mudarForm(box.querySelector('.cxv-m'));
      return;
    }
    var feed = document.querySelector('.products-feed__content');
    if (feed) return tira(feed, 'beforebegin', e == 1 ?
      '<b>Comprá hasta el miércoles 30 de diciembre</b> y lo despachamos antes de irnos de vacaciones. Volvemos en febrero.' :
      '<b>Cerrado por vacaciones. Volvemos en febrero.</b> Entrá al modelo que te guste y dejanos tu mail: te avisamos apenas haya stock.');

    var form = document.getElementById('add_to_cart-form');
    if (e == 1 && form) {
      var comprar = form.querySelector('button[type=submit]');
      return tira(comprar || form, 'afterend', '<b>Comprá hasta el miércoles 30 de diciembre</b> y lo despachamos antes de irnos de vacaciones. ' + CAMBIOS);
    }
    var sin = document.querySelector('.product-vip__out-of-stock') || form;
    if (e == 2 && sin) {
      var c = document.createElement('div');
      c.className = 'cxv-p';
      c.innerHTML = '<h3>Cerrado por vacaciones</h3><p><b>Volvemos en febrero.</b> Dejanos tu mail y te avisamos apenas haya stock.</p><div class="cxv-m"></div>';
      sin.parentNode.insertBefore(c, sin);
      sin.style.display = 'none';
      mudarForm(c.querySelector('.cxv-m'));
      var env = document.getElementById('shipment_cost-form'); // en enero no hay envios: sin calculador ni "2 a 8 dias"
      if (env) env.style.display = 'none';
    }
  }

  function datosLocal() { return {
    dir: 'Av. Larrazábal 1642',
    barrio: 'Mataderos, CABA (C1440CUV)',
    horas: etapaVacaciones() == 2 ? [['Hasta febrero', 'Cerrado por vacaciones']] : [['Lunes, miércoles y viernes', '13 a 19 h'], ['Sábados', '10 a 13 h'], ['Martes, jueves y domingos', 'Cerrado']],
    mapa: 'https://www.google.com/maps/place/?q=place_id:ChIJ90_lifbJvJURF_RPEvAnSWo',
    ruta: 'https://www.google.com/maps/dir/?api=1&destination=Canamo%2C%20Av.%20Larraz%C3%A1bal%201642&destination_place_id=ChIJ90_lifbJvJURF_RPEvAnSWo',
    wa: 'https://wa.me/541178404747?text=Hola%2C%20quiero%20hacer%20una%20consulta',
    foto: 'https://hagenbuchgabriel-byte.github.io/canamo-tienda/local-canamo-calzado-mataderos-larrazabal-1642.jpg',
    pin: icono('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>')
  }; }

  function icono(d) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  }

  function localHome() {
    if (location.pathname.replace(/\/$/, '') !== '' || document.querySelector('.cx-local')) return;
    // El bloque viejo: las dos imagenes que llevan a Instagram
    var viejo = [].filter.call(document.querySelectorAll('.block-grill-images'), function (b) {
      var l = b.querySelectorAll('a');
      return l.length && [].every.call(l, function (a) { return /instagram\.com/.test(a.href); });
    }).pop();
    var ref = viejo || document.querySelector('.newsletter');
    if (!ref) return;
    var LOCAL = datosLocal();

    var st = document.createElement('style');
    st.textContent = '.cx-looks{max-width:1100px;margin:30px auto 40px;padding:0 16px}' +
      '.cx-looks .ck-cab{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px}' +
      '.cx-looks h2{font-size:32px;font-weight:700;line-height:1.15;margin:0;color:#111;text-transform:none;letter-spacing:0}' +
      '.cx-looks .ck-ig{display:inline-flex;align-items:center;gap:9px;border:1px solid #111;border-radius:999px;padding:11px 20px;font-size:14px;font-weight:600;color:#111!important;text-decoration:none}' +
      '.cx-looks .ck-ig:hover{background:#111;color:#fff!important}.cx-looks .ck-ig i{font-size:18px}' +
      '.cx-looks .ck-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}' +
      '.cx-looks .ck-grid a{color:#111!important;text-decoration:none}' +
      '.cx-looks .ck-foto{display:block;border-radius:16px;overflow:hidden;aspect-ratio:2/3;background:#eee;margin-bottom:10px}' +
      '.cx-looks .ck-foto img{width:100%;height:100%;object-fit:cover;object-position:50% 100%;display:block;transform-origin:50% 100%;transition:transform .8s ease}' +
      '.cx-looks a:hover .ck-foto img{transform:scale(1.03)}' +
      '.cx-looks b{display:block;font-size:15px;line-height:1.3}.cx-looks small{font-size:13px;color:#8a5a2b;text-decoration:underline}' +
      '@media(max-width:800px){.cx-looks .ck-grid{grid-template-columns:1fr 1fr}.cx-looks h2{font-size:26px}}' +
      '.cx-info{max-width:1100px;margin:20px auto 34px;padding:0 16px;display:grid;grid-template-columns:repeat(3,1fr);gap:14px}' +
      '.cx-info div{border:1px solid #eadfd0;border-radius:16px;padding:22px 20px;background:#fff}' +
      '.cx-info svg{color:#8a5a2b;width:28px;height:28px}' +
      '.cx-info b{display:block;font-size:17px;margin:8px 0 4px;color:#111}' +
      '.cx-info p{margin:0;font-size:14px;line-height:1.55;color:#444}' +
      '.cx-local{max-width:1100px;margin:0 auto 56px;padding:0 16px}' +
      '.cx-local .cl-in{display:grid;grid-template-columns:1.15fr 1fr;background:#f6f1ea;border-radius:22px;overflow:hidden}' +
      '.cx-local .cl-foto{position:relative;display:block;min-height:480px;overflow:hidden}' +
      '.cx-local .cl-foto img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:52% 50%}' +
      '.cx-local .cl-txt{padding:40px 38px;display:flex;flex-direction:column;justify-content:center}' +
      '.cx-local h2{font-size:32px;font-weight:700;line-height:1.15;margin:0 0 12px;color:#111;text-transform:none;letter-spacing:0}' +
      '.cx-local p{margin:0 0 18px;font-size:15px;line-height:1.6;color:#444}' +
      '.cx-local .cl-dir{display:flex;gap:12px;align-items:flex-start;color:#111!important;text-decoration:none;font-size:15px;line-height:1.45;margin-bottom:18px}' +
      '.cx-local .cl-dir svg{flex:none;color:#8a5a2b;margin-top:1px}.cx-local .cl-dir b{display:block;font-size:17px}' +
      '.cx-local dl{margin:0 0 8px;border-top:1px solid #e0d3c1}' +
      '.cx-local dl div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #e0d3c1;padding:10px 0;font-size:14px}' +
      '.cx-local dt{font-weight:500;color:#333;text-transform:none;font-size:14px}.cx-local dd{margin:0;font-weight:700;color:#111;white-space:nowrap}' +
      '.cx-local .cl-nota{font-size:13px;color:#666;margin:6px 0 20px}' +
      '.cx-local .cl-btns{display:flex;flex-wrap:wrap;gap:10px}' +
      '.cx-local .cl-btns a{flex:1 1 150px;text-align:center;border-radius:999px;padding:13px 18px;font-weight:700;font-size:15px;text-decoration:none;border:1px solid #111;background:#111;color:#fff!important}' +
      '.cx-local .cl-btns a+a{background:transparent;color:#111!important}' +
      '@media(max-width:800px){.cx-info{grid-template-columns:1fr;gap:10px}.cx-info div{padding:16px;display:grid;grid-template-columns:40px 1fr}.cx-info svg{grid-row:1/3}.cx-info b{margin:0 0 2px}' +
      '.cx-local .cl-in{grid-template-columns:1fr}.cx-local .cl-foto{min-height:0;aspect-ratio:1/1}.cx-local .cl-txt{padding:26px 20px}.cx-local h2{font-size:26px}}';
    document.head.appendChild(st);

    var info = document.createElement('section');
    info.className = 'cx-info';
    info.innerHTML =
      '<div>' + icono('<path d="M2 6h12v10H2zM14 10h4l4 3.500V16h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>') + '<b>Envíos a todo el país</b><p>Despachamos en 2 a 8 días hábiles por el correo que elijas.</p></div>' +
      '<div>' + icono('<path d="M4 9h14l-4-4M20 15H6l4 4"/>') + '<b>Cambios de talle o modelo</b><p>Hasta 10 días desde que te llega, sin uso.</p></div>' +
      '<div>' + icono('<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6"/>') + '<b>Retiro sin cargo</b><p>En nuestro local de Mataderos, coordinando antes por WhatsApp.</p></div>';

    var sec = document.createElement('section');
    sec.className = 'cx-local';
    sec.innerHTML = '<div class="cl-in"><a class="cl-foto" href="' + LOCAL.mapa + '" target="_blank" rel="noopener" aria-label="Ver el local de Canamo en Google Maps">' +
      '<img src="' + LOCAL.foto + '" width="1125" height="900" loading="lazy" alt="Puerta del local de Canamo, fábrica de calzado en Av. Larrazábal 1642, Mataderos"></a>' +
      '<div class="cl-txt"><h2>Nuestro local en Mataderos</h2>' +
      '<p>Vení a probarte los borcegos, zapatos y zapatillas que fabricamos acá desde 2020, y llevátelos directo de fábrica.</p>' +
      '<a class="cl-dir" href="' + LOCAL.mapa + '" target="_blank" rel="noopener">' + LOCAL.pin + '<span><b>' + LOCAL.dir + '</b>' + LOCAL.barrio + '</span></a>' +
      '<dl>' + LOCAL.horas.map(function (h) { return '<div><dt>' + h[0] + '</dt><dd>' + h[1] + '</dd></div>'; }).join('') + '</dl>' +
      '<p class="cl-nota">' + (etapaVacaciones() == 2 ? 'Volvemos a atender en el local en febrero.' : 'Antes de venir, coordiná por WhatsApp.') + '</p>' +
      '<div class="cl-btns"><a href="' + LOCAL.ruta + '" target="_blank" rel="noopener">Cómo llegar</a><a href="' + LOCAL.wa + '" target="_blank" rel="noopener">WhatsApp</a></div></div></div>';

    // Looks: cada foto va a su producto (antes habia 2 imagenes que sacaban a la gente a Instagram)
    var GH = 'https://hagenbuchgabriel-byte.github.io/canamo-tienda/';
    var looks = document.createElement('section');
    looks.className = 'cx-looks';
    looks.innerHTML = '<div class="ck-cab"><h2>Así se usan</h2><a class="ck-ig" href="https://www.instagram.com/canamo.calzado/" target="_blank" rel="noopener"><i class="fab fa-instagram"></i> Seguinos: @canamo.calzado</a></div><div class="ck-grid">' +
      [['zuecos-de-hombre-caminando-por-buenos-aires', '/zapatillas/zueco-coco-color-suela', 'Zueco Coco Suela', 'Zueco de hombre color suela con jean y remera blanca'],
        ['borcegos-en-verano-negro-con-chino-beige-y-remera', '/borcegos/borcego-tison-negro', 'Borcego Tison Negro', 'Borcego negro de hombre con chino beige y remera'],
        ['borcegos-en-verano-camel-con-jean-arremangado', '/borcegos/borcego-tison-camel-edicion-limitada', 'Borcego Tison Camel', 'Borcego camel de hombre con jean arremangado'],
        ['borcego-marron-roble-hombre-caminando', '/borcegos/borcego-tison-roble', 'Borcego Tison Roble', 'Borcego marrón de hombre Tison Roble caminando']
      ].map(function (l) {
        return '<a href="' + l[1] + '"><span class="ck-foto"><img src="' + GH + l[0] + '.jpg" alt="' + l[3] + '" loading="lazy"></span><b>' + l[2] + '</b><small>Ver producto</small></a>';
      }).join('') + '</div>';
    ref.parentNode.insertBefore(looks, ref);
    ref.parentNode.insertBefore(info, ref);
    ref.parentNode.insertBefore(sec, ref);
    if (viejo) viejo.style.display = 'none';
    var parrafo = document.querySelector('p.parrafo');
    if (parrafo && /Envíos \| Cambios/.test(parrafo.textContent)) parrafo.style.display = 'none';
  }

  function piePagina() {
    var pie = document.querySelector('footer.footer'), top = pie && pie.querySelector('.footer__top');
    if (!top || document.querySelector('.cx-pie') || /^\/(checkout|order)/.test(location.pathname)) return;
    var LOCAL = datosLocal(), logos = top.querySelectorAll('.footer__top__icons');

    var st = document.createElement('style');
    st.textContent = 'footer.footer{background:#111}footer.footer .footer__top{display:none}' +
      '.newsletter{background:#1c1c1c!important}.newsletter #newsletter-btn{background:#f3c98b!important;color:#111!important}' +
      '.cx-pie{box-sizing:border-box;max-width:1480px;margin:0 auto;padding:46px 40px 26px;color:#ccc;font-size:14px;line-height:1.55}' +
      '.cx-pie .cp-cols{display:grid;grid-template-columns:1.7fr 1fr 1.2fr 1fr;gap:34px}' +
      '.cx-pie h3{color:#fff;font-size:15px;font-weight:700;margin:0 0 14px;text-transform:none;letter-spacing:0}' +
      '.cx-pie a{color:#ccc!important;text-decoration:none}.cx-pie a:hover{color:#f3c98b!important}' +
      '.cx-pie ul{list-style:none;margin:0;padding:0}.cx-pie li{margin:0;padding:5px 0}' +
      '.cx-pie .cp-dato{display:flex;gap:10px;margin-bottom:12px}.cx-pie .cp-dato svg{flex:none;width:20px;height:20px;color:#f3c98b;margin-top:1px}' +
      '.cx-pie .cp-dato b{color:#fff;font-weight:600}' +
      '.cx-pie .cp-redes{display:flex;gap:10px;margin-top:18px}' +
      '.cx-pie .cp-redes a{width:44px;height:44px;border-radius:50%;border:1px solid #444;display:flex;align-items:center;justify-content:center;font-size:18px;color:#fff!important}' +
      '.cx-pie .cp-redes a:hover{border-color:#f3c98b;color:#f3c98b!important}' +
      '.cx-pie .cp-logos{display:flex;flex-wrap:wrap;gap:18px 40px;border-top:1px solid #2c2c2c;margin-top:32px;padding-top:22px}' +
      '.cx-pie .cp-logos>div>span{display:block;font-size:13px;color:#aaa;margin-bottom:8px}' +
      '.cx-pie .footer__top__icons{display:flex;flex-wrap:wrap;gap:6px;max-width:none;width:auto;margin:0}' +
      '.cx-pie .footer__top__icon{margin:0;border-radius:4px}' +
      'footer.footer .footer__bottom{border-top:1px solid #2c2c2c;background:#111}footer.footer .footer__bottom__copyright-text{color:#aaa!important}' +
      'footer.footer .footer__bottom__copyright-empretienda-logo{filter:invert(1);opacity:.75}' +
      '@media(max-width:900px){.cx-pie .cp-cols{grid-template-columns:1fr 1fr;gap:30px 20px}.cx-pie .cp-cols>div:first-child{grid-column:1/-1}.cx-pie li{padding:8px 0}}' +
      '@media(max-width:960px){.cx-pie{padding:36px 20px 24px}}@media(max-width:640px){footer.footer .footer__bottom{padding-bottom:70px}}';

    var lista = function (t, l) {
      return '<div><h3>' + t + '</h3><ul>' + l.map(function (x) { return '<li><a href="' + x[1] + '"' + (x[2] || '') + '>' + x[0] + '</a></li>'; }).join('') + '</ul></div>';
    };
    var box = document.createElement('div');
    box.className = 'cx-pie';
    box.innerHTML = '<div class="cp-cols"><div><h3>Canamo · Fábrica de calzado</h3>' +
      '<a class="cp-dato" href="' + LOCAL.mapa + '" target="_blank" rel="noopener">' + LOCAL.pin + '<span><b>' + LOCAL.dir + '</b><br>' + LOCAL.barrio + '</span></a>' +
      '<div class="cp-dato">' + icono('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>') + '<span>' +
      LOCAL.horas.slice(0, 2).map(function (h) { return h[0] + ': <b>' + h[1] + '</b>'; }).join('<br>') + '</span></div>' +
      '<a class="cp-dato" href="' + LOCAL.wa + '" target="_blank" rel="noopener">' + icono('<path d="M21 11.500a8.5 8.5 0 0 1-12.6 7.400L3 21l2.1-5.300A8.5 8.5 0 1 1 21 11.500z"/>') + '<span>WhatsApp <b>11 7840-4747</b></span></a>' +
      '<div class="cp-redes"><a href="https://www.instagram.com/canamo.calzado/" target="_blank" rel="noopener" aria-label="Instagram de Canamo"><i class="fab fa-instagram"></i></a>' +
      '<a href="https://www.facebook.com/Canamo-100576335054386" target="_blank" rel="noopener" aria-label="Facebook de Canamo"><i class="fab fa-facebook-f"></i></a></div></div>' +
      lista('Comprar', [['Borcegos', '/borcegos'], ['Zapatos', '/zapatos'], ['Zapatillas y zuecos', '/zapatillas'], ['Accesorios', '/accesorios'], ['Ofertas', '/ofertas']]) +
      lista('Ayuda', [['Guía de talles', '/guia-de-talles'], ['Entregas', '/entregas'], ['Cambios y devoluciones', '/cambios-y-devoluciones'], ['Política de privacidad', '/politica-de-privacidad'], ['Botón de arrepentimiento', '#regret-modal', ' uk-toggle']]) +
      lista('Canamo', [['Nuestra historia', '/nuestra-historia'], ['Nuestra fábrica', '/fabrica-de-calzado-en-mataderos'], ['Opiniones', '/opiniones'], ['Blog', '/blog']]) +
      '</div><div class="cp-logos"></div>';
    var fila = box.querySelector('.cp-logos');
    [].forEach.call(logos, function (l, i) {
      var d = document.createElement('div');
      d.innerHTML = '<span>' + (i ? 'Medios de envío' : 'Medios de pago') + '</span>';
      d.appendChild(l);
      fila.appendChild(d);
    });
    document.head.appendChild(st);
    pie.insertBefore(box, top);
  }

  /* ------------------------------------------------------------------ */
  /* Datos de la empresa para Google (solo en la home): nombre, logo,   */
  /* direccion, horarios, telefono y redes. Une la web con la ficha de  */
  /* Google Maps, Instagram y Facebook.                                 */
  /* ------------------------------------------------------------------ */
  function datosEmpresa() {
    if (location.pathname.replace(/\/$/, '') !== '') return;
    if (document.querySelector('script.cx-empresa')) return;
    var dias = function (d, abre, cierra) {
      return { '@type': 'OpeningHoursSpecification', dayOfWeek: d, opens: abre, closes: cierra };
    };
    var empresa = {
      '@context': 'https://schema.org',
      '@type': 'ShoeStore',
      '@id': 'https://www.canamo.com.ar/#empresa',
      name: 'Canamo',
      alternateName: 'Canamo Fábrica de Calzados',
      url: 'https://www.canamo.com.ar/',
      logo: 'https://d22fxaf9t8d39k.cloudfront.net/3509ce1d12c19379d0be911b24cd471fa5f2629332f58e72183a7ef058193d8410140.png',
      image: ['https://d22fxaf9t8d39k.cloudfront.net/3509ce1d12c19379d0be911b24cd471fa5f2629332f58e72183a7ef058193d8410140.png', datosLocal().foto],
      hasMap: datosLocal().mapa,
      description: 'Fábrica de calzado en Mataderos, Buenos Aires. Borcegos, zapatos y zapatillas directo de fábrica, con envíos a todo el país.',
      telephone: '+54 11 7840-4747',
      email: 'canhamoindumentaria@gmail.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Av. Larrazábal 1642',
        addressLocality: 'Mataderos',
        addressRegion: 'Ciudad Autónoma de Buenos Aires',
        postalCode: 'C1440CUV',
        addressCountry: 'AR'
      },
      openingHoursSpecification: [
        dias(['https://schema.org/Monday', 'https://schema.org/Wednesday', 'https://schema.org/Friday'], '13:00', '19:00'),
        dias('https://schema.org/Saturday', '10:00', '13:00')
      ],
      areaServed: 'AR',
      foundingDate: '2020',
      founder: { '@type': 'Person', '@id': 'https://www.canamo.com.ar/nuestra-historia#gabriel', name: 'Gabriel Guillermo Hagenbuch', url: 'https://www.canamo.com.ar/nuestra-historia' },
      sameAs: [
        'https://www.instagram.com/canamo.calzado/',
        'https://www.facebook.com/Canamo-100576335054386'
      ]
    };
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.className = 'cx-empresa';
    s.textContent = JSON.stringify(empresa);
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ */
  /* Guia de talles (/guia-de-talles): el texto se carga en Empretienda */
  /* (Editar paginas). Aca solo se le da diseno: tablas de cm,          */
  /* calculadora "¿que talle soy?", tarjetas y botones.                 */
  /* ------------------------------------------------------------------ */
  function guiaTalles() {
    if (location.pathname.replace(/\/$/, '') !== '/guia-de-talles') return;
    var c = document.querySelector('.page__content');
    if (!c || c.classList.contains('gt')) return;
    c.classList.add('gt');

    // SEO/GEO: titulo y descripcion que responden "¿que talle de borcego pido?" + preguntas frecuentes como datos estructurados
    document.title = '¿Qué talle de borcego pido? Guía de talles en cm (35 al 46) | Canamo';
    var md = document.querySelector('meta[name="description"]');
    if (!md) { md = document.createElement('meta'); md.name = 'description'; document.head.appendChild(md); }
    md.content = 'Cómo elegir el talle de borcego: medí tu pie en cm y compará con la plantilla. Tablas de Canamo para borcegos (35 al 46), zapatos, zuecos y zapatillas, con calculadora.';
    var faq = [];
    c.querySelectorAll('h3').forEach(function (h) {
      var p = h.nextElementSibling;
      if (/\?$/.test(h.textContent.trim()) && p && p.tagName === 'P') faq.push({ '@type': 'Question', name: h.textContent.trim(), acceptedAnswer: { '@type': 'Answer', text: p.textContent.trim() } });
    });
    if (faq.length) {
      var ld = document.createElement('script');
      ld.type = 'application/ld+json';
      ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq });
      document.head.appendChild(ld);
    }

    var css = '.gt{max-width:860px;margin:0 auto;font-size:15px;line-height:1.6;color:#222}' +
      '.gt>p:first-child{font-size:17px;background:#f6f1ea;border-radius:14px;padding:18px 20px;margin-bottom:8px}' +
      '.gt h2{font-size:22px;margin:38px 0 12px;padding-bottom:8px;border-bottom:2px solid #111;text-transform:none;letter-spacing:0}' +
      '.gt h3{font-size:16px;margin:0 0 4px;text-transform:none}' +
      '.gt ol{list-style:none;counter-reset:p;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}' +
      '.gt ol li{counter-increment:p;background:#fff;border:1px solid #e6e0d8;border-radius:12px;padding:14px;font-size:14px}' +
      '.gt ol li:before{content:counter(p);display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#111;color:#fff;font-weight:700;margin-bottom:8px}' +
      '.gt .gt-tip{background:#fff8ec;border-left:4px solid #8a5a2b;border-radius:8px;padding:12px 14px}' +
      '.gt .gt-tabla{overflow-x:auto;margin:10px 0 6px;border:1px solid #e6e0d8;border-radius:12px}' +
      '.gt table{border-collapse:collapse;width:100%;min-width:520px;text-align:center;font-size:14px}' +
      '.gt th,.gt td{padding:9px 6px;border-right:1px solid #eee}' +
      '.gt th{background:#111;color:#fff;font-weight:600}.gt td{background:#fff}' +
      '.gt th:first-child,.gt td:first-child{text-align:left;padding-left:12px;white-space:nowrap}' +
      '.gt td.gt-on{background:#8a5a2b;color:#fff;font-weight:700}' +
      '.gt .gt-nota{font-size:13px;color:#666}' +
      '.gt .gt-calc{background:#111;color:#fff;border-radius:16px;padding:20px;margin:24px 0}' +
      '.gt .gt-calc h2{color:#fff;border-color:#fff;margin-top:0}' +
      '.gt .gt-calc .gt-f{display:flex;flex-wrap:wrap;gap:10px;align-items:center}' +
      '.gt .gt-calc select,.gt .gt-calc input{height:44px;border-radius:10px;border:0;padding:0 12px;font-size:16px;color:#111;background:#fff}' +
      '.gt .gt-calc input{width:110px}' +
      '.gt .gt-res{margin-top:14px;font-size:17px;min-height:26px}' +
      '.gt .gt-res b{font-size:26px;color:#f3c98b}' +
      '.gt h3{background:#f6f1ea;border-radius:10px 10px 0 0;padding:12px 14px;margin-top:12px}' +
      '.gt h3+p{border:1px solid #f0e9df;border-top:0;border-radius:0 0 10px 10px;padding:10px 14px;margin:0}' +
      '.gt .gt-btns{display:flex;flex-wrap:wrap;gap:10px;margin:30px 0 10px}' +
      '.gt .gt-btns a{flex:1 1 150px;text-align:center;background:#111;color:#fff;border-radius:999px;padding:12px 16px;font-weight:600;text-decoration:none}' +
      '.gt .gt-btns a.gt-wa{background:#25d366}';
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    // "Que talle pedir" destacado
    c.querySelectorAll('p').forEach(function (p) {
      if (/^Qué talle pedir/.test(p.textContent.trim())) p.className = 'gt-tip';
    });

    // Listas "Talle 39: 25,5 cm" -> tablas
    var grupos = [];
    c.querySelectorAll('ul').forEach(function (ul) {
      var filas = [];
      ul.querySelectorAll('li').forEach(function (li) {
        var m = li.textContent.match(/^Talle (\d{2}): ([\d,]+)(?: a ([\d,]+))? cm\s*(\((.+)\))?/);
        if (m) filas.push({ talle: m[1], cm: m[3] ? m[2] + '–' + m[3] : m[2], max: parseFloat((m[3] || m[2]).replace(',', '.')), nota: m[5] || '' });
      });
      if (filas.length < 3) return;
      var h2 = ul.previousElementSibling;
      while (h2 && h2.tagName !== 'H2') h2 = h2.previousElementSibling;
      var nombre = h2 ? h2.textContent.split(':')[0].trim() : 'Modelo';
      var notas = filas.filter(function (f) { return f.nota; }).map(function (f) { return 'Talle ' + f.talle + ': ' + f.nota + '.'; });
      var t = '<table><tr><th>Talle</th>' + filas.map(function (f) { return '<th>' + f.talle + '</th>'; }).join('') + '</tr>' +
        '<tr><td>Plantilla</td>' + filas.map(function (f) { return '<td data-t="' + f.talle + '">' + f.cm + '</td>'; }).join('') + '</tr></table>';
      var caja = document.createElement('div');
      caja.innerHTML = '<div class="gt-tabla">' + t + '</div>' + (notas.length ? '<p class="gt-nota">' + notas.join(' ') + '</p>' : '');
      var prev = ul.previousElementSibling;
      if (prev && /Largo de plantilla/.test(prev.textContent)) prev.remove();
      ul.parentNode.replaceChild(caja, ul);
      grupos.push({ nombre: nombre, filas: filas, caja: caja });
    });

    // Calculadora: medida del pie en cm -> talle
    if (grupos.length) {
      var calc = document.createElement('div');
      calc.className = 'gt-calc';
      calc.innerHTML = '<h2>¿Qué talle soy?</h2><p>Elegí el modelo, poné cuánto mide tu pie y te decimos el talle.</p>' +
        '<div class="gt-f"><select>' + grupos.map(function (g, i) { return '<option value="' + i + '">' + g.nombre + '</option>'; }).join('') +
        '</select><input type="number" inputmode="decimal" step="0.1" min="20" max="33" placeholder="Ej: 26,5"> <span>cm</span></div><div class="gt-res"></div>';
      var pasos = c.querySelector('ol');
      (pasos ? pasos : c.firstElementChild).insertAdjacentElement('afterend', calc);
      var sel = calc.querySelector('select'), inp = calc.querySelector('input'), res = calc.querySelector('.gt-res');
      var calcular = function () {
        c.querySelectorAll('td.gt-on').forEach(function (td) { td.classList.remove('gt-on'); });
        var cm = parseFloat(String(inp.value).replace(',', '.'));
        if (!cm) { res.textContent = ''; return; }
        var g = grupos[sel.value], elegido = null;
        for (var i = 0; i < g.filas.length; i++) { if (g.filas[i].max >= cm) { elegido = g.filas[i]; break; } }
        if (!elegido) { res.innerHTML = 'Tu medida supera nuestro talle más grande en este modelo. Escribinos y te asesoramos.'; return; }
        res.innerHTML = 'Tu talle en ' + g.nombre + ': <b>' + elegido.talle + '</b> (plantilla de ' + elegido.cm + ' cm)';
        var td = g.caja.querySelector('td[data-t="' + elegido.talle + '"]');
        if (td) td.classList.add('gt-on');
      };
      sel.addEventListener('change', calcular);
      inp.addEventListener('input', calcular);
    }

    // Botones al final
    var btns = document.createElement('div');
    btns.className = 'gt-btns';
    btns.innerHTML = '<a href="/borcegos">Ver borcegos</a><a href="/zapatos">Ver zapatos</a><a href="/zapatillas">Ver zapatillas</a>' +
      '<a class="gt-wa" href="https://wa.me/541178404747?text=Hola!%20Tengo%20una%20duda%20con%20el%20talle" target="_blank" rel="noopener">Consultar por WhatsApp</a>';
    c.appendChild(btns);
  }

  /* ------------------------------------------------------------------ */
  /* Nuestra historia (/nuestra-historia): el texto se carga en         */
  /* Empretienda (Editar paginas). Aca: portada con foto, linea de      */
  /* tiempo, fotos, numeros grandes, botones y datos de Gabriel para    */
  /* Google. Fotos: archivos historia-*.jpg en el repo de GitHub.       */
  /* ------------------------------------------------------------------ */
  function historia() {
    if (location.pathname.replace(/\/$/, '') !== '/nuestra-historia') return;
    var c = document.querySelector('.page__content');
    if (!c || c.classList.contains('nh')) return;
    c.classList.add('nh');
    var F = 'https://hagenbuchgabriel-byte.github.io/canamo-tienda/';
    var URL_P = 'https://www.canamo.com.ar/nuestra-historia';

    document.title = 'Gabriel Guillermo Hagenbuch, fundador de Canamo | Nuestra historia';
    var md = document.querySelector('meta[name="description"]');
    if (!md) { md = document.createElement('meta'); md.name = 'description'; document.head.appendChild(md); }
    md.content = 'La historia de Canamo y de su fundador y CEO, Gabriel Guillermo Hagenbuch: emprendedor, consultor en comercio y marketing digital y Experto Universitario (UTN).';

    var css = '.nh{max-width:900px;margin:0 auto;font-size:16px;line-height:1.7;color:#222}' +
      '.nh-hero{position:relative;border-radius:18px;overflow:hidden;min-height:420px;display:flex;align-items:flex-end;background:#111 45% 15%/cover no-repeat;margin-bottom:34px}' +
      '.nh-hero:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.05) 30%,rgba(0,0,0,.8))}' +
      '.nh-hero div{position:relative;padding:28px;color:#fff}' +
      '.nh-hero .nh-big{font-size:30px;line-height:1.2;font-weight:700;margin:0 0 8px}' +
      '.nh-hero .nh-sub{font-size:17px;opacity:.9;margin:0}' +
      '.nh h2{font-size:26px;margin:44px 0 16px;text-transform:none;letter-spacing:0}' +
      '.nh h2:after{content:"";display:block;width:56px;height:4px;background:#8a5a2b;border-radius:2px;margin-top:10px}' +
      '.nh .nh-founder{background:#f6f1ea;border-radius:16px;padding:22px 24px;font-size:17px}' +
      '.nh .nh-founder p{margin:0 0 10px}' +
      '.nh .nh-tl{position:relative;padding-left:30px;border-left:3px solid #e6dccf;margin-left:10px}' +
      '.nh .nh-item{position:relative;margin-bottom:26px}' +
      '.nh .nh-item:before{content:"";position:absolute;left:-40px;top:6px;width:17px;height:17px;border-radius:50%;background:#8a5a2b;border:3px solid #fff;box-shadow:0 0 0 2px #8a5a2b}' +
      '.nh .nh-item h3{font-size:19px;margin:0 0 6px;text-transform:none}' +
      '.nh .nh-item p{margin:0}' +
      '.nh .nh-foto{margin:14px 0 0;max-width:640px;border-radius:14px;overflow:hidden;box-shadow:0 6px 20px rgba(0,0,0,.12)}' +
      '.nh .nh-foto img{display:block;width:100%;height:380px;object-fit:cover;object-position:center 30%}' +
      '.nh .nh-foto figcaption{font-size:13px;color:#777;padding:8px 12px;background:#fff}' +
      '.nh .nh-nums{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px}' +
      '.nh .nh-nums li{background:#111;color:#fff;border-radius:16px;padding:20px 12px;text-align:center;font-size:14px;line-height:1.4}' +
      '.nh .nh-nums b{display:block;font-size:36px;line-height:1.1;color:#f3c98b;margin-bottom:6px}' +
      '.nh .nh-btns{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 10px}' +
      '.nh .nh-btns a{flex:1 1 160px;text-align:center;background:#111;color:#fff;border-radius:999px;padding:13px 16px;font-weight:600;text-decoration:none}' +
      '.nh .nh-btns a.nh-wa{background:#25d366}' +
      /* Animacion de la linea de tiempo */
      '.nh .nh-prog{position:absolute;left:-3px;top:0;width:3px;height:0;background:linear-gradient(#c08a52,#8a5a2b);border-radius:3px;box-shadow:0 0 10px rgba(192,138,82,.6)}' +
      '.nh .nh-anim .nh-item{opacity:0;transform:translateY(26px);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.2,1)}' +
      '.nh .nh-anim .nh-item:before{transform:scale(0);transition:transform .45s cubic-bezier(.3,1.6,.5,1) .15s}' +
      '.nh .nh-anim .nh-item.nh-in{opacity:1;transform:none}' +
      '.nh .nh-anim .nh-item.nh-in:before{transform:scale(1)}' +
      '.nh .nh-anim .nh-foto{clip-path:inset(0 0 100% 0);transition:clip-path 1s cubic-bezier(.6,0,.2,1) .25s}' +
      '.nh .nh-anim .nh-in .nh-foto{clip-path:inset(0 0 0 0)}' +
      '.nh .nh-nums li{transition:transform .25s ease}.nh .nh-nums li:hover{transform:translateY(-4px)}' +
      '@media(max-width:600px){.nh-hero{min-height:380px}.nh-hero .nh-big{font-size:24px}.nh .nh-foto img{height:300px}}';
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var foto = function (archivo, texto) {
      var f = document.createElement('figure');
      f.className = 'nh-foto';
      f.innerHTML = '<img loading="lazy" src="' + F + archivo + '" alt="' + texto + '"><figcaption>' + texto + '</figcaption>';
      f.querySelector('img').onerror = function () { f.remove(); };
      return f;
    };

    // Portada: los dos primeros parrafos sobre la foto de Gabriel
    var p1 = c.querySelector('p'), p2 = p1 && p1.nextElementSibling;
    if (p1) {
      var hero = document.createElement('div');
      hero.className = 'nh-hero';
      hero.style.backgroundImage = 'url(' + F + 'historia-gabriel.jpg)';
      hero.setAttribute('role', 'img');
      hero.setAttribute('aria-label', 'Gabriel Guillermo Hagenbuch, fundador y CEO de Canamo');
      hero.innerHTML = '<div><p class="nh-big">' + p1.innerHTML + '</p>' + (p2 && p2.tagName === 'P' ? '<p class="nh-sub">' + p2.innerHTML + '</p>' : '') + '</div>';
      c.insertBefore(hero, p1);
      p1.remove();
      if (p2 && p2.tagName === 'P') p2.remove();
    }

    // Secciones por h2
    c.querySelectorAll('h2').forEach(function (h2) {
      var t = h2.textContent;
      var sig = [], n = h2.nextElementSibling;
      while (n && n.tagName !== 'H2') { sig.push(n); n = n.nextElementSibling; }
      if (/fundador/i.test(t)) {
        var box = document.createElement('div');
        box.className = 'nh-founder';
        h2.insertAdjacentElement('afterend', box);
        sig.forEach(function (e) { box.appendChild(e); });
      } else if (sig.some(function (e) { return e.tagName === 'H3'; })) {
        var tl = document.createElement('div');
        tl.className = 'nh-tl';
        h2.insertAdjacentElement('afterend', tl);
        var item = null;
        sig.forEach(function (e) {
          if (e.tagName === 'H3') { item = document.createElement('div'); item.className = 'nh-item'; tl.appendChild(item); }
          (item || tl).appendChild(e);
          if (e.tagName === 'P' && item) {
            var h = item.querySelector('h3').textContent;
            if (/desde abajo/i.test(h)) item.appendChild(foto('historia-gabriel-isa.jpg', 'Gabriel con uno de nuestros proveedores'));
            if (/oficio/i.test(h)) item.appendChild(foto('historia-borcegos.jpg', 'Nuestros borcegos en plena producción'));
            if (/^hoy/i.test(h)) item.appendChild(foto('historia-taller.jpg', 'Gabriel en el taller'));
          }
        });
      } else {
        sig.forEach(function (e) {
          if (e.tagName !== 'UL') return;
          e.className = 'nh-nums';
          e.querySelectorAll('li').forEach(function (li) {
            var partes = li.textContent.split(' — ');
            if (partes.length === 2) li.innerHTML = '<b>' + partes[0] + '</b>' + partes[1];
          });
        });
      }
    });

    // Animacion: la linea se dibuja al bajar, los hitos aparecen y los numeros cuentan
    if (!sinMovimiento()) {
      c.querySelectorAll('.nh-tl').forEach(function (tl) {
        tl.classList.add('nh-anim');
        var prog = document.createElement('span');
        prog.className = 'nh-prog';
        tl.insertBefore(prog, tl.firstChild);
        tl.querySelectorAll('.nh-item').forEach(function (it) {
          alVer(it, function () { it.classList.add('nh-in'); }, '0px 0px -18% 0px');
        });
        var pend = false;
        var mover = function () {
          pend = false;
          var r = tl.getBoundingClientRect();
          var h = Math.max(0, Math.min(r.height, innerHeight * 0.7 - r.top));
          prog.style.height = h + 'px';
        };
        addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(mover); } }, { passive: true });
        mover();
      });
    }
    c.querySelectorAll('.nh-nums').forEach(function (ul) {
      alVer(ul, function () { ul.querySelectorAll('b').forEach(contar); });
    });

    var btns = document.createElement('div');
    btns.className = 'nh-btns';
    btns.innerHTML = '<a href="/borcegos">Ver borcegos</a><a href="/zapatos">Ver zapatos</a><a href="/fabrica-de-calzado-en-mataderos">Nuestra fábrica</a><a href="/canamo-en-datos">Canamo en datos</a>' +
      '<a class="nh-wa" href="https://wa.me/541178404747?text=Hola!%20Quiero%20visitar%20el%20local" target="_blank" rel="noopener">Escribinos por WhatsApp</a>';
    c.appendChild(btns);

    // Datos de Gabriel para Google (para que aparezca al buscarlo)
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: URL_P,
      name: 'Nuestra historia - Canamo',
      mainEntity: {
        '@type': 'Person',
        '@id': URL_P + '#gabriel',
        name: 'Gabriel Guillermo Hagenbuch',
        alternateName: 'Gabriel Hagenbuch',
        jobTitle: 'Fundador y CEO de Canamo',
        description: 'Emprendedor y consultor en comercio digital y marketing digital. Fundador y CEO de Canamo, fábrica de calzado en Mataderos, Buenos Aires.',
        image: F + 'historia-gabriel.jpg',
        worksFor: { '@type': 'Organization', '@id': 'https://www.canamo.com.ar/#empresa', name: 'Canamo', url: 'https://www.canamo.com.ar/' },
        hasCredential: { '@type': 'EducationalOccupationalCredential', name: 'Experto Universitario en Negocios Digitales y Marketing Digital', recognizedBy: { '@type': 'CollegeOrUniversity', name: 'Universidad Tecnológica Nacional (UTN)' } },
        alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universidad Tecnológica Nacional (UTN)' },
        knowsAbout: ['Marketing digital', 'Comercio electrónico', 'Negocios digitales', 'Fabricación de calzado', 'Tenis de mesa'],
        homeLocation: { '@type': 'Place', name: 'Buenos Aires, Argentina' }
      }
    });
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ */
  /* Notas del blog (/blog/...): el texto se carga en Empretienda        */
  /* (Crear blog). Aca: diseno, tarjetas de productos con precio al dia, */
  /* fotos de modelos, botones y datos de la nota para Google.           */
  /* Para una nota nueva: agregar su direccion en NOTAS.                 */
  /* ------------------------------------------------------------------ */
  // Link desde el producto a su nota del blog (al final de la descripcion)
  function guiaBlog(desc) {
    var p = location.pathname, N = [
      // 12/12: desde la ficha del zueco, la nota de compra (cómo calza, materiales, cambios); la de zuecos en general queda enlazada desde ahí
      [/zueco/, 'zueco-coco-de-hombre-todo-lo-que-tenes-que-saber-antes-de-comprarlo', 'Zueco Coco de hombre: todo lo que tenés que saber antes de comprarlo'],
      [/pancha|nautico-kansas/, 'panchas-de-hombre-para-el-verano-cual-elegir-talles-y-como-combinarlas', 'Panchas de hombre para el verano: cuál elegir, talles y cómo combinarlas'],
      [/borcego-negro-moto/, 'borcegos-para-moto-como-elegir-uno-para-pasar-los-cambios', 'Borcegos para moto: cómo elegir uno para pasar los cambios'],
      [/milan/, 'borcegos-con-cierre-de-hombre-para-que-sirve-el-cierre-cual-elegir-y-que-talle-pedir', 'Borcegos con cierre de hombre: para qué sirve el cierre y qué talle pedir'],
      [/tison-negro/, 'borcegos-negros-de-hombre-tison-o-milan-cual-elegir-y-como-usarlos', 'Borcegos negros de hombre: Tison o Milan, cuál elegir'],
      [/tison-(roble|tostado|camel)/, 'borcegos-marrones-y-camel-para-hombre-roble-tostado-o-camel-cual-elegir', 'Borcegos marrones y camel: Roble, Tostado o Camel, cuál elegir']
    ];
    var caja = function (n) { if (desc && desc.querySelector('a[href*="' + n[1] + '"]')) return ''; // ya esta en el texto del panel
      return '<p style="margin-top:14px;padding:10px 14px;background:#f6f1ea;border-radius:10px">📖 Leé nuestra guía: <a href="/blog/' + n[1] + '" style="font-weight:600;text-decoration:underline">' + n[2] + '</a></p>'; };
    var html = '';
    for (var i = 0; i < N.length; i++) {
      if (N[i][0].test(p)) { html = caja(N[i]); break; }
    }
    // Calzado de verano: segunda guia (nota 16)
    if (/zueco|pancha|londres|dc-negra/.test(p)) html += caja([0, 'calzado-de-hombre-para-el-verano-que-usar-cuando-hace-calor', 'Calzado de hombre para el verano: qué usar cuando hace calor']);
    // Borcegos en verano (nota 18, 15/12): segunda guia en las fichas de borcegos
    if (/^\/borcegos\//.test(p)) html += caja([0, 'borcegos-en-verano-se-pueden-usar-como-y-con-que-combinarlos', 'Borcegos en verano: ¿se pueden usar? Cómo y con qué combinarlos']);
    return html;
  }

  function notasBlog() {
    var I = 'https://d22fxaf9t8d39k.cloudfront.net/';
    var BORCEGOS = ['/borcegos/borcego-tison-negro', '/borcegos/borcego-tison-roble', '/borcegos/borcego-tison-tostado',
      '/borcegos/borcego-tison-camel-edicion-limitada', '/borcegos/borcego-negro-milan-con-cierre', '/borcegos/borcego-negro-moto-para-moto-con-puntera-reforzada'];
    var GH = 'https://hagenbuchgabriel-byte.github.io/canamo-tienda/';
    return {
      'borcegos-en-verano-se-pueden-usar-como-y-con-que-combinarlos': {
        fecha: '2026-12-15',
        productos: { tras: /nuestros borcegos para el verano/i, lista: BORCEGOS },
        fotos: [
          { tras: /con qué combinar borcegos en verano/i, imgs: [[GH + 'borcegos-en-verano-con-bermuda-y-medias-blancas.jpg', 'Borcegos en verano: borcego negro con bermuda y medias blancas'],
            [GH + 'borcegos-en-verano-camel-con-jean-arremangado.jpg', 'Borcego camel de hombre con jean arremangado'],
            [GH + 'borcegos-en-verano-negro-con-chino-beige-y-remera.jpg', 'Borcego negro con chino beige y remera']] },
          { tras: /qué color de borcego elegir/i, imgs: [[GH + 'borcego-camel-de-hombre-el-color-mas-veraniego.jpg', 'Borcego Tison Camel: el color más veraniego'],
            [GH + 'borcego-roble-de-hombre-en-dia-de-lluvia.jpg', 'Borcego Tison Roble en un día de lluvia'],
            [GH + 'borcegos-en-verano-total-black-con-remera-blanca.jpg', 'Borcego negro con pantalón negro y remera blanca']] }
        ],
        botones: [['/borcegos/borcego-tison-negro', 'Tison Negro'], ['/borcegos/borcego-tison-camel-edicion-limitada', 'Tison Camel'], ['/borcegos', 'Ver todos los borcegos'], ['/guia-de-talles', 'Guía de talles']],
        seo: ['Borcegos en verano: ¿se pueden usar? Cómo y con qué combinarlos | Canamo',
          'Sí, los borcegos se usan en verano: con bermuda y medias blancas, jean arremangado o chino. Cuándo conviene, qué color elegir (camel, negro, roble) y cómo cuidarlos del calor.'],
        titulo: 'Borcegos en verano: cómo y con qué usarlos'
      },
      'zueco-coco-de-hombre-todo-lo-que-tenes-que-saber-antes-de-comprarlo': {
        fecha: '2026-12-12',
        productos: { tras: /cómo comprarlo/i, lista: ['/zapatillas/zueco-coco-color-suela', '/zapatillas/zueco-coco-negro'] },
        fotos: [
          { tras: /de cerca/i, imgs: [[I + '61c710b924ff91cef5fb95bea9cc2c9fe3459e9ff3d6c3214622bc8b6c9ec39c10140.jpg', 'Zueco Coco de hombre color suela'],
            [I + 'dbf395c587f32d092578f5607e3809b83a6aec82991b37bc50aee6df0cc02f3a10140.jpg', 'Zueco Coco de costado: base de goma EVA'],
            [I + '0e7ec6ba8dc472d4f204493d9fdc024490a49b5fc0e01f8082cf384fd3845a3610140.jpg', 'Zueco Coco visto de arriba: plantilla anatómica']] },
          { tras: /suela o negro/i, imgs: [[I + '90abd8a72fd29cc363328f921525ce60971be6d744b39ec84ce4de258380ad0610140.jpg', 'Zueco Coco color suela con jean'],
            [I + '7ec8b0351e2a71442ab2c2f6d3af22125275e4c31eb630ca6ee1ddaf1306744710140.jpg', 'Zueco Coco negro de hombre'],
            [I + '949b76e03df10d7b8cf8288f67d5bdfae2b779966b53dc6acf92207eb5fb591a10140.jpg', 'Zueco Coco negro con jean en la calle']] },
          { tras: /con qué usarlo/i, imgs: [[I + 'bb2dc69210585030d4e45bcbd084362a3365553b965fd0da044b521f7d22bf8f10140.jpg', 'Zueco Coco suela con lino y pantalón blanco'],
            [I + '9edbccae2b0957dc7a9128c46a5ec6b81af8e5c3bff89ac2df4830b0d270115b10140.jpg', 'Zueco Coco con jogger y camisa'],
            [I + '2047814973b5a9576e4e776c152da0d9beb359eabb7312d9576de0be5051331c10140.jpg', 'Zueco Coco negro con short']] }
        ],
        botones: [['/zapatillas/zueco-coco-color-suela', 'Zueco Coco Suela'], ['/zapatillas/zueco-coco-negro', 'Zueco Coco Negro'], ['/guia-de-talles', 'Guía de talles']],
        seo: ['Zueco Coco de hombre: cómo calza, materiales y qué talle pedir | Canamo',
          'El zueco mule de hombre de Canamo, en color suela y negro: horma normal (pedí tu talle), microfibra sintética y base de goma EVA. Talles 39 al 45 con medidas en cm, envíos y cambios en 10 días.'],
        titulo: 'Zueco Coco de hombre: lo que tenés que saber antes de comprarlo'
      },
      'calzado-de-hombre-para-el-verano-que-usar-cuando-hace-calor': {
        fecha: '2026-12-10',
        productos: { tras: /nuestro calzado de verano/i, lista: ['/zapatillas/zueco-coco-color-suela', '/zapatillas/zueco-coco-negro',
          '/zapatillas/pancha-canamo-lona-tostado', '/zapatillas/pancha-canamo-lona-negra',
          '/zapatillas/zapatillas-londres-blancas', '/zapatillas/dc-negra-cosida-zapatilla-urbana-base-negra'] },
        fotos: [
          { tras: /zuecos de hombre \(mules\)/i, imgs: [[I + 'bb2dc69210585030d4e45bcbd084362a3365553b965fd0da044b521f7d22bf8f10140.jpg', 'Zueco Coco color suela con camisa de lino y pantalón blanco'],
            [I + '90abd8a72fd29cc363328f921525ce60971be6d744b39ec84ce4de258380ad0610140.jpg', 'Zueco de hombre color suela con jean, caminando por la ciudad'],
            [I + '61c710b924ff91cef5fb95bea9cc2c9fe3459e9ff3d6c3214622bc8b6c9ec39c10140.jpg', 'Zueco Coco color suela de hombre, sin talón y con base de goma EVA']] },
          { tras: /panchas de lona: livianas/i, imgs: [[I + '3d00d99ecdf00fd6e01c95a2c51dc18cad405c47eda6c332f3ab610d05d0b4ea10140.jpg', 'Pancha de lona tostado de hombre con jogger'],
            [I + 'ba72b1fda57d31c664cbe0b4933c8ba4d374788f7cc7f6d0754faca5bd12ef4810140.jpg', 'Pancha de hombre con chino beige y sweater'],
            [I + '63dad3a3f2a5c2efed47630cd8ac22a7cfff3a4b363c5d673a97a21394c7a02b10140.jpg', 'Pancha Canamo de lona color tostado']] },
          { tras: /zapatillas urbanas: para caminar/i, imgs: [[I + '6c8273f4f4e12bddc0c6d08b7f61e768590eb45ba3ba734e963ff7887a206d4d10140.png', 'Zapatilla DC Negra de hombre con bermuda beige'],
            [I + 'd038310355a990cadc296bd7306b884ec48eba1a5904bc429d89f45a4d2bc7f410140.png', 'Zapatilla Londres blanca de hombre con pantalón negro'],
            [I + '622e8237181d582df15e27a9c2313137ced34a7ba4f9f893d59fbccd3705094c10140.png', 'Zapatilla DC Negra cosida con jean oscuro']] }
        ],
        botones: [['/zapatillas/zueco-coco-color-suela', 'Zueco Coco Suela'], ['/zapatillas', 'Ver zuecos, panchas y zapatillas'], ['/guia-de-talles', 'Guía de talles']],
        seo: ['Calzado de hombre para el verano: qué usar cuando hace calor | Canamo',
          'Qué calzado de hombre usar en verano: zuecos (mules), panchas de lona y zapatillas urbanas livianas. Cuál elegir según el plan, cómo cuidarlo y talles del 39 al 45. Hecho en Mataderos.'],
        titulo: 'Calzado de hombre para el verano: qué usar'
      },
      'cuero-sintetico-o-cuero-en-borcegos-ventajas-desventajas-y-cual-conviene': {
        fecha: '2026-12-09',
        productos: { tras: /nuestros borcegos de cuero sintético/i, lista: BORCEGOS },
        fotos: [
          { tras: /ventajas del cuero sintético/i, imgs: [[I + 'f38a9fd2e2d99fbe0dd654c0443ba1c04148f1cf5adb97ddd492017d391b6d9210140.png', 'Borcego Tison Negro de cuero sintético'],
            [I + 'db07edb1f2946f9289c2b7a8eeb240c7debb6a9e442449ea6b1dd4a6b169c6a010140.jpg', 'Borcego Tison Roble de cuero sintético'],
            [I + '65e6db848984bc1499212fd50bcb27bc249ccc9909b7ce4d965df1e54e56b21610140.jpg', 'Borcego Tison Camel de cuero sintético']] },
          { tras: /cómo hacer que te duren/i, imgs: [[I + 'c9239521d47d1b6818fedbab70889a8c73859b85911347affc0364531296e90b10140.jpg', 'Borcegos de cuero sintético con jean'],
            [I + '3ec355ea81c9de5a305786e54e3bfee7b0b225d76075d84b85bdfe48e6df7a7110140.jpg', 'Borcegos de cuero sintético con bermuda'],
            [I + '3eaa56d4efc50280aff3939353cebaa0fd5bd0e3cc90371899a16556e77a216010140.jpg', 'Borcegos de cuero sintético en un look urbano']] }
        ],
        botones: [['/borcegos', 'Ver todos los borcegos'], ['/guia-de-talles', 'Guía de talles']],
        seo: ['Cuero sintético o cuero: ventajas y desventajas en borcegos | Canamo',
          'Cuero sintético vs. cuero vacuno: precio, peso, limpieza, si se banca la lluvia y cómo hacer que dure. Con qué material hacemos cada producto en nuestra fábrica de Mataderos.'],
        titulo: 'Cuero sintético o cuero: ventajas y desventajas'
      },
      'mules-de-hombre-que-son-y-como-usarlas-este-verano': {
        fecha: '2026-12-09',
        productos: { tras: /nuestras mules/i, lista: ['/zapatillas/zueco-coco-color-suela', '/zapatillas/zueco-coco-negro', '/zapatillas/pancha-canamo-lona-tostado'] },
        fotos: [
          { tras: /sandalia o pantufla/i, imgs: [[GH + 'mules-de-hombre-zueco-coco-suela-vista-de-arriba.jpg', 'Mules de hombre: Zueco Coco color suela visto de arriba'],
            [GH + 'mules-de-hombre-sin-talon-base-de-goma-eva.jpg', 'Mule de hombre sin talón con base de goma EVA'],
            [GH + 'mules-de-hombre-hechas-en-la-fabrica-de-mataderos.jpg', 'Mules de hombre hechas en la fábrica Canamo de Mataderos']] },
          { tras: /cómo usar mules/i, imgs: [[GH + 'mules-de-hombre-look-lino-pantalon-blanco.jpg', 'Look de lino: camisa clara, pantalón blanco y mules de hombre color suela'],
            [GH + 'mules-de-hombre-con-jean-y-camisa.jpg', 'Mules de hombre con jean y camisa'],
            [GH + 'mules-de-hombre-look-urbano-camisa-negra.jpg', 'Look urbano: camisa negra, jogger y mules de hombre']] },
          { tras: /color suela o negro/i, imgs: [[GH + 'mules-de-hombre-caminando-por-la-ciudad.jpg', 'Mules de hombre color suela con jean, caminando por la ciudad'],
            [GH + 'mules-de-hombre-color-negro-con-bermuda.jpg', 'Zueco Coco negro de hombre con bermuda']] }
        ],
        botones: [['/zapatillas/zueco-coco-color-suela', 'Zueco Coco Suela'], ['/zapatillas/zueco-coco-negro', 'Zueco Coco Negro'], ['/guia-de-talles', 'Guía de talles']],
        seo: ['Mules de hombre: qué son y cómo usarlas este verano | Canamo',
          'Mules de hombre (zuecos sin talón): qué son, en qué se diferencian de la sandalia, 5 looks de verano y qué talle pedir. Zueco Coco suela y negro, base EVA, hecho a mano en Mataderos.'],
        titulo: 'Mules de hombre: qué son y cómo usarlas'
      },
      'que-zapatos-usar-en-las-fiestas-de-fin-de-ano-guia-para-hombre': {
        fecha: '2026-12-09',
        productos: { tras: /nuestros zapatos para las fiestas/i, lista: ['/zapatos/zapato-nazare-negro', '/zapatos/zapato-nazare-negro-base-negra-acordonado',
          '/zapatos/zapato-nazare-marron-chocolate', '/zapatos/zapato-holbox-marron',
          '/zapatos/zapatos-botita-tolhuin-acordonado-negro', '/zapatos/zapatos-botita-tolhuin-acordonado-marron',
          '/accesorios/cinturon-negro-cuero-vacuno', '/accesorios/cinturon-marron-cuero-vacuno-chocolate-p4'] },
        fotos: [
          { tras: /según la fiesta/i, imgs: [['https://hagenbuchgabriel-byte.github.io/canamo-tienda/zapatos-de-hombre-para-ano-nuevo-camisa-blanca-nazare-negro.jpg', 'Look de Año Nuevo de hombre: camisa blanca, pantalón negro y Zapato Nazare negro'],
            ['https://hagenbuchgabriel-byte.github.io/canamo-tienda/zapatos-para-navidad-hombre-nazare-negro-cena-familiar.jpg', 'Look para la cena de Navidad: sweater negro y Zapato Nazare negro'],
            ['https://hagenbuchgabriel-byte.github.io/canamo-tienda/look-de-fiesta-de-noche-hombre-nazare-negro.jpg', 'Look de fiesta de noche de hombre, total black con Zapato Nazare negro']] },
          { tras: /cómo combinar zapatos y cinturón/i, imgs: [['https://hagenbuchgabriel-byte.github.io/canamo-tienda/cinturon-negro-y-zapato-nazare-negro-hombre-navidad.jpg', 'Cinturón negro con Zapato Nazare negro: mismo color de cuero'],
            ['https://hagenbuchgabriel-byte.github.io/canamo-tienda/zapato-nazare-negro-con-pantalon-de-vestir.jpg', 'Zapato Nazare negro con pantalón de vestir'],
            [I + '88d7486c9f7f1611269e8ada5054415e39882ac384b1d50bfb2fcb1d8c6f64f610140.jpg', 'Zapato Nazare marrón chocolate con cinturón marrón']] },
          { tras: /zapato o botita/i, imgs: [[I + '31925740c115215e5555b0d1d5e6d3497b19759e48b67e334aeccbd3a70b4a8210140.jpg', 'Zapato Nazare negro con cordones'],
            [I + 'b7bc03fc9406fe14492d60e537c4a71bde1d574be6ca5905d18ad070ea862bd710140.jpg', 'Botita Tolhuin acordonada negra'],
            [I + '9d8db12c07edb8b467f540f748461ae143ca80210c7efb0bd72e95a39fae085710140.jpg', 'Zapato Holbox marrón']] }
        ],
        botones: [['/zapatos', 'Ver todos los zapatos'], ['/guia-de-talles', 'Guía de talles']],
        seo: ['Qué zapatos usar en las fiestas de fin de año (hombre) | Canamo',
          'Zapatos de hombre para Navidad, Año Nuevo y casamientos: qué color usar con cada traje, cómo combinar zapato y cinturón y qué talle pedir. Hechos en Mataderos.'],
        titulo: 'Qué zapatos usar en las fiestas de fin de año'
      },
      'borcegos-talle-46-para-hombre-modelos-medidas-en-cm-y-como-elegir': {
        fecha: '2026-12-08',
        productos: { tras: /qué borcegos hay en talle 46/i, lista: BORCEGOS },
        botones: [['/borcegos', 'Ver todos los borcegos'], ['/guia-de-talles', 'Guía de talles']],
        seo: ['Borcegos talle 46 para hombre: modelos y medidas en cm | Canamo',
          'Borcegos talle 46 de hombre: todos los modelos Canamo llegan al 46 (Tison, Milan con cierre y MOTO). Plantilla de 31 cm, cómo saber si sos 46, cuero sintético, hechos en Mataderos.'],
        titulo: 'Borcegos talle 46 para hombre: modelos y medidas'
      },
      'borcegos-con-cierre-de-hombre-para-que-sirve-el-cierre-cual-elegir-y-que-talle-pedir': {
        fecha: '2026-12-07',
        productos: { tras: /nuestro borcego con cierre/i, lista: ['/borcegos/borcego-negro-milan-con-cierre', '/borcegos/borcego-tison-negro', '/borcegos/borcego-negro-moto-para-moto-con-puntera-reforzada'] },
        fotos: [
          { tras: /para qué sirve el cierre/i, imgs: [[I + 'b81c6ce20d320f0b31496f1bd5236e45896f684e1d11f9878767488348bd468210140.jpg', 'Borcego Milan negro con cierre lateral'],
            [I + '0744c127ff1710e91daf669c9e7a9216e2920548e69c7d87bcd1293962c07a1210140.jpg', 'Cierre al costado del Borcego Milan'],
            [I + 'c5b273eb5fd75e7751deb52b9fea6bb2c5c7b5bceb7843b9915885f83026173610140.jpg', 'Milan con cordones y base tractor']] },
          { tras: /cómo combinarlo/i, imgs: [[I + 'a67e030902393dd6ffe6518c2980f40c2be8450b8ee900f80196c49eb3b8c0ac10140.jpg', 'Milan en la calle'],
            [I + '7e695e26b1efffab5f339230b93ac2c1488cb3962cb19cd254ac658833f8e29410140.jpg', 'Con jean y sweater'],
            [I + 'e552c7b4fc196583dc2ca5ebf0763aeab0fb4ca6f138315ad9359679847eac7c10140.jpg', 'Total black con campera de cuero']] }
        ],
        botones: [['/borcegos/borcego-negro-milan-con-cierre', 'Ver el Borcego Milan'], ['/guia-de-talles', 'Guía de talles']],
        seo: ['Borcegos con cierre de hombre: cuál elegir y qué talle pedir | Canamo',
          'Borcegos con cierre para hombre: para qué sirve el cierre, cierre o cordones, cómo elegir el talle y cuidarlo. Borcego Milan con cierre, cuero sintético, hecho a mano en Mataderos.'],
        titulo: 'Borcegos con cierre de hombre: para qué sirve el cierre'
      },
      'regalos-de-navidad-para-hombre-que-calzado-regalar-y-como-acertar-el-talle': {
        fecha: '2026-12-07',
        productos: { tras: /más elegidos/i, lista: ['/borcegos/borcego-tison-negro', '/borcegos/borcego-negro-moto-para-moto-con-puntera-reforzada', '/borcegos/borcego-negro-milan-con-cierre',
          '/borcegos/borcego-tison-roble', '/zapatillas/zueco-coco-color-suela', '/zapatillas/zueco-coco-negro', '/zapatillas/pancha-canamo-lona-tostado', '/accesorios/cinturon-negro-cuero-vacuno', '/accesorios/cinturon-marron-cuero-vacuno-chocolate-p4'] },
        fotos: [
          { tras: /cómo es él/i, imgs: [[I + 'e01bf734ad2b225507180c69339e09ed4165394531b6ae57d87bf0fc76787b7710140.jpg', 'Borcego MOTO, para el que anda en moto'],
            [I + 'f38a9fd2e2d99fbe0dd654c0443ba1c04148f1cf5adb97ddd492017d391b6d9210140.png', 'Borcego Tison Negro, el clásico'],
            [I + 'bb2dc69210585030d4e45bcbd084362a3365553b965fd0da044b521f7d22bf8f10140.jpg', 'Zueco Coco, para el verano']] }
        ],
        botones: [['/borcegos', 'Ver borcegos'], ['/guia-de-talles', 'Guía de talles']],
        seo: ['Regalos de Navidad para hombre: borcegos, zuecos y más hechos a mano | Canamo',
          (pasoNavidad() ? 'Ideas de regalo para hombre: Borcego MOTO, Tison, Milan, zuecos, panchas y cinturones. Envíos a todo el país, retiro en Mataderos y cambio de talle en 10 días.'
            : 'Ideas de regalo de Navidad para hombre: Borcego MOTO, Tison, Milan, zuecos, panchas y cinturones. Comprá hasta el 17/12, tarjeta o envoltorio navideño y cambio de talle en 10 días.')],
        titulo: 'Regalos de Navidad para hombre: qué calzado regalar'
      },
      'zuecos-de-hombre-como-elegirlos-que-talle-pedir-y-como-combinarlos': {
        fecha: '2026-12-06',
        productos: { tras: /nuestro zueco/i, lista: ['/zapatillas/zueco-coco-color-suela', '/zapatillas/zueco-coco-negro', '/zapatillas/pancha-canamo-lona-tostado', '/zapatillas/pancha-canamo-lona-negra'] },
        fotos: [
          { tras: /qué es un zueco/i, imgs: [[I + '0e7ec6ba8dc472d4f204493d9fdc024490a49b5fc0e01f8082cf384fd3845a3610140.jpg', 'Zueco Coco de hombre, vista de arriba'],
            [I + 'dbf395c587f32d092578f5607e3809b83a6aec82991b37bc50aee6df0cc02f3a10140.jpg', 'Zueco mule con base de goma EVA'],
            [I + '61c710b924ff91cef5fb95bea9cc2c9fe3459e9ff3d6c3214622bc8b6c9ec39c10140.jpg', 'Zueco Coco color suela']] },
          { tras: /cómo combinar/i, imgs: [[I + 'bb2dc69210585030d4e45bcbd084362a3365553b965fd0da044b521f7d22bf8f10140.jpg', 'Zuecos con lino y pantalón blanco'],
            [I + '8cae2f61d2247ad6f689046462b31393a0d4eadeda24317a8a79556c2ede904b10140.jpg', 'Zuecos con jean']] }
        ],
        botones: [['/zapatillas/zueco-coco-color-suela', 'Zueco Coco Suela'], ['/zapatillas/zueco-coco-negro', 'Zueco Coco Negro'], ['/guia-de-talles', 'Guía de talles']],
        seo: ['Zuecos de hombre: cómo elegirlos, qué talle pedir y cómo combinarlos | Canamo',
          'Zueco Coco de hombre en color suela y negro, hecho a mano en Mataderos: microfibra sintética, base de goma EVA y talles 39 al 45 (horma normal: pedí tu talle habitual). Cómo combinarlo.'],
        titulo: 'Zuecos de hombre: cómo elegirlos y combinarlos'
      },
      'panchas-de-hombre-para-el-verano-cual-elegir-talles-y-como-combinarlas': {
        fecha: '2026-12-05',
        productos: { tras: /nuestras panchas/i, lista: ['/zapatillas/pancha-canamo-lona-tostado', '/zapatillas/pancha-canamo-lona-negra', '/zapatillas/pancha-azul-jean',
          '/zapatillas/nautico-kansas-tostado', '/zapatillas/nautico-kansas-negro-gris-lona'] },
        fotos: [
          { tras: /cuál elegir/i, imgs: [[I + '63dad3a3f2a5c2efed47630cd8ac22a7cfff3a4b363c5d673a97a21394c7a02b10140.jpg', 'Pancha de lona tostado'],
            [I + '47c6eb7b13f4402ed8830686f96156913447c2708291bbcfa1a1bec855362ded10140.jpg', 'Pancha de lona negra'],
            [I + '0262e791cb5112bcf1e2292e91f096c3ab45cb65d6fa2302d8e2ba279bd3d24710140.png', 'Pancha azul jean']] },
          { tras: /cómo combinar/i, imgs: [[I + 'ba72b1fda57d31c664cbe0b4933c8ba4d374788f7cc7f6d0754faca5bd12ef4810140.jpg', 'Pancha tostado con chino'],
            [I + 'ba074ccd1e06a82351d790554b70cb00bc443575a308568932a629f6813df31c10140.jpg', 'Pancha negra con chino'],
            [I + '7bac244098a0e545d6053520095faecb609133adbaf8bc0c3c8a599e691d1b7310140.png', 'Pancha jean con bermuda']] }
        ],
        botones: [['/zapatillas', 'Ver panchas y zapatillas'], ['/guia-de-talles', 'Guía de talles']],
        titulo: 'Panchas de hombre para el verano: cuál elegir'
      },
      'borcegos-para-moto-como-elegir-uno-para-pasar-los-cambios': {
        fecha: '2026-11-29',
        productos: { tras: /nuestro borcego para moto/i, lista: ['/borcegos/borcego-negro-moto-para-moto-con-puntera-reforzada', '/borcegos/borcego-tison-negro', '/borcegos/borcego-negro-milan-con-cierre'] },
        fotos: [
          { tras: /qué tiene que tener/i, imgs: [[I + 'cbf1ca56160b9ab184f540ceb9b4817763833fbc384160b9d14d09abbd612ac210140.jpg', 'Puntera reforzada para los cambios'],
            [I + 'c1294ae31ae577bf20b30a5b103a131b7ebb2985a870e84c274661d32c81518410140.jpg', 'Protecciones en los tobillos'],
            [I + '593fcdf015c333bcff9f1f63de55d4b5c44ef909ea798271f8bdaa3b76fdf0ce10140.jpg', 'Borcego MOTO negro']] },
          { tras: /cómo combinarlo/i, imgs: [[I + 'e01bf734ad2b225507180c69339e09ed4165394531b6ae57d87bf0fc76787b7710140.jpg', 'Con jean y campera de cuero'],
            [I + '4c5b1a54c88fccb23d5da34bf77a328820fd48d761052f3e626acb42cf56c35010140.jpg', 'En la ruta'],
            [I + '8383136ba018be99bd547d72f215a6029696fb59b0eaf62b73c4030c84d8c4a410140.jpg', 'Total black en la ciudad']] }
        ],
        botones: [['/borcegos/borcego-negro-moto-para-moto-con-puntera-reforzada', 'Ver el Borcego MOTO'], ['/guia-de-talles', 'Guía de talles']],
        titulo: 'Borcegos para moto: cómo elegir uno'
      },
      'borcegos-de-hombre-como-elegir-el-tuyo-modelos-colores-y-talles': {
        fecha: '2026-11-24',
        productos: { tras: /nuestros borcegos/i, lista: BORCEGOS },
        fotos: [
          { tras: /qué color/i, imgs: [[I + 'f38a9fd2e2d99fbe0dd654c0443ba1c04148f1cf5adb97ddd492017d391b6d9210140.png', 'Tison Negro: total black'],
            [I + 'db07edb1f2946f9289c2b7a8eeb240c7debb6a9e442449ea6b1dd4a6b169c6a010140.jpg', 'Tison Roble'],
            [I + '2335cbfebb0a3137bed493a1f7c2f7af12dbb2b0720410e20f5e0a2cd727b58a10140.jpg', 'Tison Camel']] },
          { tras: /cómo combinarlos/i, imgs: [[I + 'c9239521d47d1b6818fedbab70889a8c73859b85911347affc0364531296e90b10140.jpg', 'Con jean'],
            [I + '3ec355ea81c9de5a305786e54e3bfee7b0b225d76075d84b85bdfe48e6df7a7110140.jpg', 'Con bermuda'],
            [I + '3eaa56d4efc50280aff3939353cebaa0fd5bd0e3cc90371899a16556e77a216010140.jpg', 'Look urbano']] }
        ],
        botones: [['/borcegos', 'Ver todos los borcegos'], ['/guia-de-talles', 'Guía de talles']],
        // 12/12: pos. 6-7 para "borcegos hombre" con 0 clics -> título con lo que se busca al comprar (modelos, colores, talle, fotos)
        seo: ['Borcegos de hombre: modelos, colores y qué talle pedir (con fotos)',
          'Negros, marrones o camel; clásicos, con cierre o para moto: cómo elegir tu borcego de hombre y qué talle pedir en cm. Hechos en nuestra fábrica de Mataderos. Envíos a todo el país y cambios en 10 días.'],
        titulo: 'Borcegos de hombre: cómo elegir el tuyo'
      },
      'borcegos-negros-de-hombre-tison-o-milan-cual-elegir-y-como-usarlos': {
        fecha: '2026-11-24',
        productos: { tras: /nuestros borcegos negros/i, lista: ['/borcegos/borcego-tison-negro', '/borcegos/borcego-negro-milan-con-cierre'] },
        fotos: [
          { tras: /tison o milan/i, imgs: [[I + 'f38a9fd2e2d99fbe0dd654c0443ba1c04148f1cf5adb97ddd492017d391b6d9210140.png', 'Tison Negro'],
            [I + '0744c127ff1710e91daf669c9e7a9216e2920548e69c7d87bcd1293962c07a1210140.jpg', 'Milan Negro con cierre'],
            [I + 'a67e030902393dd6ffe6518c2980f40c2be8450b8ee900f80196c49eb3b8c0ac10140.jpg', 'Milan en la calle']] },
          { tras: /cómo combinar/i, imgs: [[I + '6f8bd52b08e6b3fda62a6a6d9123c526a1bf56315aff1a61addd72cec1a55f7d10140.png', 'Con jean'],
            [I + '71ea4473d921bdd6511f74afda89851e1fd89ce461e55dccded641de2c77cd9410140.jpg', 'Total black'],
            [I + '7e695e26b1efffab5f339230b93ac2c1488cb3962cb19cd254ac658833f8e29410140.jpg', 'Con jean y sweater']] }
        ],
        botones: [['/borcegos', 'Ver todos los borcegos'], ['/guia-de-talles', 'Guía de talles']],
        // 12/12: sin título SEO propio; pos. ~9 para "borcegos negros hombre"
        seo: ['Borcegos negros de hombre: Tison o Milan con cierre, cuál elegir (con fotos)',
          'Comparamos nuestros dos borcegos negros de hombre: Tison (clásico, con cordones) y Milan (con cierre). Diferencias, cómo calzan y cómo combinarlos.'],
        titulo: 'Borcegos negros: Tison o Milan, cuál elegir'
      },
      'borcegos-marrones-y-camel-para-hombre-roble-tostado-o-camel-cual-elegir': {
        fecha: '2026-11-24',
        productos: { tras: /nuestros borcegos marrones/i, lista: ['/borcegos/borcego-tison-roble', '/borcegos/borcego-tison-tostado', '/borcegos/borcego-tison-camel-edicion-limitada'] },
        fotos: [
          { tras: /cuál te conviene/i, imgs: [[I + 'db07edb1f2946f9289c2b7a8eeb240c7debb6a9e442449ea6b1dd4a6b169c6a010140.jpg', 'Tison Roble'],
            [I + 'a599107eef7e9b64e1aef5fa9406283a3488af4ae50e51da19b61198f6b571d310140.jpg', 'Tison Tostado'],
            [I + '2335cbfebb0a3137bed493a1f7c2f7af12dbb2b0720410e20f5e0a2cd727b58a10140.jpg', 'Tison Camel']] },
          { tras: /cómo combinar/i, imgs: [[I + 'c9239521d47d1b6818fedbab70889a8c73859b85911347affc0364531296e90b10140.jpg', 'Camel con jean'],
            [I + 'a5b541b094dcf35c496561879615e8e8ecd15714ba55d90a53588ceeab357eb910140.jpg', 'Roble con jean y campera'],
            [I + 'ff27009ad8486e7bf619d99856e86895cd58c7b679dcfc5804415df96a1a68e010140.jpg', 'Tostado, look de verano']] }
        ],
        botones: [['/borcegos', 'Ver todos los borcegos'], ['/guia-de-talles', 'Guía de talles']],
        titulo: 'Borcegos marrones y camel: Roble, Tostado o Camel'
      },
      'como-combinar-borcegos-de-hombre-looks-para-cada-ocasion': {
        fecha: '2026-11-24',
        productos: { tras: /elegí tu borcego/i, lista: BORCEGOS },
        fotos: [
          { tras: /todos los días/i, imgs: [[I + 'c9239521d47d1b6818fedbab70889a8c73859b85911347affc0364531296e90b10140.jpg', 'Tison Camel con jean'],
            [I + '6f8bd52b08e6b3fda62a6a6d9123c526a1bf56315aff1a61addd72cec1a55f7d10140.png', 'Tison Negro con jean'],
            [I + '7e695e26b1efffab5f339230b93ac2c1488cb3962cb19cd254ac658833f8e29410140.jpg', 'Milan con jean y sweater']] },
          { tras: /para el trabajo/i, imgs: [[I + 'f38a9fd2e2d99fbe0dd654c0443ba1c04148f1cf5adb97ddd492017d391b6d9210140.png', 'Tison Negro, look prolijo'],
            [I + '3eaa56d4efc50280aff3939353cebaa0fd5bd0e3cc90371899a16556e77a216010140.jpg', 'Milan con campera'],
            [I + 'e67e2370b3b7ec1445ebab5c505a35691ca7b2f1ac633cff6103cd3db05f959c10140.jpg', 'Tison Roble con pantalón gris']] },
          { tras: /fin de semana/i, imgs: [[I + '3ec355ea81c9de5a305786e54e3bfee7b0b225d76075d84b85bdfe48e6df7a7110140.jpg', 'Borcegos de hombre con bermuda'],
            [I + 'ff27009ad8486e7bf619d99856e86895cd58c7b679dcfc5804415df96a1a68e010140.jpg', 'Look de verano'],
            [I + 'a599107eef7e9b64e1aef5fa9406283a3488af4ae50e51da19b61198f6b571d310140.jpg', 'Tison Tostado en la calle']] },
          { tras: /total black/i, imgs: [[I + '71ea4473d921bdd6511f74afda89851e1fd89ce461e55dccded641de2c77cd9410140.jpg', 'Tison Negro'],
            [I + 'a67e030902393dd6ffe6518c2980f40c2be8450b8ee900f80196c49eb3b8c0ac10140.jpg', 'Milan Negro'],
            [I + '30140df42f54d390b609b5d21b540fc94af2ead48eb112e84020dd1e4a4d3d4510140.png', 'Detalle del Tison Negro']] },
          { tras: /borcegos marrones/i, imgs: [[I + 'a5b541b094dcf35c496561879615e8e8ecd15714ba55d90a53588ceeab357eb910140.jpg', 'Tison Roble con jean y campera'],
            [I + '2c7338b9ca724c3ec766f7c087cfe0877d0688abb0e1d7e80fec4a78a54371fd10140.jpg', 'Tison Roble con cargo'],
            [I + 'e693ff7d4028abc511b62862d14a362f609bdfc9cdabbd7de606d4b9582b2a0810140.jpg', 'Tison Roble en la calle']] }
        ],
        botones: [['/borcegos', 'Ver todos los borcegos'], ['/guia-de-talles', 'Guía de talles']],
        // 9/12: puesto 4-7 pero CTR 0,9 %; las busquedas dicen "outfit" y "bermuda con borcegos"
        seo: ['Outfits con borcegos de hombre: con bermuda, jean y traje (con fotos)',
          'Cómo combinar borcegos de hombre con bermuda, jean, pantalón de vestir, traje y medias blancas: qué va y qué no, con fotos reales de borcegos negros y marrones.'],
        titulo: 'Cómo combinar borcegos de hombre: looks para cada ocasión'
      },
      'como-cuidar-tus-borcegos-limpieza-secado-y-trucos-para-que-duren-mas': {
        fecha: '2026-11-24',
        productos: { tras: /hechos para durar/i, lista: BORCEGOS },
        fotos: [
          { tras: /limpieza de todos/i, imgs: [[I + '97ce4d607636e1fffb2d80f997a6018809ce42c703c232c7fe1a848029d5952510140.png', 'Tison Negro'],
            [I + 'b81c6ce20d320f0b31496f1bd5236e45896f684e1d11f9878767488348bd468210140.jpg', 'Milan Negro con cierre'],
            [I + '05e90e86eb36f90bbc1fe75e3629c91fdf8a49a2563c2716c330be7145b36c4a10140.jpg', 'Tison Roble']] },
          { tras: /suela y los cordones/i, imgs: [[I + 'e9e1503962092b7b95fc0b2aefb50fc39412874f7fe24b8c843ceb2201862a3010140.jpg', 'Tison Tostado'],
            [I + '65e6db848984bc1499212fd50bcb27bc249ccc9909b7ce4d965df1e54e56b21610140.jpg', 'Tison Camel'],
            [I + 'e93b696360d6e240ad5ca841f3fb830ba4050ad085d97171151903a33f6f16d810140.jpg', 'Milan: base tractor']] }
        ],
        botones: [['/borcegos', 'Ver todos los borcegos'], ['/guia-de-talles', 'Guía de talles']],
        titulo: 'Cómo cuidar tus borcegos para que duren más'
      }
    };
  }
  function notaBlog() {
    var m = location.pathname.match(/^\/blog\/([^\/]+)\/?$/);
    var c = document.querySelector('.blog-article__content');
    if (!m || !c || c.classList.contains('nb')) return;
    c.classList.add('nb');
    var todas = notasBlog();
    var nota = todas[m[1]] || {};

    var css = '.nb{font-size:16px;line-height:1.75;color:#222;max-width:820px;margin:0 auto}' +
      '.nb>p:first-child{font-size:18px;color:#333}' +
      '.nb h2{font-size:24px;margin:40px 0 14px;text-transform:none;letter-spacing:0}' +
      '.nb h2:after{content:"";display:block;width:56px;height:4px;background:#8a5a2b;border-radius:2px;margin-top:10px}' +
      '.nb ul{padding-left:0;list-style:none}.nb ul li{position:relative;padding-left:26px;margin-bottom:8px}' +
      '.nb ul li:before{content:"";position:absolute;left:4px;top:10px;width:10px;height:10px;border-radius:50%;background:#8a5a2b}' +
      '.nb h3{font-size:16px;background:#f6f1ea;border-radius:10px 10px 0 0;padding:12px 14px;margin:12px 0 0;text-transform:none}' +
      '.nb h3+p{border:1px solid #f0e9df;border-top:0;border-radius:0 0 10px 10px;padding:10px 14px;margin:0}' +
      '.nb a{text-decoration:underline}' +
      '.nb .nb-fotos{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0}' +
      '.nb .nb-fotos figure{margin:0;border-radius:12px;overflow:hidden;background:#f3f3f3}' +
      '.nb .nb-fotos img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover}' +
      '.nb .nb-fotos.nb-cuad img{aspect-ratio:1}' +
      '.nb .nb-fotos figcaption{font-size:13px;padding:6px 10px;color:#555}' +
      '.nb .nb-prods{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin:18px 0}' +
      '.nb .nb-prod{display:block;border:1px solid #eee;border-radius:12px;overflow:hidden;text-decoration:none!important;color:#111;background:#fff}' +
      '.nb .nb-prod img{display:block;width:100%;aspect-ratio:1;object-fit:cover;background:#f5f5f5}' +
      '.nb .nb-prod div{padding:10px}.nb .nb-prod b{display:block;font-size:14px;line-height:1.3;min-height:36px}' +
      '.nb .nb-prod s{color:#999;font-size:13px;margin-right:6px}.nb .nb-prod span{font-weight:700;font-size:16px}' +
      '.nb .nb-prod em{display:block;margin-top:8px;text-align:center;background:#111;color:#fff;border-radius:999px;padding:7px;font-style:normal;font-size:13px;font-weight:600}' +
      '.nb .nb-btns{display:flex;flex-wrap:wrap;gap:10px;margin:30px 0 10px}' +
      '.nb .nb-btns a{flex:1 1 160px;text-align:center;background:#111;color:#fff;border-radius:999px;padding:13px 16px;font-weight:600;text-decoration:none}' +
      '.nb .nb-btns a.nb-wa{background:#25d366}' +
      '.nb .nb-prod{display:flex;flex-direction:column}.nb .nb-prod div{display:flex;flex-direction:column;flex:1}.nb .nb-prod em{margin-top:auto}.nb .nb-prod b{margin-bottom:6px}' +
      '.nb .nb-mas{background:#f6f1ea;border-radius:14px;padding:16px 18px;margin-top:20px}.nb .nb-mas p{margin:0 0 6px}.nb .nb-mas a{display:block;padding:6px 0;font-weight:600;color:#111}' +
      '@media(max-width:600px){.nb .nb-fotos{grid-template-columns:repeat(2,1fr)}.nb .nb-fotos figure:nth-child(3){display:none}}';
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    // Titulo y descripcion para Google (sin cambiar el titulo de la nota, que define la direccion)
    if (nota.seo) {
      document.title = nota.seo[0];
      var mdn = document.querySelector('meta[name="description"]');
      if (!mdn) { mdn = document.createElement('meta'); mdn.name = 'description'; document.head.appendChild(mdn); }
      mdn.content = nota.seo[1];
    }

    var despuesDe = function (re) {
      var h = [].filter.call(c.querySelectorAll('h2'), function (x) { return re.test(x.textContent); })[0];
      if (!h) return null;
      var e = h;
      while (e.nextElementSibling && e.nextElementSibling.tagName !== 'H2') e = e.nextElementSibling;
      return e;
    };

    (nota.fotos || []).forEach(function (g) {
      var ult = despuesDe(g.tras);
      if (!ult) return;
      var d = document.createElement('div');
      d.className = 'nb-fotos';
      d.innerHTML = g.imgs.map(function (x) { return '<figure><img loading="lazy" src="' + x[0] + '" alt="' + x[1] + '"><figcaption>' + x[1] + '</figcaption></figure>'; }).join('');
      ult.insertAdjacentElement('afterend', d);
      // Que el calzado se vea entero: si todas las fotos del bloque son cuadradas (calzado solo),
      // el marco pasa a cuadrado (sin cortar punta ni taco); en fotos verticales (looks) se priorizan los pies.
      var imgs = [].slice.call(d.querySelectorAll('img')), listas = 0;
      var revisar = function () {
        if (++listas < imgs.length) return;
        var cuad = imgs.every(function (i) { return !i.naturalWidth || i.naturalWidth >= i.naturalHeight * 0.9; });
        if (cuad) d.classList.add('nb-cuad');
        imgs.forEach(function (i) { if (i.naturalWidth && i.naturalWidth < i.naturalHeight * 0.7) i.style.objectPosition = '50% 80%'; });
      };
      imgs.forEach(function (i) {
        if (i.complete || getComputedStyle(i.parentNode).display === 'none') revisar(); // oculta en celular: no carga
        else { i.addEventListener('load', revisar); i.addEventListener('error', revisar); }
      });
    });

    if (nota.productos) {
      var ult = despuesDe(nota.productos.tras);
      if (ult) {
        var grilla = document.createElement('div');
        grilla.className = 'nb-prods';
        ult.insertAdjacentElement('afterend', grilla);
        var fmt = function (n) { return '$' + Math.round(n).toLocaleString('es-AR'); };
        nota.productos.lista.forEach(function (url) {
          var a = document.createElement('a');
          a.className = 'nb-prod';
          a.href = url;
          grilla.appendChild(a);
          fetch(url).then(function (r) { return r.text(); }).then(function (h) {
            var nombre = (h.match(/p_nombre\s*=\s*"([^"]+)"/) || [])[1];
            var img = (h.match(/i_link_principal\s*=\s*['"]([^'"]+)/) || [])[1];
            var sp = (h.match(/s_producto\s*=\s*(\{[^}]*\})/) || [])[1];
            var p = {};
            try { p = JSON.parse(sp); } catch (e) {}
            if (!nombre) { a.remove(); return; }
            a.innerHTML = '<img loading="lazy" src="' + (img || '') + '" alt="' + nombre + '"><div><b>' + nombre.replace(/\s+/g, ' ') + '</b>' +
              (p.precio_anterior > p.precio ? '<s>' + fmt(p.precio_anterior) + '</s>' : '') + (p.precio ? '<span>' + fmt(p.precio) + '</span>' : '') +
              '<em>Ver producto</em></div>';
          }).catch(function () { a.remove(); });
        });
      }
    }

    var btns = document.createElement('div');
    btns.className = 'nb-btns';
    btns.innerHTML = (nota.botones || [['/borcegos', 'Ver borcegos']]).map(function (b) { return '<a href="' + b[0] + '">' + b[1] + '</a>'; }).join('') +
      '<a class="nb-wa" href="https://wa.me/541178404747?text=Hola!%20Tengo%20una%20consulta" target="_blank" rel="noopener">Consultanos por WhatsApp</a>';
    c.appendChild(btns);

    // Seguí leyendo: links a las otras notas
    var otras = Object.keys(todas).filter(function (k) { return k !== m[1] && todas[k].titulo; });
    if (otras.length) {
      var mas = document.createElement('div');
      mas.className = 'nb-mas';
      mas.innerHTML = '<p><strong>Seguí leyendo</strong></p>' + otras.map(function (k) { return '<a href="/blog/' + k + '">' + todas[k].titulo + ' →</a>'; }).join('');
      c.appendChild(mas);
    }

    // Datos de la nota para Google
    var titulo = (document.querySelector('h1') || {}).textContent || document.title;
    var primera = c.querySelector('.nb-fotos img, img');
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    var datos = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: titulo.trim().slice(0, 110),
      mainEntityOfPage: location.origin + location.pathname,
      author: { '@type': 'Person', '@id': 'https://www.canamo.com.ar/nuestra-historia#gabriel', name: 'Gabriel Guillermo Hagenbuch', url: 'https://www.canamo.com.ar/nuestra-historia' },
      publisher: { '@type': 'Organization', '@id': 'https://www.canamo.com.ar/#empresa', name: 'Canamo', logo: { '@type': 'ImageObject', url: 'https://d22fxaf9t8d39k.cloudfront.net/3509ce1d12c19379d0be911b24cd471fa5f2629332f58e72183a7ef058193d8410140.png' } }
    };
    if (nota.fecha) datos.datePublished = nota.fecha;
    if (primera) datos.image = primera.src;
    s.textContent = JSON.stringify(datos);
    document.head.appendChild(s);
    // 12/12: preguntas frecuentes de la nota (H3 que terminan en "?" + su respuesta) como FAQPage, para Google y las IA
    var faq = [];
    c.querySelectorAll('h3').forEach(function (h) {
      var r = h.nextElementSibling, q = h.textContent.trim();
      if (/\?$/.test(q) && r && r.tagName === 'P') faq.push({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r.textContent.trim() } });
    });
    if (faq.length) {
      var f = document.createElement('script');
      f.type = 'application/ld+json';
      f.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq });
      document.head.appendChild(f);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Opiniones (/opiniones): el texto y las resenas se cargan en         */
  /* Empretienda (Editar paginas). Las resenas son reales, de la ficha   */
  /* de Google Maps. Aca: resumen 4,8, tarjetas con estrellas y botones. */
  /* (Sin datos de estrellas para Google: no permite resenas propias.)   */
  /* ------------------------------------------------------------------ */
  function opiniones() {
    if (location.pathname.replace(/\/$/, '') !== '/opiniones') return;
    var c = document.querySelector('.page__content');
    if (!c || c.classList.contains('op')) return;
    c.classList.add('op');
    var MAPS = 'https://www.google.com/maps/place/?q=place_id:ChIJ90_lifbJvJURF_RPEvAnSWo';
    var RESENA = 'https://search.google.com/local/writereview?placeid=ChIJ90_lifbJvJURF_RPEvAnSWo';

    document.title = 'Opiniones de Canamo, fábrica de calzados en Buenos Aires | 4,8 en Google';
    var md = document.querySelector('meta[name="description"]');
    if (!md) { md = document.createElement('meta'); md.name = 'description'; document.head.appendChild(md); }
    md.content = 'Opiniones reales de clientes de Canamo, fábrica de calzados en Mataderos (CABA): 4,8 estrellas en Google con más de 70 reseñas. Borcegos, zapatos y zapatillas hechos a mano.';

    var css = '.op{max-width:900px;margin:0 auto;font-size:16px;line-height:1.7;color:#222}' +
      '.op>p:first-child{font-size:18px}' +
      '.op h2{font-size:24px;margin:40px 0 14px;text-transform:none;letter-spacing:0}' +
      '.op h2:after{content:"";display:block;width:56px;height:4px;background:#8a5a2b;border-radius:2px;margin-top:10px}' +
      '.op .op-nota{display:flex;flex-wrap:wrap;align-items:center;gap:22px;background:#111;color:#fff;border-radius:18px;padding:24px 26px;margin:20px 0}' +
      '.op .op-num{font-size:64px;font-weight:800;line-height:1;color:#f3c98b}' +
      '.op .op-est{color:#f5b301;font-size:26px;letter-spacing:2px}' +
      '.op .op-nota p{margin:2px 0;color:#eee}' +
      '.op .op-nota a{display:inline-block;margin-top:8px;background:#fff;color:#111;border-radius:999px;padding:8px 16px;font-weight:600;text-decoration:none}' +
      '.op .op-datos{display:flex;gap:10px;flex-wrap:wrap;margin-left:auto}' +
      '.op .op-datos div{background:#222;border-radius:12px;padding:10px 14px;text-align:center;font-size:13px;color:#ccc}' +
      '.op .op-datos b{display:block;font-size:22px;color:#fff}' +
      '.op .op-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;padding:0;list-style:none}' +
      '.op .op-grid li{background:#fff;border:1px solid #eee;border-radius:14px;padding:16px 18px;box-shadow:0 4px 14px rgba(0,0,0,.05);display:flex;flex-direction:column}' +
      '.op .op-grid .op-est{font-size:18px}' +
      '.op .op-grid q{display:block;margin:6px 0 12px;font-size:15px;quotes:none}' +
      '.op .op-grid small{margin-top:auto;display:flex;align-items:center;gap:8px;color:#555;font-weight:600}' +
      '.op .op-grid small i{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:#8a5a2b;color:#fff;font-style:normal}' +
      '.op .op-grid small span{font-weight:400;color:#888;font-size:12px}' +
      '.op ul.op-lista{padding:0;list-style:none}.op ul.op-lista li{position:relative;padding-left:26px;margin-bottom:8px}' +
      '.op ul.op-lista li:before{content:"✓";position:absolute;left:2px;top:0;color:#8a5a2b;font-weight:800}' +
      '.op h3{font-size:16px;background:#f6f1ea;border-radius:10px 10px 0 0;padding:12px 14px;margin:12px 0 0;text-transform:none}' +
      '.op h3+p{border:1px solid #f0e9df;border-top:0;border-radius:0 0 10px 10px;padding:10px 14px;margin:0}' +
      '.op .op-cta{background:#f6f1ea;border-radius:14px;padding:18px 20px}' +
      '.op .op-cta a{display:inline-block;margin:8px 8px 0 0;background:#111;color:#fff;border-radius:999px;padding:10px 18px;font-weight:600;text-decoration:none}' +
      '.op .op-btns{display:flex;flex-wrap:wrap;gap:10px;margin:30px 0 10px}' +
      '.op .op-btns a{flex:1 1 160px;text-align:center;background:#111;color:#fff;border-radius:999px;padding:13px 16px;font-weight:600;text-decoration:none}' +
      '.op .op-btns a.op-wa{background:#25d366}';
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var seccion = function (re) {
      var h = [].filter.call(c.querySelectorAll('h2'), function (x) { return re.test(x.textContent); })[0];
      var sig = [], n = h && h.nextElementSibling;
      while (n && n.tagName !== 'H2') { sig.push(n); n = n.nextElementSibling; }
      return { h: h, sig: sig };
    };

    // Resumen de Google
    var g = seccion(/estrellas en google/i);
    if (g.h) {
      var box = document.createElement('div');
      box.className = 'op-nota';
      box.innerHTML = '<div class="op-num">4,8</div><div><div class="op-est">★★★★★</div><p><strong>Más de 70 opiniones en Google</strong></p><p>64 con 5 estrellas</p>' +
        '<a href="' + MAPS + '" target="_blank" rel="noopener">Ver todas en Google Maps</a></div>' +
        '<div class="op-datos"><div><b>40.000</b>clientes</div><div><b>2020</b>desde</div><div><b>73 mil</b>en Instagram</div></div>';
      g.sig.forEach(function (e) { e.remove(); });
      g.h.insertAdjacentElement('afterend', box);
    }

    // Resenas: "texto — Nombre I." -> tarjetas
    var r = seccion(/dicen nuestros clientes/i);
    r.sig.forEach(function (ul) {
      if (ul.tagName !== 'UL') return;
      ul.className = 'op-grid';
      [].forEach.call(ul.querySelectorAll('li'), function (li) {
        var t = li.textContent, i = t.lastIndexOf(' — ');
        if (i < 0) return;
        var nombre = t.slice(i + 3).trim();
        li.innerHTML = '<div class="op-est">★★★★★</div><q>“' + t.slice(0, i).trim() + '”</q>' +
          '<small><i>' + nombre.charAt(0) + '</i><div>' + nombre + '<br><span>Opinión en Google</span></div></small>';
      });
    });

    var p = seccion(/por qué nos eligen/i);
    p.sig.forEach(function (e) { if (e.tagName === 'UL') e.className = 'op-lista'; });

    var d = seccion(/dejanos tu opinión/i);
    d.sig.forEach(function (e) {
      if (e.tagName !== 'P') return;
      e.className = 'op-cta';
      e.innerHTML = e.innerHTML.replace(/ o (<a )/, ' $1');
      [].forEach.call(e.querySelectorAll('a'), function (a) { a.target = '_blank'; a.rel = 'noopener'; });
    });

    var btns = document.createElement('div');
    btns.className = 'op-btns';
    btns.innerHTML = '<a href="/borcegos">Ver borcegos</a><a href="/nuestra-historia">Nuestra historia</a><a href="/canamo-en-datos">Canamo en datos</a>' +
      '<a class="op-wa" href="https://wa.me/541178404747?text=Hola!%20Tengo%20una%20consulta" target="_blank" rel="noopener">Escribinos por WhatsApp</a>';
    c.appendChild(btns);
  }

  /* ------------------------------------------------------------------ */
  /* Canamo en datos (/canamo-en-datos): el texto se carga en Empretienda */
  /* (Editar paginas). Listas "Dato: valor" -> tablas; preguntas (h3+p)  */
  /* -> FAQ; datos para Google: AboutPage + FAQPage.                     */
  /* ------------------------------------------------------------------ */
  /* Fabrica de calzado en Mataderos (/fabrica-de-calzado-en-mataderos): el texto se carga en Empretienda.
     Aca: titulo para Google, fotos reales del taller (subidas a este repositorio), botones y datos (FAQ y pasos). */
  function fabrica() {
    if (location.pathname.replace(/\/$/, '') !== '/fabrica-de-calzado-en-mataderos') return;
    var c = document.querySelector('.page__content');
    if (!c || c.classList.contains('fb')) return;
    c.classList.add('fb');
    var URL_P = 'https://www.canamo.com.ar/fabrica-de-calzado-en-mataderos';
    var F = 'https://hagenbuchgabriel-byte.github.io/canamo-tienda/';

    document.title = 'Canamo, fábrica de calzado en Mataderos: así hacemos los borcegos';
    var md = document.querySelector('meta[name="description"]');
    if (!md) { md = document.createElement('meta'); md.name = 'description'; document.head.appendChild(md); }
    md.content = 'Canamo es una fábrica de calzado en Mataderos (CABA) desde 2020: 4 personas, unos 200 pares por mes hechos a mano. Mirá cómo hacemos un borcego, paso a paso.';

    var css = '.fb{max-width:900px;margin:0 auto;font-size:16px;line-height:1.7;color:#222}' +
      '.fb>p:first-child{font-size:18px;background:#f6f1ea;border-left:4px solid #8a5a2b;border-radius:10px;padding:16px 18px}' +
      '.fb h2{font-size:24px;margin:40px 0 14px;text-transform:none;letter-spacing:0}' +
      '.fb h2:after{content:"";display:block;width:56px;height:4px;background:#8a5a2b;border-radius:2px;margin-top:10px}' +
      '.fb h3{font-size:17px;margin:22px 0 6px;text-transform:none;color:#5a3a1a}' +
      '.fb a{text-decoration:underline;text-underline-offset:2px}' +
      '.fb figure{margin:16px 0 22px}.fb figure img{width:100%;max-height:520px;object-fit:cover;border-radius:14px;display:block}' +
      '.fb figcaption{font-size:13px;color:#666;margin-top:6px;text-align:center}' +
      '.fb .fb-btns{display:flex;flex-wrap:wrap;gap:10px;margin:30px 0 10px}' +
      '.fb .fb-btns a{flex:1 1 160px;text-align:center;background:#111;color:#fff!important;-webkit-text-fill-color:#fff;border-radius:999px;padding:13px 16px;font-weight:600;text-decoration:none}' +
      '.fb .fb-btns a.fb-wa{background:#25d366}';
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    // Fotos reales: [texto del titulo despues del cual va, archivo, texto alternativo]
    var FOTOS = [
      [null, 'fabrica-canamo-taller-mataderos.jpg', 'Taller de la fábrica de calzado Canamo en Mataderos'],
      [/aparado/i, 'fabrica-canamo-piezas-cortadas-y-aparadas.jpg', 'Piezas de borcego cortadas y aparadas en la fábrica Canamo'],
      [/horma y armado/i, 'fabrica-de-calzado-canamo-mataderos-armado.jpg', 'Armado de borcegos sobre la horma en la fábrica Canamo'],
      [/limpieza y empaque/i, 'fabrica-canamo-pares-en-caja-listos-para-enviar.jpg', 'Pares de borcegos Canamo en caja, listos para enviar'],
      [/quiénes somos/i, 'fabrica-canamo-taller-trabajando.jpg', 'Trabajando en el taller de Canamo, Mataderos']
    ];
    FOTOS.forEach(function (f) {
      var ref = c.firstElementChild;
      if (f[0]) {
        var h = [].filter.call(c.querySelectorAll('h2,h3'), function (x) { return f[0].test(x.textContent); })[0];
        ref = h && h.nextElementSibling;
      }
      if (!ref) return;
      var fig = document.createElement('figure');
      fig.innerHTML = '<img src="' + F + f[1] + '" alt="' + f[2] + '" loading="lazy" width="900" height="1200"><figcaption>' + f[2] + '</figcaption>';
      fig.querySelector('img').onerror = function () { fig.remove(); }; // si la foto todavia no esta subida, no se muestra nada
      ref.insertAdjacentElement('afterend', fig);
    });

    // Pasos (h3 numerados) y preguntas frecuentes (h3 despues de "Preguntas frecuentes")
    var pasos = [], faq = [], enFaq = false;
    [].forEach.call(c.children, function (el) {
      if (el.tagName === 'H2') enFaq = /preguntas frecuentes/i.test(el.textContent);
      if (el.tagName !== 'H3') return;
      var p = el.nextElementSibling, t = p && p.tagName === 'P' ? p.textContent.trim() : '';
      if (!t) return;
      if (enFaq) faq.push({ '@type': 'Question', name: el.textContent.trim(), acceptedAnswer: { '@type': 'Answer', text: t } });
      else if (/^\d+\./.test(el.textContent.trim())) pasos.push({ '@type': 'HowToStep', name: el.textContent.trim().replace(/^\d+\.\s*/, ''), text: t });
    });

    var btns = document.createElement('div');
    btns.className = 'fb-btns';
    btns.innerHTML = '<a href="/borcegos">Ver borcegos</a><a href="/nuestra-historia">Nuestra historia</a><a href="/opiniones">Opiniones</a>' +
      '<a class="fb-wa" href="https://wa.me/541178404747?text=Hola!%20Quiero%20visitar%20la%20f%C3%A1brica" target="_blank" rel="noopener">Coordiná tu visita</a>';
    if (etapaVacaciones() == 2) { // de vacaciones no hay visitas; el boton vuelve solo
      btns.querySelector('.fb-wa').remove();
      c.insertAdjacentHTML('beforeend', '<p><b>Estamos de vacaciones.</b> Retomamos las visitas a la fábrica en febrero.</p>');
    }
    c.appendChild(btns);

    if (document.querySelector('script.cx-fabrica')) return;
    var grafo = [{
      '@type': 'AboutPage', '@id': URL_P + '#pagina', url: URL_P, name: document.title, inLanguage: 'es-AR',
      description: md.content,
      about: { '@id': 'https://www.canamo.com.ar/#empresa' },
      publisher: { '@id': 'https://www.canamo.com.ar/#empresa' }
    }, {
      '@type': 'ShoeStore', '@id': 'https://www.canamo.com.ar/#empresa', name: 'Canamo', url: 'https://www.canamo.com.ar/',
      foundingDate: '2020', numberOfEmployees: { '@type': 'QuantitativeValue', value: 4 }, telephone: '+54 11 7840-4747',
      address: { '@type': 'PostalAddress', streetAddress: 'Av. Larrazábal 1642', addressLocality: 'Mataderos', addressRegion: 'Ciudad Autónoma de Buenos Aires', postalCode: 'C1440CUV', addressCountry: 'AR' }
    }];
    if (pasos.length) grafo.push({ '@type': 'HowTo', '@id': URL_P + '#pasos', name: 'Cómo hacemos un borcego en la fábrica Canamo', step: pasos });
    if (faq.length) grafo.push({ '@type': 'FAQPage', '@id': URL_P + '#faq', mainEntity: faq });
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.className = 'cx-fabrica';
    s.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': grafo });
    document.head.appendChild(s);
  }

  function enDatos() {
    if (location.pathname.replace(/\/$/, '') !== '/canamo-en-datos') return;
    var c = document.querySelector('.page__content');
    if (!c || c.classList.contains('cd')) return;
    c.classList.add('cd');
    var URL_P = 'https://www.canamo.com.ar/canamo-en-datos';

    document.title = 'Canamo en datos: fábrica de calzado en Mataderos, envíos, talles y pagos';
    var md = document.querySelector('meta[name="description"]');
    if (!md) { md = document.createElement('meta'); md.name = 'description'; document.head.appendChild(md); }
    md.content = 'Todo sobre Canamo: fábrica de borcegos, zapatos y zapatillas en Mataderos (CABA) desde 2020. Talles 35 al 46, envíos a todo el país, pagos, cambios y horarios del taller.';

    var css = '.cd{max-width:900px;margin:0 auto;font-size:16px;line-height:1.7;color:#222}' +
      '.cd>p:first-child{font-size:18px;background:#f6f1ea;border-left:4px solid #8a5a2b;border-radius:10px;padding:16px 18px}' +
      '.cd h2{font-size:24px;margin:40px 0 14px;text-transform:none;letter-spacing:0}' +
      '.cd h2:after{content:"";display:block;width:56px;height:4px;background:#8a5a2b;border-radius:2px;margin-top:10px}' +
      '.cd table.cd-t{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #eee;border-radius:14px;overflow:hidden;margin:0 0 10px}' +
      '.cd table.cd-t th,.cd table.cd-t td{text-align:left;vertical-align:top;padding:11px 16px;border-bottom:1px solid #f0f0f0;font-size:15px}' +
      '.cd table.cd-t tr:last-child th,.cd table.cd-t tr:last-child td{border-bottom:0}' +
      '.cd table.cd-t th{width:34%;background:#faf7f2;font-weight:600;color:#5a3a1a}' +
      '.cd h3{font-size:16px;background:#f6f1ea;border-radius:10px 10px 0 0;padding:12px 14px;margin:12px 0 0;text-transform:none}' +
      '.cd h3+p{border:1px solid #f0e9df;border-top:0;border-radius:0 0 10px 10px;padding:10px 14px;margin:0}' +
      '.cd .cd-btns{display:flex;flex-wrap:wrap;gap:10px;margin:30px 0 10px}' +
      '.cd .cd-btns a{flex:1 1 160px;text-align:center;background:#111;color:#fff;border-radius:999px;padding:13px 16px;font-weight:600;text-decoration:none}' +
      '.cd .cd-btns a.cd-wa{background:#25d366}' +
      '@media(max-width:600px){.cd table.cd-t th,.cd table.cd-t td{display:block;width:auto}.cd table.cd-t th{border-bottom:0;padding-bottom:2px}}';
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    // Listas "Dato: valor" -> tabla de dos columnas
    [].forEach.call(c.querySelectorAll('ul'), function (ul) {
      var items = [].map.call(ul.querySelectorAll('li'), function (li) {
        var t = li.innerHTML, i = li.textContent.indexOf(':');
        if (i < 1) return null;
        var j = t.indexOf(':');
        return [t.slice(0, j).replace(/<[^>]+>/g, '').trim(), t.slice(j + 1).trim()];
      });
      if (!items.length || items.some(function (x) { return !x; })) return;
      var tb = document.createElement('table');
      tb.className = 'cd-t';
      tb.innerHTML = items.map(function (x) { return '<tr><th scope="row">' + x[0] + '</th><td>' + x[1] + '</td></tr>'; }).join('');
      ul.replaceWith(tb);
    });

    // Preguntas frecuentes (h3 + p)
    var faq = [].map.call(c.querySelectorAll('h3'), function (h) {
      var p = h.nextElementSibling;
      return p && p.tagName === 'P' ? { '@type': 'Question', name: h.textContent.trim(), acceptedAnswer: { '@type': 'Answer', text: p.textContent.trim() } } : null;
    }).filter(Boolean);

    var btns = document.createElement('div');
    btns.className = 'cd-btns';
    btns.innerHTML = '<a href="/guia-de-talles">Guía de talles</a><a href="/fabrica-de-calzado-en-mataderos">Nuestra fábrica</a><a href="/nuestra-historia">Nuestra historia</a>' +
      '<a class="cd-wa" href="https://wa.me/541178404747?text=Hola!%20Tengo%20una%20consulta" target="_blank" rel="noopener">Escribinos por WhatsApp</a>';
    c.appendChild(btns);

    if (document.querySelector('script.cx-datos')) return;
    var grafo = [{
      '@type': 'AboutPage', '@id': URL_P + '#pagina', url: URL_P, name: document.title, inLanguage: 'es-AR',
      description: md.content,
      about: { '@id': 'https://www.canamo.com.ar/#empresa' },
      publisher: { '@id': 'https://www.canamo.com.ar/#empresa' }
    }, {
      '@type': 'ShoeStore', '@id': 'https://www.canamo.com.ar/#empresa', name: 'Canamo', url: 'https://www.canamo.com.ar/',
      foundingDate: '2020', areaServed: 'AR', telephone: '+54 11 7840-4747',
      address: { '@type': 'PostalAddress', streetAddress: 'Av. Larrazábal 1642', addressLocality: 'Mataderos', addressRegion: 'Ciudad Autónoma de Buenos Aires', postalCode: 'C1440CUV', addressCountry: 'AR' },
      founder: { '@id': 'https://www.canamo.com.ar/nuestra-historia#gabriel' },
      paymentAccepted: 'Mercado Pago, transferencia bancaria'
    }];
    if (faq.length) grafo.push({ '@type': 'FAQPage', '@id': URL_P + '#faq', mainEntity: faq });
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.className = 'cx-datos';
    s.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': grafo });
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ */
  /* Animaciones (livianas, sin librerias). Se apagan si el celular      */
  /* tiene "reducir movimiento" activado.                                */
  /* ------------------------------------------------------------------ */
  function sinMovimiento() {
    return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // "Sumar": la foto vuela hasta el carrito y el carrito rebota
  function volarAlCarrito(img, listo) {
    var fin = function () { try { listo(); } catch (e) {} };
    var destino = [].filter.call(document.querySelectorAll('.cart-qty, [class*="item--cart"], [href*="carrito"], [uk-toggle*="cart"]'), function (e) {
      var r = e.getBoundingClientRect();
      return r.width > 0 && r.top < 160 && r.top > -5;
    })[0];
    if (!img || !destino || sinMovimiento() || !img.animate) { fin(); return; }
    var a = img.getBoundingClientRect(), b = destino.getBoundingClientRect();
    var clon = img.cloneNode();
    clon.removeAttribute('loading');
    clon.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;object-fit:cover;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.25);' +
      'left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px;margin:0';
    document.body.appendChild(clon);
    var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    var vuelo = clon.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1, borderRadius: '12px' },
      { transform: 'translate(' + dx * 0.45 + 'px,' + (dy * 0.45 - 90) + 'px) scale(.55) rotate(-8deg)', opacity: 1, offset: 0.45 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.08) rotate(-20deg)', opacity: .5, borderRadius: '50%' }
    ], { duration: 750, easing: 'cubic-bezier(.45,.05,.35,1)' });
    vuelo.onfinish = function () {
      clon.remove();
      destino.animate([
        { transform: 'scale(1)' }, { transform: 'scale(1.45) rotate(-8deg)' }, { transform: 'scale(.9)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }
      ], { duration: 550, easing: 'ease-out' });
      setTimeout(fin, 350);
    };
  }

  // Cuenta de 0 al numero del texto (ej. "40.000", "4,8", "2020", "100 %")
  function contar(el) {
    var t = el.textContent, m = t.match(/(\d[\d.]*)(,(\d+))?/);
    if (!m || sinMovimiento()) return;
    var entero = parseInt(m[1].replace(/\./g, ''), 10), dec = m[3] ? m[3].length : 0;
    var meta = dec ? parseFloat(entero + '.' + m[3]) : entero;
    var desde = meta >= 1900 && meta <= 2100 ? meta - 12 : 0; // anos: cuenta corta
    var antes = t.slice(0, m.index), despues = t.slice(m.index + m[0].length);
    var miles = m[1].indexOf('.') > -1;
    var fmt = function (n) {
      var s = dec ? n.toFixed(dec).replace('.', ',') : String(Math.round(n));
      if (miles) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return antes + s + despues;
    };
    var t0 = null, dur = 1400;
    el.textContent = fmt(desde);
    var paso = function (ts) {
      t0 = t0 || ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(desde + (meta - desde) * e);
      if (k < 1) requestAnimationFrame(paso); else el.textContent = t;
    };
    requestAnimationFrame(paso);
  }

  // Ejecuta fn una vez cuando el elemento entra en pantalla
  function alVer(el, fn, margen) {
    if (!('IntersectionObserver' in window)) { fn(el); return; }
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); fn(en.target); } });
    }, { rootMargin: margen || '0px 0px -12% 0px' });
    io.observe(el);
  }

  // Home: franja de numeros que cuentan solos
  function numerosHome() {
    if (location.pathname.replace(/\/$/, '') !== '') return;
    if (document.querySelector('.cx-nums')) return;
    var ref = document.querySelector('.block-purchase-info') || document.querySelector('.block-grill-images');
    if (!ref) return;
    var st = document.createElement('style');
    st.textContent = '.cx-nums{max-width:1100px;margin:10px auto 30px;padding:0 16px;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;font-family:inherit}' +
      '.cx-nums a,.cx-nums div{display:block;background:#111;color:#fff;border-radius:16px;padding:22px 10px;text-align:center;text-decoration:none;font-size:14px;line-height:1.35;' +
      'opacity:0;transform:translateY(18px);transition:opacity .6s ease,transform .6s cubic-bezier(.2,.7,.2,1)}' +
      '.cx-nums.cx-on a,.cx-nums.cx-on div{opacity:1;transform:none}' +
      '.cx-nums>*:nth-child(2){transition-delay:.1s}.cx-nums>*:nth-child(3){transition-delay:.2s}.cx-nums>*:nth-child(4){transition-delay:.3s}' +
      '.cx-nums b{display:block;font-size:34px;line-height:1.1;color:#f3c98b;margin-bottom:6px;font-variant-numeric:tabular-nums}' +
      // Texto blanco siempre, aunque el link ya se haya visitado (en el celular se veia oscuro)
      '.cx-nums a:link,.cx-nums a:visited,.cx-nums span{color:#fff!important;-webkit-text-fill-color:#fff}' +
      '.cx-nums span{display:block}.cx-nums b{-webkit-text-fill-color:#f3c98b}' +
      '.cx-nums a:hover{background:#222}' +
      '@media(max-width:700px){.cx-nums{grid-template-columns:repeat(2,1fr)}.cx-nums b{font-size:28px}}' +
      '@media(prefers-reduced-motion:reduce){.cx-nums a,.cx-nums div{opacity:1;transform:none;transition:none}}';
    document.head.appendChild(st);
    var box = document.createElement('div');
    box.className = 'cx-nums';
    box.innerHTML = '<a href="/nuestra-historia"><b>40.000</b><span>clientes en todo el país</span></a>' +
      '<a href="/opiniones"><b>4,8 ★</b><span>en Google</span></a>' +
      '<a href="/nuestra-historia"><b>2020</b><span>fabricando en Mataderos</span></a>' +
      '<a href="https://www.instagram.com/canamo.calzado/" target="_blank" rel="noopener"><b>73 mil</b><span>seguidores en Instagram</span></a>';
    ref.insertAdjacentElement('afterend', box);
    alVer(box, function () {
      box.classList.add('cx-on');
      box.querySelectorAll('b').forEach(contar);
    });
  }

  // Home: bloque "Nuevo" para destacar un producto (hoy: Borcego MOTO). Precio leido de su pagina.
  function novedadHome() {
    if (location.pathname.replace(/\/$/, '') !== '') return;
    if (document.querySelector('.cx-nuevo')) return;
    var ref = document.querySelector('.block-products-set');
    if (!ref) return;
    var URLP = '/borcegos/borcego-negro-moto-para-moto-con-puntera-reforzada', I = 'https://d22fxaf9t8d39k.cloudfront.net/';
    var st = document.createElement('style');
    st.textContent = '.cx-nuevo{max-width:1100px;margin:20px auto 40px;padding:0 16px;font-family:inherit}' +
      '.cx-nuevo .cn-in{display:grid;grid-template-columns:1fr 1fr;background:#111;color:#fff;border-radius:22px;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.18)}' +
      '.cx-nuevo .cn-foto{position:relative;min-height:420px;background:#222}' +
      '.cx-nuevo .cn-foto img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 100%;transform-origin:50% 100%;transition:transform 1.2s ease}' + // anclada abajo: el borcego siempre entero
      '.cx-nuevo .cn-in:hover .cn-foto img{transform:scale(1.04)}' +
      '.cx-nuevo .cn-txt{padding:42px 40px;display:flex;flex-direction:column;justify-content:center}' +
      '.cx-nuevo .cn-tag{display:inline-block;align-self:flex-start;background:#f3c98b;color:#111;font-weight:800;font-size:12px;letter-spacing:2px;border-radius:999px;padding:6px 14px;margin-bottom:14px}' +
      '.cx-nuevo h2{color:#fff;font-size:38px;line-height:1.1;margin:0 0 12px;text-transform:none;letter-spacing:0}' +
      '.cx-nuevo .cn-sub{color:#ccc;font-size:16px;line-height:1.55;margin:0 0 18px}' +
      '.cx-nuevo ul{list-style:none;padding:0;margin:0 0 22px}' +
      '.cx-nuevo li{position:relative;padding-left:28px;margin-bottom:9px;font-size:15px;color:#eee}' +
      '.cx-nuevo li:before{content:"✓";position:absolute;left:0;top:0;color:#f3c98b;font-weight:800}' +
      '.cx-nuevo .cn-precio{font-size:30px;font-weight:800;margin:0 0 4px;color:#fff}' +
      '.cx-nuevo .cn-precio s{font-size:17px;font-weight:400;color:#999;margin-left:10px}' +
      '.cx-nuevo .cn-trf{font-size:14px;color:#f3c98b;margin:0 0 20px}' +
      '.cx-nuevo .cn-btn{align-self:flex-start;background:#fff;color:#111;border-radius:999px;padding:14px 28px;font-weight:700;text-decoration:none;transition:transform .2s ease,background .2s}' +
      '.cx-nuevo .cn-btn:hover{transform:translateY(-2px);background:#f3c98b}' +
      '@media(max-width:800px){.cx-nuevo .cn-in{grid-template-columns:1fr}.cx-nuevo .cn-foto{min-height:340px}.cx-nuevo .cn-txt{padding:28px 22px}.cx-nuevo h2{font-size:30px}.cx-nuevo .cn-btn{align-self:stretch;text-align:center}}';
    document.head.appendChild(st);
    var box = document.createElement('section');
    box.className = 'cx-nuevo';
    box.innerHTML = '<div class="cn-in"><a class="cn-foto" href="' + URLP + '"><img src="' + I + 'e01bf734ad2b225507180c69339e09ed4165394531b6ae57d87bf0fc76787b7710140.jpg" alt="Borcego MOTO negro para moto, de Canamo" loading="lazy"></a>' +
      '<div class="cn-txt"><span class="cn-tag">NUEVO</span><h2>Borcego MOTO</h2>' +
      '<p class="cn-sub">El borcego para los que van en moto todos los días. Hecho en nuestro taller de Mataderos.</p>' +
      '<ul><li>Refuerzo en la puntera para pasar los cambios</li><li>Protecciones en los tobillos</li><li>Base tractor de goma Spanzor</li><li>Cuero sintético fácil de limpiar · Talles 39 al 46</li></ul>' +
      '<p class="cn-precio"></p><p class="cn-trf"></p>' +
      '<a class="cn-btn" href="' + URLP + '">Ver el Borcego MOTO</a></div></div>';
    ref.insertAdjacentElement('afterend', box);
    fetch(URLP).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      var m = html.match(/var s_producto = (.*?);\s*\n/), p = null;
      try { p = JSON.parse(m[1]); } catch (e) {}
      if (!p || !p.precio) return;
      var f = function (n) { return '$' + Math.round(n).toLocaleString('de-DE'); };
      box.querySelector('.cn-precio').innerHTML = f(p.precio) + (p.precio_anterior > p.precio ? '<s>' + f(p.precio_anterior) + '</s>' : '');
      box.querySelector('.cn-trf').textContent = f(p.precio * 0.9) + ' con transferencia (10 % OFF)';
    }).catch(function () {});
  }

  // Navidad 2026: desde el 15/12 (decisión del usuario: "no creo que llegue") ya no se promete
  // "llega antes de Navidad": vuelve el "2 a 8 días hábiles". Banner y avisos apagados.
  function pasoNavidad() {
    return true;
  }

  // Desde el 17/12: en las notas del blog se cambian las frases que prometen llegada para Navidad.
  // Corre antes de notaBlog() para que las preguntas frecuentes de Google salgan con el texto nuevo.
  function finNavidad() {
    if (!pasoNavidad() || location.pathname.indexOf('/blog/') !== 0) return;
    var cambios = [
      [/Para que llegue a tiempo,\s*<strong>\s*comprá hasta el 17 de diciembre\s*<\/strong>\s*\(una semana antes de Navidad\)\.?/i,
        'Lo preparamos en <strong>2 a 8 días hábiles</strong> y después sale el envío a todo el país.'],
      [/Para que llegue bien,\s*<strong>\s*comprá hasta el 17 de diciembre\s*<\/strong>\.?\s*/i, ''],
      [/^\s*¿Llega antes de Navidad\?\s*$/i, '¿Cuánto tarda en llegar?'],
      [/^\s*¿Llega para las fiestas\?\s*$/i, '¿Cuánto tarda en llegar?'],
      [/^\s*¿Hasta cuándo puedo comprar para que llegue antes de Navidad\?\s*$/i, '¿Cuánto tarda en llegar?'],
      [/Te recomendamos comprar hasta el 17 de diciembre, una semana antes de Navidad\./i,
        'Lo preparamos en 2 a 8 días hábiles y después sale el envío a todo el país. Si estás en Buenos Aires, también podés retirarlo en nuestro local de Mataderos.'],
      [/<strong>\s*Para Navidad:\s*<\/strong>\s*comprá hasta el 17 de diciembre\./i,
        '<strong>Envíos:</strong> lo preparamos en 2 a 8 días hábiles y después sale el envío a todo el país.']
    ];
    var els = document.querySelectorAll('p, li, h2, h3');
    for (var i = 0; i < els.length; i++) {
      var h = els[i].innerHTML, n = h;
      for (var j = 0; j < cambios.length; j++) n = n.replace(cambios[j][0], cambios[j][1]);
      if (n !== h) els[i].innerHTML = n;
    }
  }

  // Banner en la home + aviso en categorías y productos, con link a la nota de regalos (solo hasta el 16/12).
  function navidad() {
    if (pasoNavidad()) return;
    var aTiempo = true;
    var NOTA = '/blog/regalos-de-navidad-para-hombre-que-calzado-regalar-y-como-acertar-el-talle';
    var p = location.pathname.replace(/\/$/, '');
    var css = '.cx-nav{max-width:1100px;margin:10px auto 40px;padding:0 16px;font-family:inherit}' +
      '.cx-nav .nv-in{display:grid;grid-template-columns:1.15fr 1fr;border-radius:22px;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.18);' +
      'background:radial-gradient(circle at 92% 8%,rgba(232,190,110,.16),transparent 120px),radial-gradient(circle at 70% 96%,rgba(232,190,110,.12),transparent 150px),' +
      'radial-gradient(ellipse at 0 0,#24402f,#12201b 70%)}' +
      '.cx-nav .nv-txt{padding:46px 44px;display:flex;flex-direction:column;justify-content:center;color:#f6eede}' +
      '.cx-nav .nv-tag{font-size:12px;letter-spacing:3px;color:#d6af62;margin-bottom:14px}' +
      '.cx-nav h2{font-family:"Bodoni MT",Didot,"Playfair Display",Georgia,serif;font-weight:400;color:#f6eede;font-size:44px;line-height:1.08;margin:0 0 14px;text-transform:none;letter-spacing:0}' +
      '.cx-nav h2 em{color:#d6af62}' +
      '.cx-nav .nv-line{width:70px;height:2px;background:#d6af62;margin:0 0 16px}' +
      '.cx-nav p{color:#e4dccb;font-size:16px;line-height:1.6;margin:0 0 22px}.cx-nav p b{color:#fff}' +
      '.cx-nav .nv-btns{display:flex;flex-wrap:wrap;gap:10px}' +
      '.cx-nav .nv-btns a{border-radius:999px;padding:13px 24px;font-weight:700;text-decoration:none;transition:transform .2s ease,background .2s}' +
      '.cx-nav .nv-b1{background:#d6af62;color:#12201b!important}.cx-nav .nv-b1:hover{background:#e6c47e;transform:translateY(-2px)}' +
      '.cx-nav .nv-b2{border:1px solid rgba(214,175,98,.6);color:#f6eede!important}.cx-nav .nv-b2:hover{background:rgba(214,175,98,.15)}' +
      '.cx-nav .nv-foto{position:relative;min-height:400px;display:block}' +
      '.cx-nav .nv-foto img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 62%;transition:transform 1.2s ease}' +
      '.cx-nav .nv-in:hover .nv-foto img{transform:scale(1.04)}' +
      '@media(max-width:800px){.cx-nav .nv-in{grid-template-columns:1fr}.cx-nav .nv-foto{min-height:260px;order:-1}.cx-nav .nv-txt{padding:28px 22px}.cx-nav h2{font-size:34px}.cx-nav .nv-btns a{flex:1 1 100%;text-align:center}}' +
      '.cx-navi{display:flex;align-items:center;gap:12px;background:linear-gradient(90deg,#12201b,#24402f);color:#f6eede;border-radius:12px;padding:12px 16px;margin:14px 0;font-size:14px;line-height:1.45;text-decoration:none!important}' +
      '.cx-navi:hover{background:linear-gradient(90deg,#182a23,#2b4b39)}' +
      '.cx-navi i{flex:0 0 auto;width:8px;height:8px;border-radius:50%;background:#d6af62;box-shadow:0 0 10px #d6af62;font-style:normal}' +
      '.cx-navi span{flex:1}.cx-navi b{color:#d6af62}.cx-navi u{white-space:nowrap;text-decoration:none;font-weight:700;color:#d6af62}' +
      '.cx-navi:link,.cx-navi:visited,.cx-navi span{color:#f6eede!important;-webkit-text-fill-color:#f6eede}.cx-navi b,.cx-navi u{color:#d6af62!important;-webkit-text-fill-color:#d6af62}' +
      '@media(max-width:600px){.cx-navi{flex-wrap:wrap}.cx-navi u{flex:1 1 100%;padding-left:20px}}';
    var estilo = function () {
      if (document.querySelector('style.cx-nav-css')) return;
      var st = document.createElement('style'); st.className = 'cx-nav-css'; st.textContent = css; document.head.appendChild(st);
    };
    var aviso = aTiempo ? '<b>¿Es para regalar?</b> Comprá hasta el 17/12 y llega antes de Navidad. Tarjeta o envoltorio navideño, y cambio de talle en 10 días.'
      : '<b>¿Se te hizo tarde para Navidad?</b> Retiralo en nuestro local de Mataderos coordinando por WhatsApp.';
    var tira = function (ref, donde) {
      if (!ref || document.querySelector('.cx-navi')) return;
      estilo();
      var a = document.createElement('a');
      a.className = 'cx-navi'; a.href = NOTA;
      a.innerHTML = '<i></i><span>' + aviso + '</span><u>Ideas de regalo →</u>';
      ref.insertAdjacentElement(donde, a);
    };
    if (p === '') {
      var ref = document.querySelector('.block-products-set');
      if (!ref || document.querySelector('.cx-nav')) return;
      estilo();
      var box = document.createElement('section');
      box.className = 'cx-nav';
      box.innerHTML = '<div class="nv-in"><div class="nv-txt"><span class="nv-tag">GUÍA DE REGALOS · NAVIDAD</span>' +
        '<h2>Regalos de Navidad <em>para hombre</em></h2><div class="nv-line"></div>' +
        '<p>' + (aTiempo ? '<b>Comprá hasta el 17 de diciembre</b> y llega antes de Navidad. ' : '<b>¿Se te hizo tarde?</b> Retiralo en nuestro local de Mataderos coordinando por WhatsApp. ') +
        'Pedinos tarjeta o envoltorio navideño, y si el talle no va, tiene 10 días para cambiarlo.</p>' +
        '<div class="nv-btns"><a class="nv-b1" href="' + NOTA + '">Ver ideas de regalo</a><a class="nv-b2" href="/guia-de-talles">Cómo acertar el talle</a></div></div>' +
        '<a class="nv-foto" href="' + NOTA + '"><img src="https://hagenbuchgabriel-byte.github.io/canamo-tienda/borcego-marron-roble-hombre-caminando.jpg" alt="Borcego Tison Roble de hombre, regalo de Navidad hecho en Mataderos" loading="lazy"></a></div>';
      ref.insertAdjacentElement('beforebegin', box);
      return;
    }
    var feed = document.querySelector('.products-feed__content');
    if (feed) return tira(feed, 'beforebegin');
    var form = document.getElementById('add_to_cart-form');
    if (form) tira(form, 'afterend');
  }

  // Fotos: permite pellizcar para hacer zoom en el celular (la plantilla lo bloqueaba)
  // y, en la foto ampliada, tocar/clic acerca 2,5x en ese punto y se mueve arrastrando (como la galería del celular)
  function zoomFotos() {
    // En iPhone el pellizco ya funciona; si se saca maximum-scale, Safari hace zoom solo al tocar un campo
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var vp = document.querySelector('meta[name=viewport]');
    if (vp && !ios) vp.setAttribute('content', 'width=device-width, initial-scale=1');

    var Z = 2.5;
    var st = document.createElement('style');
    st.textContent = '.uk-lightbox-items>li>img{cursor:zoom-in;transition:transform .25s ease;will-change:transform}' +
      '.uk-lightbox-items>li>img.cx-zoom{cursor:grab;touch-action:none}' +
      '.uk-lightbox-items>li>img.cx-drag{cursor:grabbing;transition:none}' +
      '.cx-zhint{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);background:rgba(0,0,0,.72);color:#fff;font-size:13px;padding:7px 14px;border-radius:999px;pointer-events:none;z-index:5;white-space:nowrap}' +
      '.product-vip__images-grid-full-image-lightbox{position:relative;display:block}' +
      '.product-vip__images-grid-full-image-lightbox:after{content:"🔍 Ampliar";position:absolute;right:10px;bottom:10px;background:rgba(255,255,255,.9);color:#111;font-size:12px;font-weight:600;padding:5px 10px;border-radius:999px;box-shadow:0 1px 4px #0003;pointer-events:none}';
    document.head.appendChild(st);

    var img = null, w = 0, h = 0, cx = 0, cy = 0, tx = 0, ty = 0, arr = null, movio = false;
    var pista = function (t) {
      var lb = document.querySelector('.uk-lightbox.uk-open');
      if (!lb) return;
      var x = lb.querySelector('.cx-zhint');
      if (x) x.remove();
      if (!t) return;
      x = document.createElement('div');
      x.className = 'cx-zhint';
      x.textContent = t;
      lb.appendChild(x);
      setTimeout(function () { if (x.parentNode) x.remove(); }, 2500);
    };
    var pintar = function () {
      // frena en el borde: la foto ampliada siempre llena la pantalla (si es más chica, queda centrada)
      var lim = function (v, c, tam, pant) {
        var g = tam * Z / 2;
        if (g * 2 <= pant) return pant / 2 - c;
        return Math.max(pant - c - g, Math.min(g - c, v));
      };
      tx = lim(tx, cx, w, window.innerWidth);
      ty = lim(ty, cy, h, window.innerHeight);
      img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + Z + ')';
    };
    var soltar = function () {
      if (img) { img.classList.remove('cx-zoom', 'cx-drag'); img.style.transform = ''; }
      img = null; arr = null;
    };
    var tactil = !matchMedia('(hover:hover)').matches;
    var acercar = function (el, x, y) {
      soltar();
      var r = el.getBoundingClientRect();
      img = el; w = r.width; h = r.height; cx = r.left + w / 2; cy = r.top + h / 2;
      // el punto tocado queda bajo el dedo
      tx = -(x - (r.left + w / 2)) * (Z - 1);
      ty = -(y - (r.top + h / 2)) * (Z - 1);
      el.classList.add('cx-zoom');
      pintar();
      pista(tactil ? 'Arrastrá para mover · tocá para alejar' : 'Arrastrá para mover · clic para alejar');
      try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'zoom_foto' }); } catch (e) {}
    };
    var enLb = function (e) { return e.target.closest && e.target.closest('.uk-lightbox'); };

    // Todo se maneja antes que la galería, para que arrastrar con zoom no pase a la otra foto
    document.addEventListener('pointerdown', function (e) {
      if (!img || !enLb(e) || e.target.closest('button, a')) return;
      e.stopPropagation();
      e.preventDefault();
      arr = { x: e.clientX, y: e.clientY, tx: tx, ty: ty };
      movio = false;
      img.classList.add('cx-drag');
    }, true);
    document.addEventListener('pointermove', function (e) {
      if (!img || !arr) return;
      e.stopPropagation();
      var dx = e.clientX - arr.x, dy = e.clientY - arr.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) movio = true;
      tx = arr.tx + dx; ty = arr.ty + dy;
      pintar();
    }, true);
    var fin = function (e) {
      if (!img || !arr) return;
      e.stopPropagation();
      arr = null;
      img.classList.remove('cx-drag');
    };
    document.addEventListener('pointerup', fin, true);
    document.addEventListener('pointercancel', fin, true);
    ['touchstart', 'touchmove', 'mousedown'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        if (img && enLb(e) && !e.target.closest('button, a')) { e.stopPropagation(); if (ev === 'touchmove') e.preventDefault(); }
      }, { capture: true, passive: false });
    });

    document.addEventListener('click', function (e) {
      if (!enLb(e)) return;
      if (img) {
        if (e.target.closest('button, a')) return;
        e.stopPropagation(); e.preventDefault();
        if (!movio) { soltar(); pista(''); } // tocar sin arrastrar = alejar
        movio = false;
        return;
      }
      var el = e.target.closest('.uk-lightbox-items>li>img');
      if (el) acercar(el, e.clientX, e.clientY);
    }, true);

    // Al cambiar de foto o cerrar, vuelve al tamaño normal; al abrir, una pista que se va sola
    document.addEventListener('itemshow', soltar, true);
    document.addEventListener('hidden', soltar, true);
    document.addEventListener('shown', function (e) {
      if (e.target && e.target.classList && e.target.classList.contains('uk-lightbox')) {
        pista((tactil ? 'Tocá' : 'Hacé clic en') + ' la foto para acercarla');
      }
    }, true);
  }

  // "Ver cuotas y descuentos": la tienda tarda ~1,5 s en abrirlo sin avisar y la flecha no respondía
  // (Clarity 24/12: 80 % de quienes lo tocaban hacían clics sin respuesta). Responde todo el renglón y avisa al instante.
  function cuotasRapidas() {
    var caja = document.querySelector('.product-vip__show-payment-offers-box');
    var link = caja && caja.querySelector('.product-vip__show-payment-offers-link');
    var giro = link && link.querySelector('.product-vip__show-payment-offers-loading');
    var texto = link && link.firstChild;
    if (!giro || !texto || texto.nodeType !== 3) return;
    // Canamo no tiene cuotas propias (solo las de Mercado Pago, con interés): el texto no las promete
    var original = ' Ver medios de pago ', cargando = false, reloj = null;
    texto.nodeValue = original;
    caja.style.cursor = 'pointer';
    var listo = function () { cargando = false; clearTimeout(reloj); texto.nodeValue = original; };
    caja.addEventListener('click', function (e) {
      if (cargando) { e.preventDefault(); e.stopPropagation(); return; } // ya está abriendo
      if (!link.contains(e.target)) { e.preventDefault(); e.stopPropagation(); link.click(); return; }
      cargando = true;
      texto.nodeValue = 'Cargando… ';
      reloj = setTimeout(listo, 8000); // por si la tienda no responde
    }, true);
    // La tienda vacía el ícono de carga cuando abre la ventana
    new MutationObserver(function () { if (cargando && !giro.childNodes.length) listo(); }).observe(giro, { childList: true });
  }

  // Producto: barra con "Agregar al carrito" que acompaña el scroll (27/12, idea del usuario).
  // Aparece recién cuando el botón de la ficha queda arriba, fuera de la pantalla. Usa ese mismo botón.
  function barraCompra(form) {
    var btn = document.getElementById('add_to_cart-btn');
    if (!btn || !form.contains(btn) || document.querySelector('.cxb')) return;
    var attrs = document.getElementById('product-vip__attributes'), tocados = {};
    var esc = function (t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML.replace(/"/g, '&quot;'); };
    var st = document.createElement('style');
    st.textContent = '.cxb{position:fixed;left:0;right:0;bottom:var(--cookie-banner-offset,0px);z-index:970;background:#fff;border-top:1px solid #e3e3e3;box-shadow:0 -6px 20px rgba(0,0,0,.08);transform:translateY(110%);visibility:hidden;transition:transform .25s ease,visibility .25s}' +
      '.cxb.on{transform:none;visibility:visible}' +
      '.cxb-in{max-width:1100px;margin:0 auto;box-sizing:border-box;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:12px}' +
      '.cxb img{width:52px;height:52px;object-fit:cover;border-radius:8px;flex:none}' +
      '.cxb-t{flex:1;min-width:0;color:#111;line-height:1.3}' +
      '.cxb-t b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.cxb-t span{font-size:16px;font-weight:700}.cxb-t small{font-size:13px;color:#555;margin-left:8px;white-space:nowrap}' +
      '.cxb button{flex:none;height:50px;border:0;border-radius:10px;padding:0 34px;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer}' +
      '.cxb-falta{outline:2px solid #b00020;outline-offset:8px;border-radius:4px}' +
      '.cxb-av{margin:0 0 8px;color:#b00020;font-size:14px;font-weight:600}' +
      'footer.footer .footer__bottom{padding-bottom:90px!important}' +
      '@media(max-width:700px){.cxb img,.cxb-t b{display:none}.cxb-t small{display:block;margin:0}.cxb button{padding:0 22px}}' +
      '@media(prefers-reduced-motion:reduce){.cxb{transition:none}}';
    document.head.appendChild(st);

    var barra = document.createElement('div');
    barra.className = 'cxb';
    barra.innerHTML = '<div class="cxb-in"><img src="' + esc(i_link_principal) + '" alt=""><div class="cxb-t"><b>' + esc(p_nombre) + '</b><span></span><small></small></div>' +
      '<button type="button" class="background--primary contrast_text--primary">Agregar al carrito</button></div>';
    document.body.appendChild(barra);

    var grupos = function () {
      return attrs ? [].slice.call(attrs.querySelectorAll('.product-vip__attribute')).map(function (g) {
        var n = g.querySelector('.product-vip__attribute-name');
        return { caja: g, nombre: n ? n.textContent.trim() : '', varios: g.querySelectorAll('.product-vip__attribute-item').length > 1, sel: g.querySelector('.product-vip__attribute-item--selected') };
      }).filter(function (g) { return g.varios; }) : [];
    };
    // La tienda deja marcado el primer talle: solo vale si lo tocó la persona
    var listo = function (g) { return g.sel && tocados[g.sel.getAttribute('data-attribute-key')] === g.sel.getAttribute('data-value'); };
    var pintar = function () {
      var pv = document.querySelector('.product-vip__price-value');
      barra.querySelector('span').textContent = pv && pv.firstChild ? pv.firstChild.textContent.trim().replace(/,00$/, '') : '';
      barra.querySelector('small').textContent = grupos().filter(listo).map(function (g) { return g.nombre + ' ' + g.sel.getAttribute('data-value'); }).join(' · ');
    };
    var limpiar = function () {
      [].forEach.call(form.querySelectorAll('.cxb-falta'), function (x) { x.classList.remove('cxb-falta'); });
      var a = form.querySelector('.cxb-av');
      if (a) a.parentNode.removeChild(a);
    };
    if (attrs) attrs.addEventListener('click', function (e) {
      var it = e.target.closest('.product-vip__attribute-item');
      if (!it) return;
      tocados[it.getAttribute('data-attribute-key')] = it.getAttribute('data-value');
      limpiar();
      setTimeout(pintar, 120);
    }, true);
    barra.querySelector('button').addEventListener('click', function () {
      var f = grupos().filter(function (g) { return !listo(g); })[0];
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'barra_compra', barra_accion: f ? 'falta_talle' : 'agregar' });
      if (!f) { btn.click(); return; }
      limpiar();
      f.caja.classList.add('cxb-falta');
      f.caja.insertAdjacentHTML('afterbegin', '<p class="cxb-av">Elegí tu ' + esc(f.nombre.toLowerCase()) + ' para agregarlo al carrito</p>');
      window.scrollTo({ top: f.caja.getBoundingClientRect().top + window.pageYOffset - 150, behavior: sinMovimiento() ? 'auto' : 'smooth' });
    });
    var espera = false;
    var mirar = function () {
      espera = false;
      var ver = btn.getBoundingClientRect().bottom < 90; // el botón de la ficha ya quedó tapado por el menú de arriba
      if (ver === barra.classList.contains('on')) return;
      if (ver) pintar();
      barra.classList.toggle('on', ver);
    };
    var pedir = function () { if (!espera) { espera = true; requestAnimationFrame(mirar); } };
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    pedir();
  }

  // Producto: foto en grande con tarjeta de compra abajo (24/12, idea del usuario).
  // La tarjeta va debajo de la foto (nunca tapa el calzado) y se esconde al hacer zoom.
  function visorCompra(form) {
    var $ = window.jQuery;
    if (!$ || !window.UIkit) return;
    var st = document.createElement('style');
    st.textContent = '.cx-vis{--cxh:170px}' +
      '.cx-vis .uk-lightbox-items{z-index:1}' +
      '.cx-vis .uk-lightbox-items>li{top:60px;bottom:calc(var(--cxh) + 44px)}' +
      '.cx-vis .uk-lightbox-items>li>img{max-height:100%;width:auto;height:auto;border-radius:10px}' +
      '.cx-vis .uk-lightbox-items>li>img.cx-zoom{border-radius:0}' +
      '.cx-vfondo{position:absolute;top:-40px;right:-40px;bottom:-40px;left:-40px;background:#222 center/cover;filter:blur(28px) brightness(.5);pointer-events:none}' +
      '.cx-vis>.uk-lightbox-toolbar{background:none!important;opacity:1!important;transform:none!important;padding:0;z-index:4;right:auto}' +
      '.cx-vis>.uk-lightbox-caption{display:none!important}' +
      '.cx-vis .uk-lightbox-toolbar-icon{width:42px;height:42px;margin:10px;border-radius:50%;background:rgba(0,0,0,.6)!important;color:#fff!important;display:flex;align-items:center;justify-content:center;padding:0}' +
      '.cx-vis .uk-lightbox-toolbar-icon svg{width:16px;height:16px}' +
      '.cx-vis>.uk-lightbox-button{opacity:1!important;z-index:3}' +
      '.cx-vnum{position:absolute;top:16px;right:14px;z-index:4;background:rgba(0,0,0,.6);color:#fff;font-size:13px;font-weight:600;line-height:1;padding:9px 13px;border-radius:999px;pointer-events:none}' +
      '.cx-vpts{position:absolute;left:0;right:0;bottom:calc(var(--cxh) + 18px);z-index:2;display:flex;justify-content:center;gap:7px;pointer-events:none}' +
      '.cx-vpts i{width:7px;height:7px;border-radius:50%;background:#fff;opacity:.45;transition:all .2s}.cx-vpts i.on{opacity:1;width:18px;border-radius:9px}' +
      '.cx-vis .cx-zhint{top:19px;bottom:auto;font-size:12px;z-index:5}' +
      '.cx-vis:has(.cx-zoom) .cx-zhint{top:auto;bottom:22px;font-size:13px}' +
      '.cx-vc{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:calc(100% - 20px);max-width:460px;box-sizing:border-box;z-index:4;background:#fff;color:#111;border-radius:18px;padding:12px;box-shadow:0 8px 30px rgba(0,0,0,.35);text-align:left;transition:transform .25s ease,opacity .25s}' +
      '.cx-vis:has(.cx-zoom) .cx-vc{transform:translate(-50%,130%);opacity:0;pointer-events:none}' +
      '.cx-vis:has(.cx-zoom) .cx-vpts,.cx-vis:has(.cx-zoom)>.uk-lightbox-button{opacity:0!important;pointer-events:none}' +
      '.cx-vc button{font-family:inherit}' +
      '.cx-vh{display:flex;gap:10px;align-items:center}' +
      '.cx-vh>img{width:54px;height:54px;object-fit:cover;border-radius:10px;flex:none}' +
      '.cx-vh>div{flex:1;min-width:0}' +
      '.cx-vn{font-size:14px;font-weight:600;line-height:1.25;margin:0;color:#111}' +
      '.cx-vp{margin:2px 0 0;font-size:16px;font-weight:700;line-height:1.3;color:#111}' +
      '.cx-vp span{display:inline-block;font-size:12.5px;font-weight:600;color:#2e7d32}' +
      '.cx-vs{flex:none;align-self:flex-start;border:0;background:none;color:#111;font-size:11px;line-height:1.2;padding:4px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:60px}' +
      '.cx-vsel{width:100%;box-sizing:border-box;height:44px;margin-top:10px;padding:0 14px;border:1px solid #bbb;border-radius:10px;background:#fff;color:#111;font-size:14px;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer}' +
      '.cx-vsel span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.cx-vsel svg{flex:none;transition:transform .2s}.cx-vsel.on svg{transform:rotate(180deg)}' +
      '.cx-vsel.falta{border-color:#b00020;box-shadow:0 0 0 1px #b00020}' +
      '.cx-vt{margin-top:8px;max-height:38vh;overflow:auto}' +
      '.cx-vt p{margin:0 0 7px;font-size:13px;font-weight:600;color:#111}' +
      '.cx-vt>div{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:4px}' +
      '.cx-vt>div.cx-largo{grid-template-columns:repeat(2,1fr)}' +
      '.cx-vt button{height:40px;border:1px solid #bbb;border-radius:8px;background:#fff;color:#111;font-size:14px;font-weight:600;padding:0 4px;cursor:pointer}' +
      '.cx-vt button.on{background:#111;color:#fff;border-color:#111}' +
      '.cx-vt button[disabled]{opacity:.35;text-decoration:line-through;cursor:not-allowed}' +
      '.cx-vb{display:flex;gap:8px;margin-top:10px}' +
      '.cx-vb button{height:46px;border-radius:999px;font-weight:700;font-size:15px;cursor:pointer;padding:0 12px}' +
      '.cx-vb .cx-vcar{flex:none;width:52px;padding:0;background:#fff;color:#111;border:1.5px solid #111;display:flex;align-items:center;justify-content:center}' +
      '.cx-vb .cx-vcom{flex:1;border:0}' +
      '.cx-vb button[disabled]{opacity:.65;cursor:wait}' +
      '.cx-vm{margin:8px 0 0;font-size:12.5px;line-height:1.3;text-align:center;color:#b00020}.cx-vm:empty{display:none}' +
      '@media(max-width:700px){.cx-vis>.uk-lightbox-button{top:auto!important;bottom:calc(var(--cxh) + 4px);transform:none!important;margin:0 14px!important;padding:0;width:44px;height:36px;display:flex;align-items:center;justify-content:center;background:none!important;color:#fff!important}.cx-vis>.uk-lightbox-button svg{height:17px}}' +
      '@media(max-height:560px){.cx-vh>img{width:42px;height:42px}.cx-vb button{height:42px}}';
    document.head.appendChild(st);

    var ICO_CAR = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h3l2.6 12.2h10.6L20.5 8M9 20h.01M17 20h.01M14 3v7M10.500 6.500h7"/></svg>';
    var ICO_COM = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l7 6-7 6v-4C8 13 5 15 3 19c0-6 4-10 11-10z"/></svg>';
    var attrs = document.getElementById('product-vip__attributes');
    var elegidos = {}; // la tienda preselecciona el primer talle: solo vale lo que tocó la persona
    var lb = null, card = null, abierto = false, ocupado = false, avisar = false;

    var medir = function (accion) {
      try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'visor_compra', visor_accion: accion }); } catch (e) {}
    };
    var grupos = function () {
      return attrs ? [].slice.call(attrs.querySelectorAll('.product-vip__attribute')).map(function (g) {
        var n = g.querySelector('.product-vip__attribute-name');
        var items = [].slice.call(g.querySelectorAll('.product-vip__attribute-item'));
        return {
          nombre: n ? n.textContent.trim() : '', items: items,
          sel: items.filter(function (x) { return x.classList.contains('product-vip__attribute-item--selected'); })[0]
        };
      }).filter(function (g) { return g.items.length; }) : [];
    };
    var valor = function (it) { return it.getAttribute('data-value'); };
    var elegido = function (g) {
      return !!g.sel && (g.items.length === 1 || elegidos[g.sel.getAttribute('data-attribute-key')] === valor(g.sel));
    };
    var falta = function () { return grupos().filter(function (g) { return !elegido(g); })[0]; };
    var pesos = function (t) { return String(t || '').trim().replace(/,00$/, ''); };
    var $c = function (s) { return card.querySelector(s); };
    var decir = function (t, ok) { var m = $c('.cx-vm'); m.textContent = t || ''; m.style.color = ok ? '#2e7d32' : ''; alto(); };

    var pintar = function () {
      if (!card) return;
      var pv = document.querySelector('.product-vip__price-value'), fp = document.querySelector('.product-vip__show-payment-offers-discount .final-price');
      var p = $c('.cx-vp');
      p.textContent = pv && pv.firstChild ? pesos(pv.firstChild.textContent) + ' ' : '';
      if (fp && pv) { var s = document.createElement('span'); s.textContent = pesos(fp.textContent) + ' con transferencia'; p.appendChild(s); }

      var gs = grupos(), caja = $c('.cx-vt');
      caja.innerHTML = '';
      caja.style.display = abierto ? '' : 'none';
      var conOpciones = gs.filter(function (g) { return g.items.length > 1; }), varios = conOpciones.length > 1;
      conOpciones.forEach(function (g) {
        var t = document.createElement('p');
        t.textContent = g.nombre;
        var d = document.createElement('div');
        if (g.items.some(function (x) { return valor(x).length > 5; })) d.className = 'cx-largo';
        else if (g.items.length === 7) d.style.gridTemplateColumns = 'repeat(7,1fr)';
        g.items.forEach(function (it) {
          var b = document.createElement('button');
          b.type = 'button';
          b.textContent = valor(it);
          b.disabled = it.classList.contains('product-vip__attribute-item--not-available');
          if (it === g.sel && elegido(g)) b.className = 'on';
          b.addEventListener('click', function () {
            decir('');
            if (it === g.sel && elegido(g)) { // tocar el talle ya elegido lo borra
              delete elegidos[it.getAttribute('data-attribute-key')];
              pintar();
              return;
            }
            it.click(); // usa el selector de la tienda: actualiza precio y stock
            abierto = !!falta();
            pintar();
            medir('talle');
          });
          d.appendChild(b);
        });
        if (varios) caja.appendChild(t);
        caja.appendChild(d);
      });
      if (!ocupado) $c('.cx-vcom').textContent = 'Comprar ahora';
      // Renglón "Talle: 42 ⌄" siempre a la vista: abre y cierra los talles
      var sel = $c('.cx-vsel'), tx = $c('.cx-vsel span');
      sel.style.display = conOpciones.length ? '' : 'none';
      sel.classList.toggle('on', abierto);
      sel.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      if (!falta()) avisar = false;
      sel.classList.toggle('falta', avisar);
      tx.textContent = '';
      conOpciones.forEach(function (g, i) {
        tx.appendChild(document.createTextNode((i ? ' · ' : '') + g.nombre + ': '));
        var b = document.createElement('b');
        b.textContent = elegido(g) ? valor(g.sel) : 'elegí el tuyo';
        tx.appendChild(b);
      });
      alto();
    };
    var cerrar = function () { abierto = avisar = false; pintar(); };
    var alto = function () { if (lb && card) lb.style.setProperty('--cxh', (card.offsetHeight + 10) + 'px'); };
    var bloquear = function (si) {
      ocupado = si;
      if (!card) return;
      $c('.cx-vcom').disabled = $c('.cx-vcar').disabled = si;
      if (si) $c('.cx-vcom').textContent = 'Preparando tu compra…';
    };
    var pedirTalle = function () {
      var g = falta();
      if (!g) return false;
      abierto = avisar = true;
      pintar();
      return true;
    };

    // Agrega con el formulario de la tienda (mantiene su medición) y avisa cómo salió
    var agregar = function (listo) {
      var fin = false;
      var alTerminar = function (ev, xhr, settings) {
        if (!settings || !/v4\/cart\/add(\?|$)/.test(settings.url)) return;
        $(document).off('ajaxComplete', alTerminar);
        fin = true;
        var r = xhr.responseJSON, d = r && r.message && r.message.description;
        if (!r || xhr.status >= 400) listo(false, typeof d === 'string' && d ? d : 'No pudimos agregarlo. Probá de nuevo.');
        else listo(true);
      };
      $(document).on('ajaxComplete', alTerminar);
      $(form).trigger('submit');
      setTimeout(function () { if (!fin) { $(document).off('ajaxComplete', alTerminar); listo(false, 'Tardó demasiado. Probá de nuevo.'); } }, 20000);
    };
    var comprar = function (directo) {
      if (ocupado || pedirTalle()) return;
      medir(directo ? 'comprar' : 'carrito');
      decir('');
      bloquear(true);
      agregar(function (ok, error) {
        bloquear(false);
        if (card) { pintar(); if (!ok) decir(error); }
        if (ok && directo) { var b = document.getElementById('start_checkout-btn'); if (b) b.click(); }
      });
    };
    var compartir = function () {
      medir('compartir');
      var h1 = document.querySelector('.product-vip__title');
      var url = location.origin + location.pathname, nombre = h1 ? h1.textContent.trim() : document.title;
      if (navigator.share) { navigator.share({ title: nombre, text: nombre + ' - Canamo', url: url }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { decir('¡Link copiado! Pegalo donde quieras.', true); }, function () { decir(url, true); });
      else { decir(url, true); }
    };

    var marcar = function (li) {
      if (!lb) return;
      var lis = [].slice.call(lb.querySelectorAll('.uk-lightbox-items>li')), i = lis.indexOf(li);
      if (i < 0) return;
      lb.querySelector('.cx-vnum').textContent = (i + 1) + ' / ' + lis.length;
      [].forEach.call(lb.querySelectorAll('.cx-vpts i'), function (p, n) { p.className = n === i ? 'on' : ''; });
      var poner = function () {
        var im = li.querySelector('img'), f = lb && lb.querySelector('.cx-vfondo');
        if (im && f) f.style.backgroundImage = 'url("' + im.src + '")';
        return !!im;
      };
      if (!poner()) setTimeout(poner, 600);
    };
    var armar = function (el) {
      if (el.querySelector('.cx-vc')) return;
      lb = el;
      lb.classList.add('cx-vis');
      var n = lb.querySelectorAll('.uk-lightbox-items>li').length;
      var h1 = document.querySelector('.product-vip__title'), foto = document.querySelector('.product-vip__images-grid-full-image');
      lb.insertAdjacentHTML('afterbegin', '<div class="cx-vfondo"></div>');
      lb.insertAdjacentHTML('beforeend', '<div class="cx-vnum"></div><div class="cx-vpts">' + (n > 1 && n < 13 ? new Array(n + 1).join('<i></i>') : '') + '</div>' +
        '<div class="cx-vc"><div class="cx-vh"><img alt=""><div><p class="cx-vn"></p><p class="cx-vp"></p></div>' +
        '<button type="button" class="cx-vs">' + ICO_COM + 'Compartir</button></div>' +
        '<button type="button" class="cx-vsel"><span></span><svg width="14" height="9" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1.500l5 5 5-5"/></svg></button>' +
        '<div class="cx-vt"></div>' +
        '<div class="cx-vb"><button type="button" class="cx-vcar" aria-label="Agregar al carrito" title="Agregar al carrito">' + ICO_CAR + '</button>' +
        '<button type="button" class="cx-vcom background--primary contrast_text--primary"></button></div>' +
        '<p class="cx-vm" role="status"></p></div>');
      if (n < 2) lb.querySelector('.cx-vnum').style.display = 'none';
      card = lb.querySelector('.cx-vc');
      if (foto) $c('.cx-vh>img').src = foto.src; else $c('.cx-vh>img').remove();
      $c('.cx-vn').textContent = h1 ? h1.textContent.trim() : '';
      $c('.cx-vs').addEventListener('click', compartir);
      $c('.cx-vcar').addEventListener('click', function () { comprar(false); });
      $c('.cx-vcom').addEventListener('click', function () { comprar(true); });
      $c('.cx-vsel').addEventListener('click', function () { if (abierto) { cerrar(); return; } abierto = true; pintar(); });
      // Deslizar la tarjeta para abajo también guarda los talles
      var y0 = null;
      card.addEventListener('touchstart', function (e) { y0 = $c('.cx-vt').scrollTop > 0 ? null : e.touches[0].clientY; }, { passive: true });
      card.addEventListener('touchend', function (e) { if (abierto && y0 !== null && e.changedTouches[0].clientY - y0 > 40) cerrar(); y0 = null; });
      abierto = avisar = false;
      pintar();
      marcar(lb.querySelector('.uk-lightbox-items>li.uk-active') || lb.querySelector('.uk-lightbox-items>li'));
    };

    if (attrs) attrs.addEventListener('click', function (e) {
      var it = e.target.closest('.product-vip__attribute-item');
      if (it) elegidos[it.getAttribute('data-attribute-key')] = valor(it);
    }, true);
    var esLb = function (e) { return e.target && e.target.classList && e.target.classList.contains('uk-lightbox'); };
    document.addEventListener('show', function (e) { if (esLb(e)) armar(e.target); }, true);
    document.addEventListener('shown', function (e) { if (esLb(e)) { armar(e.target); alto(); } }, true);
    document.addEventListener('itemshow', function (e) { if (lb && lb.contains(e.target)) marcar(e.target); }, true);
    document.addEventListener('hidden', function (e) { if (esLb(e)) { lb = card = null; } }, true);
    // Con los talles abiertos, tocar la foto o el fondo los guarda (en vez de hacer zoom o cerrar todo)
    window.addEventListener('click', function (e) {
      if (!abierto || !lb || !lb.contains(e.target) || e.target.closest('.cx-vc, button, a')) return;
      e.stopPropagation();
      e.preventDefault();
      cerrar();
    }, true);
    window.addEventListener('resize', alto);
  }

  // Carrito: debajo de "¿Tenés un descuento?" aclara que el 10% por transferencia no necesita cupón
  // (Clarity 4/12: clientes tocaban "¿Tenés un descuento?" buscando el 10% OFF)
  function avisoTransferencia() {
    var poner = function () {
      var f = document.getElementById('add_coupon-form');
      if (!f || f.querySelector('.cx-tr')) return;
      var p = document.createElement('p');
      p.className = 'cx-tr';
      p.style.cssText = 'margin:6px 0 0;font-size:12.5px;line-height:1.35;color:#2e7d32;font-weight:600';
      p.textContent = '💸 El 10% OFF por transferencia se aplica solo al elegir el pago: no necesitás cupón.';
      var t = f.querySelector('.cart-sidenav__detail-title');
      if (t) t.insertAdjacentElement('afterend', p); else f.appendChild(p);
    };
    poner();
    new MutationObserver(poner).observe(document.body, { childList: true, subtree: true });
  }

  // Producto: las opciones de la calculadora de envío se pueden elegir y aparece "Iniciar compra",
  // que agrega al carrito, guarda el CP y el envío elegido y lleva directo al checkout.
  // (Clarity 4/12: clientes tocaban las opciones creyendo que eran botones)
  function envioDirecto(form) {
    var caja = document.getElementById('shipment_cost-form');
    var $ = window.jQuery;
    if (!caja || !$ || typeof csrf_token === 'undefined') return;
    var zona = caja.parentElement;
    var resultados = zona.querySelector('.product-vip__shipping-results');
    if (!resultados || zona.classList.contains('cx-env-ok')) return;
    zona.classList.add('cx-env-ok');

    var st = document.createElement('style');
    st.textContent = '.product-vip_shipment-result-list-item{cursor:pointer;position:relative;transition:background .15s,box-shadow .15s}' +
      '.product-vip_shipment-result-list-item:hover{background:#faf7f2}' +
      '.product-vip_shipment-result-list-item .product-vip__shipment-result-item-info-wrapper{padding-right:34px}' +
      '.cx-env-on{background:#f6f1ea!important;box-shadow:inset 0 0 0 2px #111;border-radius:8px}' +
      '.cx-env-on:after{content:"✓";position:absolute;right:12px;top:50%;transform:translateY(-50%);width:24px;height:24px;border-radius:50%;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px}' +
      '.cx-env-tip{margin:10px 0 2px;font-size:13px;font-weight:600;color:#5a3a1a}' +
      '.cx-env{margin:14px 0 6px}' +
      '.cx-env-b{width:100%;border:0;border-radius:999px;padding:15px 18px;font-weight:700;font-size:15px;line-height:1.3;cursor:pointer}' +
      '.cx-env-b[disabled]{opacity:.7;cursor:wait}' +
      '.cx-env-m{margin:8px 0 0;font-size:13px;color:#b00020;text-align:center}' +
      '.cx-env-falta{outline:2px solid #b00020;outline-offset:4px;border-radius:8px}';
    document.head.appendChild(st);

    var tip = document.createElement('p');
    tip.className = 'cx-env-tip';
    tip.textContent = '👉 Tocá el envío que prefieras y después "Iniciar compra"';
    tip.style.display = 'none';
    resultados.insertAdjacentElement('beforebegin', tip);
    var bar = document.createElement('div');
    bar.className = 'cx-env';
    bar.style.display = 'none';
    bar.innerHTML = '<button type="button" class="cx-env-b background--primary contrast_text--primary"></button><p class="cx-env-m"></p>';
    resultados.insertAdjacentElement('afterend', bar);
    var btn = bar.querySelector('button'), msg = bar.querySelector('.cx-env-m');

    // La tienda deja preseleccionado el primer talle: exigimos que la persona toque el suyo
    var attrs = document.getElementById('product-vip__attributes');
    var talleOk = !attrs || !attrs.querySelector('.product-vip__attribute-item');
    if (attrs) attrs.addEventListener('click', function (e) {
      if (e.target.closest('.product-vip__attribute-item')) { talleOk = true; msg.textContent = ''; attrs.classList.remove('cx-env-falta'); }
    });

    var num = function (s) {
      if (/gratis/i.test(s)) return 0;
      var m = String(s).replace(/\./g, '').replace(',', '.').match(/\d+(\.\d+)?/);
      return m ? parseFloat(m[0]) : NaN;
    };
    var elegido = null;
    var leer = function (li) {
      var q = function (c) { var e = li.querySelector(c); return e ? e.textContent.trim() : ''; };
      var img = li.querySelector('img');
      return {
        t: q('.product-vip__shipment-result-item-info-title'),
        p: q('.product-vip__shipment-result-item-info-price-wrapper') || q('.product-vip__shipment-result-item-info-price'),
        d: q('.product-vip__shipment-result-item-info-description'),
        img: img ? img.src.split('/').pop() : ''
      };
    };
    var texto = function () {
      var pr = num(elegido.p);
      btn.textContent = 'Iniciar compra · ' + elegido.t + (pr === 0 ? ' (gratis)' : isNaN(pr) ? '' : ' ' + elegido.p.split(' ')[0]);
    };

    // Cada vez que se calcula de nuevo, se reinicia la elección
    new MutationObserver(function () {
      var hay = !!resultados.querySelector('.product-vip_shipment-result-list-item');
      tip.style.display = hay ? '' : 'none';
      if (!resultados.querySelector('.cx-env-on')) { elegido = null; bar.style.display = 'none'; msg.textContent = ''; }
    }).observe(resultados, { childList: true, subtree: true });

    resultados.addEventListener('click', function (e) {
      if (e.target.closest('a')) return; // "Ver todas las sucursales"
      var li = e.target.closest('.product-vip_shipment-result-list-item');
      if (!li) return;
      resultados.querySelectorAll('.cx-env-on').forEach(function (x) { x.classList.remove('cx-env-on'); });
      li.classList.add('cx-env-on');
      elegido = leer(li);
      msg.textContent = '';
      texto();
      bar.style.display = '';
    });

    var fallar = function (t) {
      msg.textContent = t;
      btn.disabled = false;
      texto();
    };
    var post = function (url, data) {
      return fetch(url, {
        method: 'POST', credentials: 'same-origin',
        headers: { 'X-CSRF-TOKEN': csrf_token, 'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: data || ''
      });
    };

    btn.addEventListener('click', function () {
      if (!elegido) return;
      if (!talleOk) {
        msg.textContent = 'Primero elegí tu talle 👆';
        attrs.classList.add('cx-env-falta');
        attrs.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      var cp = parseInt(document.getElementById('shipment_cost-cp').value, 10);
      if (!(cp >= 1000 && cp <= 9421)) { fallar('Revisá el código postal.'); return; }
      btn.disabled = true;
      btn.textContent = 'Preparando tu compra…';
      msg.textContent = '';
      try {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'envio_directo', envio_elegido: elegido.t + (elegido.d ? ' - ' + elegido.d.slice(0, 60) : ''), precio_envio: num(elegido.p) });
      } catch (e) {}

      // 1) Agregar al carrito con el formulario de la tienda (mantiene sus eventos de medición)
      var listo = false;
      var alTerminar = function (ev, xhr, settings) {
        if (!settings || !/v4\/cart\/add/.test(settings.url)) return;
        $(document).off('ajaxComplete', alTerminar);
        listo = true;
        var r = xhr.responseJSON;
        if (!r || xhr.status >= 400) { fallar('No pudimos agregarlo al carrito. Probá con el botón "Agregar al carrito".'); return; }
        // 2) Guardar el CP en el carrito y buscar la misma opción de envío
        fetch('/v4/cart/shipment-methods?zip_code=' + cp, { credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': csrf_token, 'X-Requested-With': 'XMLHttpRequest' } })
          .then(function (x) { return x.json(); })
          .then(function (j) {
            var lista = (j && j.data && j.data.envio && j.data.envio.envios_disponibles) || [];
            // Misma opción = mismo nombre y logo; entre sucursales gana la que más coincide en nombre y dirección.
            // El precio solo desempata: si ya había otros productos en el carrito, el envío sale distinto.
            var pr = num(elegido.p), idx = -1, mejor = -1, dif = Infinity;
            var limpio = function (x) { return String(x || '').replace(/\s+/g, ' ').trim().toLowerCase(); };
            var dElegido = limpio(elegido.d);
            lista.forEach(function (o, i) {
              var icono = String(o.icono || '').split('/').pop();
              if (o.nombre !== elegido.t) return;
              if (icono && elegido.img && icono !== elegido.img) return;
              var pts = 0, d = Math.abs(Number(o.precio) - pr) || 0;
              (o.descripcion || []).forEach(function (parte) { parte = limpio(parte); if (parte && dElegido.indexOf(parte) > -1) pts += parte.length; });
              if (pts > mejor || (pts === mejor && d < dif)) { mejor = pts; dif = d; idx = i; }
            });
            if (idx < 0) { fallar('Ya está en tu carrito: elegí ahí el envío y tocá "Iniciar compra".'); return; }
            // 3) Guardar la opción elegida e ir al checkout
            return post('/v4/cart/change-shipment-option', 'shipment_option=' + idx).then(function () {
              var b = document.getElementById('start_checkout-btn');
              if (b) { b.click(); return; }
              return post('/v4/cart/start-checkout').then(function () { location.href = '/checkout'; });
            });
          })
          .catch(function () { fallar('Ya está en tu carrito: elegí ahí el envío y tocá "Iniciar compra".'); });
      };
      $(document).on('ajaxComplete', alTerminar);
      $(form).trigger('submit');
      setTimeout(function () { if (!listo) { $(document).off('ajaxComplete', alTerminar); fallar('Tardó demasiado. Probá de nuevo.'); } }, 20000);
    });
  }

  function medirCompra() {
    if (location.pathname.replace(/\/$/, '') !== '/order') return;
    if (typeof order === 'undefined' || !order || !order.number || !order.amount) return;
    var estado = (new URLSearchParams(location.search).get('order_status') || '').toLowerCase();
    if (/rejected|failure|cancel/.test(estado)) return; // pago rechazado: no es venta
    var id = String(order.number);
    try {
      if (localStorage.getItem('cx_compra_' + id)) return; // ya se aviso (el cliente volvio a abrir la pagina)
      localStorage.setItem('cx_compra_' + id, '1');
    } catch (e) {}
    var items = [];
    if (typeof carrito !== 'undefined' && carrito && carrito.productos) {
      Object.keys(carrito.productos).forEach(function (k) {
        var p = carrito.productos[k];
        items.push({ item_id: k, item_name: p.nombre, price: Number(p.precio_unitario), quantity: Number(p.cantidad) });
      });
    }
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: 'compra_confirmada',
      ecommerce: { transaction_id: id, value: Number(order.amount), currency: 'ARS', items: items }
    });
  }

  // Aviso de compra (10/12): desde el 9/12 el mail de Empretienda ya no trae el mail del comprador.
  // En la pagina /order mandamos pedido + mail + productos al script de Google de la tienda, que recien
  // le escribe al cliente cuando llega el mail real de Empretienda con ese pedido y el mismo total.
  // Aviso de compra, parte 2 (11/12): quien paga con Mercado Pago muchas veces no vuelve a /order y su mail
  // no llegaba al script (ej. #34599 y #34600). Ahora, en /checkout, cuando toca "Pagar" mandamos mail +
  // productos al script. El script lo usa SOLO si llega el mail de Empretienda con los mismos productos y
  // ese mail no encuentra el pedido en /order. No cambia nada de la compra: solo mira lo que se envia.
  function avisarCheckout() {
    // En cada ficha: guarda id -> direccion del producto (el carrito solo trae el id; el mail necesita el link)
    try {
      var idp = document.querySelector('#add_to_cart-form input[name=product]');
      if (idp && idp.value) {
        var mapa = JSON.parse(localStorage.getItem('cx_urls') || '{}');
        mapa[idp.value] = location.pathname.replace(/\/$/, '');
        localStorage.setItem('cx_urls', JSON.stringify(mapa));
      }
    } catch (e) {}
    if (location.pathname.replace(/\/$/, '') !== '/checkout' || !window.fetch || window.__cxCk) return;
    window.__cxCk = 1;
    var URL_SCRIPT = 'https://script.google.com/macros/s/AKfycbx-OyRKzEpR6pWfpxR78Is63VXZh6cocYi7dKDsaveS4JfsvuIHFHfat5ahkCqBcE6NKQ/exec';
    var orig = window.fetch, carro = null;
    var leerCarro = function () {
      orig('/v4/cart?source=checkout', { credentials: 'same-origin' }).then(function (r) { return r.json(); })
        .then(function (r) { if (r && r.data && r.data.productos) carro = r.data; }).catch(function () {});
    };
    leerCarro();
    var mandar = function (d) {
      var datos = JSON.stringify(d), ok = false;
      try { ok = navigator.sendBeacon(URL_SCRIPT, new Blob([datos], { type: 'text/plain' })); } catch (e) {}
      if (!ok) { try { orig(URL_SCRIPT, { method: 'POST', mode: 'no-cors', body: datos, keepalive: true }); } catch (e) {} }
    };
    // Carrito abandonado (11/12): productos con precio, foto y link, para el mail de las 3 horas
    var productosCarro = function () {
      var urls = {};
      try { urls = JSON.parse(localStorage.getItem('cx_urls') || '{}'); } catch (e) {}
      return carro ? Object.keys(carro.productos).map(function (k) {
        var pr = carro.productos[k], talle = '';
        Object.keys(pr.info_atributos || {}).forEach(function (a) {
          var at = pr.info_atributos[a];
          if (at && /talle/i.test(at.at_nombre)) talle = String(at.vat_valor);
        });
        return { cant: Number(pr.cantidad) || 1, nombre: pr.nombre, talle: talle, precio: Number(pr.precio_unitario) || 0,
          img: pr.img || '', url: urls[pr.id] || '' };
      }) : [];
    };
    var mandarCarrito = function (email, marketing, nombre) {
      var items = productosCarro();
      if (email && items.length) mandar({ tipo: 'carrito', email: email, novedades: marketing ? 1 : 0, nombre: nombre || '', items: items });
    };
    window.fetch = function (url, opc) {
      var p = orig.apply(this, arguments);
      try {
        if (String(url).indexOf('/v4/cart/checkout/email') > -1 && opc && opc.body) {
          var be = JSON.parse(opc.body);
          mandarCarrito(be.email, be.marketing, '');
        }
        if (String(url).indexOf('/v4/cart/checkout/order') > -1 && opc && opc.body) {
          var b = JSON.parse(opc.body), c = b.contact || {};
          var items = [], subtotal = 0;
          if (carro) Object.keys(carro.productos).forEach(function (k) {
            var pr = carro.productos[k], talle = '';
            Object.keys(pr.info_atributos || {}).forEach(function (a) {
              var at = pr.info_atributos[a];
              if (at && /talle/i.test(at.at_nombre)) talle = String(at.vat_valor);
            });
            items.push({ cant: Number(pr.cantidad) || 1, nombre: pr.nombre, talle: talle });
            subtotal += (Number(pr.precio_unitario) || 0) * (Number(pr.cantidad) || 1);
          });
          if (c.email && items.length) {
            var base = { tipo: 'checkout', email: c.email, nombre: [c.name, c.surname].filter(Boolean).join(' '), items: items, total: subtotal };
            mandar(base);
            mandarCarrito(c.email, c.marketing, base.nombre);
            // Si la respuesta trae el numero de pedido, se manda tambien (asi se busca directo por numero)
            p.then(function (r) { return r.clone().json(); }).then(function (t) {
              var txt = JSON.stringify((t && t.data) || {}), m = txt.match(/"(?:order|orden|order_number|number|numero|order_id|id_orden)"\s*:\s*"?(\d{5,7})/i);
              if (m) { base.orden = m[1]; mandar(base); }
            }).catch(function () {});
          }
        }
      } catch (e) {}
      return p;
    };
  }

  function avisarCompraWeb() {
    if (location.pathname.replace(/\/$/, '') !== '/order') return;
    if (typeof order === 'undefined' || !order || !order.number) return;
    if (typeof customer === 'undefined' || !customer || !customer.email) return;
    var estado = (new URLSearchParams(location.search).get('order_status') || '').toLowerCase();
    if (/rejected|failure|cancel/.test(estado)) return;
    var id = String(order.number);
    try { if (localStorage.getItem('cx_aviso_' + id)) return; } catch (e) {}
    var items = [];
    if (typeof carrito !== 'undefined' && carrito && carrito.productos) {
      Object.keys(carrito.productos).forEach(function (k) {
        var p = carrito.productos[k], talle = '';
        Object.keys(p.info_atributos || {}).forEach(function (a) {
          var at = p.info_atributos[a];
          if (at && /talle/i.test(at.at_nombre)) talle = String(at.vat_valor);
        });
        items.push({ cant: Number(p.cantidad) || 1, nombre: p.nombre, talle: talle });
      });
    }
    var datos = JSON.stringify({
      orden: id, email: customer.email, nombre: (order.contact && order.contact.name) || '',
      items: items, total: Number(order.amount) || 0, estado: estado
    });
    var url = 'https://script.google.com/macros/s/AKfycbx-OyRKzEpR6pWfpxR78Is63VXZh6cocYi7dKDsaveS4JfsvuIHFHfat5ahkCqBcE6NKQ/exec';
    var ok = false;
    try { ok = navigator.sendBeacon(url, new Blob([datos], { type: 'text/plain' })); } catch (e) {}
    if (!ok) { try { fetch(url, { method: 'POST', mode: 'no-cors', body: datos }); ok = true; } catch (e) {} }
    try { if (ok) localStorage.setItem('cx_aviso_' + id, '1'); } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /* Datos para Google (precio, stock, fotos, categoria)                */
  /* No se ven en la tienda: Google los lee para mostrar precio y       */
  /* disponibilidad en los resultados de busqueda.                      */
  /* ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ */
  /* Opiniones por producto                                              */
  /* Son respuestas reales del formulario que llega por mail a los 20    */
  /* dias de la compra. Solo las que autorizaron publicar, TODAS (buenas */
  /* y malas) y con el texto tal cual. Para sumar una: agregar una linea */
  /* [nombre, estrellas, fecha, talle, texto, respuesta de Canamo].      */
  /* ------------------------------------------------------------------ */
  function resenasDe(p) {
    var R = {
      '/zapatillas/zueco-coco-color-suela': [
        ['Ariel', 5, '2026-12-26', 'Justo', 'Muy cómodos, calce excelente, muy buena calidad y excelente diseño. Lo uso muchisimo'],
        ['Guillermo', 3, '2026-12-26', 'Justo', 'El Producto es Muy Bueno. La calidad del cuero, capellada, suela y plantares de excelente calce. Relación muy competitiva de precio y calidad. El Proceso de Logística es muy malo. Si bien están expresas las condiciones en la página, a los tiempos de producción se suman los del repartidor logístico que son muy variables y engorrosos. El producto es excelent, la logística muy deficiente.',
          'Gracias, Guillermo, por contarlo con tanto detalle. Es así: a nuestros 2 a 8 días hábiles de preparación se les suma el tiempo del correo, que varía según la zona. Una aclaración para quien lo lea: el zueco es de microfibra sintética, no de cuero.'],
        ['Roberto', 5, '2026-12-23', 'Justo', 'Muy bueno estéticamente y cómodo'],
        ['Pablo', 5, '2026-12-26', 'Justo', '']
      ],
      '/zapatillas/pancha-canamo-lona-tostado': [
        ['Mariano', 5, '2026-12-26', 'Justo', 'Soy muy cómodas, excelente calidad...las puedo combinar con bermudas, jeans, mallas.... felicitaciones por el producto logrado!!!'],
        ['Valeria', 5, '2026-12-21', 'Justo', 'Cómodas y buena calidad']
      ],
      '/zapatillas/pancha-canamo-lona-negra': [
        ['Sebastian', 5, '2026-12-26', 'Justo', 'Muy comodas. Menos mal que pedí un número más']
      ],
      '/borcegos/borcego-tison-camel-edicion-limitada': [
        ['Zindor', 5, '2026-12-26', 'Justo', 'Muy buena opción, más económica pero con gran calidad. Me gusta que sea de cuero; son más fáciles de cuidar e hidratar.',
          '¡Gracias, Zindor! Una aclaración para quien lo lea: el Tison Camel es de cuero sintético.'],
        ['María', 5, '2026-12-22', 'Justo', 'Excelente calidad!!']
      ],
      '/borcegos/borcego-tison-negro': [
        ['Marcelo', 5, '2026-12-26', 'Justo', '']
      ],
      '/borcegos/borcego-negro-milan-con-cierre': [
        ['Renato', 5, '2026-12-26', 'Justo', 'Me encanta el material de los borcegos y lo cómodos que son.']
      ],
      '/zapatos/zapato-nazare-negro-base-negra-acordonado': [
        ['Alan', 5, '2026-12-22', 'Justo', 'Muy bueno tanto en comodidad, talle y calidad. Ya tengo los borcegos y son una locura']
      ],
      '/zapatillas/dc-negra-cosida-zapatilla-urbana-base-negra': [
        ['Miguel', 5, '2026-12-26', 'Justo', 'Un poco ajustada, pero nada, con el tiempo tomará mejor la forma. Me gusta, estoy satisfecho.']
      ]
    };
    return R[p.replace(/\/$/, '').toLowerCase()] || [];
  }
  function promedioDe(l) {
    return Math.round(l.reduce(function (a, r) { return a + r[1]; }, 0) / l.length * 10) / 10;
  }

  function resenasProducto() {
    var l = resenasDe(location.pathname), n = l.length;
    var h1 = document.querySelector('.product-vip__title');
    if (!n || !h1 || document.querySelector('.cxr')) return;
    var prom = promedioDe(l), promTxt = String(prom).replace('.', ','), cuantas = n + (n == 1 ? ' opinión' : ' opiniones');
    var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    function estrellas(v) {
      return '<span class="cxr-e" role="img" aria-label="' + String(v).replace('.', ',') + ' de 5 estrellas"><i style="width:' + v * 20 + '%"></i></span>';
    }

    var st = document.createElement('style');
    st.textContent = [
      '.cxr-e{display:inline-block;position:relative;font-size:17px;line-height:1;letter-spacing:2px;white-space:nowrap;vertical-align:-1px}',
      '.cxr-e:before,.cxr-e i:before{content:"★★★★★"}.cxr-e:before{color:#ddd6cb}',
      '.cxr-e i{position:absolute;left:0;top:0;overflow:hidden;color:#c98a1b;font-style:normal}',
      '.cxr-s{display:inline-flex;align-items:center;gap:8px;margin:6px 0 10px;padding:4px 0;font-size:15px;color:inherit;text-decoration:none}',
      '.cxr-s u{text-underline-offset:3px}',
      '.cxr{margin:32px 0 8px;scroll-margin-top:110px}',
      '.cxr h2{font-size:1.35rem;font-weight:600;margin:0 0 16px}',
      '.cxr-r{display:flex;flex-wrap:wrap;align-items:center;gap:14px 28px;background:#f6f1ea;border-radius:12px;padding:18px 20px}',
      '.cxr-p{display:flex;align-items:center;gap:14px}.cxr-p b{font-size:2.6rem;line-height:1;font-weight:700}.cxr-p small{display:block;font-size:14px;margin-top:5px}',
      '.cxr-t{font-size:15px;line-height:1.45}',
      '.cxr ul{list-style:none;margin:0;padding:0}.cxr li{padding:18px 0;border-bottom:1px solid #0001;margin:0}',
      '.cxr-c{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;font-size:15px}.cxr-c .cxr-e{font-size:15px}',
      '.cxr-m{font-size:13px;color:#6b655c;margin:4px 0 0}',
      '.cxr li p.cxr-x{font-size:15px;line-height:1.55;margin:8px 0 0;overflow-wrap:anywhere}',
      '.cxr-a{margin:12px 0 0;padding:2px 0 2px 14px;border-left:2px solid #c98a1b;font-size:14px;line-height:1.5}',
      '.cxr-f{font-size:13px;color:#6b655c;margin:14px 0 0;line-height:1.5}'
    ].join('');
    document.head.appendChild(st);

    // Arriba: estrellas debajo del nombre; al tocarlas baja hasta las opiniones
    h1.insertAdjacentHTML('afterend', '<a class="cxr-s" href="#opiniones">' + estrellas(prom) + '<b>' + promTxt + '</b><u>' + cuantas + '</u></a>');

    var justos = l.filter(function (r) { return r[3] == 'Justo'; }).length;
    var talle = n == 1 ? (justos ? 'El talle le quedó <b>justo</b>.' : '') :
      justos == n ? 'A los ' + n + ' clientes el talle les quedó <b>justo</b>.' : 'A <b>' + justos + ' de ' + n + '</b> el talle les quedó justo.';
    var html = '<h2>Opiniones de clientes</h2><div class="cxr-r"><div class="cxr-p"><b>' + promTxt + '</b><div>' + estrellas(prom) +
      '<small>' + cuantas + '</small></div></div>' + (talle ? '<div class="cxr-t">' + talle + '</div>' : '') + '</div><ul>';
    l.forEach(function (r) {
      var f = r[2].split('-');
      html += '<li><div class="cxr-c">' + estrellas(r[1]) + '<b>' + r[0] + '</b></div>' +
        '<p class="cxr-m">Compra verificada · ' + MES[f[1] - 1] + ' de ' + f[0] + ' · Talle: ' + r[3].toLowerCase() + '</p>' +
        (r[4] ? '<p class="cxr-x">' + r[4] + '</p>' : '') +
        (r[5] ? '<div class="cxr-a"><b>Respuesta de Canamo:</b> ' + r[5] + '</div>' : '') + '</li>';
    });
    html += '</ul><p class="cxr-f">Son de personas que compraron este producto en canamo.com.ar. Se las pedimos por mail después de la compra y publicamos todas las que lo autorizan.</p>';

    // La tienda trae la descripcion dos veces (compu y celular): va debajo de cada una
    document.querySelectorAll('.product-vip__description').forEach(function (d) {
      var caja = d.closest('.cxd') || d, s = document.createElement('section');
      s.className = 'cxr' + (d.classList.contains('uk-visible@m') ? ' uk-visible@m' : '');
      s.innerHTML = html;
      caja.insertAdjacentElement('afterend', s);
    });
    document.querySelector('.cxr-s').addEventListener('click', function (e) {
      e.preventDefault();
      [].some.call(document.querySelectorAll('.cxr'), function (s) {
        if (!s.offsetParent) return false;
        s.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return true;
      });
    });
  }

  function datosParaGoogle() {
    if (typeof s_producto === 'undefined' || typeof p_nombre === 'undefined') return;
    var canonical = document.querySelector('link[rel="canonical"]');
    var url = canonical ? canonical.href : location.origin + location.pathname.replace(/\/$/, '');
    var meta = document.querySelector('meta[name="description"]');

    var fotos = [];
    if (typeof i_link_principal !== 'undefined' && i_link_principal) fotos.push(i_link_principal);
    document.querySelectorAll('.product-vip__images-grid-mini-image').forEach(function (img) {
      var src = img.getAttribute('data-src') || img.getAttribute('src');
      if (src && fotos.indexOf(src) == -1) fotos.push(src);
    });

    // Precio y stock de cada variante (talle/color)
    var precios = [], hayStock = false;
    stock.forEach(function (v) {
      if (!v.s_mostrar_precio) return;
      precios.push(Number(v.s_oferta ? v.s_precio_oferta : v.s_precio));
      if (v.s_ilimitado || v.s_cantidad > 0) hayStock = true;
    });
    if (!precios.length) precios.push(Number(s_producto.precio));
    var min = Math.min.apply(null, precios), max = Math.max.apply(null, precios);
    // (s_producto.stock no sirve: la tienda lo cambia al cargar la pagina)
    var disponible = hayStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';

    var oferta = {
      '@type': min == max ? 'Offer' : 'AggregateOffer',
      url: url,
      priceCurrency: 'ARS',
      availability: disponible,
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: 'Canamo' },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'AR',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 10,
        returnMethod: 'https://schema.org/ReturnByMail',
        // El cliente paga un envio del cambio (o lo trae sin cargo al local)
        returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility'
      },
      // Envio a domicilio: el costo real depende del codigo postal;
      // $13.000 cubre casi todo el pais. Despacho 2 a 8 dias habiles.
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: 13000, currency: 'ARS' },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'AR' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 8, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 7, unitCode: 'DAY' }
        }
      }
    };
    if (min == max) {
      oferta.price = min;
      if (s_producto.precio_anterior > min) {
        oferta.priceSpecification = {
          '@type': 'UnitPriceSpecification',
          priceType: 'https://schema.org/StrikethroughPrice',
          price: Number(s_producto.precio_anterior),
          priceCurrency: 'ARS'
        };
      }
    } else {
      oferta.lowPrice = min;
      oferta.highPrice = max;
      oferta.offerCount = precios.length;
    }

    var producto = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p_nombre,
      url: url,
      image: fotos,
      brand: { '@type': 'Brand', name: 'Canamo' },
      offers: oferta
    };
    if (meta && meta.content) producto.description = meta.content;
    if (stock[0] && stock[0].idStock) producto.sku = String(stock[0].idStock);
    // Opiniones reales de este producto (las mismas que se ven en la ficha)
    var op = resenasDe(location.pathname);
    if (op.length) {
      producto.aggregateRating = { '@type': 'AggregateRating', ratingValue: promedioDe(op), reviewCount: op.length, bestRating: 5, worstRating: 1 };
      producto.review = op.map(function (r) {
        var v = { '@type': 'Review', author: { '@type': 'Person', name: r[0] }, datePublished: r[2],
          reviewRating: { '@type': 'Rating', ratingValue: r[1], bestRating: 5, worstRating: 1 } };
        if (r[4]) v.reviewBody = r[4];
        return v;
      });
    }

    // Ruta: Inicio > Categoria > Producto
    var migas = [], pos = 1;
    document.querySelectorAll('.product-vip__breadcrumb .breadcrumb__link').forEach(function (a, i, todos) {
      var nombre = a.textContent.trim();
      if (!nombre) return;
      migas.push({ '@type': 'ListItem', position: pos++, name: nombre, item: i == todos.length - 1 ? url : a.href });
    });

    agregar(producto);
    if (migas.length > 1) agregar({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: migas });

    function agregar(datos) {
      var s = document.createElement('script');
      s.type = 'application/ld+json';
      s.textContent = JSON.stringify(datos);
      document.head.appendChild(s);
    }
  }
})();

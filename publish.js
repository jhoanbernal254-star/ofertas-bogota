/* Formulario "Publica tu negocio": 5 pasos. */
(function () {
  'use strict';
  var PB = window.PB, C = PB.C, $ = PB.$, el = PB.el, state = PB.state;
  var TIERS = ['pequeno', 'mediano', 'destacado', 'premium'];

  var W = PB.wiz = { step: 1, tier: 'destacado', days: 30, need: false, pieces: 1, promo: false, pal: 0, cats: [], file: null, fileURL: null, fileDims: null, file2: null, fileTop: null, fileTopURL: null, fileTopDims: null, busy: false, acct: 'up', pending: false };
  function designOnly() { return W.tier === ''; }
  function wantsDesign() { return W.need || designOnly(); }
  function effFile() { return wantsDesign() ? W.file2 : W.file; }

  function totals() {
    var c = PB.cfg();
    var space = W.tier ? C.priceFor(c.prices[W.tier], W.days) : 0;
    var promo = !!(W.tier && PB.launchOn());
    var pieces = wantsDesign() ? W.pieces : 0;
    return { space: space, promo: promo, pieces: pieces, design: C.designCost(pieces, c.designPrice), total: (promo ? 0 : space) + C.designCost(pieces, c.designPrice), c: c };
  }
  function vals() {
    return {
      brand: $('f-brand').value.trim(), headline: $('f-head').value.trim(), body: $('f-body').value.trim(),
      offer: $('f-offer').value.trim(), hours: $('f-hours').value.trim(),
      loc: $('f-loc').value, barrio: $('f-barrio').value.trim(), addr: $('f-addr').value.trim(),
      catOther: $('f-catother').value.trim(), legal: $('f-legal').value.trim(), doc: $('f-doc').value.trim(), wa: $('f-wa').value, phone: $('f-phone').value, mail: $('f-email').value, web: $('f-web').value, brief: $('f-brief').value.trim()
    };
  }

  // ---------- Pasos ----------
  function renderSteps() {
    Array.prototype.forEach.call(document.querySelectorAll('#form .wstep'), function (s) { s.hidden = Number(s.getAttribute('data-step')) !== W.step; });
    Array.prototype.forEach.call($('wprog').children, function (li) {
      var n = Number(li.getAttribute('data-step'));
      li.className = n === W.step ? 'on' : (n < W.step ? 'done' : '');
      if (n === W.step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $('wBack').hidden = W.step === 1;
    $('wNext').hidden = W.step === 5;
    $('payBtn').hidden = W.step !== 5;
  }
  PB.wizPick = function (tier, days, need) {
    if (tier !== undefined && tier !== null) W.tier = tier;
    if (days) W.days = days;
    if (need) W.need = true;
    W.step = 1;
    PB.renderWizard();
  };

  function bad(step, text, id) {
    W.step = step; renderSteps();
    PB.setMsg($('msg'), text, 'err');
    if (id) { var n = $(id); if (n) n.focus(); }
    return false;
  }
  // Devuelve true si el paso está completo; si no, muestra el mensaje y se queda en él.
  function validate(step) {
    var v = vals();
    var only = designOnly();
    if (step === 1) {
      if (v.brand.length < 2) return bad(1, 'Escribe el nombre de tu negocio.', 'f-brand');
      if (!only && !wantsDesign() && !W.file && v.headline.length < 3) return bad(1, 'Escribe el título de tu anuncio (mínimo 3 letras), o sube tu diseño en el paso 4.', 'f-head');
      if (v.doc && v.doc.replace(/\D/g, '').length < 5) return bad(1, 'La cédula o NIT parece incompleta. Puedes dejarla vacía.', 'f-doc');
      var wa = PB.normPhone(v.wa), ph = PB.normPhone(v.phone), ml = PB.normMail(v.mail), wb = PB.normWeb(v.web);
      if (wa === null) return bad(1, 'El WhatsApp no parece válido. Escribe solo el número.', 'f-wa');
      if (ph === null) return bad(1, 'El teléfono no parece válido.', 'f-phone');
      if (ml === null) return bad(1, 'El correo no parece válido.', 'f-email');
      if (wb === null) return bad(1, 'El sitio web no parece válido.', 'f-web');
      if (!wa && !ph && !ml && !wb) return bad(1, 'Pon al menos una forma de contacto.', 'f-wa');
    }
    if (step === 2 && !only) {
      if (!v.loc) return bad(2, 'Elige la localidad o el municipio.', 'f-loc');
      if (!W.cats.length) return bad(2, 'Elige al menos una categoría.', null);
      if (W.cats.indexOf(C.OTHER) >= 0 && v.catOther.length < 3) return bad(2, 'Cuéntanos cuál es tu sector (escríbelo en el cuadro que apareció).', 'f-catother');
    }
    if (step === 3 && W.tier && PB.capLeft(W.tier) === 0) return bad(3, 'Ese espacio no tiene cupos. Elige otro.', null);
    if (step === 4) {
      if (wantsDesign()) { if (v.brief.length < 10) return bad(4, 'Cuéntanos qué necesitas para el diseño (mínimo 10 letras).', 'f-brief'); }
      else if (!only && !W.file) return bad(4, 'Sube tu imagen, o elige "Necesito un diseño".', 'f-file');
      if (!only && C.hasTop(W.tier) && !wantsDesign() && !W.fileTop) return bad(4, 'Sube también la imagen del banner de arriba (1600 × 320 px), o elige "Necesito un diseño".', 'f-file-top');
    }
    if (step === 5 && !$('x-terms').checked) return bad(5, 'Acepta las condiciones para continuar.', 'x-terms');
    PB.setMsg($('msg'), '', '');
    return true;
  }
  function goStep(n) { W.step = n; saveDraft(); renderSteps(); PB.renderWizard(); window.scrollTo(0, 0); }

  // ---------- Dibujo ----------
  function renderCats() {
    var box = $('catPick'); box.textContent = '';
    C.categorias.forEach(function (name) {
      var on = W.cats.indexOf(name) >= 0;
      var b = el('button', 'cp'); b.type = 'button';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.disabled = !on && W.cats.length >= C.maxCats;
      b.appendChild(PB.ic(PB.catIcon(name))); b.appendChild(el('span', '', name));
      b.addEventListener('click', function () {
        var i = W.cats.indexOf(name);
        if (i >= 0) W.cats.splice(i, 1); else if (W.cats.length < C.maxCats) W.cats.push(name);
        PB.renderWizard();
      });
      box.appendChild(b);
    });
  }
  function renderPlans() {
    var box = $('plans'); box.textContent = '';
    var c = PB.cfg();
    TIERS.forEach(function (t) {
      var left = PB.capLeft(t);
      var b = el('button', 'plan'); b.type = 'button';
      b.appendChild(el('b', '', C.tiers[t].label));
      var pr = el('span', 'pr');
      if (PB.launchOn()) pr.appendChild(PB.priceNode(C.priceFor(c.prices[t], W.days)));
      else { pr.appendChild(document.createTextNode(PB.money(C.priceFor(c.prices[t], W.days)))); if (C.discPct(W.days) > 0) { pr.appendChild(document.createTextNode(' ')); pr.appendChild(el('s', '', PB.money(C.listFor(c.prices[t], W.days)))); } }
      b.appendChild(pr);
      b.appendChild(el('small', '', left === Infinity ? C.tiers[t].note : (left > 0 ? 'Quedan ' + left + ' de ' + c.caps[t] + ' cupos' : 'Sin cupos por ahora')));
      b.appendChild(el('small', 'size', 'Medida: ' + C.sizeLabel(t)));
      b.disabled = left === 0;
      b.setAttribute('aria-pressed', W.tier === t ? 'true' : 'false');
      b.addEventListener('click', function () { W.tier = t; PB.renderWizard(); });
      box.appendChild(b);
    });
    var d = el('button', 'plan'); d.type = 'button';
    d.appendChild(el('b', '', 'Solo diseño'));
    d.appendChild(el('span', 'pr', 'Desde ' + PB.money(c.designPrice)));
    d.appendChild(el('small', '', 'Te creamos la pieza, sin publicar'));
    d.setAttribute('aria-pressed', designOnly() ? 'true' : 'false');
    d.addEventListener('click', function () { W.tier = ''; if (W.pieces < 1) W.pieces = 1; PB.renderWizard(); });
    box.appendChild(d);
  }
  function previewAd() {
    var v = vals(), f = effFile();
    var tier = W.tier || 'destacado';
    return {
      id: 'preview', tier: tier, brand: v.brand || 'Tu negocio',
      headline: (W.file && !wantsDesign()) ? '' : (v.headline || 'Título de tu anuncio'),
      body: v.body || 'Cuenta qué ofreces, horarios o promociones.',
      cats: W.cats.length ? W.cats : ['Otros sectores'], catOther: v.catOther, localidad: v.loc || 'Localidad', barrio: v.barrio, offer: v.offer, pal: W.pal,
      media: (W.file && !wantsDesign()) ? { url: W.fileURL, type: 'image' } : null, f: f
    };
  }
  function renderPreview() {
    var box = $('preview'); box.textContent = '';
    $('pvWrap').hidden = designOnly();
    if (designOnly()) return;
    var ad = previewAd();
    if (false) { var t = el('div', 'tile'); t.appendChild(PB.poster(ad, {})); box.appendChild(t); }
    else {
      var card = PB.bizCard(ad); card.removeAttribute('href'); card.tabIndex = -1; card.style.pointerEvents = 'none';
      if (C.hasTop(W.tier) && W.fileTop && W.fileTopURL && !wantsDesign()) {
        box.appendChild(el('p', 'fine', 'Imagen 1 · así se verá tu tarjeta:'));
        box.appendChild(card);
        box.appendChild(el('p', 'fine', 'Imagen 2 · así se verá arriba de todas las páginas:'));
        var st = el('div', 'pv-top'); var im = document.createElement('img'); im.src = W.fileTopURL; im.alt = 'Banner de arriba'; st.appendChild(im); box.appendChild(st);
      } else box.appendChild(card);
    }
  }
  function renderSum() {
    var t = totals(), sum = $('sum'); sum.textContent = '';
    function row(a, b, cls) { var r = el('div', 'row' + (cls ? ' ' + cls : '')); r.appendChild(el('span', '', a)); r.appendChild(el('span', '', b)); sum.appendChild(r); }
    sum.appendChild(el('div', 'sum-h', t.total === 0 ? 'Total' : 'Total (se paga solo si aceptamos)'));
    sum.appendChild(el('div', 'sum-t', PB.money(t.total)));
    if (W.tier) {
      var dp = C.discPct(W.days);
      if (dp > 0) {
        var lst = C.listFor(t.c.prices[W.tier], W.days);
        row(C.tiers[W.tier].label + ' · ' + C.durLabel(W.days), PB.money(lst));
        row('Descuento ' + dp + '%', '-' + PB.money(lst - t.space));
      } else row(C.tiers[W.tier].label + ' · ' + C.durLabel(W.days), PB.money(t.space));
    }
    if (t.promo) row('Lanzamiento: espacio gratis hasta el ' + C.launchUntilLabel(state.config), '-' + PB.money(t.space));
    if (t.pieces) row('Diseño · ' + t.pieces + (t.pieces === 1 ? ' pieza' : ' piezas'), PB.money(t.design));
  }
  function renderRecap() {
    var v = vals(), t = totals(), box = $('recap'); box.textContent = '';
    function row(a, b) { if (!b) return; var r = el('div'); r.appendChild(el('span', '', a)); r.appendChild(el('span', '', b)); box.appendChild(r); }
    row('Negocio', v.brand); row('Contrato a nombre de', v.legal && (v.legal + (v.doc ? ' · ' + v.doc : '')));
    if (!designOnly()) {
      row('Título', (W.file && !wantsDesign()) ? '' : v.headline);
      row('Promoción', v.offer); row('Horario', v.hours);
      row('Ubicación', [v.addr, v.barrio, v.loc].filter(Boolean).join(' · '));
      row('Categorías', W.cats.map(function (x) { return x === C.OTHER && v.catOther ? 'Otros: ' + v.catOther : x; }).join(', '));
    }
    row('Contacto', [v.wa && 'WhatsApp ' + v.wa, v.phone && 'Tel ' + v.phone, v.mail, v.web].filter(Boolean).join(' · '));
    row('Diseño', wantsDesign() ? 'Lo creamos nosotros (' + t.pieces + (t.pieces === 1 ? ' pieza' : ' piezas') + ')' : (W.file ? 'Tu imagen: ' + W.file.name + (C.hasTop(W.tier) && W.fileTop ? ' · Banner de arriba: ' + W.fileTop.name : '') : 'Sin imagen (tarjeta de color)'));
    if (W.tier) row('Espacio', C.tiers[W.tier].label + ' · ' + C.durLabel(W.days));
    row('Total', t.total === 0 ? 'Gratis' : PB.money(t.total));
  }

  PB.renderWizard = function () {
    var c = PB.cfg();
    renderAcct();
    $('verifyBox').hidden = verified(); $('verifyMail').textContent = state.user ? state.user.email : '';
    if (W.tier && PB.capLeft(W.tier) === 0) {
      var ok = TIERS.filter(function (t) { return PB.capLeft(t) > 0; })[0];
      W.tier = ok || '';
    }
    renderSteps();
    renderCats();
    var cob = $('catOtherBox'); cob.hidden = W.cats.indexOf(C.OTHER) < 0;
    // zonas según localidad
    var loc = $('f-loc').value, fb = $('f-barrio');
    fb.disabled = !loc;
    var dl = $('zonaList'); dl.textContent = '';
    (C.zonas[loc] || []).forEach(function (z) { var o = document.createElement('option'); o.value = z; dl.appendChild(o); });
    // paso 3
    var need = wantsDesign();
    $('optOwn').setAttribute('aria-pressed', need ? 'false' : 'true');
    $('optNeed').setAttribute('aria-pressed', need ? 'true' : 'false');
    $('optNeed').disabled = false;
    $('needNote').textContent = 'Nuestro equipo lo crea: ' + PB.money(c.designPrice) + ' una pieza, ' + PB.money(C.designCost(3, c.designPrice)) + ' tres, ' + PB.money(C.designCost(5, c.designPrice)) + ' cinco. Podrás pedir ajustes.';
    $('grpOwn').hidden = need;
    var dest = C.hasTop(W.tier);
    $('destNote').hidden = !dest; $('grpTop').hidden = !dest || need;
    var tp = C.topSize;
    $('topHint').textContent = 'JPG, PNG o WebP. Medida ideal: ' + tp.w + ' × ' + tp.h + ' px (muy ancha). Se muestra de lado a lado arriba de todas las páginas.';
    var swt = $('sizeWarnTop'), fdt = W.fileTopDims;
    if (dest && !need && fdt && Math.abs(fdt.w / fdt.h - tp.w / tp.h) / (tp.w / tp.h) > 0.06) {
      swt.hidden = false; swt.textContent = 'Tu imagen mide ' + fdt.w + ' × ' + fdt.h + ' px. Se recortará a ' + tp.w + ' × ' + tp.h + ' px. Súbela con esa medida para que no se corte.';
    } else swt.hidden = true;
    var lm = $('lblMain'); lm.hidden = !dest;
    lm.textContent = 'Imagen 1 · Tarjeta del ' + (W.tier ? C.tiers[W.tier].label : '') + ' (' + (W.tier ? C.tiers[W.tier].size.w + ' × ' + C.tiers[W.tier].size.h + ' px' : '') + '): portada, ofertas y directorio';
    $('lblTop').textContent = 'Imagen 2 · Banner de arriba, de lado a lado (' + C.topSize.w + ' × ' + C.topSize.h + ' px)';
    var tm = $('thumbMain'); tm.hidden = !W.file || !W.fileURL; if (W.file && W.fileURL) tm.src = W.fileURL;
    var tt = $('thumbTop'); tt.hidden = !W.fileTop || !W.fileTopURL; if (W.fileTop && W.fileTopURL) tt.src = W.fileTopURL;
    $('pickedTop').hidden = !W.fileTop;
    if (W.fileTop) $('pickedTopName').textContent = W.fileTop.name + ' · ' + (W.fileTop.size / 1048576).toFixed(1) + ' MB';
    $('designMore').hidden = !need;
    var pc = $('pieces'); pc.textContent = '';
    var minP = dest ? 2 : 1; if (need && W.pieces < minP) W.pieces = minP;
    for (var i = minP; i <= C.design.maxPieces; i++) (function (n) {
      var b = el('button', 'chip', n + (n === 1 ? ' pieza' : ' piezas')); b.type = 'button';
      b.setAttribute('aria-pressed', W.pieces === n ? 'true' : 'false');
      b.addEventListener('click', function () { W.pieces = n; PB.renderWizard(); });
      pc.appendChild(b);
    })(i);
    var tz = W.tier ? C.tiers[W.tier].size : null;
    $('fileHint').textContent = 'JPG, PNG o WebP de hasta ' + C.limits.imageMB + ' MB.' + (tz ? ' Medida ideal para tu espacio: ' + tz.w + ' × ' + tz.h + ' px. Si es de otro tamaño, la recortamos al centro.' : '');
    var sw = $('sizeWarn'), fd = W.fileDims;
    if (tz && fd && !need && Math.abs(fd.w / fd.h - tz.w / tz.h) / (tz.w / tz.h) > 0.06) {
      sw.hidden = false;
      sw.textContent = 'Tu imagen mide ' + fd.w + ' × ' + fd.h + ' px. Se recortará para ajustarse a ' + tz.w + ' × ' + tz.h + ' px. Revisa la vista previa o súbela con esa medida.';
    } else sw.hidden = true;
    $('picked').hidden = !W.file;
    if (W.file) $('pickedName').textContent = W.file.name + ' · ' + (W.file.size / 1048576).toFixed(1) + ' MB';
    // paso 4
    $('durBox').hidden = designOnly();
    var du = $('durs'); du.textContent = '';
    C.durations.forEach(function (d) {
      var b = el('button', 'chip', d.label + (W.tier ? ' · ' + (PB.launchOn() ? '$0' : PB.money(C.priceFor(c.prices[W.tier], d.days))) : '') + (C.discPct(d.days) ? ' (-' + C.discPct(d.days) + '%)' : '')); b.type = 'button';
      b.setAttribute('aria-pressed', W.days === d.days ? 'true' : 'false');
      b.addEventListener('click', function () { W.days = d.days; PB.renderWizard(); });
      du.appendChild(b);
    });
    renderPlans();
    // paso 5
    renderRecap(); renderSum(); renderPreview();
  };

  // ---------- Archivo ----------
  function checkFile(f, msgNode) {
    if (!/^image\//.test(f.type)) { PB.setMsg(msgNode, 'Ese archivo no sirve. Sube una imagen.', 'err'); return false; }
    if (f.size > C.limits.imageMB * 1048576) { PB.setMsg(msgNode, 'El archivo pesa ' + (f.size / 1048576).toFixed(1) + ' MB. El máximo es ' + C.limits.imageMB + ' MB.', 'err'); return false; }
    return true;
  }
  PB.checkFile = checkFile;
  function clearFile() {
    if (W.fileURL) URL.revokeObjectURL(W.fileURL);
    W.file = null; W.fileURL = null; W.fileDims = null; $('f-file').value = '';
    PB.renderWizard();
  }
  function clearTop() {
    if (W.fileTopURL) URL.revokeObjectURL(W.fileTopURL);
    W.fileTop = null; W.fileTopURL = null; W.fileTopDims = null; $('f-file-top').value = '';
    PB.renderWizard();
  }
  function resetAll() {
    clearFile(); clearTop();
    $('form').reset();
    ['c-brand:40', 'c-head:60', 'c-body:1000', 'c-offer:60', 'c-hours:70', 'c-barrio:60', 'c-addr:100', 'c-brief:400'].forEach(function (s) { var p = s.split(':'); $(p[0]).textContent = '0/' + p[1]; });
    W.step = 1; W.need = false; W.cats = []; W.promo = false; W.file2 = null; W.pieces = 1;
    PB.renderWizard();
  }

  async function submit() {
    if (W.busy) return;
    for (var s = 1; s <= 5; s++) if (!validate(s)) return;
    if (!state.user) {
      var am = $('msg'), mail = PB.normMail($('ac-mail').value), pass = $('ac-pass').value;
      if (!mail) { PB.setMsg(am, 'Escribe un correo válido para tu cuenta.', 'err'); $('ac-mail').focus(); return; }
      if (W.acct === 'up' && (pass.length < 8 || !/\d/.test(pass) || !/[A-Za-z]/.test(pass))) { PB.setMsg(am, 'La contraseña debe tener mínimo 8 caracteres, con letras y números.', 'err'); $('ac-pass').focus(); return; }
      if (!pass) { PB.setMsg(am, 'Escribe tu contraseña.', 'err'); $('ac-pass').focus(); return; }
      W.busy = true; $('payBtn').disabled = true;
      PB.setMsg(am, W.acct === 'up' ? 'Creando tu cuenta…' : 'Entrando…', '');
      try {
        if (W.acct === 'up') await PB.B.signUp(vals().legal || vals().brand, mail, pass); else await PB.B.signIn(mail, pass);
        for (var i = 0; i < 40 && !state.user; i++) await new Promise(function (r) { setTimeout(r, 100); });
      } catch (err) { PB.setMsg(am, PB.errText(err), 'err'); W.busy = false; $('payBtn').disabled = false; return; }
      W.busy = false; $('payBtn').disabled = false;
    }
    if (!verified()) {
      W.pending = true; saveDraft(); PB.renderWizard();
      PB.setMsg($('msg'), 'Cuenta lista. Te enviamos un correo para verificarla: ábrelo, toca el enlace y luego presiona "Ya verifiqué mi correo" aquí arriba. Tu solicitud se envía sola.', 'ok');
      window.scrollTo(0, 0); return;
    }
    var v = vals(), only = designOnly(), design = wantsDesign(), t = totals(), file = effFile(), msg = $('msg');
    W.busy = true; $('payBtn').disabled = true;
    $('prog').hidden = !file; $('progFill').style.width = '0%';
    PB.setMsg(msg, file ? 'Preparando tu imagen…' : 'Enviando tu solicitud…', '');
    try {
      var res = await PB.B.sendRequest({
        tier: W.tier, days: W.days, designPieces: design ? W.pieces : 0, designBrief: design ? v.brief : '',
        usePromo: false,
        legalName: v.legal, docId: v.doc, brand: v.brand, headline: (only || (W.file && !design)) ? '' : v.headline, body: only ? '' : v.body,
        offer: only ? '' : v.offer, catOther: only ? '' : v.catOther, hours: only ? '' : v.hours,
        cats: only ? [] : W.cats.slice(), categoria: only ? '' : W.cats[0], localidad: only ? '' : v.loc,
        barrio: v.barrio, address: v.addr,
        whatsapp: PB.normPhone(v.wa) || '', phone: PB.normPhone(v.phone) || '', mail: PB.normMail(v.mail) || '', web: PB.normWeb(v.web) || '',
        pal: W.pal, file: file, fileTop: (C.hasTop(W.tier) && !design) ? W.fileTop : null
      }, function (p) { $('progFill').style.width = p + '%'; });
      PB.setMsg(msg, '', '');
      clearDraft(); W.pending = false;
      state.payOrder = res.orderId;
      resetAll();
      location.hash = '#pago';
    } catch (err) { PB.setMsg(msg, PB.errText(err), 'err'); }
    W.busy = false; $('payBtn').disabled = false; $('prog').hidden = true;
  }

  // ---------- Borrador (se guarda en este navegador; no incluye cédula/NIT ni la imagen) ----------
  var DRAFT = 'pb-draft-v1', DF = ['f-brand', 'f-head', 'f-body', 'f-offer', 'f-catother', 'f-hours', 'f-loc', 'f-barrio', 'f-addr', 'f-legal', 'f-wa', 'f-phone', 'f-email', 'f-web', 'f-brief'], dTimer = null;
  function saveDraft() {
    try {
      var d = { t: Date.now(), f: {}, tier: W.tier, days: W.days, need: W.need, pieces: W.pieces, pal: W.pal, cats: W.cats, step: Math.min(W.step, 5) };
      DF.forEach(function (id) { d.f[id] = $(id).value; });
      localStorage.setItem(DRAFT, JSON.stringify(d));
    } catch (e) {}
  }
  function clearDraft() { try { localStorage.removeItem(DRAFT); } catch (e) {} }
  function restoreDraft() {
    try {
      var d = JSON.parse(localStorage.getItem(DRAFT) || 'null');
      if (!d || Date.now() - d.t > 7 * 86400000) { clearDraft(); return; }
      DF.forEach(function (id) { if (d.f[id] != null && $(id)) { $(id).value = d.f[id]; $(id).dispatchEvent(new Event('input')); } });
      if (d.tier !== undefined) W.tier = d.tier;
      if (d.days) W.days = d.days;
      W.need = !!d.need; if (d.pieces) W.pieces = d.pieces; if (d.pal >= 0) W.pal = d.pal;
      W.cats = Array.isArray(d.cats) ? d.cats.slice(0, C.maxCats || 3) : [];
      if (d.step >= 1 && d.step <= 5) W.step = d.step;
    } catch (e) {}
  }
  function schedDraft() { clearTimeout(dTimer); dTimer = setTimeout(saveDraft, 400); }
  function renderAcct() {
    var out = !state.user;
    $('acctBox').hidden = !out; $('acctIntro').hidden = !out;
    $('acMode-up').setAttribute('aria-pressed', W.acct === 'up' ? 'true' : 'false');
    $('acMode-in').setAttribute('aria-pressed', W.acct === 'in' ? 'true' : 'false');
    $('acHint').hidden = W.acct !== 'up';
    $('ac-pass').setAttribute('autocomplete', W.acct === 'up' ? 'new-password' : 'current-password');
  }

  // ---------- Conexión ----------
  function verified() { return !state.user || state.user.emailVerified !== false; }
  PB.initPublish = function () {
    $('verifyResend').addEventListener('click', async function () {
      try { await PB.B.resendVerification(); PB.setMsg($('verifyMsg'), 'Te enviamos el correo de nuevo.', 'ok'); } catch (e) { PB.setMsg($('verifyMsg'), PB.errText(e), 'err'); }
    });
    $('verifyDone').addEventListener('click', async function () {
      try {
        await PB.B.refreshUser();
        if (!verified()) { PB.setMsg($('verifyMsg'), 'Todavía no aparece verificado. Abre el enlace del correo y vuelve a intentar.', 'err'); return; }
        PB.setMsg($('verifyMsg'), '¡Correo verificado!', 'ok');
        if (W.pending) { W.pending = false; submit(); } else PB.setMsg($('msg'), 'Listo. Ya puedes enviar tu solicitud.', 'ok');
      } catch (e) { PB.setMsg($('verifyMsg'), PB.errText(e), 'err'); }
    });
    PB.fillLocs($('f-loc'), 'Elige…');
    restoreDraft();
    $('form').addEventListener('input', schedDraft);
    $('form').addEventListener('change', schedDraft);
    $('acMode-up').addEventListener('click', function () { W.acct = 'up'; renderAcct(); });
    $('acMode-in').addEventListener('click', function () { W.acct = 'in'; renderAcct(); });
    var pk = PB.takePick(); if (pk) { if (pk.tier !== undefined && pk.tier !== null) W.tier = pk.tier; if (pk.days) W.days = pk.days; if (pk.need) W.need = true; }
    var pl = $('pals');
    C.palettes.forEach(function (p, i) {
      var b = el('button', 'sw'); b.type = 'button'; b.style.background = p.bg; b.title = p.n;
      b.setAttribute('aria-label', 'Color ' + p.n); b.setAttribute('aria-pressed', i === W.pal ? 'true' : 'false');
      b.addEventListener('click', function () {
        W.pal = i;
        Array.prototype.forEach.call(pl.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        renderPreview();
      });
      pl.appendChild(b);
    });
    [['f-brand', 'c-brand', 40], ['f-head', 'c-head', 60], ['f-body', 'c-body', 1000], ['f-offer', 'c-offer', 60], ['f-catother', 'c-catother', 40], ['f-hours', 'c-hours', 70], ['f-barrio', 'c-barrio', 60], ['f-addr', 'c-addr', 100], ['f-brief', 'c-brief', 400]].forEach(function (f) {
      $(f[0]).addEventListener('input', function () { $(f[1]).textContent = $(f[0]).value.length + '/' + f[2]; renderPreview(); renderRecap(); });
    });
    $('f-loc').addEventListener('input', function () { $('f-barrio').value = ''; PB.renderWizard(); });
    $('optOwn').addEventListener('click', function () { W.need = false; if (designOnly()) W.tier = 'pequeno'; PB.renderWizard(); });
    $('optNeed').addEventListener('click', function () { W.need = true; PB.renderWizard(); });
    $('termsText').textContent = C.terms || '';
    $('f-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) { clearFile(); return; }
      if (!checkFile(f, $('msg'))) { clearFile(); return; }
      if (W.fileURL) URL.revokeObjectURL(W.fileURL);
      W.file = f; W.fileURL = URL.createObjectURL(f); W.fileDims = null;
      (function (url) { var im = new Image(); im.onload = function () { if (W.fileURL === url) { W.fileDims = { w: im.naturalWidth, h: im.naturalHeight }; PB.renderWizard(); } }; im.src = url; })(W.fileURL);
      PB.setMsg($('msg'), '', '');
      PB.renderWizard();
    });
    $('f-file2').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (f && !checkFile(f, $('msg'))) { e.target.value = ''; W.file2 = null; return; }
      W.file2 = f || null; PB.setMsg($('msg'), '', '');
    });
    $('clearFile').addEventListener('click', clearFile);
    $('clearTop').addEventListener('click', clearTop);
    $('f-file-top').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) { W.fileTop = null; PB.renderWizard(); return; }
      if (!checkFile(f, $('msg'))) { e.target.value = ''; W.fileTop = null; return; }
      PB.setMsg($('msg'), '', '');
      if (W.fileTopURL) URL.revokeObjectURL(W.fileTopURL);
      W.fileTop = f; W.fileTopURL = URL.createObjectURL(f); W.fileTopDims = null;
      (function (url) { var im = new Image(); im.onload = function () { if (W.fileTopURL === url) { W.fileTopDims = { w: im.naturalWidth, h: im.naturalHeight }; PB.renderWizard(); } }; im.src = url; })(W.fileTopURL);
      PB.renderWizard();
    });
    $('wNext').addEventListener('click', function () { if (validate(W.step)) goStep(W.step + 1); });
    $('wBack').addEventListener('click', function () { PB.setMsg($('msg'), '', ''); goStep(Math.max(1, W.step - 1)); });
    $('form').addEventListener('submit', function (e) { e.preventDefault(); if (W.step < 5) { if (validate(W.step)) goStep(W.step + 1); return; } submit(); });
    $('wprog').addEventListener('click', function (e) {
      var li = e.target.closest('li'); if (!li) return;
      var n = Number(li.getAttribute('data-step'));
      if (n < W.step) goStep(n);
    });
  };
})();

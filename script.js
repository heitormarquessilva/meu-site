// Triângulos que se juntam em formas conforme a pessoa rola a página:
// pino de mapa (ser encontrado), 73% (o dado), 1, 2, 3 (os passos), HS e balão (a conversa).
// Os triângulos nunca passam atrás de texto: fora das formas, eles somem.
(function () {
  var parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Título palavra por palavra
  var titulo = document.querySelector('h1'), ordem = 0;
  if (!parado) (function separar(no) {
    Array.prototype.slice.call(no.childNodes).forEach(function (f) {
      if (f.nodeType === 1) { separar(f); return; }
      if (f.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      f.textContent.split(/(\s+)/).forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
        var w = document.createElement('span');
        w.className = 'palavra'; w.style.animationDelay = (ordem++ * 0.09) + 's'; w.textContent = p;
        frag.appendChild(w);
      });
      no.replaceChild(frag, f);
    });
  })(titulo);

  // O botão flutuante some quando já existe um botão de WhatsApp na tela
  var flutua = document.querySelector('.flutua');
  if ('IntersectionObserver' in window) {
    var visiveis = new Set();
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) { visiveis[e.isIntersecting ? 'add' : 'delete'](e.target); });
      flutua.classList.toggle('some', visiveis.size > 0);
    });
    document.querySelectorAll('.btn').forEach(function (b) { obs.observe(b); });
  }

  // "Como funciona": destaca o passo que está no meio da tela e troca o número
  var passos = Array.prototype.slice.call(document.querySelectorAll('.passos li'));
  var presoForma = document.querySelector('.preso .forma');
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    passos[0].classList.add('atual');
    var obsPassos = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        passos.forEach(function (p, n) {
          p.classList.toggle('atual', p === e.target);
          if (p === e.target) presoForma.dataset.forma = 'passo' + (n + 1);
        });
        if (parado && N) quadro(0, true);
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    passos.forEach(function (p) { obsPassos.observe(p); });
  }

  // Exemplos: cada tela rola por dentro. No mouse, a tela só passa a rolar quando a pessoa
  // mexe o cursor em cima dela; assim, quem está só descendo a página não fica preso ali.
  var comMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.querySelectorAll('.rola').forEach(function (r) {
    var trilho = document.createElement('i'); trilho.className = 'trilho';
    r.parentNode.appendChild(trilho);
    function medir() {
      var parte = r.clientHeight / r.scrollHeight;
      trilho.hidden = !(parte < 0.98);
      trilho.style.height = Math.max(parte * r.clientHeight - 10, 18) + 'px';
      var sobra = r.clientHeight - trilho.offsetHeight - 10;
      trilho.style.top = r.offsetTop + 5 + sobra * r.scrollTop / Math.max(r.scrollHeight - r.clientHeight, 1) + 'px';
    }
    r.addEventListener('scroll', medir, { passive: true });
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(medir); ro.observe(r); ro.observe(r.firstElementChild); } else medir();
    if (!comMouse) return;
    var mx = null, my = null;
    r.style.overflowY = 'hidden';
    function soltar() { r.style.overflowY = 'auto'; }
    function prender() { r.style.overflowY = 'hidden'; mx = null; }
    r.addEventListener('pointermove', function (e) {
      if (mx !== null && (e.clientX !== mx || e.clientY !== my)) soltar();
      mx = e.clientX; my = e.clientY;
    }, { passive: true });
    r.addEventListener('pointerleave', function () { if (document.activeElement !== r) prender(); });
    r.addEventListener('focus', soltar); r.addEventListener('blur', prender);
  });

  // Uma espiada: na primeira vez que a tela aparece, ela desce um pouco e volta, para mostrar que rola
  if (!parado && 'IntersectionObserver' in window) {
    var obsEspiada = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        obsEspiada.unobserve(e.target);
        var r = e.target, inicio = null, largou = false, dist = r.clientHeight * 0.45;
        ['wheel', 'pointerdown', 'touchstart', 'keydown'].forEach(function (t) { r.addEventListener(t, function () { largou = true; }, { passive: true, once: true }); });
        requestAnimationFrame(function passo(t) {
          if (inicio === null) inicio = t;
          var k = Math.min((t - inicio) / 2200, 1);
          if (largou || (k === 0 && r.scrollTop > 0)) return;
          r.scrollTop = dist * (1 - Math.cos(k * Math.PI * 2)) / 2;
          if (k < 1) requestAnimationFrame(passo);
        });
      });
    }, { threshold: 0.9 });
    document.querySelectorAll('.janela .rola').forEach(function (r) { obsEspiada.observe(r); });
  }

  var tela = document.getElementById('campo'), ctx = tela.getContext('2d');
  var slots = Array.prototype.slice.call(document.querySelectorAll('.forma'));
  // Marinho e verde da marca, com azul, amarelo e coral em menor quantidade.
  // Cada forma tem a sua mistura; as cores passam de uma para a outra aos poucos.
  var MISTURA = [0.4, 0.66, 0.82, 0.93, 1];
  var PALETA = {
    base:  [[20, 33, 61], [25, 174, 84], [47, 107, 255], [240, 160, 20], [238, 88, 62]],
    hs:    [[20, 33, 61], [20, 33, 61], [47, 78, 140], [25, 174, 84], [84, 112, 170]],
    balao: [[16, 138, 64], [25, 174, 84], [20, 33, 61], [37, 200, 98], [11, 104, 50]]
  };
  var cor = PALETA.base.map(function (c) { return c.slice(); });
  // formas maiores pedem triângulos maiores para ficarem cheias
  var TAMANHO = { pino: 1.25, balao: 1.4 }, tam = 1.25;
  var rato = { x: -999, y: -999 };
  var L = 0, A = 0, N = 0, P = [], pontos = {}, anterior = null, topoAnterior = 0, ultimoScroll = window.scrollY;

  var DESENHO = {
    pino: function (c, w, h) {
      var r = Math.min(w * 0.43, h * 0.33), x = w / 2, y = r + h * 0.03;
      c.beginPath(); c.arc(x, y, r, Math.PI * 0.86, Math.PI * 0.14);
      c.quadraticCurveTo(x + r * 0.55, y + r * 1.15, x, h * 0.98);
      c.quadraticCurveTo(x - r * 0.55, y + r * 1.15, x + r * Math.cos(Math.PI * 0.86), y + r * Math.sin(Math.PI * 0.86));
      c.fill();
      c.globalCompositeOperation = 'destination-out';
      // estrela vazada no meio, igual à da logo; o traço arredonda as pontas
      c.lineJoin = 'round'; c.lineWidth = r * 0.2;
      c.beginPath();
      for (var i = 0; i < 10; i++) {
        var raio = r * (i % 2 ? 0.27 : 0.64), a = i * Math.PI / 5;
        c.lineTo(x + raio * Math.sin(a), y + r * 0.04 - raio * Math.cos(a));
      }
      c.closePath(); c.fill(); c.stroke();
    },
    numero: function (c, w, h) {
      c.font = '800 ' + (w * 0.48) + 'px "Bricolage Grotesque", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('73%', w / 2, h / 2, w);
    },
    balao: function (c, w, h) {
      var x = w / 2, y = h * 0.47, r = w * 0.43;
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x - r * 0.95, y + r * 0.25); c.lineTo(x - r * 1.08, y + r * 1.12); c.lineTo(x - r * 0.2, y + r * 0.95); c.fill();
      c.globalCompositeOperation = 'destination-out';
      [-0.45, 0, 0.45].forEach(function (d) { c.beginPath(); c.arc(x + r * d, y, r * 0.16, 0, 7); c.fill(); });
    }
  };

  DESENHO.hs = function (c, w, h) {
    c.lineWidth = w * 0.045;
    c.beginPath(); c.arc(w / 2, h / 2, w * 0.465, 0, 7); c.stroke();
    c.font = '800 ' + (w * 0.5) + 'px "Bricolage Grotesque", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('HS', w / 2, h * 0.52);
  };
  [1, 2, 3].forEach(function (n) {
    DESENHO['passo' + n] = function (c, w, h) {
      c.font = '800 ' + (h * 1.2) + 'px "Bricolage Grotesque", sans-serif';
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillText(String(n), 0, h * 0.94, w);
    };
  });

  // Sorteia pontos dentro do desenho; parte deles fica na borda, para a forma ficar nítida
  function amostrar(slot, nome) {
    var w = 300, h = Math.round(300 * slot.offsetHeight / slot.offsetWidth);
    var o = document.createElement('canvas'); o.width = w; o.height = h;
    var c = o.getContext('2d', { willReadFrequently: true });
    DESENHO[nome](c, w, h);
    var d = c.getImageData(0, 0, w, h).data, dentro = [], borda = [];
    function cheio(x, y) { return x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 128; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (cheio(x, y)) {
      dentro.push([x, y]);
      if (!cheio(x - 3, y) || !cheio(x + 3, y) || !cheio(x, y - 3) || !cheio(x, y + 3)) borda.push([x, y]);
    }
    var saida = [];
    for (var i = 0; i < N; i++) {
      var fonte = i % 2 ? borda : dentro, q = fonte[Math.random() * fonte.length | 0];
      saida.push([q[0] / w - 0.5, q[1] / h - 0.5]);
    }
    return saida;
  }

  function montar() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var larguraNova = document.documentElement.clientWidth;
    var mudou = larguraNova !== L;
    L = larguraNova; A = window.innerHeight;
    tela.width = L * dpr; tela.height = A * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!mudou) return;
    N = L < 700 ? 1300 : 2900;
    var berco = slots[0].getBoundingClientRect();    // nascem em volta do pino, longe do texto
    P = [];
    for (var i = 0; i < N; i++) P.push({
      x: berco.left + Math.random() * berco.width, y: berco.top + Math.random() * berco.height, o: 0,
      ang: Math.random() * 6.28, raio: 0.47 + Math.random() * 0.06,
      solto: i % 30 === 0,                            // estes ficam girando em volta da forma
      cor: (function (q) { return MISTURA.findIndex(function (m) { return q <= m; }); })(Math.random()),
      t: 1.7 + Math.random() * 2.5, g: Math.random() * 6.28,
      f: Math.random() * 6.28, z: Math.random() - 0.5,
      v: 0.045 + Math.random() * 0.06
    });
    pontos = {};
    slots.forEach(function (s) {
      if (!s.offsetWidth) return;
      var nomes = s === presoForma ? ['passo1', 'passo2', 'passo3'] : [s.dataset.forma];
      nomes.forEach(function (nome) { pontos[nome] = amostrar(s, nome); });
    });
  }

  function slotAtivo() {
    var melhor = null, area = 0.3;
    slots.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (!r.height) return;
      var v = (Math.min(r.bottom, A) - Math.max(r.top, 0)) / Math.min(r.height, A);
      if (v > area) { area = v; melhor = { s: s, r: r }; }
    });
    return melhor;
  }

  // mesma velocidade em aparelho rápido ou lento: o passo depende do tempo, não do quadro
  var antes = 0, ritmo = 1;
  function suave(k) { return 1 - Math.pow(1 - k, ritmo); }

  function quadro(agora, direto) {
    ritmo = Math.min(Math.max((agora - antes) / 16.7, 0.2), 12); antes = agora;
    var ativo = slotAtivo(), tempo = parado ? 0 : agora / 1000;
    var forma = ativo && pontos[ativo.s.dataset.forma], r = ativo && ativo.r;
    // quanto o lugar da forma andou na tela desde o último quadro
    var andou = ativo && ativo.s === anterior ? r.top - topoAnterior : 0;
    var rolou = window.scrollY - ultimoScroll; ultimoScroll = window.scrollY;
    anterior = ativo && ativo.s; topoAnterior = ativo ? r.top : 0;
    var giro = ativo && /numero|passo/.test(ativo.s.dataset.forma) ? 0 : Math.sin(tempo * 0.5) * 0.38;
    var cos = Math.cos(giro), sen = Math.sin(giro);
    var alvoCor = PALETA[ativo && ativo.s.dataset.forma] || PALETA.base;
    cor.forEach(function (c, n) { for (var k = 0; k < 3; k++) c[k] += (alvoCor[n][k] - c[k]) * (direto ? 1 : suave(0.05)); });
    if (ativo) tam += ((TAMANHO[ativo.s.dataset.forma] || 1) - tam) * (direto ? 1 : suave(0.05));
    var aperto = L < 700 ? 0.68 : 1;
    var caminhos = cor.map(function () { return [new Path2D(), new Path2D()]; }), algum = false;
    for (var i = 0; i < N; i++) {
      var p = P[i];
      // sem forma na tela: cada um cai devagar e some, e o texto fica limpo
      if (forma && p.o < 0.04) {                       // renasce já em volta da forma, sem cruzar o texto
        p.x = r.left + Math.random() * r.width; p.y = r.top + Math.random() * r.height;
      } else if (!forma) p.y -= rolou;
      p.o = direto ? (forma ? 1 : 0) : p.o + ((forma ? 1 : 0) - p.o) * suave(forma ? 0.06 : 0.14);
      if (p.o < 0.04) continue;
      algum = true;
      if (forma) {
        var q = forma[i], tx, ty;
        if (p.solto) {
          var an = p.ang + tempo * 0.06;
          tx = r.left + r.width * (0.5 + Math.cos(an) * p.raio);
          ty = r.top + r.height * (0.5 + Math.sin(an) * p.raio);
        } else {
          tx = r.left + r.width * (0.5 + q[0] * cos + p.z * 0.1 * sen) + Math.sin(tempo + p.f) * 1.6;
          ty = r.top + r.height * (0.5 + q[1]) + Math.cos(tempo * 0.8 + p.f) * 1.6;
        }
        // abre espaço em volta do mouse
        var dx = tx - rato.x, dy = ty - rato.y, d2 = dx * dx + dy * dy;
        if (d2 < 8100) { var d = Math.sqrt(d2) || 1, f = (90 - d) * 0.6; tx += dx / d * f; ty += dy / d * f; }
        p.y += andou;                                 // acompanha a rolagem junto com a página
        var k = direto ? 1 : suave(p.v);
        p.x += (tx - p.x) * k; p.y += (ty - p.y) * k;
      }
      var c = caminhos[p.cor][p.solto ? 0 : 1], t = p.t * p.o * tam * aperto, a = p.g + tempo * 0.2;
      for (var n = 0; n < 3; n++) {
        var px = p.x + Math.cos(a + n * 2.094) * t, py = p.y + Math.sin(a + n * 2.094) * t;
        n ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.closePath();
    }
    ctx.clearRect(0, 0, L, A);
    if (!algum) return;
    caminhos.forEach(function (par, n) {
      ctx.fillStyle = 'rgb(' + cor[n].map(Math.round).join(',') + ')';
      ctx.globalAlpha = 0.5; ctx.fill(par[0]);
      ctx.globalAlpha = 1; ctx.fill(par[1]);
    });
  }

  if (comMouse) {
    window.addEventListener('pointermove', function (e) { rato.x = e.clientX; rato.y = e.clientY; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { rato.x = rato.y = -999; });
  }

  function laco(agora) { quadro(agora); requestAnimationFrame(laco); }

  document.fonts.load('800 100px "Bricolage Grotesque"', 'HS73%1').catch(function () {}).then(function () {
    montar();
    document.documentElement.classList.add('pintou');
    window.addEventListener('resize', function () { montar(); if (parado) quadro(0, true); });
    if (parado) {                                    // sem movimento: desenha as formas já prontas
      quadro(0, true);
      window.addEventListener('scroll', function () { quadro(0, true); }, { passive: true });
    } else requestAnimationFrame(laco);
  });
})();

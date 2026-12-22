const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Menu na mobilu
const menu = document.querySelector('.menu');
const tlacitko = document.querySelector('.menu-tlacitko');
const prepni = (otevrit) => {
  menu.classList.toggle('rozbalene', otevrit);
  tlacitko.setAttribute('aria-expanded', otevrit);
  tlacitko.textContent = otevrit ? 'Zavřít' : 'Menu';
};
tlacitko.addEventListener('click', () => prepni(!menu.classList.contains('rozbalene')));
menu.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => prepni(false)));
menu.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('rozbalene')) { prepni(false); tlacitko.focus(); }
});
document.addEventListener('click', (e) => { if (!menu.contains(e.target)) prepni(false); });

// Menu podtrhne sekci, ve které návštěvník právě je
const odkazy = [...menu.querySelectorAll('nav a[href^="#"]')];
if (odkazy.length) {
  const sekce = odkazy.map((a) => document.querySelector(a.hash));
  let kliknuto = false;   // po kliknutí platí zvolená položka, dokud člověk sám neposune stránku
  const oznac = (i) => odkazy.forEach((a, j) => { if (i === j) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  const zjisti = () => {
    if (kliknuto) return;
    // rozhoduje čára ve 40 % okna; u konce stránky plynule sjede až dolů, aby přišly na řadu i krátké sekce O nás a Kontakt
    const zbyva = document.documentElement.scrollHeight - innerHeight - scrollY;
    const cara = innerHeight - Math.min(Math.max(zbyva, 0), innerHeight * 0.6);
    oznac(Math.max(0, sekce.findLastIndex((s) => s.getBoundingClientRect().top <= cara)));
  };
  odkazy.forEach((a, i) => a.addEventListener('click', () => { kliknuto = true; oznac(i); }));
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((u) => addEventListener(u, () => { kliknuto = false; }, { passive: true }));
  addEventListener('scroll', zjisti, { passive: true });
  addEventListener('resize', zjisti);
  const zAdresy = odkazy.findIndex((a) => a.hash === location.hash);
  if (zAdresy >= 0) { kliknuto = true; oznac(zAdresy); } else zjisti();
}

// Mobil: pruh za menu má barvu sekce, která pod ním právě projíždí, a mění se přesně na její hraně
const barevne = [...document.querySelectorAll('.noc, .plakaty, .kontakt')].map((el) => ({ el, barva: getComputedStyle(el).backgroundColor }));
const cervena = getComputedStyle(document.body).backgroundColor;
const snih = document.querySelector('.probehlo .snih');
const barvaListy = document.querySelector('meta[name="theme-color"]');
const uzky = matchMedia('(max-width: 820px)');
const obarviPruh = () => {
  if (!uzky.matches) return;
  const m = menu.getBoundingClientRect();
  const vrch = m.top - 8, vyska = m.height + 16;
  const useky = [];   // [barva, odkud, kam] shora dolů, v pixelech pruhu
  let konec = 0;
  for (const { el, barva } of barevne) {
    const o = el.getBoundingClientRect();
    let od = o.top;
    if (snih && el.matches('.plakaty')) { const s = snih.getBoundingClientRect(); od = s.top + s.height * 0.45; }   // bílá začíná už zasněženou vlnou
    const a = Math.max(od - vrch, 0), b = Math.min(o.bottom - vrch, vyska);
    if (b <= a) continue;
    if (useky.length && a < konec) useky[useky.length - 1][2] = a;
    else if (a > konec) useky.push([cervena, konec, a]);
    useky.push([barva, a, b]);
    konec = b;
  }
  if (konec < vyska) useky.push([cervena, konec, vyska]);
  menu.style.setProperty('--pruh', `linear-gradient(${useky.map(([c, a, b]) => `${c} ${a.toFixed(1)}px ${b.toFixed(1)}px`).join(',')})`);
  const uprostred = useky.find(([, , b]) => b > vyska / 2)[0];
  menu.classList.toggle('na-bile', uprostred === 'rgb(255, 255, 255)');
  if (barvaListy.content !== useky[0][0]) barvaListy.content = useky[0][0];   // horní lišta prohlížeče ladí s pruhem
};
addEventListener('scroll', obarviPruh, { passive: true });
addEventListener('resize', obarviPruh);
addEventListener('load', obarviPruh);
obarviPruh();

// Šňůra: provaz se prohne a každá věc visí přesně na něm
const PRUVES = 32;
const snura = document.querySelector('.snura ul');
if (snura) {
  snura.insertAdjacentHTML('beforeend',
    `<svg class="provaz" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 2Q50 ${2 + 2 * PRUVES} 100 2"/></svg>`);
  // na počítači se šířka letáků spočítá tak, aby se vešly všechny vedle sebe, i když nějaký přibude
  const veci = [...snura.querySelectorAll('li')];
  const celkem = veci.reduce((s, li) => s + Number(li.style.getPropertyValue('--s')), 0) + 2 * (veci.length + 1);
  snura.style.setProperty('--celkem', (celkem * 1.003).toFixed(2));
  // každá věc visí na dvou kolíčcích, tričko je má blíž u sebe
  const kolicky = veci.flatMap((li) => (li.classList.contains('pradlo') ? [0.3, 0.7] : [0.1, 0.9]).map((kde) => {
    const k = document.createElement('span');
    k.className = 'kolicek';
    k.setAttribute('aria-hidden', 'true');
    snura.append(k);
    return { k, li, kde };
  }));
  const poves = () => {
    const sirka = snura.offsetWidth;
    kolicky.forEach(({ k, li, kde }) => {
      const x = li.offsetLeft + li.offsetWidth * kde;
      const t = x / sirka;
      k.style.left = `${x.toFixed(1)}px`;
      k.style.top = `${(2 + 4 * PRUVES * t * (1 - t)).toFixed(1)}px`;
      k.hidden = !li.offsetWidth;   // tričko na mobilu není
    });
    snura.querySelectorAll('li').forEach((li) => {
      const t = (li.offsetLeft + li.offsetWidth / 2) / sirka;
      li.style.setProperty('--y', `${(4 * PRUVES * t * (1 - t)).toFixed(1)}px`);
    });
  };
  poves();
  addEventListener('resize', poves);
}

// Galerie na stránce akce: fotky 1.jpg, 2.jpg… podle čísla v data-fotky
const galerie = document.querySelector('.galerie');
if (galerie) {
  const pocet = Number(galerie.dataset.fotky);
  const { nazev } = galerie.dataset;
  galerie.insertAdjacentHTML('beforeend', pocet
    ? `<ul class="fotky">${Array.from({ length: pocet }, (_, i) => `<li><button type="button" data-letak="${i + 1}.jpg"><img src="${i + 1}.jpg" loading="lazy" alt="${nazev}, fotka ${i + 1}"></button></li>`).join('')}</ul>`
    : '<p>Fotky z akce sem brzy přidáme.</p>');
}

// Zvětšení letáků a fotek
const okno = document.createElement('dialog');
okno.setAttribute('aria-label', 'Zvětšený obrázek');
okno.innerHTML = '<button class="zavrit" type="button">Zavřít</button><img src="data:," alt=""><button class="zpet" type="button">Předchozí</button><button class="dal" type="button">Další</button>';
document.body.append(okno);
const velky = okno.querySelector('img');
const fotky = [...document.querySelectorAll('.fotky [data-letak]')];
let kolikata = -1;
const ukaz = (b) => {
  kolikata = fotky.indexOf(b);
  velky.src = b.dataset.letak;
  velky.alt = b.querySelector('img').alt.replace(' Zvětšit.', '');
  okno.querySelectorAll('.zpet,.dal').forEach((t) => { t.hidden = kolikata < 0 || fotky.length < 2; });
};
const listuj = (o) => { if (kolikata >= 0) ukaz(fotky[(kolikata + o + fotky.length) % fotky.length]); };
document.querySelectorAll('[data-letak]').forEach((b) => b.addEventListener('click', () => { ukaz(b); okno.showModal(); }));
okno.querySelector('.zpet').addEventListener('click', () => listuj(-1));
okno.querySelector('.dal').addEventListener('click', () => listuj(1));
okno.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') listuj(-1);
  if (e.key === 'ArrowRight') listuj(1);
});
okno.addEventListener('click', (e) => { if (e.target === okno || e.target.className === 'zavrit') okno.close(); });

// Okénka se rozsvítí jedno po druhém, když k nim návštěvník dojede. Pak si s nimi jde hrát.
const okynka = document.querySelector('.okynka');
if (okynka && (klid || !('IntersectionObserver' in window))) okynka.classList.add('sviti');
else if (okynka) {
  new IntersectionObserver((z, o) => {
    if (!z[0].isIntersecting) return;
    o.disconnect();
    okynka.classList.add('sviti');
    Promise.all([...okynka.querySelectorAll('.sklo')].flatMap((s) => s.getAnimations()).map((a) => a.finished))
      .then(() => hra(okynka), () => {});
  }, { threshold: 0.35 }).observe(okynka);
}

// Hra se světly: myš okénka přepíná přejetím, prst klepnutím nebo tažením do strany
function hra(okynka) {
  const VEN = 'cubic-bezier(.23,1,.32,1)';
  const skla = [...okynka.querySelectorAll('.sklo')];
  const zhasnuta = new Set();
  // každé přepnutí si vylosuje jeden způsob: [průběh světla, délka v ms]
  const ROZSVITIT = [[[1], 220], [[0.9, 0.35, 1], 420], [[0.3, 0.45, 1], 520]];
  const ZHASNOUT = [[[0], 200], [[0.25, 0.7, 0], 380], [[0.55, 0.4, 0], 520]];
  let navrat;

  const hvezdicka = (sklo) => {
    const [y1, x1, y2, x2] = getComputedStyle(sklo).clipPath.match(/[\d.]+/g).map(Number);
    const h = document.createElement('span');
    h.className = 'jiskra';
    h.style.left = `${x2 + (100 - x1 - x2) * (0.25 + Math.random() * 0.5)}%`;
    h.style.top = `${(sklo.offsetHeight / okynka.offsetHeight) * (y1 + (100 - y1 - y2) * 0.2)}%`;
    okynka.append(h);
    const strana = Math.random() < 0.5 ? -1 : 1;
    h.animate([
      { transform: 'translate(-50%,0) scale(.5)', opacity: 0 },
      { opacity: 1, offset: 0.25 },
      { transform: `translate(calc(-50% + ${strana * 14}px),-46px) rotate(${strana * 50}deg)`, opacity: 0 },
    ], { duration: 800, easing: VEN }).finished.finally(() => h.remove());
  };

  const prepniSvetlo = (sklo, jiskra = true) => {
    const rozsvitit = zhasnuta.has(sklo);
    if (rozsvitit) zhasnuta.delete(sklo); else zhasnuta.add(sklo);
    const zpusoby = rozsvitit ? ROZSVITIT : ZHASNOUT;
    const [prubeh, duration] = zpusoby[Math.floor(Math.random() * zpusoby.length)];
    const ted = getComputedStyle(sklo).opacity;   // naváže i uprostřed předchozího přepnutí
    sklo.getAnimations().forEach((a) => a.cancel());
    sklo.style.opacity = rozsvitit ? 1 : 0;
    sklo.animate({ opacity: [ted, ...prubeh] }, { duration, easing: 'ease-out' });
    if (rozsvitit && jiskra) hvezdicka(sklo);
    // po chvíli klidu se všechno zase samo rozsvítí
    clearTimeout(navrat);
    navrat = setTimeout(rozsvitVse, 2600);
  };
  const rozsvitVse = () => {
    [...zhasnuta].sort(() => Math.random() - 0.5).forEach((sklo, i) => {
      setTimeout(() => { if (zhasnuta.has(sklo)) prepniSvetlo(sklo, false); }, i * 140);
    });
  };

  const podPrstem = (e) => {
    const cil = document.elementFromPoint(e.clientX, e.clientY);
    return skla.includes(cil) ? cil : null;
  };
  let posledni = null;
  let tazeno = false;
  okynka.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'mouse' && skla.includes(e.target)) prepniSvetlo(e.target);
  });
  okynka.addEventListener('pointerdown', (e) => {
    tazeno = false;
    posledni = e.pointerType === 'mouse' ? null : podPrstem(e);
  });
  okynka.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') return;
    const sklo = podPrstem(e);
    if (!sklo || sklo === posledni) return;
    if (!tazeno && posledni) prepniSvetlo(posledni);
    tazeno = true;
    posledni = sklo;
    prepniSvetlo(sklo);
  });
  okynka.addEventListener('click', (e) => {
    if (!tazeno && skla.includes(e.target)) prepniSvetlo(e.target);
    tazeno = false;
  });
  okynka.classList.add('hraje');
}

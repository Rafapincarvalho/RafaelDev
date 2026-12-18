// Rafael Carvalho Portfolio — interactions
(function () {
  // ---------- THEME ----------
  const root = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');

  const savedTheme = localStorage.getItem('rc-theme') || 'dark';
  root.setAttribute('data-theme', savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const cur = root.getAttribute('data-theme');
      const next = cur === 'dark' ? 'light' : 'dark';

      root.setAttribute('data-theme', next);
      localStorage.setItem('rc-theme', next);
    });
  }

  // ---------- I18N ----------
  const langSwitch = document.getElementById('langSwitch');
  const langButtons = langSwitch ? langSwitch.querySelectorAll('.lang-btn') : [];
  let currentLang = localStorage.getItem('rc-lang') === 'en' ? 'en' : 'pt';

  function applyLang(lang) {
    currentLang = lang;

    document.documentElement.setAttribute('lang', lang);

    const dict = window.I18N && window.I18N[lang] ? window.I18N[lang] : window.I18N.pt;

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');

      if (dict[key]) {
        el.textContent = dict[key];
      }
    });

    langButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === lang);
    });

    localStorage.setItem('rc-lang', lang);
  }

  langButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      applyLang(btn.dataset.lang);
    });
  });

  applyLang(currentLang);

  // ---------- NAV scroll ----------
  const nav = document.getElementById('nav');

  function onScroll() {
    if (nav) {
      nav.classList.toggle('scrolled', window.scrollY > 24);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Burger ----------
  const burger = document.getElementById('burger');
  const navLinks = document.getElementById('navLinks');

  if (burger && navLinks) {
    burger.addEventListener('click', () => {
      navLinks.classList.toggle('open');
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
      });
    });
  }

  // ---------- Cursor blob ----------
  const blob = document.getElementById('cursorBlob');

  let bx = 0;
  let by = 0;
  let tx = 0;
  let ty = 0;

  document.addEventListener('mousemove', e => {
    tx = e.clientX;
    ty = e.clientY;
  });

  function tickBlob() {
    bx += (tx - bx) * 0.08;
    by += (ty - by) * 0.08;

    if (blob) {
      blob.style.transform = `translate(${bx}px, ${by}px) translate(-50%,-50%)`;
    }

    requestAnimationFrame(tickBlob);
  }

  tickBlob();

  // ---------- Reveal animations ----------
  const revealEls = document.querySelectorAll(
    '.section, .skill-card, .project-card, .timeline__item, .edu-card, .contact-item, .highlight, .download-card'
  );

  revealEls.forEach(el => {
    el.classList.add('reveal');
  });

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    // 0 e não uma percentagem: no telemóvel há secções tão altas que nunca chegariam a 12% visíveis.
    threshold: 0,
    rootMargin: '0px 0px -50px 0px'
  });

  revealEls.forEach(el => {
    revealObserver.observe(el);
  });

  // ---------- Filters (projects and skills) ----------
  document.querySelectorAll('[data-filter-for]').forEach(group => {
    const buttons = group.querySelectorAll('.filter');
    const cards = document.querySelectorAll(group.dataset.filterFor);

    buttons.forEach(btn => {
      btn.setAttribute('aria-pressed', btn.classList.contains('active'));

      btn.addEventListener('click', () => {
        buttons.forEach(other => {
          other.classList.toggle('active', other === btn);
          other.setAttribute('aria-pressed', other === btn);
        });

        cards.forEach(card => {
          const show = btn.dataset.filter === 'all' || card.dataset.cat === btn.dataset.filter;
          card.classList.toggle('hidden', !show);
        });
      });
    });
  });

  // ---------- Code samples ----------
  const KEYWORDS = {
    python: 'def return if elif else for in and or not is None True False import from class with as',
    js: 'const let return if else async await new throw function',
    csharp: 'public private class interface void bool float int string return if foreach for in new null true false continue using',
  };
  const COMMENT = { python: '#.*', js: '//.*', csharp: '//.*' };

  // Marca comentários, textos, números e palavras-chave; devolve nós DOM (sem innerHTML).
  function highlight(code, lang) {
    const keywords = new Set(KEYWORDS[lang].split(' '));
    const tokens = new RegExp(`(${COMMENT[lang]})|("[^"\\n]*"|'[^'\\n]*')|(\\b\\d[\\w.]*)|([A-Za-z_]\\w*)`, 'g');
    const out = document.createDocumentFragment();
    let last = 0;

    for (const match of code.matchAll(tokens)) {
      const [text, comment, string, number] = match;
      const type = comment ? 'com' : string ? 'str' : number ? 'num' : keywords.has(text) ? 'key' : '';
      if (!type) continue;

      const span = document.createElement('span');
      span.className = `tok-${type}`;
      span.textContent = text;
      out.append(code.slice(last, match.index), span);
      last = match.index + text.length;
    }

    out.append(code.slice(last));
    return out;
  }

  const samples = window.CODE_SAMPLES || [];
  const codeTabs = document.getElementById('codeTabs');
  const byId = id => document.getElementById(id);
  let activeSample = samples[0];

  function renderSample() {
    const lang = currentLang === 'en' ? 'en' : 'pt';
    const text = activeSample[lang];

    byId('codeTitle').textContent = text.title;
    byId('codeProblem').textContent = text.problem;
    byId('codeFile').textContent = activeSample.file;
    byId('codeBody').replaceChildren(highlight(activeSample.code, activeSample.lang));
    byId('codeBody').parentElement.scrollTo(0, 0);

    byId('codePoints').replaceChildren(...text.points.map(point => {
      const li = document.createElement('li');
      li.textContent = point;
      return li;
    }));

    const source = document.createElement(activeSample.repo ? 'a' : 'span');
    source.textContent = window.I18N[lang][activeSample.repo ? 'code.repo' : 'code.private'];
    if (activeSample.repo) {
      source.href = activeSample.repo;
      source.target = '_blank';
      source.rel = 'noopener';
    }
    byId('codeSource').replaceChildren(source);
    byId('codePanel').setAttribute('aria-labelledby', `tab-${activeSample.id}`);

    samples.forEach(sample => {
      const tab = byId(`tab-${sample.id}`);
      const selected = sample === activeSample;
      tab.querySelector('strong').textContent = sample[lang].title;
      tab.setAttribute('aria-selected', selected);
      tab.tabIndex = selected ? 0 : -1;
    });
  }

  function selectSample(sample) {
    activeSample = sample;
    renderSample();

    // Na faixa horizontal do telemóvel, mostra o separador escolhido (sem mexer no scroll da página).
    const tab = byId(`tab-${sample.id}`);
    codeTabs.scrollTo({ left: tab.offsetLeft - codeTabs.offsetLeft });
  }

  if (codeTabs && samples.length) {
    samples.forEach(sample => {
      const tab = document.createElement('button');
      const title = document.createElement('strong');
      const meta = document.createElement('span');

      tab.type = 'button';
      tab.id = `tab-${sample.id}`;
      tab.className = 'code-tab';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', 'codePanel');
      meta.textContent = `${sample.project} · ${sample.tech}`;
      tab.append(title, meta);
      tab.addEventListener('click', () => selectSample(sample));
      codeTabs.append(tab);
    });

    codeTabs.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;

      e.preventDefault();
      const next = (samples.indexOf(activeSample) + step + samples.length) % samples.length;
      selectSample(samples[next]);
      byId(`tab-${samples[next].id}`).focus();
    });

    // "Ver código" nos cartões dos projetos abre logo o excerto certo.
    document.querySelectorAll('[data-sample]').forEach(link => {
      link.addEventListener('click', () => {
        selectSample(samples.find(sample => sample.id === link.dataset.sample) || samples[0]);
      });
    });

    langButtons.forEach(btn => btn.addEventListener('click', renderSample));
    renderSample();
  }

  // ---------- Contact form ----------
  const form = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');

  if (form && formStatus) {
    form.addEventListener('submit', e => {
      e.preventDefault();

      let ok = true;
      const fd = new FormData(form);

      form.querySelectorAll('.field').forEach(field => {
        field.classList.remove('invalid');
      });

      const name = fd.get('name');
      const email = fd.get('email');
      const message = fd.get('message');

      if (!name) {
        const nameInput = form.querySelector('[name=name]');
        if (nameInput) {
          nameInput.closest('.field').classList.add('invalid');
        }
        ok = false;
      }

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        const emailInput = form.querySelector('[name=email]');
        if (emailInput) {
          emailInput.closest('.field').classList.add('invalid');
        }
        ok = false;
      }

      if (!message) {
        const messageInput = form.querySelector('[name=message]');
        if (messageInput) {
          messageInput.closest('.field').classList.add('invalid');
        }
        ok = false;
      }

      if (ok) {
        const subject = fd.get('subject') || (currentLang === 'en' ? 'Contact via portfolio' : 'Contacto via portfólio');
        const body = fd.get('message') + '\n\n— ' + name + ' (' + email + ')';
        window.location.href = 'mailto:carvapinto@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);

        formStatus.textContent = currentLang === 'en'
          ? 'Opening your email app… If nothing opens, write to carvapinto@gmail.com.'
          : 'A abrir a tua app de email… Se não abrir, escreve para carvapinto@gmail.com.';

        formStatus.className = 'form-status success';
        formStatus.style.display = 'block';
      }
    });
  }

  // ---------- Video modal ----------
  const vModal = document.getElementById('videoModal');
  const vPlayer = document.getElementById('videoPlayer');
  const vTitle = document.getElementById('videoTitle');
  const closeVideo = () => {
    if (!vModal) return;
    vPlayer.pause(); vPlayer.removeAttribute('src'); vPlayer.load();
    vModal.hidden = true; document.body.style.overflow = '';
  };
  document.querySelectorAll('.video-btn').forEach(b => {
    b.addEventListener('click', () => {
      vTitle.textContent = b.dataset.title || '';
      vPlayer.poster = b.dataset.poster || '';
      vPlayer.src = b.dataset.video;
      vModal.hidden = false; document.body.style.overflow = 'hidden';
      vPlayer.play().catch(() => {});
    });
  });
  if (vModal) {
    document.getElementById('videoClose').addEventListener('click', closeVideo);
    vModal.addEventListener('click', e => { if (e.target === vModal) closeVideo(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !vModal.hidden) closeVideo(); });
  }

  // ---------- Screens gallery ----------
  const shots = document.getElementById('shots');
  let gallery = null;
  let shotIndex = 0;

  function showShot(index) {
    const { title, items } = gallery;
    shotIndex = (index + items.length) % items.length;
    const item = items[shotIndex];
    const text = item[currentLang];

    byId('shotsTitle').textContent = title;
    byId('shotsImg').src = item.src;
    byId('shotsImg').alt = text;
    byId('shotsText').textContent = `${shotIndex + 1}/${items.length} · ${text}`;
  }

  if (shots) {
    document.querySelectorAll('[data-shots]').forEach(button => {
      button.addEventListener('click', () => {
        gallery = window.GALLERIES[button.dataset.shots];
        showShot(0);
        shots.showModal();
      });
    });

    byId('shotsPrev').addEventListener('click', () => showShot(shotIndex - 1));
    byId('shotsNext').addEventListener('click', () => showShot(shotIndex + 1));
    byId('shotsClose').addEventListener('click', () => shots.close());
    shots.addEventListener('click', e => { if (e.target === shots) shots.close(); });
    shots.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') showShot(shotIndex - 1);
      if (e.key === 'ArrowRight') showShot(shotIndex + 1);
    });
  }

  // ---------- Year ----------
  const yearEl = document.getElementById('year');

  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // ---------- Active nav link on scroll ----------
  const sections = document.querySelectorAll('section[id]');
  const navAnchors = document.querySelectorAll('.nav__links a');

  const navObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;

        navAnchors.forEach(anchor => {
          anchor.classList.toggle(
            'active',
            anchor.getAttribute('href') === '#' + id
          );
        });
      }
    });
  }, {
    rootMargin: '-40% 0px -55% 0px'
  });

  sections.forEach(section => {
    navObserver.observe(section);
  });
})();

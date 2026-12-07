(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const body = document.body;
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  if (!reduce) body.classList.add('motion');

  /* ---------- 글자 쪼개기 ---------- */
  $$('.split').forEach(el => {
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    let i = 0;
    for (const ch of text) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i++ + (el.closest('.line') ? [...el.closest('.hero-title').children].indexOf(el.closest('.line')) * 6 : 0));
      s.textContent = ch === ' ' ? ' ' : ch;
      el.appendChild(s);
    }
  });

  function splitWords(el) {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const inner = document.createElement('span'); inner.textContent = part;
            w.style.setProperty('--i', i++); inner.style.setProperty('--i', i);
            w.appendChild(inner); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
  }
  if (!reduce) $$('.reveal-text').forEach(splitWords);

  /* ---------- 로딩 ---------- */
  const num = $('[data-loader-num]');
  const bar = $('.loader-bar');
  function finishLoad() {
    if (body.classList.contains('loaded')) return;
    body.classList.add('loaded');
    body.classList.remove('is-loading');
    setTimeout(() => $('.loader')?.remove(), 1400);
    setTimeout(() => $('.curtain')?.remove(), 1800);
  }
  if (reduce) { finishLoad(); }
  else {
    const start = performance.now();
    const DUR = 1100;
    let loadedWin = document.readyState === 'complete';
    addEventListener('load', () => { loadedWin = true; });
    const tick = now => {
      const t = clamp((now - start) / DUR, 0, 1);
      const cap = loadedWin || now - start > 2600 ? 1 : .9;
      const p = Math.min(cap, 1 - Math.pow(1 - t, 3));
      num.textContent = Math.round(p * 100);
      bar.style.setProperty('--load', p * 100 + '%');
      bar.firstElementChild.style.width = p * 100 + '%';
      if (p < 1) requestAnimationFrame(tick); else setTimeout(finishLoad, 150);
    };
    requestAnimationFrame(tick);
    setTimeout(finishLoad, 3200); // rAF가 멈춘 탭에서도 로딩 화면이 남지 않게
  }

  /* ---------- 숫자 올라가기 ---------- */
  const fmt = (v, dec) => dec ? v.toFixed(dec) : Math.round(v).toLocaleString('ko-KR');
  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0;
    if (reduce) { el.textContent = fmt(to, dec); return; }
    const dur = 1600, t0 = performance.now();
    const step = now => {
      const t = clamp((now - t0) / dur, 0, 1);
      el.textContent = fmt(to * (1 - Math.pow(1 - t, 4)), dec);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- 화면 진입 감지 ---------- */
  $$('.case .key-row > *, .case .scenario, .case .more, .sources-list > *, .measure-copy > p, .sim, .work-list li, .legend').forEach((el, i) => {
    el.classList.add('rv');
    el.style.setProperty('--d', (i % 3) * 0.08 + 's');
  });
  $$('.story').forEach(s => $$('li', s).forEach((li, i) => { li.classList.add('rv'); li.style.setProperty('--d', i * .1 + 's'); }));

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add('in');
      $$('[data-count]', el).forEach(countUp);
      if (el.matches('[data-count]')) countUp(el);
      if (el.matches('.kpi-flow')) runFlow(el);
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: .08 });
  $$('.reveal-text, .rv, .gallery-stage, .kpi, .story, .scenario, .mini-stats, .jump, .flow-steps').forEach(el => io.observe(el));
  if (reduce || !('IntersectionObserver' in window)) $$('[data-count]').forEach(countUp);

  /* ---------- n8n 흐름 순차 점등 ---------- */
  function runFlow(card) {
    const items = $$('.flow li', card);
    let k = 0;
    const go = () => {
      items.forEach((li, i) => li.classList.toggle('on', i <= k));
      k = (k + 1) % (items.length + 2);
    };
    go();
    if (!reduce) setInterval(go, 700); else items.forEach(li => li.classList.add('on'));
  }

  /* ---------- 사례 활성 · 메뉴 현재 위치 ---------- */
  const navLinks = $$('.nav nav a');
  const caseIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('active', 'seen'); }
      else e.target.classList.remove('active');
    });
  }, { rootMargin: '-35% 0px -35% 0px' });
  $$('.case').forEach(c => caseIO.observe(c));
  const secIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const id = e.target.id === 'orot' || e.target.closest('#work') ? 'work' : e.target.id;
      navLinks.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('#process, #work, #measurement, #sources').forEach(s => secIO.observe(s));

  /* ---------- 스크롤 연동 ---------- */
  const nav = $('.nav');
  const process = $('.process');
  const track = $('.process-track');
  const pline = $('.process-line');
  const marquees = $$('.marquee .marquee-track');
  const mPos = marquees.map(() => 0);
  const stageInner = $('.stage-inner');
  const galleryMains = $$('.gallery-main');
  let lastY = scrollY, vel = 0;
  let dirty = true;               // 스크롤·크기 변화가 있을 때만 위치 계산
  let mWidths = [];               // 마퀴 폭은 크기 바뀔 때만 다시 잼
  let marqueeOn = true;
  const measure = () => { mWidths = marquees.map(t => t.scrollWidth / 2); dirty = true; };
  addEventListener('resize', measure);
  addEventListener('load', measure);
  measure();
  const mWrap = $('.marquee-wrap');
  if (mWrap) new IntersectionObserver(([e]) => { marqueeOn = e.isIntersecting; }).observe(mWrap);

  function onScroll() {
    const y = scrollY;
    const max = root.scrollHeight - innerHeight;
    root.style.setProperty('--progress', max > 0 ? y / max : 0);
    nav.classList.toggle('scrolled', y > 40);
    if (y > lastY + 6 && y > 500) nav.classList.add('hide');
    else if (y < lastY - 6) nav.classList.remove('hide');
    vel = lerp(vel, y - lastY, .2);
    lastY = y;
    dirty = true;
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function frame() {
    // 가로 스크롤 공정 카드
    if (dirty && !reduce && innerWidth > 720 && process) {
      const r = process.getBoundingClientRect();
      const total = process.offsetHeight - innerHeight;
      const p = clamp(-r.top / total, 0, 1);
      const dist = track.scrollWidth - innerWidth;
      track.style.setProperty('--px', -dist * p + 'px');
      pline.style.setProperty('--pp', p);
    }
    // 속도 반응 마퀴
    if (!reduce) {
      const boost = 1 + Math.min(Math.abs(vel) * .12, 8);
      if (marqueeOn) marquees.forEach((t, i) => {
        const w = mWidths[i] || 1;
        const dir = i % 2 ? 1 : -1;
        mPos[i] += dir * .6 * boost * (vel < 0 ? -1 : 1);
        if (mPos[i] <= -w) mPos[i] += w;
        if (mPos[i] > 0) mPos[i] -= w;
        t.style.transform = `translate3d(${mPos[i]}px,0,0)`;
      });
      vel *= .92;
      // 갤러리 확대 → 원래 크기
      if (dirty && innerWidth > 720) galleryMains.forEach(g => {
        const r = g.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const p = clamp(1 - (r.top + r.height / 2) / innerHeight, 0, 1);
        g.style.setProperty('--gs', (1.12 - p * .12).toFixed(4));
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- 커서 · 자석 · 기울기 ---------- */
  const cursor = $('.cursor'), dot = $('.cursor-dot'), label = $('.cursor-label');
  let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
  if (fine && !reduce) {
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
    }, { passive: true });
    const loop = () => {
      cx = lerp(cx, mx, .18); cy = lerp(cy, my, .18);
      cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('pointerover', e => {
      const view = e.target.closest('.gallery-main, .work-list a');
      const link = e.target.closest('a, button, summary');
      cursor.classList.toggle('is-view', !!view);
      cursor.classList.toggle('is-link', !view && !!link);
      if (view) label.textContent = view.matches('.gallery-main') ? 'ZOOM' : 'OPEN';
    });
    document.addEventListener('pointerleave', () => { cursor.style.opacity = 0; dot.style.opacity = 0; });
    document.addEventListener('pointerenter', () => { cursor.style.opacity = 1; dot.style.opacity = 1; });

    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * .25}px,${y * .35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });

    const stage = $('[data-tilt-stage]');
    const hero = $('.hero');
    hero.addEventListener('pointermove', e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      stageInner.style.setProperty('--ry', (-14 + x * 22) + 'deg');
      stageInner.style.setProperty('--rx', (8 - y * 16) + 'deg');
    });
    hero.addEventListener('pointerleave', () => { stageInner.style.setProperty('--ry', '-14deg'); stageInner.style.setProperty('--rx', '8deg'); });

    $$('.kpi').forEach(k => k.addEventListener('pointermove', e => {
      const r = k.getBoundingClientRect();
      k.style.setProperty('--mx', e.clientX - r.left + 'px');
      k.style.setProperty('--my', e.clientY - r.top + 'px');
    }));

    // 작업 목록 미리보기
    const pv = $('.work-preview'), pvImg = $('img', pv);
    let px = 0, py = 0, tx = 0, ty = 0, pvOn = false;
    $$('.work-list a').forEach(a => {
      a.addEventListener('pointerenter', () => { pvImg.src = a.dataset.preview; pv.classList.add('on'); pvOn = true; });
      a.addEventListener('pointerleave', () => { pv.classList.remove('on'); pvOn = false; });
    });
    const pvLoop = () => {
      tx = lerp(tx, mx + 40, .12); ty = lerp(ty, my, .12);
      if (pvOn || pv.classList.contains('on')) pv.style.left = tx + 'px', pv.style.top = ty + 'px';
      pv.style.rotate = clamp((mx + 40 - tx) * .04, -12, 12) + 'deg';
      requestAnimationFrame(pvLoop);
    };
    pvLoop();

    // 메뉴 글자 뒤섞기
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*';
    $$('[data-scramble]').forEach(a => {
      const orig = a.textContent;
      a.addEventListener('pointerenter', () => {
        let f = 0;
        clearInterval(a._t);
        a._t = setInterval(() => {
          a.textContent = orig.split('').map((c, i) => i < f / 2 ? orig[i] : chars[Math.random() * chars.length | 0]).join('');
          if (++f > orig.length * 2) { clearInterval(a._t); a.textContent = orig; }
        }, 28);
      });
    });
  }

  /* ---------- 히어로 캔버스: 점 구 + 원근 격자 ---------- */
  const cv = $('.hero-canvas');
  if (cv) {
    const ctx = cv.getContext('2d');
    let W, H, dpr, pts = [], visible = true, t = 0;
    const N = innerWidth < 720 ? 260 : 900;
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
      pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, innerWidth < 720 ? 1.5 : 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size(); addEventListener('resize', size);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cv);
    const draw = () => {
      if (visible) {
        ctx.clearRect(0, 0, W, H);
        // 원근 격자 바닥
        const hy = H * .62, cxm = W * .5;
        ctx.strokeStyle = 'rgba(200,245,66,.10)'; ctx.lineWidth = 1;
        for (let i = -14; i <= 14; i++) {
          ctx.beginPath(); ctx.moveTo(cxm + i * 30, hy); ctx.lineTo(cxm + i * 260, H); ctx.stroke();
        }
        const off = (t * 40) % 60;
        for (let j = 0; j < 12; j++) {
          const z = (j * 60 + off) / 720, yy = hy + (H - hy) * z * z;
          ctx.globalAlpha = z; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        // 회전하는 점 구
        const big = W > 1024;
        const R = big ? Math.min(W, H) * .30 : Math.min(W, H) * .32;
        const ox = big ? W * .73 : W * .5, oy = big ? H * .42 : H * .62;
        const a = t * .25 + (mx / innerWidth - .5) * .8, b = .35 + (my / innerHeight - .5) * .4;
        const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        for (const [x, y, z] of pts) {
          const pulse = 1 + Math.sin(t * 2 + y * 6) * .04;
          let X = x * ca - z * sa, Z = x * sa + z * ca;
          let Y = y * cb - Z * sb; Z = y * sb + Z * cb;
          const s = 1.6 / (2.6 - Z);
          const px = ox + X * R * s * pulse, py = oy + Y * R * s * pulse;
          const al = (Z + 1) / 2;
          ctx.fillStyle = `rgba(${200 + 55 * (1 - al) | 0},${245 - 120 * (1 - al) | 0},${66},${.15 + al * .6})`;
          ctx.fillRect(px, py, 1.1 + al * 1.6, 1.1 + al * 1.6);
        }
      }
      if (!reduce) { t += .016; requestAnimationFrame(draw); }
    };
    draw();
  }

  /* ---------- 갤러리 선택 ---------- */
  $$('[data-gallery]').forEach(g => {
    const main = $('.gallery-main', g), img = $('img', main), cap = $('.gallery-cap', g);
    const tabs = $$('[role="tab"]', g);
    const select = btn => {
      if (btn.getAttribute('aria-selected') === 'true') return;
      tabs.forEach(t => t.setAttribute('aria-selected', t === btn));
      main.classList.add('swap');
      setTimeout(() => {
        const n = new Image(); n.src = btn.dataset.src;
        const apply = () => {
          img.srcset = +btn.dataset.w > 700 ? `${btn.dataset.src.replace('.webp', '-sm.webp')} 800w, ${btn.dataset.src} ${btn.dataset.w}w` : ''; img.src = btn.dataset.src; img.width = btn.dataset.w; img.height = btn.dataset.h; img.alt = btn.dataset.alt;
          main.classList.toggle('tall', !!btn.dataset.tall);
          cap.textContent = btn.dataset.cap;
          requestAnimationFrame(() => main.classList.remove('swap'));
        };
        n.complete ? apply() : (n.onload = apply, n.onerror = apply);
      }, reduce ? 0 : 280);
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', e => {
        const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!k) return;
        const n = tabs[(i + k + tabs.length) % tabs.length]; n.focus(); select(n);
      });
    });
  });

  /* ---------- 크게 보기 ---------- */
  const lb = $('.lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
  let lastFocus;
  const closeLb = () => { lb.hidden = true; body.style.overflow = ''; lastFocus?.focus(); };
  $$('[data-lightbox]').forEach(b => b.addEventListener('click', () => {
    const im = $('img', b);
    lastFocus = b;
    lbImg.src = im.getAttribute('src'); lbImg.alt = im.alt;
    lbCap.textContent = $('.gallery-cap', b.closest('.gallery'))?.textContent || im.alt;
    lb.hidden = false; body.style.overflow = 'hidden';
    $('.lb-close', lb).focus();
  }));
  $('.lb-close', lb).addEventListener('click', closeLb);
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) closeLb(); });

  /* ---------- 글자 확대 체험 ---------- */
  $$('[data-scale-demo]').forEach(d => {
    const card = $('.scale-card', d);
    $$('[data-scale]', d).forEach(b => b.addEventListener('click', () => {
      $$('[data-scale]', d).forEach(x => x.setAttribute('aria-pressed', x === b));
      card.style.setProperty('--s', b.dataset.scale);
    }));
  });

  /* ---------- 계측 데모 ---------- */
  let clicks = 0, state = 'idle';
  const out = $('#sim-message'), log = $('.sim-log');
  const values = Object.fromEntries($$('[data-value]').map(el => [el.dataset.value, el]));
  const msg = {
    reset: 'CTA 클릭으로 신청 흐름을 시작할 수 있습니다.',
    click: 'cta_clicked · 클릭 이력을 기록했습니다.',
    accepted: 'application_accepted · 서버 저장 성공을 완료 1건으로 셌습니다.',
    duplicate: '이미 접수된 신청입니다. 완료 이력은 1건으로 유지됩니다.',
    cancelled: 'application_cancelled · 완료 이력 1건, 순유효 접수 0건.',
    closed: '이미 취소된 신청입니다. 초기화하면 새로 체험할 수 있습니다.',
    needsClick: 'CTA를 먼저 클릭해야 접수할 수 있습니다.',
    needsAccept: '접수 성공 이력이 있어야 취소할 수 있습니다.',
  };
  const addLog = (name, ok) => {
    const li = document.createElement('li');
    if (!ok) li.className = 'bad';
    const time = new Date().toLocaleTimeString('ko-KR', { hour12: false });
    li.innerHTML = `${time} · <b>${name}</b>`;
    log.prepend(li);
    while (log.children.length > 5) log.lastChild.remove();
  };
  const set = (k, v) => {
    if (values[k].textContent !== String(v)) {
      values[k].textContent = v;
      values[k].classList.remove('bump'); void values[k].offsetWidth; values[k].classList.add('bump');
    }
  };
  function sim(action) {
    let m, ev = null, ok = true;
    if (action === 'reset') { clicks = 0; state = 'idle'; m = msg.reset; log.innerHTML = ''; }
    if (action === 'click') { clicks++; if (state === 'idle') state = 'started'; m = msg.click; ev = 'cta_clicked'; }
    if (action === 'submit') {
      if (state === 'started') { state = 'accepted'; m = msg.accepted; ev = 'application_accepted'; }
      else { m = { idle: msg.needsClick, accepted: msg.duplicate, cancelled: msg.closed }[state]; ev = 'duplicate_ignored'; ok = false; }
    }
    if (action === 'cancel') {
      if (state === 'accepted') { state = 'cancelled'; m = msg.cancelled; ev = 'application_cancelled'; }
      else { m = state === 'cancelled' ? msg.closed : msg.needsAccept; ev = 'cancel_ignored'; ok = false; }
    }
    set('clicks', clicks);
    set('accepted', state === 'accepted' || state === 'cancelled' ? 1 : 0);
    set('valid', state === 'accepted' ? 1 : 0);
    out.textContent = m;
    if (ev) addLog(ev, ok);
    if (ev === 'application_accepted') { const r = $('[data-action=submit]').getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 46, true); }
  }
  $$('[data-action]').forEach(b => b.addEventListener('click', () => sim(b.dataset.action)));

  /* ════════ v2 · 추가 모션 ════════ */
  const heroEl = $('.hero');
  const heroCopy = $('.hero-copy');

  // 문장 채우기용 단어 쪼개기
  const fill = $('.fill-text');
  let fillWords = [];
  if (fill) {
    const words = fill.textContent.trim().split(/\s+/);
    fill.setAttribute('aria-label', fill.textContent.trim());
    fill.innerHTML = words.map(w => `<span class="fw" aria-hidden="true">${w.replace(/[&<>]/g, '')}</span>`).join(' ');
    fillWords = $$('.fw', fill);
  }
  const statement = $('.statement');
  const wall = $('.wall'), wallTilt = $('.wall-tilt');
  const cases = $$('.case');
  const caseNums = cases.map(c => $('.case-num', c));

  function v2frame() {
    // 속도 기울기 (마우스 기기만, 매 프레임 감쇠)
    if (!reduce && fine) root.style.setProperty('--skew', clamp(vel * -.12, -3.5, 3.5).toFixed(2) + 'deg');
    if (!dirty) { requestAnimationFrame(v2frame); return; }
    if (!reduce) {
      // 히어로 이탈 (첫 화면 근처에서만)
      if (scrollY < innerHeight * 1.3) heroEl.style.setProperty('--hp', clamp(scrollY / (innerHeight * .9), 0, 1).toFixed(3));
      // 사례 번호 시차
      cases.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        caseNums[i].style.setProperty('--np', (r.top * -.18).toFixed(1) + 'px');
      });
      // 이미지 벽
      if (wall) {
        const r = wall.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) {
          const p = clamp(1 - (r.top + r.height) / (innerHeight + r.height), 0, 1);
          wallTilt.style.setProperty('--wy', ((p - .5) * -160).toFixed(1) + 'px');
          wall.style.setProperty('--wp', Math.sin(p * Math.PI).toFixed(3));
        }
      }
    }
    // 문장 채우기
    if (statement && fillWords.length) {
      let p = 1;
      if (!reduce) {
        const r = statement.getBoundingClientRect();
        p = clamp(-r.top / (statement.offsetHeight - innerHeight * .9), 0, 1);
      }
      const n = Math.round(p * fillWords.length);
      fillWords.forEach((w, i) => { w.classList.toggle('lit', i < n); w.classList.toggle('hot', i === n - 1 && p < 1); });
    }
    dirty = false;
    requestAnimationFrame(v2frame);
  }
  requestAnimationFrame(v2frame);

  // 사례 색을 배경 오로라에
  const ambColors = { orot: 'rgb(255,106,43)', global: 'rgb(63,210,255)', clinic: 'rgb(143,180,255)', hana: 'rgb(255,189,74)' };
  const ambIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) root.style.setProperty('--amb', ambColors[e.target.dataset.accent] || 'rgb(200,245,66)');
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  cases.forEach(c => ambIO.observe(c));
  ['.hero', '.measurement', '.sources', '.statement', '.wall'].forEach(sel => {
    const el = $(sel); if (!el) return;
    new IntersectionObserver(([e]) => { if (e.isIntersecting) root.style.setProperty('--amb', 'rgb(200,245,66)'); }, { rootMargin: '-45% 0px -45% 0px' }).observe(el);
  });

  // 클릭 불꽃
  function burst(x, y, n = 14, big = false) {
    if (reduce) return;
    const colors = ['#c8f542', '#ffffff', '#ff6a2b', '#3fd2ff', '#ffbd4a'];
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i');
      d.className = 'spark';
      const size = big ? 6 + Math.random() * 8 : 4 + Math.random() * 5;
      d.style.width = d.style.height = size + 'px';
      d.style.background = colors[i % colors.length];
      if (big && i % 3 === 0) d.style.borderRadius = '2px';
      body.appendChild(d);
      const a = Math.random() * Math.PI * 2, v = (big ? 140 : 70) + Math.random() * (big ? 220 : 90);
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v - (big ? 80 : 20);
      d.animate([
        { transform: `translate(${x}px,${y}px) scale(1) rotate(0)`, opacity: 1 },
        { transform: `translate(${x + dx}px,${y + dy + (big ? 160 : 40)}px) scale(.2) rotate(${Math.random() * 720}deg)`, opacity: 0 }
      ], { duration: (big ? 1100 : 650) + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => d.remove();
    }
  }
  document.addEventListener('pointerdown', e => {
    const t = e.target.closest('.btn, .sim-actions button, .gallery-tabs button, .scale-btns button, .hero-index a, .work-list a, .more summary');
    if (t) burst(e.clientX, e.clientY);
  });

  // 문자 뒤섞기로 영문 소제목 등장
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&';
  const scrambleIn = el => {
    const orig = el.textContent;
    let f = 0;
    const t = setInterval(() => {
      el.textContent = orig.split('').map((c, i) => c === ' ' || i < f / 2 ? c : glyphs[Math.random() * glyphs.length | 0]).join('');
      if (++f > orig.length * 2) { clearInterval(t); el.textContent = orig; }
    }, 30);
  };
  if (!reduce) {
    const sIO = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return; scrambleIn(e.target); sIO.unobserve(e.target);
    }), { threshold: 1 });
    $$('.eyebrow').forEach(el => { if (!/[가-힣]/.test(el.textContent) && !el.closest('.hero')) sIO.observe(el); });
  }

  // 키네틱 푸터 글자
  const kin = $('.kinetic');
  if (kin) {
    let k = 0;
    $$('span', kin).forEach(sp => {
      sp.innerHTML = [...sp.textContent].map(ch => `<span class="k" style="--i:${k++}">${ch}</span>`).join('');
    });
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { kin.classList.add('in'); o.disconnect(); } }, { threshold: .3 }).observe(kin);
    const letters = $$('.k', kin);
    if (fine && !reduce) {
      kin.addEventListener('pointermove', e => {
        letters.forEach(l => {
          const r = l.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          const f = clamp(1 - Math.hypot(dx, dy) / 260, 0, 1);
          l.style.setProperty('--ky', (-f * 40).toFixed(1) + 'px');
          l.style.setProperty('--ks', (1 + f * .25).toFixed(3));
          l.style.setProperty('--kr', (dx * -.04 * f).toFixed(1) + 'deg');
          l.style.setProperty('--kc', f.toFixed(2));
        });
      });
      kin.addEventListener('pointerleave', () => letters.forEach(l => { ['--ky', '--ks', '--kr', '--kc'].forEach(v => l.style.removeProperty(v)); }));
    } else {
      // 터치 기기: 글자가 차례로 물결
      let w = 0;
      setInterval(() => {
        letters.forEach((l, i) => {
          const f = Math.max(0, Math.sin(w - i * .7));
          l.style.setProperty('--ky', (-f * 18).toFixed(1) + 'px');
          l.style.setProperty('--kc', f.toFixed(2));
        });
        w += .35;
      }, reduce ? 1e9 : 90);
    }
  }

  if (fine && !reduce) {
    // 3D 기울기
    $$('[data-tilt], .process-track li, .bench li').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.classList.add('tilting');
        el.style.setProperty('--ty', (x * 10).toFixed(2) + 'deg');
        el.style.setProperty('--tx', (-y * 10).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', () => { el.classList.remove('tilting'); el.style.setProperty('--tx', '0deg'); el.style.setProperty('--ty', '0deg'); });
    });
    // 갤러리 안쪽 시차
    $$('.gallery-main').forEach(g => {
      g.addEventListener('pointermove', e => {
        const r = g.getBoundingClientRect();
        g.style.setProperty('--gx', (((e.clientX - r.left) / r.width - .5) * -18).toFixed(1) + 'px');
        g.style.setProperty('--gy', (((e.clientY - r.top) / r.height - .5) * -12).toFixed(1) + 'px');
      });
      g.addEventListener('pointerleave', () => { g.style.setProperty('--gx', '0px'); g.style.setProperty('--gy', '0px'); });
    });
    // 커서 잔상
    const tr = $('.trail'), tc = tr.getContext('2d');
    const pts = [];
    const sizeT = () => { tr.width = innerWidth; tr.height = innerHeight; };
    sizeT(); addEventListener('resize', sizeT);
    addEventListener('pointermove', e => { pts.push({ x: e.clientX, y: e.clientY, life: 1 }); if (pts.length > 40) pts.shift(); }, { passive: true });
    let wasEmpty = false;
    const drawT = () => {
      if (!pts.length) { if (!wasEmpty) { tc.clearRect(0, 0, tr.width, tr.height); wasEmpty = true; } requestAnimationFrame(drawT); return; }
      wasEmpty = false;
      tc.clearRect(0, 0, tr.width, tr.height);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.life -= .035;
        if (p.life <= 0) continue;
        tc.beginPath();
        tc.arc(p.x, p.y, 7 * p.life, 0, Math.PI * 2);
        tc.fillStyle = `rgba(200,245,66,${p.life * .35})`;
        tc.fill();
      }
      while (pts.length && pts[0].life <= 0) pts.shift();
      requestAnimationFrame(drawT);
    };
    drawT();
  }

  // 갤러리 전환에 글리치
  $$('[data-gallery] [role="tab"]').forEach(t => t.addEventListener('click', () => {
    if (reduce) return;
    const g = t.closest('[data-gallery]').querySelector('.gallery-main');
    setTimeout(() => { g.classList.remove('glitch'); void g.offsetWidth; g.classList.add('glitch'); }, 300);
    setTimeout(() => g.classList.remove('glitch'), 900);
  }));

  // 기존 vs 리뉴얼 비교 슬라이더 (끌기 + 키보드)
  $$('.ba-slider').forEach(sl => {
    const input = $('input', sl);
    const set = v => { v = clamp(v, 0, 100); sl.style.setProperty('--pos', v + '%'); input.value = Math.round(v); };
    const fromX = x => { const r = sl.getBoundingClientRect(); set((x - r.left) / r.width * 100); };
    let down = false;
    sl.addEventListener('pointerdown', e => { down = true; sl.setPointerCapture(e.pointerId); fromX(e.clientX); sl.classList.remove('hint'); });
    sl.addEventListener('pointermove', e => { if (down) fromX(e.clientX); });
    const up = () => { down = false; };
    sl.addEventListener('pointerup', up); sl.addEventListener('pointercancel', up);
    input.addEventListener('input', () => set(+input.value));
    // 처음 보일 때 기존 화면을 잠깐 넓게 보여 준 뒤 가운데로
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return; o.disconnect();
      if (reduce) return;
      sl.classList.add('hint');
      let t0 = performance.now();
      const run = now => {
        const t = clamp((now - t0) / 1800, 0, 1);
        if (down) return;
        set(50 + Math.sin(t * Math.PI) * 35);
        if (t < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, { threshold: .5 }).observe(sl);
  });
})();

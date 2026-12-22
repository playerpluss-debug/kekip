(function (root) {
  const P = CityProfessions,
    C = FarmCatalog;
  let modal,
    tab = 'Ustalık',
    selected = 'farm_hoe',
    locked = false,
    session = 0,
    toast,
    timeout;
  const paths = {
    soil: 'M3 12 16 5l13 7-13 7z M3 18l13 7 13-7 M9 15l13-7',
    water: 'M16 3C12 10 6 15 6 20a10 10 0 0 0 20 0C26 15 20 10 16 3Z M11 20q0 4 5 5',
    harvest: 'M4 15h24l-4 12H8z M8 15Q16 -6 24 15M13 18l1 6m5-6-1 6',
    garden: 'M16 29V15Q14 4 3 6q1 12 13 11Q29 17 29 4 17 4 16 15Z',
  };
  function svg(id) {
    return (
      '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="' +
      paths[id] +
      '"/></svg>'
    );
  }
  function gauge(n, total) {
    return '<div class="cpBar"><i style="width:' + Math.min(100, (100 * n) / total) + '%"></i></div>';
  }
  function meter(job) {
    if (job.level === P.thresholds.length) return gauge(1, 1);
    const i = job.level - 1;
    return gauge(job.xp - P.thresholds[i], (P.thresholds[i + 1] ?? job.xp + 1) - P.thresholds[i]);
  }
  function report(old, d) {
    const job = d.job;
    if (!job || !old) return;
    const up = job.level > old.level,
      items = [];
    if (up) {
      items.push('Seviye ' + job.level);
      for (const t of P.tiers)
        if (old.level < t.level && job.level >= t.level) items.push(t.name + ' açıldı');
      if (old.level < 15 && job.level >= 15) items.push('5 hücreye 4 su');
    }
    for (const [id, [title]] of Object.entries(P.disciplines))
      if (P.rank(job, id) > P.rank(old, id)) items.push(title + ' ' + P.rank(job, id));
    if (d.reward && P.spec(job, d.reward.id) > P.spec(old, d.reward.id))
      items.push(C.crops[d.reward.id].name + ' ustalığı');
    if (d.upgraded) items.push(P.tiers[job.tools[d.upgraded]].name + ' · ' + C.tools[d.upgraded]);
    if (!d.gain && !items.length) return;
    if (!toast) {
      toast = document.createElement('output');
      toast.id = 'careerNotice';
      document.body.append(toast);
    }
    clearTimeout(timeout);
    toast.hidden = false;
    toast.innerHTML =
      '<strong>' +
      (d.gain ? '+' + d.gain + ' XP' : '✦') +
      '</strong> ' +
      (items.join(' · ') || 'Tarım') +
      meter(job);
    toast.classList.toggle('special', !!items.length);
    toast.animate(
      [
        { opacity: 0, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 220 },
    );
    if (items.length) root.CityAudioEvent?.('reward.rare', { volume: 0.29, cooldown: 1.3 });
    timeout = setTimeout(() => (toast.hidden = true), items.length ? 3000 : 1300);
  }
  function close() {
    session++;
    locked = false;
    modal?.close();
    if (toast) toast.hidden = true;
  }
  function open(d, request, icon) {
    if (!modal) {
      modal = document.createElement('dialog');
      modal.id = 'careerPanel';
      modal.setAttribute('aria-label', 'Tarım mesleği');
      document.body.append(modal);
      modal.addEventListener('cancel', (e) => {
        if (locked) e.preventDefault();
      });
    }
    const ticket = ++session;
    function draw(confirm = false, success = false) {
      const job = d.job,
        offer = P.tiers[job.tools[selected] + 1],
        level = job.level,
        next = P.thresholds[level],
        goal = P.tiers.find((t) => t.level > level);
      const html = [
        '<header><div class="cpSeal">' +
          svg('garden') +
          '</div><div><small>ADA MESLEKLERİ</small><h2>Tarım <span>Sv. ' +
          level +
          '</span></h2></div><strong>' +
          d.balance +
          ' KC</strong><button aria-label="Kapat" data-close>×</button></header>',
        '<div class="cpProgress"><b>' +
          job.xp +
          ' XP</b><span>' +
          (next ? next - job.xp + ' XP kaldı' : 'Son seviye') +
          '</span></div>' +
          meter(job),
        '<nav>' +
          ['Ustalık', 'Mahsuller', 'Tezgâh']
            .map((t) => '<button data-tab="' + t + '" aria-pressed="' + (tab === t) + '">' + t + '</button>')
            .join('') +
          '</nav>',
      ];
      if (tab === 'Ustalık') {
        html.push('<div class="cpSkills">');
        for (const [id, [title, task, bonus]] of Object.entries(P.disciplines)) {
          const rank = P.rank(job, id),
            n = job.skills[id],
            max = P.steps(id)[rank] || P.steps(id)[2];
          html.push(
            '<article>' +
              svg(id) +
              '<b>' +
              title +
              '</b><em>' +
              '◆'.repeat(rank) +
              '◇'.repeat(3 - rank) +
              '</em><p>' +
              task +
              ' · ' +
              n +
              (rank === 3 ? '' : ' / ' + max) +
              '</p>' +
              gauge(n, max) +
              '<small>Her kademe · ' +
              bonus +
              '</small></article>',
          );
        }
        html.push(
          '</div><footer>' +
            (goal ? 'Sv. ' + goal.level + ' · ' + goal.name + ' araçlar' : 'Tüm araç kademeleri açık') +
            '<br>' +
            (level < 15 ? 'Sv. 15 · ' : '') +
            'Her 5 hücrede 1 su tasarrufu · Her 5 seviyede +%1 kalite</footer>',
        );
      } else if (tab === 'Mahsuller') {
        html.push('<div class="cpCrops">');
        for (const c of Object.values(C.crops)) {
          const stars = P.spec(job, c.id),
            n = job.crops[c.id] || 0,
            t = P.cropSteps[stars],
            odds = P.rates(job, c.id, true);
          html.push(
            '<article><img src="' +
              icon(c.key) +
              '"><b>' +
              c.name +
              '</b><em>' +
              '✦'.repeat(stars) +
              '✧'.repeat(3 - stars) +
              '</em><small>' +
              n +
              (t ? ' / ' + t : '') +
              ' hasat · %' +
              (100 - odds[0]) +
              '</small></article>',
          );
        }
        html.push(
          '</div><footer>Yüzdeler iyi bakımla kaliteli veya daha iyi ürün şansını gösterir. Her yıldız +%3 kazandırır.</footer>',
        );
      } else {
        const k = selected,
          idx = job.tools[k],
          cur = P.tiers[idx],
          can = k === 'farm_can';
        html.push(
          '<div class="cpSwitch">' +
            Object.entries(C.tools)
              .map(
                ([id, name]) =>
                  '<button data-gear="' + id + '" aria-pressed="' + (id === k) + '">' + name + '</button>',
              )
              .join('') +
            '</div><div class="cpPair">',
        );
        for (const t of [cur, offer].filter(Boolean)) {
          html.push(
            '<article style="--metal:' +
              t.color +
              '"><small>' +
              (t === cur ? 'ELİNDEKİ' : 'SONRAKİ') +
              '</small><img data-model="' +
              t.index +
              '" src="' +
              icon(k, t.index) +
              '"><b>' +
              t.name +
              '</b><p>' +
              t.label +
              ' · ' +
              t.length * t.width +
              ' hücre' +
              (can ? ' · ' + t.capacity + ' su' : '') +
              '</p></article>',
          );
        }
        html.push('</div>');
        const reason = !offer
          ? 'En yüksek kademedesin'
          : !d.owner
            ? 'Kendi adanda yükseltebilirsin'
            : level < offer.level
              ? 'Seviye ' + offer.level + ' gerekli'
              : d.balance < offer.cost
                ? offer.cost - d.balance + ' KC eksik'
                : '';
        if (offer)
          html.push(
            '<p class="cpTerms">Sv. ' +
              offer.level +
              ' · ' +
              offer.cost +
              ' KC · Küçük alan modları korunur</p>',
          );
        if (reason) html.push('<footer>' + reason + '</footer>');
        else if (confirm)
          html.push(
            '<div class="cpConfirm"><button data-cancel>Vazgeç</button><button class="cpBuy" data-approve>' +
              offer.cost +
              ' KC harca ve yükselt</button></div>',
          );
        else html.push('<button class="cpBuy" data-offer>Yükselt · ' + offer.cost + ' KC</button>');
        if (success)
          html.push('<p class="cpDone">✦ ' + cur.name + ' ' + C.tools[k].toLowerCase() + ' hazır</p>');
      }
      html.push('<output></output>');
      modal.innerHTML = html.join('');
      for (const img of modal.querySelectorAll('[data-model]')) {
        import('./city-farm-preview.mjs?v=3')
          .then((m) => {
            if (img.isConnected) img.src = m.preview(selected, +img.dataset.model);
          })
          .catch(() => {});
      }
      modal.onclick = async (e) => {
        const b = e.target.closest('button');
        if (!b || locked) return;
        const a = b.dataset;
        if ('close' in a) {
          modal.close();
          return;
        }
        if ('tab' in a) tab = a.tab;
        if ('gear' in a) selected = a.gear;
        if ('approve' in a) {
          const t = offer;
          if (!t || !confirm) return;
          locked = true;
          b.disabled = true;
          try {
            await request('upgrade', { tool: selected, target: t.index, price: t.cost, confirm: true });
            if (ticket === session) {
              draw(false, true);
              modal
                .querySelector('.cpPair')
                ?.animate([{ filter: 'brightness(1.8)' }, { filter: 'none' }], { duration: 550 });
            }
          } catch (err) {
            if (ticket === session) {
              draw();
              modal.querySelector('output').textContent = err.message;
            }
          } finally {
            if (ticket === session) locked = false;
          }
          return;
        }
        draw('offer' in a);
      };
    }
    draw();
    if (!modal.open) modal.showModal();
  }
  root.CityCareer = { open, report, close };
})(globalThis);

(function () {
  const Q = window.QuoraQueue;
  if (!Q) return;

  const list = document.getElementById('queue-list');
  const countEl = document.getElementById('queue-count');
  const detailRoot = document.getElementById('queue-detail');
  const toast = document.getElementById('queue-toast');
  let activeFilter = 'deze';

  const TYPE_LABELS = {
    actiepunt: 'Actiepunt',
    voorstel: 'Tekst / verslag',
  };

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      toast.hidden = true;
    }, 4000);
  }

  function filterLabel(count) {
    if (count === 0) return '0 open';
    if (count === 1) return '1 open';
    return `${count} open`;
  }

  function renderList() {
    if (!list) return;
    const opts =
      activeFilter === 'deze'
        ? { meetingId: Q.MEETING_ID, filterTag: 'deze' }
        : { filterTag: activeFilter };
    const open = Q.getOpenProposals(opts);

    list.innerHTML = '';
    if (!open.length) {
      const empty = document.createElement('li');
      empty.className = 'queue-empty';
      empty.textContent = 'Geen open voorstellen in dit filter.';
      list.appendChild(empty);
      if (detailRoot) detailRoot.innerHTML = '';
      if (countEl) countEl.textContent = filterLabel(0);
      return;
    }

    open.forEach((p, index) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      const typeClass =
        p.type === 'actiepunt' ? 'queue-item--actiepunt' : 'queue-item--voorstel';
      btn.className = `queue-item ${typeClass}${index === 0 ? ' is-selected' : ''}`;
      btn.dataset.id = p.id;
      btn.setAttribute('aria-pressed', index === 0 ? 'true' : 'false');
      const indiener = p.submittedBy || p.who;
      const apClass = p.type === 'voorstel' ? 'fnt-blue' : p.actie ? 'fnt-lblue' : 'fnt-blue';
      btn.innerHTML = `
        <span class="queue-item-top">
          <span class="queue-ap ${apClass}">${p.apLabel}</span>
          <span class="queue-time">${p.time}</span>
        </span>
        <span class="queue-type-badge">${TYPE_LABELS[p.type] || p.type}</span>
        <span class="queue-meeting">${p.meetingTitle}</span>
        <span class="queue-who">Indiener: ${indiener}</span>
        <span class="queue-preview">${p.preview}</span>
      `;
      btn.addEventListener('click', () => selectItem(btn));
      li.appendChild(btn);
      list.appendChild(li);
    });

    if (countEl) countEl.textContent = filterLabel(open.length);
    renderDetail(open[0]);
  }

  function renderDetail(proposal) {
    if (!detailRoot || !proposal) return;

    const indiener = proposal.submittedBy || proposal.who;
    const apClass =
      proposal.type === 'voorstel' ? 'fnt-blue' : proposal.actie ? 'fnt-lblue' : 'fnt-blue';
    const isActie = proposal.type === 'actiepunt';
    const bodyText = isActie
      ? `<p><strong>${proposal.actieTitle || proposal.preview}</strong></p>${
          proposal.assignee
            ? `<p class="queue-detail-assignee">Toegewezen aan: ${proposal.assignee}</p>`
            : ''
        }`
      : `<p>${proposal.reportText || proposal.preview}</p>`;
    const acceptLabel = isActie ? 'Goedkeuren (agenda + discussie)' : 'Goedkeuren (discussie + verslag)';

    detailRoot.innerHTML = `
      <div class="queue-detail-panel queue-detail-panel--${proposal.type}" data-detail="${proposal.id}">
        <p class="queue-detail-meta">
          <span class="queue-type-badge">${TYPE_LABELS[proposal.type]}</span> ·
          <span class="${apClass}">${proposal.apLabel}</span> · ${proposal.contextTitle}<br>
          ${proposal.meetingTitle} · Indiener: ${indiener} · ${proposal.time}
        </p>
        <div class="queue-detail-body">
          ${bodyText}
        </div>
        <p class="queue-detail-link">
          <a href="${proposal.forumHref}">Bekijk in discussie →</a>
        </p>
        <div class="queue-actions">
          <button type="button" class="btn-primary" data-queue-accept>${acceptLabel}</button>
          <button type="button" class="btn-secondary" data-toggle-reject>Afwijzen</button>
        </div>
        <div class="queue-reject" hidden>
          <label for="reject-${proposal.id}">Toelichting (per e-mail naar indiener)</label>
          <textarea id="reject-${proposal.id}" rows="3" placeholder="Kort waarom dit voorstel niet wordt overgenomen…"></textarea>
          <button type="button" class="btn-apply" data-queue-reject>Afwijzing bevestigen</button>
        </div>
      </div>
    `;
  }

  function selectItem(btn) {
    list.querySelectorAll('.queue-item').forEach((b) => {
      b.classList.toggle('is-selected', b === btn);
      b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    });
    const proposal = Q.getProposal(btn.dataset.id);
    renderDetail(proposal);
  }

  document.querySelectorAll('[data-queue-filter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeFilter = tab.dataset.queueFilter;
      document.querySelectorAll('[data-queue-filter]').forEach((t) => {
        t.classList.toggle('is-active', t === tab);
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      renderList();
    });
  });

  detailRoot?.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-toggle-reject]');
    if (toggle) {
      const box = toggle.closest('.queue-detail-panel')?.querySelector('.queue-reject');
      if (box) box.hidden = !box.hidden;
      return;
    }

    const acceptBtn = e.target.closest('[data-queue-accept]');
    if (acceptBtn) {
      const panel = acceptBtn.closest('.queue-detail-panel');
      const id = panel?.dataset.detail;
      if (!id) return;
      const proposal = Q.getProposal(id);
      const entry = Q.acceptProposal(id);
      if (!entry) return;
      Q.updateProposalBadges();
      try {
        sessionStorage.setItem(
          'qz-focus-after-accept',
          JSON.stringify({ ap: proposal?.ap, proposalId: id })
        );
      } catch {
        /* ignore */
      }
      const msg =
        proposal?.type === 'actiepunt'
          ? 'Actiepunt goedgekeurd — open Agenda & discussie om het te zien.'
          : 'Tekstvoorstel goedgekeurd — open Agenda & discussie om het te zien.';
      showToast(msg);
      renderList();
      return;
    }

    const rejectBtn = e.target.closest('[data-queue-reject]');
    if (rejectBtn) {
      const panel = rejectBtn.closest('.queue-detail-panel');
      const id = panel?.dataset.detail;
      const textarea = panel?.querySelector('textarea');
      if (!id || !textarea) return;
      if (!textarea.value.trim()) {
        textarea.focus();
        return;
      }
      const res = Q.rejectProposal(id, textarea.value);
      if (!res) return;
      Q.updateProposalBadges();
      showToast(
        `Voorstel afgewezen. E-mailnotificatie naar ${Q.getProposal(id)?.who || 'indiener'} verstuurd (mock).`
      );
      renderList();
    }
  });

  renderList();
  Q.updateProposalBadges();
})();

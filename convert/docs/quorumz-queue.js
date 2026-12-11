(function (global) {
  const DEFAULT_MEETING_ID = '20260514';

  function getMeetingIdFromUrl() {
    const id = new URLSearchParams(location.search).get('meeting');
    const trimmed = id ? String(id).trim() : '';
    if (trimmed) return trimmed;
    return DEFAULT_MEETING_ID;
  }

  function loadMeetingTitles() {
    const titles = {
      '20260514': 'Kwartaaloverleg Q2',
      '20260602': 'Projectcommissie subproject X',
    };
    try {
      JSON.parse(sessionStorage.getItem('qz-custom-meetings') || '[]').forEach((m) => {
        if (m.id && m.title) titles[m.id] = m.title;
      });
    } catch {
      /* ignore */
    }
    return titles;
  }

  const MEETING_ID = getMeetingIdFromUrl();
  const STATE_KEY = `qz-proposal-queue-${MEETING_ID}`;
  const CUSTOM_KEY = `qz-custom-proposals-${MEETING_ID}`;
  const VERSLAG_KEY = `qz-verslag-entries-${MEETING_ID}`;
  const EMAIL_KEY = `qz-email-outbox-${MEETING_ID}`;

  const MEETING_TITLES = loadMeetingTitles();

  const PROPOSALS = [
    {
      id: 'v1',
      type: 'voorstel',
      meetingId: MEETING_ID,
      ap: 'AP01',
      actie: null,
      apLabel: 'AP01',
      contextTitle: 'Jaarcijfers Q1 aanleveren (onder AP01-A02)',
      meetingTitle: 'Kwartaaloverleg Q2',
      who: 'D. Peters',
      submittedBy: 'D. Peters',
      time: '20260515 09:42',
      forumItemId: 'item-AP01-A02',
      forumHref: 'quorumz-scherm2-agenda-discussie.html#item-AP01-A02',
      filterTags: ['deze', 'alle', 'voorstel'],
      preview: 'Concepttekst jaarcijfers — nog niet in verslag opgenomen.',
      reportText:
        'Concepttekst jaarcijfers Q1: omzet +4,2%, EBITDA conform budget. Bijlage volgt per mail.',
    },
    {
      id: 'v2',
      type: 'voorstel',
      meetingId: MEETING_ID,
      ap: 'AP03',
      actie: null,
      apLabel: 'AP03',
      contextTitle: 'Communicatiestrategie extern',
      meetingTitle: 'Kwartaaloverleg Q2',
      who: 'B. Bakker',
      submittedBy: 'B. Bakker',
      time: '20260515 11:05',
      forumItemId: 'item-AP03-input',
      forumHref: 'quorumz-scherm2-agenda-discussie.html#AP03',
      filterTags: ['deze', 'alle', 'voorstel'],
      preview: 'Voorstel communicatieplan Q3: korte posts op LinkedIn, geen persbericht.',
      reportText:
        'Voorstel communicatieplan Q3: korte posts op LinkedIn, geen persbericht. Budget max. € 2.500 extern bureau.',
    },
    {
      id: 'v3',
      type: 'voorstel',
      meetingId: '20260602',
      ap: 'AP01',
      actie: null,
      apLabel: 'AP01',
      contextTitle: 'Offertes opvragen bij 3 leveranciers',
      meetingTitle: 'Projectcommissie subproject X',
      who: 'C. Smit',
      submittedBy: 'C. Smit',
      time: '20260603 08:15',
      forumItemId: null,
      forumHref: 'quorumz-scherm2-agenda-discussie.html',
      filterTags: ['alle', 'voorstel'],
      preview: 'Offerte leverancier B lijkt gunstig; graag in volgende vergadering bespreken.',
      reportText:
        'Offerte leverancier B lijkt gunstig (€ 48k all-in). Graag in volgende vergadering bespreken vóór gunning.',
    },
  ];

  const approvalHandlers = { actiepunt: null, voorstel: null };

  function loadCustomProposals() {
    try {
      const raw = sessionStorage.getItem(CUSTOM_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCustomProposals(list) {
    try {
      sessionStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
    } catch {
      /* ignore */
    }
  }

  function getAllProposals() {
    return [...PROPOSALS, ...loadCustomProposals()];
  }

  function loadState() {
    try {
      const raw = sessionStorage.getItem(STATE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveState(state) {
    try {
      sessionStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }

  function loadVerslagEntries() {
    try {
      const raw = sessionStorage.getItem(VERSLAG_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveVerslagEntries(entries) {
    try {
      sessionStorage.setItem(VERSLAG_KEY, JSON.stringify(entries));
    } catch {
      /* ignore */
    }
  }

  function loadEmailOutbox() {
    try {
      const raw = sessionStorage.getItem(EMAIL_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveEmailOutbox(entries) {
    try {
      sessionStorage.setItem(EMAIL_KEY, JSON.stringify(entries));
    } catch {
      /* ignore */
    }
  }

  function queueRejectionEmail(proposal, reason) {
    const outbox = loadEmailOutbox();
    const kind = proposal.type === 'actiepunt' ? 'Actiepuntvoorstel' : 'Tekstvoorstel';
    outbox.push({
      type: 'proposal-rejected',
      to: proposal.who,
      proposalId: proposal.id,
      meetingTitle: proposal.meetingTitle,
      apLabel: proposal.apLabel,
      subject: `${kind} niet overgenomen — ${proposal.meetingTitle}`,
      body: reason,
      at: nowLabel(),
    });
    saveEmailOutbox(outbox);
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function nowLabel() {
    const d = new Date();
    return (
      String(d.getFullYear()) +
      pad2(d.getMonth() + 1) +
      pad2(d.getDate()) +
      ' ' +
      pad2(d.getHours()) +
      pad2(d.getMinutes())
    );
  }

  function registerApprovalHandlers(handlers) {
    if (handlers.actiepunt) approvalHandlers.actiepunt = handlers.actiepunt;
    if (handlers.voorstel) approvalHandlers.voorstel = handlers.voorstel;
  }

  function getProposal(id) {
    return getAllProposals().find((p) => p.id === id) || null;
  }

  function getResolution(id) {
    return loadState()[id] || null;
  }

  function getOpenProposals(options = {}) {
    const { meetingId = MEETING_ID, filterTag = 'alle' } = options;
    const state = loadState();
    return getAllProposals().filter((p) => {
      if (state[p.id]) return false;
      if (filterTag === 'deze' && p.meetingId !== meetingId) return false;
      if ((filterTag === 'actiepunt' || filterTag === 'voorstel') && p.type !== filterTag) {
        return false;
      }
      return true;
    });
  }

  function getOpenProposalsForNode(ap, actie) {
    return getOpenProposals({ meetingId: MEETING_ID, filterTag: 'alle' }).filter((p) => {
      if (actie) return p.actie === actie;
      return p.ap === ap;
    });
  }

  function countOpenProposals(meetingId = MEETING_ID) {
    return getOpenProposals({ meetingId, filterTag: 'deze' }).length;
  }

  function addProposal(data) {
    const proposal = {
      id: `p-${Date.now()}`,
      type: data.type,
      meetingId: data.meetingId || MEETING_ID,
      ap: data.ap,
      actie: data.actie || null,
      apLabel: data.apLabel || data.ap,
      contextTitle: data.contextTitle || data.ap,
      meetingTitle: data.meetingTitle || MEETING_TITLES[data.meetingId || MEETING_ID] || 'Vergadering',
      who: data.who,
      submittedBy: data.submittedBy || data.who,
      time: data.time || nowLabel(),
      forumItemId: null,
      forumHref: `quorumz-scherm2-agenda-discussie.html#${data.ap}`,
      filterTags: ['deze', 'alle', data.type],
      preview: data.preview,
      reportText: data.reportText || data.preview,
      assignee: data.assignee || null,
      actieTitle: data.actieTitle || null,
    };
    const custom = loadCustomProposals();
    custom.push(proposal);
    saveCustomProposals(custom);
    updateProposalBadges();
    return proposal;
  }

  function acceptProposal(id) {
    const proposal = getProposal(id);
    if (!proposal || getResolution(id)) return null;

    const handler =
      proposal.type === 'actiepunt' ? approvalHandlers.actiepunt : approvalHandlers.voorstel;
    let domResult = null;
    if (handler) {
      domResult = handler(proposal);
    }

    const indiener = proposal.submittedBy || proposal.who;
    const forumItemId = domResult?.forumItemId ?? null;
    const verslagText =
      proposal.type === 'actiepunt'
        ? proposal.actieTitle || proposal.preview
        : proposal.reportText || proposal.preview;

    const entry = {
      proposalId: id,
      type: proposal.type,
      ap: proposal.ap,
      actie: proposal.type === 'actiepunt' ? domResult?.actie || null : null,
      apLabel: proposal.type === 'actiepunt' ? domResult?.actie || proposal.ap : proposal.ap,
      who: indiener,
      text: verslagText,
      acceptedAt: nowLabel(),
      forumItemId,
    };

    const entries = loadVerslagEntries();
    entries.push(entry);
    saveVerslagEntries(entries);

    const state = loadState();
    state[id] = {
      status: 'accepted',
      at: entry.acceptedAt,
      assignedCode: entry.apLabel,
      forumItemId,
      domApplied: Boolean(domResult),
    };
    saveState(state);
    return entry;
  }

  function dismissProposalSilent(id) {
    if (getResolution(id)) return;
    const state = loadState();
    state[id] = { status: 'dismissed', at: nowLabel(), reason: 'node-closed' };
    saveState(state);
  }

  function dismissProposalsForClosedNode(ap, actie) {
    getAllProposals().forEach((p) => {
      if (p.meetingId !== MEETING_ID) return;
      if (actie) {
        if (p.actie === actie) dismissProposalSilent(p.id);
      } else if (ap && p.ap === ap) {
        dismissProposalSilent(p.id);
      }
    });
    updateProposalBadges();
  }

  function rejectProposal(id, reason) {
    const proposal = getProposal(id);
    if (!proposal || getResolution(id)) return null;
    const trimmed = (reason || '').trim();
    if (!trimmed) return null;

    const state = loadState();
    state[id] = {
      status: 'rejected',
      at: nowLabel(),
      reason: trimmed,
      who: proposal.who,
      forumItemId: proposal.forumItemId || null,
    };
    saveState(state);
    queueRejectionEmail(proposal, trimmed);
    return state[id];
  }

  function applyPendingApprovalsToForum() {
    const state = loadState();
    let changed = false;
    const applied = [];
    Object.entries(state).forEach(([id, res]) => {
      if (res.status !== 'accepted' || res.domApplied) return;
      const proposal = getProposal(id);
      if (!proposal) return;
      const handler =
        proposal.type === 'actiepunt' ? approvalHandlers.actiepunt : approvalHandlers.voorstel;
      if (!handler) return;
      const domResult = handler(proposal);
      if (!domResult) return;
      res.domApplied = true;
      res.assignedCode = domResult.actie || res.assignedCode;
      res.forumItemId = domResult.forumItemId || res.forumItemId;
      if (domResult.forumItemId) {
        applied.push({ proposalId: id, ap: proposal.ap, forumItemId: domResult.forumItemId });
      }
      changed = true;
    });
    if (changed) saveState(state);
    return applied;
  }

  function getVerslagEntriesForAp(ap) {
    return loadVerslagEntries().filter((e) => e.ap === ap);
  }

  function applyForumMarkers(root = document) {
    root.querySelectorAll('.item-proposal-reject-note').forEach((el) => el.remove());
    root
      .querySelectorAll('.item-proposal-status--rejected')
      .forEach((el) => el.remove());

    const state = loadState();
    Object.entries(state).forEach(([id, res]) => {
      if (res.status !== 'accepted') return;
      const proposal = getProposal(id);
      const itemId = res.forumItemId || proposal?.forumItemId;
      if (!itemId) return;
      const item = root.querySelector(`#${CSS.escape(itemId)}`);
      if (!item) return;

      item.querySelector('.item-proposal-reject-note')?.remove();
      item.querySelector('.item-proposal-status')?.remove();

      const tag = document.createElement('span');
      tag.className = 'item-proposal-status item-proposal-status--accepted';
      tag.textContent = 'In verslag';
      item.classList.add('is-in-verslag');
      item.querySelector('.item-kop-meta')?.appendChild(tag);
    });
  }

  function updateProposalBadges() {
    const n = countOpenProposals();
    document.querySelectorAll('.btn-inbox .dot, [data-proposal-count]').forEach((el) => {
      if (el.classList.contains('dot')) {
        el.textContent = String(n);
        el.hidden = n === 0;
      } else {
        el.textContent = String(n);
      }
    });
    const proposalsEl = document.querySelector(
      `[data-meeting-id="${MEETING_ID}"] .proposals`
    );
    if (proposalsEl) {
      if (n === 0) {
        proposalsEl.innerHTML = 'Geen open voorstellen';
        proposalsEl.classList.add('proposals--muted');
      } else {
        proposalsEl.classList.remove('proposals--muted');
        proposalsEl.innerHTML =
          n === 1
            ? '<strong>1</strong> open voorstel'
            : `<strong>${n}</strong> open voorstellen`;
      }
    }
  }

  global.QuoraQueue = {
    MEETING_ID,
    MEETING_TITLES,
    PROPOSALS,
    getProposal,
    getResolution,
    getOpenProposals,
    getOpenProposalsForNode,
    countOpenProposals,
    addProposal,
    acceptProposal,
    rejectProposal,
    dismissProposalsForClosedNode,
    registerApprovalHandlers,
    applyPendingApprovalsToForum,
    loadVerslagEntries,
    getVerslagEntriesForAp,
    applyForumMarkers,
    updateProposalBadges,
  };
})(typeof window !== 'undefined' ? window : globalThis);

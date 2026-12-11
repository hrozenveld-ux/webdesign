(function () {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  try {
    localStorage.removeItem('qz-dialog-add-item-layout');
  } catch {
    /* ignore */
  }
  document.getElementById('qz-layout-committed-style')?.remove();

  const CURRENT_USER = 'H. de Vries';
  const CHAIR_USER = 'H. de Vries';
  const DEFAULT_MEETING_ID = '20260514';

  function getMeetingIdFromUrl() {
    const id = new URLSearchParams(location.search).get('meeting');
    const trimmed = id ? String(id).trim() : '';
    if (trimmed) return trimmed;
    return DEFAULT_MEETING_ID;
  }

  function loadCustomMeetings() {
    try {
      const meetings = JSON.parse(sessionStorage.getItem('qz-custom-meetings') || '[]');
      if (!Array.isArray(meetings)) return [];
      let changed = false;
      meetings.forEach((m) => {
        if (!m?.id) return;
        if (Array.isArray(m.invitedMembers)) {
          if (m.invitedMembers.length === 0 && m.invited?.length) {
            m.invited = [];
            m.participantCount = 0;
            changed = true;
          }
        } else if (Array.isArray(m.invited)) {
          m.invitedMembers = m.invited.map((item) => {
            const name = typeof item === 'string' ? item : item.name;
            return {
              name,
              email: typeof item === 'string' ? '' : item.email || '',
              invited: typeof item === 'string' ? false : !!item.invited,
            };
          });
          changed = true;
        } else {
          m.invitedMembers = [];
          m.invited = [];
          m.participantCount = 0;
          changed = true;
        }
      });
      if (changed) {
        sessionStorage.setItem('qz-custom-meetings', JSON.stringify(meetings));
      }
      return meetings;
    } catch {
      return [];
    }
  }

  function getParticipantNamesFromMeeting(meeting) {
    if (!meeting) return [];
    if (Array.isArray(meeting.invitedMembers)) {
      return meeting.invitedMembers
        .map((item) => (typeof item === 'string' ? item : item.name))
        .filter((name) => name && name !== meeting.chair);
    }
    if (Array.isArray(meeting.invited)) {
      return meeting.invited
        .map((item) => (typeof item === 'string' ? item : item.name))
        .filter((name) => name && name !== meeting.chair);
    }
    return [];
  }

  function isCustomMeeting(id) {
    return loadCustomMeetings().some((m) => m.id === id);
  }

  function getCustomMeeting(id) {
    return loadCustomMeetings().find((m) => m.id === id) || null;
  }

  function hasAgendaItems(meetingId) {
    try {
      const aps = JSON.parse(sessionStorage.getItem(`qz-custom-aps-${meetingId}`) || '[]');
      return Array.isArray(aps) && aps.length > 0;
    } catch {
      return false;
    }
  }

  function updateConceptActionsUi() {
    const bar = document.getElementById('concept-actions');
    const btnEdit = document.getElementById('btn-concept-edit');
    const btnParticipants = document.getElementById('btn-concept-participants');
    const btnInvite = document.getElementById('btn-concept-invite');
    const btnActivate = document.getElementById('btn-concept-activate');
    if (!bar) return;

    const meeting = getCustomMeeting(MEETING_ID);
    const show = !!(meeting && meeting.status === 'concept');
    bar.hidden = !show;
    if (!show) return;

    const returnUrl = encodeURIComponent(location.pathname + location.search);
    const scherm1 = 'quorumz-scherm1-vergaderingen.html';

    if (btnEdit) {
      btnEdit.onclick = () => {
        location.href = `${scherm1}?meeting=${MEETING_ID}&open=edit&return=${returnUrl}`;
      };
    }

    if (btnParticipants) {
      btnParticipants.onclick = () => {
        location.href = `${scherm1}?meeting=${MEETING_ID}&open=participants&return=${returnUrl}`;
      };
    }

    if (btnInvite) {
      const members = getParticipantNamesFromMeeting(meeting);
      const canInvite = members.length > 0 && hasAgendaItems(MEETING_ID);
      btnInvite.disabled = !canInvite;
      btnInvite.title = canInvite
        ? 'Uitnodigingen versturen'
        : 'Voeg eerst deelnemers en minstens één agendapunt toe';
      btnInvite.onclick = () => {
        location.href = `${scherm1}?meeting=${MEETING_ID}&open=invite&return=${returnUrl}`;
      };
    }

    if (btnActivate) {
      btnActivate.onclick = () => {
        location.href = `${scherm1}?meeting=${MEETING_ID}&open=activate&return=${returnUrl}`;
      };
    }
  }

  function resolveMeetingMeta(meetingId) {
    const builtin = {
      '20260514': {
        date: '20260514',
        title: 'Kwartaaloverleg Q2',
        chair: 'H. de Vries',
        deelnemers: 'A. Jansen, B. Bakker, C. Smit, D. Peters',
      },
      '20260602': {
        date: '20260602',
        title: 'Projectcommissie subproject X',
        chair: 'A. Jansen',
        deelnemers: 'B. Bakker, C. Smit, D. Peters',
      },
    };
    const custom = loadCustomMeetings().find((m) => m.id === meetingId);
    if (custom) {
      const names = getParticipantNamesFromMeeting(custom);
      return {
        date: custom.date || meetingId,
        title: custom.title || 'Vergadering',
        chair: custom.chair || '—',
        deelnemers: names.length ? names.join(', ') : 'Nog geen deelnemers',
      };
    }
    return (
      builtin[meetingId] || {
        date: meetingId,
        title: window.QuoraQueue?.MEETING_TITLES?.[meetingId] || 'Vergadering',
        chair: '—',
        deelnemers: '—',
      }
    );
  }

  const MEETING_ID = getMeetingIdFromUrl();
  const CLOSED_KEY = 'qz-closed-meetings';
  const AUTO_CLOSE_MONTHS = 3;
  const VOTES_KEY = `qz-item-votes-${MEETING_ID}`;
  const PARTICIPATION_KEY = `qz-vote-participation-${MEETING_ID}`;
  const CLOSED_NODES_KEY = `qz-closed-nodes-${MEETING_ID}`;
  const CUSTOM_APS_KEY = `qz-custom-aps-${MEETING_ID}`;
  const CUSTOM_COMM_KEY = `qz-custom-comm-${MEETING_ID}`;
  const EMAIL_KEY = `qz-email-outbox-${MEETING_ID}`;
  const URGENCY_LABELS = { 3: 'Hoog', 2: 'Normaal', 1: 'Laag' };

  function applyMeetingToPage() {
    const meta = resolveMeetingMeta(MEETING_ID);
    document.querySelector('.app--scherm2')?.setAttribute('data-meeting-id', MEETING_ID);
    document.title = `Quora — ${meta.title}`;

    const vergadering = document.querySelector('.vergadering');
    const cells = vergadering?.querySelectorAll(':scope > div');
    const participantNames = getParticipantNamesFromMeeting(getCustomMeeting(MEETING_ID));
    const deelnemersLabel = isCustomMeeting(MEETING_ID)
      ? participantNames.length
        ? participantNames.join(', ')
        : 'Nog geen deelnemers'
      : meta.deelnemers;
    if (cells?.length >= 6) {
      cells[0].textContent = meta.date;
      cells[1].textContent = meta.title;
      cells[3].textContent = meta.chair;
      cells[5].textContent = deelnemersLabel;
      vergadering.dataset.deelnemers = participantNames.length
        ? participantNames.join(',')
        : '';
    }

    const select = document.querySelector('.meeting-select');
    if (select) {
      const options = [
        { id: '20260514', date: '20260514', title: 'Kwartaaloverleg Q2' },
        { id: '20260602', date: '20260602', title: 'Projectcommissie subproject X' },
      ];
      loadCustomMeetings().forEach((m) => {
        if (!options.some((o) => o.id === m.id)) {
          options.push({ id: m.id, date: m.date, title: m.title });
        }
      });
      select.replaceChildren();
      options.forEach((o) => {
        const opt = document.createElement('option');
        opt.value = o.id;
        opt.textContent = `${o.date} — ${o.title}`;
        opt.selected = o.id === MEETING_ID;
        select.appendChild(opt);
      });
      if (!select.dataset.bound) {
        select.dataset.bound = '1';
        select.addEventListener('change', () => {
          const url = new URL(location.href);
          url.searchParams.set('meeting', select.value);
          location.href = url.href;
        });
      }
    }

    if (isCustomMeeting(MEETING_ID)) {
      document.getElementById('comm-list')?.replaceChildren();
      if (!hasAgendaItems(MEETING_ID)) {
        const agenda = document.getElementById('agenda');
        const forum = document.getElementById('forum-pane');
        const empty =
          '<p class="qz-empty-meeting" style="padding:1rem;color:#666">Nog geen agenda of discussie voor deze vergadering.</p>';
        if (agenda) agenda.innerHTML = empty;
        if (forum) forum.innerHTML = empty;
      }
    }

    updateConceptActionsUi();
  }

  applyMeetingToPage();
  const URGENCY_CLASS = { 3: 'high', 2: 'normal', 1: 'low' };
  const PAPERCLIP =
    '<svg class="icon-paperclip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>';
  const TRASH_ICON =
    '<svg class="icon-trash" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>';

  const forumPane = document.getElementById('forum-pane');
  const apPanels = document.querySelectorAll('.forum-ap');
  const sortSelect = document.getElementById('forum-sort');
  const dialogAddItem = document.getElementById('dialog-add-item');
  const dialogAfsluiten = document.getElementById('dialog-afsluiten');
  const formAddItem = document.getElementById('form-add-item');
  const addItemContext = document.getElementById('add-item-context');
  const addItemIndiener = document.getElementById('add-item-indiener');
  const addItemText = document.getElementById('add-item-text');
  const addItemFilesInput = document.getElementById('add-item-files');
  const addItemBijlagenList = document.getElementById('add-item-bijlagen');
  const addItemLinkUrl = document.getElementById('add-item-link-url');
  const addItemLinkLabel = document.getElementById('add-item-link-label');
  const addItemLinkAdd = document.getElementById('add-item-link-add');
  const btnPlaceBesluit = document.getElementById('btn-place-besluit');
  const dialogBesluitOpen = document.getElementById('dialog-besluit-open');
  const besluitOpenList = document.getElementById('besluit-open-list');
  const besluitOpenContext = document.getElementById('besluit-open-context');
  const btnBesluitOpenConfirm = document.getElementById('besluit-open-confirm');
  const BESLUIT_AUTHOR = 'BESLUIT';
  const OPEN_ITEM_LABELS = {
    comm: 'Inputverzoek',
    actiepunt: 'Actiepuntvoorstel',
    proposal: 'Lidvoorstel',
  };
  const dialogAddActiepunt = document.getElementById('dialog-add-actiepunt');
  const formAddActiepunt = document.getElementById('form-add-actiepunt');
  const addActiepuntContext = document.getElementById('add-actiepunt-context');
  const addActiepuntIndiener = document.getElementById('add-actiepunt-indiener');
  const addActiepuntTitleInput = document.getElementById('add-actiepunt-title');
  const addActiepuntAssigneeSelect = document.getElementById('add-actiepunt-assignee');
  const dialogAddVoorstel = document.getElementById('dialog-add-voorstel');
  const formAddVoorstel = document.getElementById('form-add-voorstel');
  const addVoorstelContext = document.getElementById('add-voorstel-context');
  const addVoorstelIndiener = document.getElementById('add-voorstel-indiener');
  const addVoorstelText = document.getElementById('add-voorstel-text');
  const btnAddAgendapunt = document.getElementById('btn-add-agendapunt');
  const dialogAddAgendapunt = document.getElementById('dialog-add-agendapunt');
  const formAddAgendapunt = document.getElementById('form-add-agendapunt');
  const addAgendapuntTitleInput = document.getElementById('add-agendapunt-title');
  const addAgendapuntOwnerSelect = document.getElementById('add-agendapunt-owner');
  const btnInputVragen = document.getElementById('btn-input-vragen');
  const dialogInputRequest = document.getElementById('dialog-add-input-request');
  const formInputRequest = document.getElementById('form-add-input-request');
  const inputRequestTarget = document.getElementById('input-request-target');
  const inputRequestWho = document.getElementById('input-request-who');
  const inputRequestUrgency = document.getElementById('input-request-urgency');
  const inputRequestDeadline = document.getElementById('input-request-deadline');
  const inputRequestNote = document.getElementById('input-request-note');
  const commList = document.getElementById('comm-list');

  function getMeetingParticipants() {
    const custom = getCustomMeeting(MEETING_ID);
    if (custom) {
      return getParticipantNamesFromMeeting(custom);
    }
    const meta = resolveMeetingMeta(MEETING_ID);
    if (!meta.deelnemers || meta.deelnemers === '—' || meta.deelnemers === 'Nog geen deelnemers') {
      return [];
    }
    return meta.deelnemers
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function populateParticipantSelect(select, selected) {
    if (!select) return;
    select.replaceChildren();
    getMeetingParticipants().forEach((name) => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      if (selected && name === selected) opt.selected = true;
      select.appendChild(opt);
    });
  }

  function populateActiepuntAssigneeSelect() {
    populateParticipantSelect(addActiepuntAssigneeSelect);
  }

  function populateAgendapuntOwnerSelect() {
    const participants = getMeetingParticipants();
    populateParticipantSelect(addAgendapuntOwnerSelect, participants[0] || CURRENT_USER);
  }

  function getAgendaNodeOwner(code) {
    const agenda = document.getElementById('agenda');
    if (!agenda || !code) return null;
    const cells = [...agenda.children];
    for (let i = 0; i < cells.length; i += 4) {
      const link = cells[i]?.querySelector('.agenda-link');
      if (link?.textContent?.trim() !== code) continue;
      const owner = cells[i + 2]?.textContent?.trim();
      if (owner && owner !== '—') return owner;
      return null;
    }
    return null;
  }

  function getApOwner(ap) {
    return getAgendaNodeOwner(ap);
  }

  function defaultActiepuntAssignee(ap) {
    const participants = getMeetingParticipants();
    const apOwner = ap ? getApOwner(ap) : null;
    if (apOwner && participants.includes(apOwner)) return apOwner;
    return participants[0] || CURRENT_USER;
  }

  let addItemTarget = null;
  let addActiepuntTargetAp = null;
  let pendingFiles = [];
  let bijlageTargetItem = null;

  const itemFileInput = document.createElement('input');
  itemFileInput.type = 'file';
  itemFileInput.multiple = true;
  itemFileInput.hidden = true;
  itemFileInput.setAttribute('aria-hidden', 'true');
  document.body.appendChild(itemFileInput);

  function getClosedMeetings() {
    try {
      return JSON.parse(sessionStorage.getItem(CLOSED_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function isMeetingClosed(id) {
    return getClosedMeetings().includes(id);
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function nowTimestamp() {
    const d = new Date();
    return (
      String(d.getFullYear()) +
      pad2(d.getMonth() + 1) +
      pad2(d.getDate()) +
      pad2(d.getHours()) +
      pad2(d.getMinutes())
    );
  }

  function lastActivityStorageKey() {
    return `qz-last-activity-${MEETING_ID}`;
  }

  function timestampToDate(ts) {
    const s = String(ts).padStart(12, '0');
    return new Date(
      Number(s.slice(0, 4)),
      Number(s.slice(4, 6)) - 1,
      Number(s.slice(6, 8)),
      Number(s.slice(8, 10)) || 0,
      Number(s.slice(10, 12)) || 0
    );
  }

  function addCalendarMonths(date, months) {
    const d = new Date(date.getTime());
    d.setMonth(d.getMonth() + months);
    return d;
  }

  function getLatestActivityTimestamp() {
    let max = 0;
    document.querySelectorAll('.forum-item[data-time]').forEach((el) => {
      const t = Number(el.dataset.time) || 0;
      if (t > max) max = t;
    });
    try {
      const stored = Number(sessionStorage.getItem(lastActivityStorageKey())) || 0;
      if (stored > max) max = stored;
    } catch {
      /* ignore */
    }
    const override = document.querySelector('.app--scherm2')?.dataset.lastActivity;
    if (override) {
      const t = Number(override) || 0;
      if (t > max) max = t;
    }
    return max;
  }

  function recordMeetingActivity(ts) {
    const t = Number(ts) || Number(nowTimestamp());
    try {
      const prev = Number(sessionStorage.getItem(lastActivityStorageKey())) || 0;
      if (t > prev) sessionStorage.setItem(lastActivityStorageKey(), String(t));
    } catch {
      /* ignore */
    }
  }

  function applySimulateIdleMeeting() {
    if (new URLSearchParams(location.search).get('simulate-idle') !== '1') return;
    const d = new Date();
    d.setMonth(d.getMonth() - (AUTO_CLOSE_MONTHS + 1));
    const ts =
      String(d.getFullYear()) +
      pad2(d.getMonth() + 1) +
      pad2(d.getDate()) +
      pad2(d.getHours()) +
      pad2(d.getMinutes());
    sessionStorage.setItem(lastActivityStorageKey(), ts);
    history.replaceState(null, '', location.pathname + location.hash);
  }

  function isMeetingIdleForAutoClose() {
    const lastTs = getLatestActivityTimestamp();
    if (!lastTs) return false;
    const deadline = addCalendarMonths(timestampToDate(lastTs), AUTO_CLOSE_MONTHS);
    return Date.now() >= deadline.getTime();
  }

  function checkAutoCloseIdleMeeting() {
    if (isMeetingClosed(MEETING_ID)) return;
    if (!isMeetingIdleForAutoClose()) return;
    closeMeeting({ auto: true });
  }

  function loadClosedNodes() {
    try {
      const raw = sessionStorage.getItem(CLOSED_NODES_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        return {
          aps: Array.isArray(data.aps) ? data.aps : [],
          acties: Array.isArray(data.acties) ? data.acties : [],
        };
      }
    } catch {
      /* ignore */
    }
    return { aps: [], acties: [] };
  }

  function saveClosedNodes(state) {
    try {
      sessionStorage.setItem(CLOSED_NODES_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }

  function isApClosed(ap) {
    return Boolean(ap && loadClosedNodes().aps.includes(ap));
  }

  function isActieClosed(actie) {
    return Boolean(actie && loadClosedNodes().acties.includes(actie));
  }

  function canAddItemTo(ap, actie) {
    if (!ap || isApClosed(ap)) return false;
    if (actie && isActieClosed(actie)) return false;
    return true;
  }

  function canAddActiepuntTo(ap) {
    return Boolean(ap && !isApClosed(ap));
  }

  function setAgendaNodeStatus(code, status) {
    const agenda = document.getElementById('agenda');
    if (!agenda || !code) return;
    const cells = [...agenda.children];
    for (let i = 0; i < cells.length; i += 4) {
      const link = cells[i]?.querySelector('.agenda-link');
      const label = link?.textContent?.trim();
      if (label !== code) continue;
      const statusEl = cells[i + 1]?.querySelector('.status');
      if (statusEl) {
        statusEl.textContent = String(status);
        statusEl.className = `status status--${status}`;
      }
      break;
    }
  }

  function ensureClosedBadge(titleEl) {
    if (!titleEl || titleEl.querySelector('.forum-closed-badge')) return;
    const badge = document.createElement('span');
    badge.className = 'forum-closed-badge';
    badge.textContent = 'Gesloten';
    titleEl.appendChild(badge);
  }

  function removeClosedBadge(container) {
    container?.querySelector('.forum-closed-badge')?.remove();
  }

  function applyClosedNodesUi() {
    const state = loadClosedNodes();

    state.aps.forEach((ap) => clearSideEffectsForClosedNode(ap, null));
    state.acties.forEach((actie) => {
      const section = document.querySelector(`.forum-actiepunt[data-actie="${actie}"]`);
      if (section) clearSideEffectsForClosedNode(section.dataset.ap, actie);
    });

    document.querySelectorAll('.forum-ap[data-ap]').forEach((panel) => {
      const ap = panel.dataset.ap;
      const apClosed = state.aps.includes(ap);
      panel.classList.toggle('is-closed', apClosed);

      panel
        .querySelectorAll(
          '.forum-ap-head .btn-add-item, .forum-ap-head .btn-add-actiepunt, .forum-ap-head .btn-add-voorstel'
        )
        .forEach((btn) => {
          btn.hidden = apClosed;
        });
      panel.querySelector('.forum-actiepunt-voorstel')?.toggleAttribute('hidden', apClosed);

      const apTitle = panel.querySelector('.forum-ap-title');
      if (apClosed) ensureClosedBadge(apTitle);
      else removeClosedBadge(panel);

      if (apClosed) {
        setAgendaNodeStatus(ap, 2);
        panel.querySelectorAll('.forum-actiepunt[data-actie]').forEach((section) => {
          setAgendaNodeStatus(section.dataset.actie, 2);
        });
      }
    });

    document.querySelectorAll('.forum-actiepunt[data-actie]').forEach((section) => {
      const actie = section.dataset.actie;
      const ap = section.dataset.ap;
      const actieClosed = state.acties.includes(actie);
      const closed = state.aps.includes(ap) || actieClosed;
      section.classList.toggle('is-closed', closed);
      section.querySelectorAll('.btn-add-item').forEach((btn) => {
        btn.hidden = closed;
      });
      const actieTitle = section.querySelector('.forum-actiepunt-title');
      if (closed) ensureClosedBadge(actieTitle);
      else removeClosedBadge(section);
      if (actieClosed && !state.aps.includes(ap)) setAgendaNodeStatus(actie, 2);
    });
  }

  function registerBesluitClose(ap, actie) {
    const state = loadClosedNodes();
    if (actie) {
      if (!state.acties.includes(actie)) {
        state.acties.push(actie);
        clearSideEffectsForClosedNode(ap, actie);
      }
    } else if (ap) {
      if (!state.aps.includes(ap)) {
        state.aps.push(ap);
        clearSideEffectsForClosedNode(ap, null);
      }
    }
    saveClosedNodes(state);
    applyClosedNodesUi();
  }

  function setupChairUi() {
    const app = document.querySelector('.app--scherm2');
    const isChair = CURRENT_USER === CHAIR_USER;
    app?.classList.toggle('is-voorzitter', isChair);
    if (btnPlaceBesluit) btnPlaceBesluit.hidden = !isChair;
    if (btnAddAgendapunt) btnAddAgendapunt.hidden = !isChair;
    if (btnInputVragen) btnInputVragen.hidden = !isChair;
  }

  function canAddAgendapunt() {
    return isForumChair();
  }

  function canRequestInput() {
    return isForumChair();
  }

  function toDatetimeLocalValue(date) {
    return (
      `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` +
      `T${pad2(date.getHours())}:${pad2(date.getMinutes())}`
    );
  }

  function defaultInputDeadlineValue() {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    d.setHours(17, 0, 0, 0);
    return toDatetimeLocalValue(d);
  }

  function datetimeLocalToDeadlineDataset(value) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return (
      String(d.getFullYear()) +
      pad2(d.getMonth() + 1) +
      pad2(d.getDate()) +
      pad2(d.getHours()) +
      pad2(d.getMinutes())
    );
  }

  function formatDeadlineDisplay(deadline) {
    const s = String(deadline || '');
    if (s.length >= 12) return `${s.slice(0, 8)} ${s.slice(8, 12)}`;
    return s;
  }

  function deadlineToDatetimeAttr(deadline) {
    const s = String(deadline || '');
    if (s.length < 12) return '';
    return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T${s.slice(8, 10)}:${s.slice(10, 12)}`;
  }

  function loadCustomCommRequests() {
    try {
      const raw = sessionStorage.getItem(CUSTOM_COMM_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCustomCommRequests(entries) {
    try {
      sessionStorage.setItem(CUSTOM_COMM_KEY, JSON.stringify(entries));
    } catch {
      /* ignore */
    }
  }

  function removeStoredCommForTarget(ap, actie) {
    const filtered = loadCustomCommRequests().filter((entry) => {
      if (actie) return !(entry.ap === ap && entry.actie === actie);
      return entry.ap !== ap;
    });
    saveCustomCommRequests(filtered);
  }

  function queueInputRequestEmail(entry) {
    try {
      const outbox = JSON.parse(sessionStorage.getItem(EMAIL_KEY) || '[]');
      outbox.push({
        type: 'input-requested',
        to: entry.who,
        apLabel: entry.apLabel,
        subject: `Input gevraagd — ${entry.apLabel}`,
        body: entry.note,
        deadline: formatDeadlineDisplay(entry.deadline),
        at: nowTimestamp(),
      });
      sessionStorage.setItem(EMAIL_KEY, JSON.stringify(outbox));
    } catch {
      /* ignore */
    }
  }

  function getInputRequestTargets() {
    const targets = [];
    document.querySelectorAll('.forum-ap[data-ap]').forEach((panel) => {
      const ap = panel.dataset.ap;
      if (!ap || isApClosed(ap)) return;
      const apTitle = panel.querySelector('.forum-ap-title')?.textContent?.trim() || ap;
      targets.push({
        ap,
        actie: null,
        itemId: `item-${ap}`,
        apLabel: ap,
        label: apTitle,
      });
      panel.querySelectorAll('.forum-actiepunt[data-actie]').forEach((section) => {
        const actie = section.dataset.actie;
        if (!actie || isActieClosed(actie)) return;
        const label = section.querySelector('.forum-actiepunt-title')?.textContent?.trim() || actie;
        targets.push({
          ap,
          actie,
          itemId: `item-${actie}`,
          apLabel: actie,
          label,
        });
      });
    });
    return targets;
  }

  function populateInputRequestTargetSelect() {
    if (!inputRequestTarget) return;
    inputRequestTarget.replaceChildren();
    const targets = getInputRequestTargets();
    if (!targets.length) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'Geen open agendapunten';
      inputRequestTarget.appendChild(opt);
      inputRequestTarget.disabled = true;
      return;
    }
    inputRequestTarget.disabled = false;
    targets.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = JSON.stringify({ ap: t.ap, actie: t.actie, itemId: t.itemId, apLabel: t.apLabel });
      opt.textContent = t.label;
      inputRequestTarget.appendChild(opt);
    });
  }

  function populateInputRequestWhoSelect() {
    populateParticipantSelect(inputRequestWho);
  }

  function createCommItemElement(entry) {
    const li = document.createElement('li');
    if (entry.id) li.dataset.commId = entry.id;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'comm-item';
    btn.dataset.itemId = entry.itemId;
    btn.dataset.forum = entry.ap;
    btn.dataset.deadline = entry.deadline;
    btn.dataset.urgency = String(entry.urgency);

    const top = document.createElement('span');
    top.className = 'comm-item-top';
    const who = document.createElement('span');
    who.className = 'comm-who';
    who.textContent = entry.who;
    const apSpan = document.createElement('span');
    apSpan.className = entry.actie ? 'comm-ap fnt-lblue' : 'comm-ap fnt-blue';
    apSpan.textContent = entry.apLabel;
    top.append(who, apSpan);

    const meta = document.createElement('span');
    meta.className = 'comm-item-meta';
    const urgency = document.createElement('span');
    urgency.className = `comm-urgency comm-urgency--${URGENCY_CLASS[entry.urgency] || 'normal'}`;
    urgency.textContent = URGENCY_LABELS[entry.urgency] || 'Normaal';
    const time = document.createElement('time');
    time.className = 'comm-deadline';
    time.dateTime = deadlineToDatetimeAttr(entry.deadline);
    time.textContent = formatDeadlineDisplay(entry.deadline);
    meta.append(urgency, time);

    const note = document.createElement('span');
    note.className = 'comm-note';
    note.textContent = entry.note;

    btn.append(top, meta, note);
    li.appendChild(btn);
    return li;
  }

  function appendCommRequest(entry, { persist = true } = {}) {
    if (!commList) return null;
    commList.querySelector('.qz-comm-empty')?.remove();
    const li = createCommItemElement(entry);
    commList.appendChild(li);
    sortCommList();
    if (persist) {
      const stored = loadCustomCommRequests();
      stored.push(entry);
      saveCustomCommRequests(stored);
    }
    return li;
  }

  function renderCustomCommRequests() {
    if (!commList) return;

    if (isCustomMeeting(MEETING_ID)) {
      const stored = loadCustomCommRequests();
      stored.forEach((entry) => {
        if (commList.querySelector(`[data-comm-id="${entry.id}"]`)) return;
        appendCommRequest(entry, { persist: false });
      });
      if (stored.length === 0 && !commList.querySelector('.qz-comm-empty')) {
        const li = document.createElement('li');
        li.className = 'qz-comm-empty';
        li.innerHTML =
          '<span class="comm-note" style="color:#888">Nog geen inputverzoeken voor deze vergadering.</span>';
        commList.appendChild(li);
      }
      return;
    }

    loadCustomCommRequests().forEach((entry) => {
      if (commList.querySelector(`[data-comm-id="${entry.id}"]`)) return;
      appendCommRequest(entry, { persist: false });
    });
  }

  function openInputRequestDialog() {
    if (!canRequestInput()) return;
    populateInputRequestTargetSelect();
    populateInputRequestWhoSelect();
    if (inputRequestTarget?.value) {
      inputRequestTarget.dispatchEvent(new Event('change'));
    }
    if (inputRequestDeadline) inputRequestDeadline.value = defaultInputDeadlineValue();
    if (inputRequestNote) inputRequestNote.value = '';
    if (inputRequestUrgency) inputRequestUrgency.value = '2';
    dialogInputRequest?.showModal();
    if (inputRequestTarget?.disabled) inputRequestNote?.focus();
    else inputRequestTarget?.focus();
  }

  function cancelInputRequestDialog() {
    dialogInputRequest?.close();
    if (inputRequestNote) inputRequestNote.value = '';
  }

  function submitInputRequest() {
    if (!canRequestInput() || !inputRequestTarget?.value) return;

    let target;
    try {
      target = JSON.parse(inputRequestTarget.value);
    } catch {
      return;
    }

    const who = inputRequestWho?.value;
    const note = inputRequestNote?.value.trim();
    const urgency = Number(inputRequestUrgency?.value) || 2;
    const deadline = datetimeLocalToDeadlineDataset(inputRequestDeadline?.value);
    if (!who || !note || !deadline) return;

    const entry = {
      id: `comm-${Date.now()}`,
      itemId: target.itemId,
      ap: target.ap,
      actie: target.actie || null,
      apLabel: target.apLabel,
      who,
      urgency,
      deadline,
      note,
    };

    const li = appendCommRequest(entry);
    queueInputRequestEmail(entry);
    dialogInputRequest?.close();
    if (inputRequestNote) inputRequestNote.value = '';

    if (li) {
      li.querySelector('.comm-item')?.classList.add('is-new');
      setTimeout(() => li.querySelector('.comm-item')?.classList.remove('is-new'), 2000);
    }
    recordMeetingActivity(nowTimestamp());
  }

  function updateAddItemDialogChairUi() {
    if (btnPlaceBesluit) btnPlaceBesluit.hidden = !isForumChair();
  }

  function formatTimeDisplay(ts) {
    return ts.length >= 12 ? `${ts.slice(0, 8)} ${ts.slice(8, 12)}` : ts;
  }

  function loadVoteStore() {
    try {
      const raw = sessionStorage.getItem(VOTES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveVoteStore(store) {
    try {
      sessionStorage.setItem(VOTES_KEY, JSON.stringify(store));
    } catch {
      /* ignore */
    }
  }

  function getItemAuthor(item) {
    return item?.querySelector('.item-author')?.textContent?.trim() || '';
  }

  function parseVoteStatCount(item, kind) {
    const el = item?.querySelector(`.vote-stat--${kind}`);
    return parseInt(el?.textContent?.replace(/\D/g, '') || '0', 10) || 0;
  }

  function normalizeVoteMap(votes) {
    const clean = {};
    Object.entries(votes || {}).forEach(([name, value]) => {
      if (value === 'up' || value === 'down' || value === 'neutral') clean[name] = value;
    });
    return clean;
  }

  function seedVotesFromHtml(item) {
    if (item.dataset.votes) {
      try {
        return normalizeVoteMap(JSON.parse(item.dataset.votes));
      } catch {
        /* fall through */
      }
    }
    const author = getItemAuthor(item);
    const pool = getMeetingParticipants().filter((p) => p !== author);
    const votes = {};
    const upCount = Math.min(parseVoteStatCount(item, 'up'), pool.length);
    const downCount = Math.min(parseVoteStatCount(item, 'down'), Math.max(0, pool.length - upCount));
    const neutralCount = Math.min(
      parseVoteStatCount(item, 'neutral'),
      Math.max(0, pool.length - upCount - downCount)
    );
    let i = 0;
    for (let u = 0; u < upCount && i < pool.length; u += 1, i += 1) votes[pool[i]] = 'up';
    for (let d = 0; d < downCount && i < pool.length; d += 1, i += 1) votes[pool[i]] = 'down';
    for (let n = 0; n < neutralCount && i < pool.length; n += 1, i += 1) votes[pool[i]] = 'neutral';

    if (author !== CURRENT_USER) {
      const group = item.querySelector('.item-votes');
      if (group?.querySelector('.vote-btn--up.is-active')) votes[CURRENT_USER] = 'up';
      else if (group?.querySelector('.vote-btn--down.is-active')) votes[CURRENT_USER] = 'down';
      else if (group?.querySelector('.vote-btn--neutral.is-active')) votes[CURRENT_USER] = 'neutral';
    }
    return normalizeVoteMap(votes);
  }

  function readItemVotes(item) {
    const id = item?.id;
    if (!id) return {};
    const store = loadVoteStore();
    if (store[id]) return normalizeVoteMap(store[id]);
    if (item.dataset.votes) {
      try {
        return normalizeVoteMap(JSON.parse(item.dataset.votes));
      } catch {
        /* ignore */
      }
    }
    return {};
  }

  function writeItemVotes(item, votes) {
    const id = item?.id;
    if (!id) return {};
    const clean = normalizeVoteMap(votes);
    const store = loadVoteStore();
    store[id] = clean;
    saveVoteStore(store);
    item.dataset.votes = JSON.stringify(clean);
    return clean;
  }

  function tallyVotes(votes, author) {
    let up = 0;
    let down = 0;
    let neutral = 0;
    Object.entries(votes).forEach(([user, value]) => {
      if (user === author) return;
      if (value === 'up') up += 1;
      else if (value === 'down') down += 1;
      else if (value === 'neutral') neutral += 1;
    });
    return { up, down, neutral, score: up - down };
  }

  function formatScore(score) {
    if (score > 0) return `+${score}`;
    return String(score);
  }

  function getEligibleVoters(item) {
    return getMeetingParticipants().filter((p) => p !== getItemAuthor(item));
  }

  function getItemParticipation(item, votes) {
    const eligible = getEligibleVoters(item);
    const voted = [];
    const pending = [];
    eligible.forEach((name) => {
      const value = votes[name];
      if (value === 'up' || value === 'down' || value === 'neutral') {
        voted.push({ name, vote: value });
      } else {
        pending.push(name);
      }
    });
    return { eligible, voted, pending };
  }

  function persistParticipationSnapshot() {
    const snapshot = { updated: nowTimestamp(), items: {}, people: {} };
    getMeetingParticipants().forEach((name) => {
      snapshot.people[name] = { votedItems: 0, pendingItems: 0, up: 0, down: 0, neutral: 0 };
    });
    document.querySelectorAll('.forum-item[id]').forEach((item) => {
      const votes = readItemVotes(item);
      const part = getItemParticipation(item, votes);
      snapshot.items[item.id] = {
        author: getItemAuthor(item),
        eligible: part.eligible,
        votes: { ...votes },
        pending: part.pending,
        voted: part.voted,
      };
      part.voted.forEach(({ name, vote }) => {
        snapshot.people[name].votedItems += 1;
        snapshot.people[name][vote] += 1;
      });
      part.pending.forEach((name) => {
        snapshot.people[name].pendingItems += 1;
      });
    });
    try {
      sessionStorage.setItem(PARTICIPATION_KEY, JSON.stringify(snapshot));
    } catch {
      /* ignore */
    }
    return snapshot;
  }

  function removePendingVoteMarkersFromForum() {
    const root = forumPane || document;
    root.querySelectorAll('.vote-stat--pending').forEach((el) => el.remove());
    root.querySelectorAll('.item-kop-meta span').forEach((el) => {
      if (/^⏳\d*$/.test((el.textContent || '').trim())) el.remove();
    });
  }

  function applyItemVotes(item, votesOverride) {
    if (!item) return;
    const author = getItemAuthor(item);
    const votes = votesOverride ?? readItemVotes(item);
    const { up, down, neutral, score } = tallyVotes(votes, author);

    item.dataset.score = String(score);
    const scoreEl = item.querySelector('.item-score');
    if (scoreEl) scoreEl.textContent = formatScore(score);
    const upEl = item.querySelector('.vote-stat--up');
    const downEl = item.querySelector('.vote-stat--down');
    const neutralEl = item.querySelector('.vote-stat--neutral');
    if (upEl) upEl.textContent = `↑${up}`;
    if (downEl) downEl.textContent = `↓${down}`;
    if (neutralEl) neutralEl.textContent = `○${neutral}`;

    const isBesluit = item.classList.contains('forum-item--besluit') || item.dataset.besluit === '1';
    const isOwn = !isBesluit && author === CURRENT_USER;
    item.classList.toggle('is-own-item', isOwn);
    const votesGroup = item.querySelector('.item-votes');
    if (!votesGroup) return;
    if (isOwn || isBesluit) {
      votesGroup.hidden = true;
      return;
    }
    votesGroup.hidden = false;
    const myVote = votes[CURRENT_USER];
    votesGroup.querySelectorAll('.vote-btn').forEach((b) => b.classList.remove('is-active'));
    if (myVote === 'up') votesGroup.querySelector('.vote-btn--up')?.classList.add('is-active');
    else if (myVote === 'down') votesGroup.querySelector('.vote-btn--down')?.classList.add('is-active');
    else if (myVote === 'neutral') votesGroup.querySelector('.vote-btn--neutral')?.classList.add('is-active');
  }

  function initForumVotes() {
    removePendingVoteMarkersFromForum();
    const store = loadVoteStore();
    document.querySelectorAll('.forum-item[id]').forEach((item) => {
      const id = item.id;
      if (item.hasAttribute('data-votes')) {
        store[id] = seedVotesFromHtml(item);
      } else if (!store[id]) {
        store[id] = seedVotesFromHtml(item);
      }
      applyItemVotes(item, store[id]);
    });
    saveVoteStore(store);
    removePendingVoteMarkersFromForum();
    persistParticipationSnapshot();
  }

  function handleItemVoteClick(voteBtn) {
    const item = voteBtn.closest('.forum-item');
    if (!item?.id) return;
    const author = getItemAuthor(item);
    if (author === CURRENT_USER) return;

    const votes = { ...readItemVotes(item) };
    if (voteBtn.classList.contains('vote-btn--neutral')) {
      votes[CURRENT_USER] = 'neutral';
    } else if (voteBtn.classList.contains('vote-btn--up')) {
      votes[CURRENT_USER] = 'up';
    } else if (voteBtn.classList.contains('vote-btn--down')) {
      votes[CURRENT_USER] = 'down';
    }

    const saved = writeItemVotes(item, votes);
    applyItemVotes(item, saved);
    applyForumSort();
    persistParticipationSnapshot();
  }

  function sortItems(container, mode) {
    if (!container) return;
    const items = [...container.querySelectorAll(':scope > .forum-item')];
    items.sort((a, b) => {
      const ta = Number(a.dataset.time) || 0;
      const tb = Number(b.dataset.time) || 0;
      const sa = Number(a.dataset.score) || 0;
      const sb = Number(b.dataset.score) || 0;
      if (mode === 'score') {
        if (sb !== sa) return sb - sa;
        return ta - tb;
      }
      if (mode === 'oldest') return ta - tb;
      return tb - ta;
    });
    items.forEach((el) => container.appendChild(el));
  }

  function applyForumSort() {
    const mode = sortSelect?.value || 'newest';
    document.querySelectorAll('.forum-items-list[data-sort-scope="items"]').forEach((c) => sortItems(c, mode));
    document.querySelectorAll('.forum-thread-items').forEach((c) => sortItems(c, mode));
  }

  function showAllForumItems() {
    apPanels.forEach((p) => {
      p.hidden = false;
    });
    document.querySelectorAll('#forum-pane .forum-item').forEach((item) => {
      item.classList.add('is-thread-open');
      const kop = item.querySelector(':scope > .item-kop .item-kop-expand');
      if (kop) kop.setAttribute('aria-expanded', 'true');
      const body = item.querySelector(':scope > .item-body');
      if (body) body.hidden = false;
      const thread = item.querySelector(':scope > .forum-thread');
      if (thread) thread.hidden = false;
    });
  }

  function inferApFromTargetId(id) {
    const el = document.getElementById(id);
    const fromPanel = el?.closest?.('.forum-ap')?.dataset?.ap;
    if (fromPanel) return fromPanel;
    const m = String(id).match(/(AP\d+)/);
    return m ? m[1] : null;
  }

  function scrollToForumTarget(itemId) {
    const target = document.getElementById(itemId);
    if (!target) return;
    requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.classList.add('is-highlight');
      setTimeout(() => target.classList.remove('is-highlight'), 2000);
    });
  }

  function expandForumItemIfCollapsed(itemId) {
    const el = document.getElementById(itemId);
    if (!el?.classList?.contains('forum-item')) return;
    const kop = el.querySelector(':scope > .item-kop .item-kop-expand');
    if (kop && kop.getAttribute('aria-expanded') !== 'true') kop.click();
  }

  function openForum(apId, highlightItemId) {
    showAllForumItems();
    applyForumSort();
    if (highlightItemId) {
      expandForumItemIfCollapsed(highlightItemId);
      scrollToForumTarget(highlightItemId);
    }
  }

  function goToForumItem(itemId, apHint) {
    const ap = apHint || inferApFromTargetId(itemId);
    if (!ap) return;
    openForum(ap, itemId);
    history.replaceState(null, '', `#${itemId}`);
    document.querySelectorAll('.comm-item').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.itemId === itemId);
    });
  }

  function resolveAddItemTargetFromComm(btn) {
    const ap = btn.dataset.forum;
    const slug = (btn.dataset.itemId || '').replace(/^item-/, '');
    const actieMatch = slug.match(/^(AP\d+)-(A\d+)$/i);
    if (actieMatch) {
      return { ap: actieMatch[1], actie: slug };
    }
    return { ap: ap || slug, actie: null };
  }

  function commMatchesTarget(btn, ap, actie) {
    const target = resolveAddItemTargetFromComm(btn);
    if (actie) {
      return target.ap === ap && target.actie === actie;
    }
    return target.ap === ap && !target.actie;
  }

  function commMatchesBesluitScope(btn, ap, actie) {
    const target = resolveAddItemTargetFromComm(btn);
    if (actie) return target.ap === ap && target.actie === actie;
    return target.ap === ap;
  }

  function collectOpenItemsForBesluit(ap, actie) {
    const entries = [];

    document.querySelectorAll('.comm-item').forEach((btn) => {
      if (!commMatchesBesluitScope(btn, ap, actie)) return;
      const note = btn.querySelector('.comm-note')?.textContent?.trim();
      const who = btn.querySelector('.comm-who')?.textContent?.trim();
      entries.push({ type: 'comm', label: note || who || 'Inputverzoek' });
    });

    window.QuoraQueue?.getOpenProposalsForNode(ap, actie)?.forEach((p) => {
      entries.push({
        type: p.type === 'actiepunt' ? 'actiepunt' : 'proposal',
        label:
          p.type === 'actiepunt'
            ? p.actieTitle || p.preview || 'Actiepuntvoorstel'
            : p.preview || p.contextTitle || 'Tekstvoorstel',
      });
    });

    return entries;
  }

  function renderBesluitOpenList(entries) {
    if (!besluitOpenList) return;
    besluitOpenList.replaceChildren();
    entries.forEach((entry) => {
      const li = document.createElement('li');
      const prefix = OPEN_ITEM_LABELS[entry.type];
      li.textContent = prefix ? `${prefix}: ${entry.label}` : entry.label;
      besluitOpenList.appendChild(li);
    });
  }

  function maybeWarnBeforeBesluit() {
    if (!addItemTarget) return false;
    const { ap, actie } = addItemTarget;
    const entries = collectOpenItemsForBesluit(ap, actie || null);
    if (!entries.length) return false;
    if (besluitOpenContext) {
      besluitOpenContext.textContent = getContextLabel(ap, actie);
    }
    renderBesluitOpenList(entries);
    dialogBesluitOpen?.showModal();
    return true;
  }

  function dismissCommRequestsForTarget(ap, actie) {
    document.querySelectorAll('.comm-item').forEach((btn) => {
      if (!commMatchesTarget(btn, ap, actie)) return;
      btn.closest('li')?.remove();
    });
    removeStoredCommForTarget(ap, actie);
  }

  function sortCommList() {
    const list = document.getElementById('comm-list');
    if (!list) return;
    const items = [...list.querySelectorAll(':scope > li')];
    items.sort((a, b) => {
      const btnA = a.querySelector('.comm-item');
      const btnB = b.querySelector('.comm-item');
      const da = Number(btnA?.dataset.deadline) || 0;
      const db = Number(btnB?.dataset.deadline) || 0;
      if (da !== db) return da - db;
      return (Number(btnB?.dataset.urgency) || 0) - (Number(btnA?.dataset.urgency) || 0);
    });
    items.forEach((li) => list.appendChild(li));
  }

  function getContextLabel(ap, actie) {
    if (actie) {
      const title = document.querySelector(`#item-${actie}, #forum-${actie} .forum-actiepunt-title`);
      return title?.textContent?.trim() || actie;
    }
    const apTitle = document.querySelector(`.forum-ap[data-ap="${ap}"] .forum-ap-title`);
    return apTitle?.textContent?.trim() || ap;
  }

  function ensureApDirectItemsList(panel) {
    let wrap = panel.querySelector(':scope > .forum-ap-direct');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'forum-ap-direct';
      const firstActie = panel.querySelector('.forum-actiepunt');
      if (firstActie) panel.insertBefore(wrap, firstActie);
      else panel.appendChild(wrap);
    }
    let list = wrap.querySelector('.forum-items-list');
    if (!list) {
      list = document.createElement('div');
      list.className = 'forum-items-list';
      list.dataset.sortScope = 'items';
      wrap.appendChild(list);
    }
    return list;
  }

  function resolveItemsList(ap, actie) {
    if (actie) {
      return document.querySelector(`.forum-actiepunt[data-actie="${actie}"] .forum-items-list`);
    }
    const panel = document.querySelector(`.forum-ap[data-ap="${ap}"]`);
    if (!panel) return null;
    const direct = panel.querySelector(':scope > .forum-ap-direct .forum-items-list');
    if (direct) return direct;
    return ensureApDirectItemsList(panel);
  }

  function applyExternalLink(anchor) {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  }

  function normalizeUrl(raw) {
    const value = String(raw || '').trim();
    if (!value) return null;
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
      return url.href;
    } catch {
      return null;
    }
  }

  function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function appendBijlagenToBody(bodyEl, files) {
    if (!bodyEl || !files?.length) return;
    let ul = bodyEl.querySelector('.item-bijlagen');
    if (!ul) {
      ul = document.createElement('ul');
      ul.className = 'item-bijlagen';
      bodyEl.appendChild(ul);
    }
    files.forEach((file) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.textContent = file.name;
      applyExternalLink(a);
      const size = document.createElement('span');
      size.className = 'bijlage-grootte';
      size.textContent = formatFileSize(file.size);
      li.append(a, document.createTextNode(' '), size);
      ul.appendChild(li);
    });
  }

  function renderPendingBijlagen() {
    if (!addItemBijlagenList) return;
    addItemBijlagenList.innerHTML = '';
    pendingFiles.forEach((file, index) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.className = 'qz-bijlage-name';
      name.textContent = file.name;
      const size = document.createElement('span');
      size.className = 'bijlage-grootte';
      size.textContent = formatFileSize(file.size);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'qz-bijlage-remove';
      remove.dataset.index = String(index);
      remove.setAttribute('aria-label', `Bijlage ${file.name} verwijderen`);
      remove.textContent = '×';
      li.append(name, size, remove);
      addItemBijlagenList.appendChild(li);
    });
    addItemBijlagenList.hidden = pendingFiles.length === 0;
  }

  function clearPendingBijlagen() {
    pendingFiles = [];
    if (addItemFilesInput) addItemFilesInput.value = '';
    renderPendingBijlagen();
  }

  function clearLinkFields() {
    if (addItemLinkUrl) {
      addItemLinkUrl.value = '';
      addItemLinkUrl.setCustomValidity?.('');
    }
    if (addItemLinkLabel) addItemLinkLabel.value = '';
  }

  function insertLinkInTextarea() {
    const url = normalizeUrl(addItemLinkUrl?.value);
    if (!url) {
      addItemLinkUrl?.focus();
      addItemLinkUrl?.setCustomValidity?.('Voer een geldige URL in (https://…)');
      addItemLinkUrl?.reportValidity?.();
      return;
    }
    addItemLinkUrl?.setCustomValidity?.('');
    const label = addItemLinkLabel?.value.trim() || '';
    const piece = label ? `${label} (${url})` : url;
    const ta = addItemText;
    if (!ta) return;
    const sep = ta.value.length > 0 && !/\s$/.test(ta.value) ? ' ' : '';
    ta.value = `${ta.value}${sep}${piece}`;
    const end = ta.value.length;
    ta.focus();
    ta.setSelectionRange(end, end);
    clearLinkFields();
  }

  function renderItemTextParagraph(paragraph, text) {
    paragraph.textContent = '';
    const segments = [];
    const labeledRe = /([^\n(]{1,120}?)\s*\(\s*(https?:\/\/[^\s)]+)\s*\)/gi;
    let cursor = 0;
    let match;
    while ((match = labeledRe.exec(text)) !== null) {
      if (match.index > cursor) segments.push({ type: 'text', value: text.slice(cursor, match.index) });
      segments.push({ type: 'link', label: match[1].trim(), url: match[2] });
      cursor = match.index + match[0].length;
    }
    if (cursor < text.length) segments.push({ type: 'text', value: text.slice(cursor) });

    if (!segments.some((s) => s.type === 'link')) {
      const urlRe = /https?:\/\/[^\s<>,;)]+/gi;
      let lastIndex = 0;
      const urlMatches = [...text.matchAll(urlRe)];
      if (!urlMatches.length) {
        paragraph.textContent = text;
        return;
      }
      urlMatches.forEach((m) => {
        const start = m.index ?? 0;
        if (start > lastIndex) paragraph.append(document.createTextNode(text.slice(lastIndex, start)));
        const a = document.createElement('a');
        a.href = m[0];
        a.textContent = m[0];
        a.className = 'item-inline-link';
        applyExternalLink(a);
        paragraph.appendChild(a);
        lastIndex = start + m[0].length;
      });
      if (lastIndex < text.length) paragraph.append(document.createTextNode(text.slice(lastIndex)));
      return;
    }

    segments.forEach((seg) => {
      if (seg.type === 'text') {
        if (!seg.value) return;
        const urlRe = /https?:\/\/[^\s<>,;)]+/gi;
        let lastIndex = 0;
        const urlMatches = [...seg.value.matchAll(urlRe)];
        if (!urlMatches.length) {
          paragraph.append(document.createTextNode(seg.value));
          return;
        }
        urlMatches.forEach((m) => {
          const start = m.index ?? 0;
          if (start > lastIndex) paragraph.append(document.createTextNode(seg.value.slice(lastIndex, start)));
          const a = document.createElement('a');
          a.href = m[0];
          a.textContent = m[0];
          a.className = 'item-inline-link';
          applyExternalLink(a);
          paragraph.appendChild(a);
          lastIndex = start + m[0].length;
        });
        if (lastIndex < seg.value.length) paragraph.append(document.createTextNode(seg.value.slice(lastIndex)));
        return;
      }
      const a = document.createElement('a');
      a.href = seg.url;
      a.textContent = seg.label || seg.url;
      a.className = 'item-inline-link';
      applyExternalLink(a);
      paragraph.appendChild(a);
    });
  }

  function markItemExternalLinks(root = document) {
    root.querySelectorAll('.item-bijlagen a, .item-links a, .item-body a.item-inline-link').forEach(applyExternalLink);
  }

  function createForumItem({ id, time, text, author, attachments = [], isBesluit = false }) {
    const timeLabel = formatTimeDisplay(time);
    const item = document.createElement('div');
    item.className = 'forum-item is-thread-open is-new';
    if (isBesluit) item.classList.add('forum-item--besluit');
    item.id = id;
    item.dataset.time = time;
    item.dataset.score = '0';
    if (isBesluit) item.dataset.besluit = '1';
    const authorClass = isBesluit ? 'item-author tag-besluit' : 'item-author';
    item.innerHTML = `
      <div class="item-kop">
        <div class="item-kop-leading">
          <button type="button" class="item-kop-expand" aria-expanded="true">
            <span class="item-kop-meta">
              <time>${timeLabel}</time>
              <span class="item-score">0</span>
              <span class="vote-stat vote-stat--up" title="Eens">↑0</span>
              <span class="vote-stat vote-stat--neutral" title="Geen mening">○0</span>
              <span class="vote-stat vote-stat--down" title="Oneens">↓0</span>
              <span class="${authorClass}">${author}</span>
            </span>
          </button>
        </div>
        <div class="item-kop-actions">
          <button type="button" class="btn-bijlage" title="Bijlage toevoegen" aria-label="Bijlage toevoegen">${PAPERCLIP}</button>
          <div class="item-votes" role="group" aria-label="Stem op dit item">
            <button type="button" class="vote-btn vote-btn--up" title="Eens">↑</button>
            <button type="button" class="vote-btn vote-btn--neutral" title="Geen mening (neutraal)">○</button>
            <button type="button" class="vote-btn vote-btn--down" title="Oneens">↓</button>
          </div>
        </div>
      </div>
      <div class="item-body"><p></p></div>
    `;
    const body = item.querySelector('.item-body');
    renderItemTextParagraph(body.querySelector('p'), text);
    appendBijlagenToBody(body, attachments);
    if (isBesluit) {
      const votesGroup = item.querySelector('.item-votes');
      if (votesGroup) votesGroup.hidden = true;
    }
    return item;
  }

  function nextActieCode(panel, ap) {
    let max = 0;
    panel.querySelectorAll('.forum-actiepunt[data-actie]').forEach((el) => {
      const m = el.dataset.actie.match(/-A(\d+)$/i);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return `${ap}-A${String(max + 1).padStart(2, '0')}`;
  }

  function findAgendaInsertIndex(ap) {
    const agenda = document.getElementById('agenda');
    if (!agenda) return 0;
    const n = agenda.children.length;
    let insertAt = n;
    let inAp = false;
    for (let i = 0; i < n; i += 4) {
      const link = agenda.children[i]?.querySelector('.agenda-link');
      const label = link?.textContent?.trim() || '';
      if (label === ap) {
        inAp = true;
        insertAt = i + 4;
        continue;
      }
      if (inAp) {
        if (label.startsWith(`${ap}-`)) {
          insertAt = i + 4;
          continue;
        }
        if (/^AP\d+$/i.test(label)) break;
      }
    }
    return insertAt;
  }

  function loadCustomAps() {
    try {
      const raw = sessionStorage.getItem(CUSTOM_APS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCustomAps(aps) {
    try {
      sessionStorage.setItem(CUSTOM_APS_KEY, JSON.stringify(aps));
    } catch {
      /* ignore */
    }
  }

  function nextApCode() {
    let max = 0;
    document.querySelectorAll('.forum-ap[data-ap]').forEach((el) => {
      const m = el.dataset.ap.match(/^AP(\d+)$/i);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    document.querySelectorAll('#agenda .agenda-link').forEach((a) => {
      const m = a.textContent.trim().match(/^AP(\d+)$/i);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return `AP${String(max + 1).padStart(2, '0')}`;
  }

  function insertAgendaAp(ap, title, owner) {
    const agenda = document.getElementById('agenda');
    if (!agenda) return;
    const rows = [
      { className: 'agendapunt fnt-blue', link: ap },
      { className: 'agendapunt center', status: '0' },
      { className: 'agendapunt', text: owner || '—' },
      { className: 'agendapunt', text: title },
    ];
    const frag = document.createDocumentFragment();
    rows.forEach((row) => {
      const cell = document.createElement('div');
      cell.className = row.className;
      if (row.link) {
        const a = document.createElement('a');
        a.className = 'agenda-link';
        a.href = `#item-${row.link}`;
        a.dataset.forum = row.link;
        a.textContent = row.link;
        cell.appendChild(a);
      } else if (row.status) {
        const span = document.createElement('span');
        span.className = `status status--${row.status}`;
        span.textContent = row.status;
        cell.appendChild(span);
      } else {
        cell.textContent = row.text;
      }
      frag.appendChild(cell);
    });
    agenda.appendChild(frag);
  }

  function createForumApPanel({ ap, title }) {
    const article = document.createElement('article');
    article.className = 'forum-ap is-new';
    article.id = `forum-${ap}`;
    article.dataset.ap = ap;

    const header = document.createElement('header');
    header.className = 'forum-ap-head forum-head-row';

    const leading = document.createElement('div');
    leading.className = 'forum-head-leading';
    const toAgenda = document.createElement('a');
    toAgenda.href = '#';
    toAgenda.className = 'btn-to-agenda';
    toAgenda.title = 'Naar boven';
    toAgenda.setAttribute('aria-label', 'Naar boven');
    toAgenda.textContent = '↑';
    const titleRow = document.createElement('div');
    titleRow.className = 'forum-head-title-row';
    const h3 = document.createElement('h3');
    h3.className = 'forum-ap-title fnt-blue';
    h3.id = `item-${ap}`;
    h3.textContent = `${ap} — ${title}`;
    titleRow.append(h3, createDeleteNodeButton({ type: 'ap', ap }));
    leading.append(toAgenda, titleRow);

    const actieSlot = document.createElement('div');
    actieSlot.className = 'forum-head-slot forum-head-slot--actie';
    const addVoorstelBtn = document.createElement('button');
    addVoorstelBtn.type = 'button';
    addVoorstelBtn.className = 'forum-control btn-add-voorstel';
    addVoorstelBtn.dataset.ap = ap;
    addVoorstelBtn.textContent = '+ Voorstel';
    const addActieBtn = document.createElement('button');
    addActieBtn.type = 'button';
    addActieBtn.className = 'forum-control btn-add-actiepunt';
    addActieBtn.dataset.ap = ap;
    addActieBtn.textContent = '+ Actiepunt';
    actieSlot.append(addVoorstelBtn, addActieBtn);

    const itemSlot = document.createElement('div');
    itemSlot.className = 'forum-head-slot forum-head-slot--item';
    const addItemBtn = document.createElement('button');
    addItemBtn.type = 'button';
    addItemBtn.className = 'forum-control btn-add-item';
    addItemBtn.dataset.ap = ap;
    addItemBtn.textContent = '+ Item';
    itemSlot.appendChild(addItemBtn);

    header.append(leading, actieSlot, itemSlot);

    const direct = document.createElement('div');
    direct.className = 'forum-ap-direct';
    const list = document.createElement('div');
    list.className = 'forum-items-list';
    list.dataset.sortScope = 'items';
    direct.appendChild(list);

    const voorstel = document.createElement('div');
    voorstel.className = 'forum-actiepunt-voorstel';
    voorstel.dataset.ap = ap;
    const note = document.createElement('p');
    note.className = 'forum-voorstel-note';
    note.textContent =
      'Actiepunt- of tekstvoorstel? Dien in via + Actiepunt of + Voorstel — goedkeuring op scherm Voorstellen.';
    voorstel.appendChild(note);

    article.append(header, direct, voorstel);
    return article;
  }

  function clearMeetingEmptyState() {
    const agenda = document.getElementById('agenda');
    const forum = document.getElementById('forum-pane');
    if (agenda?.querySelector('.qz-empty-meeting')) agenda.innerHTML = '';
    if (forum?.querySelector('.qz-empty-meeting')) forum.innerHTML = '';
  }

  function mountAgendapunt({ ap, title, owner, persist = true }) {
    if (document.querySelector(`.forum-ap[data-ap="${ap}"]`)) return null;

    clearMeetingEmptyState();
    insertAgendaAp(ap, title, owner);
    const panel = createForumApPanel({ ap, title });
    panel.dataset.custom = '1';
    forumPane?.appendChild(panel);

    if (persist) {
      const aps = loadCustomAps();
      aps.push({ ap, title, owner });
      saveCustomAps(aps);
    }

    updateDeleteNodeVisibility();
    return panel;
  }

  function renderCustomAps() {
    const closed = new Set(loadClosedNodes().aps);
    loadCustomAps().forEach((entry) => {
      if (closed.has(entry.ap)) return;
      mountAgendapunt({ ...entry, persist: false });
    });
  }

  function openAddAgendapuntDialog() {
    if (!canAddAgendapunt()) return;
    populateAgendapuntOwnerSelect();
    if (addAgendapuntTitleInput) addAgendapuntTitleInput.value = '';
    dialogAddAgendapunt?.showModal();
    addAgendapuntTitleInput?.focus();
  }

  function cancelAddAgendapuntDialog() {
    dialogAddAgendapunt?.close();
    if (addAgendapuntTitleInput) addAgendapuntTitleInput.value = '';
  }

  function highlightAgendaNode(code) {
    const agenda = document.getElementById('agenda');
    if (!agenda || !code) return;
    const cells = [...agenda.children];
    for (let i = 0; i < cells.length; i += 4) {
      const link = cells[i]?.querySelector('.agenda-link');
      if (link?.textContent?.trim() !== code) continue;
      const rowCells = cells.slice(i, i + 4);
      requestAnimationFrame(() => {
        document.getElementById('agenda-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        link.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        rowCells.forEach((cell) => cell.classList.add('is-highlight'));
        setTimeout(() => rowCells.forEach((cell) => cell.classList.remove('is-highlight')), 2000);
      });
      break;
    }
  }

  function submitAgendapunt() {
    const title = addAgendapuntTitleInput?.value.trim();
    const owner = addAgendapuntOwnerSelect?.value;
    if (!title || !owner || !canAddAgendapunt()) return;

    const ap = nextApCode();
    mountAgendapunt({ ap, title, owner });
    dialogAddAgendapunt?.close();
    if (addAgendapuntTitleInput) addAgendapuntTitleInput.value = '';

    highlightAgendaNode(ap);
    recordMeetingActivity(nowTimestamp());
    updateConceptActionsUi();
  }

  function insertAgendaActiepunt(ap, actie, title, owner) {
    const agenda = document.getElementById('agenda');
    if (!agenda) return;
    const insertAt = findAgendaInsertIndex(ap);
    const rows = [
      { className: 'actiepunt fnt-lblue', link: actie },
      { className: 'agendapunt center', status: '0' },
      { className: 'agendapunt', text: owner },
      { className: 'agendapunt', text: title },
    ];
    const frag = document.createDocumentFragment();
    rows.forEach((row) => {
      const cell = document.createElement('div');
      cell.className = row.className;
      if (row.link) {
        const a = document.createElement('a');
        a.className = 'agenda-link';
        a.href = `#item-${actie}`;
        a.dataset.forum = ap;
        a.textContent = actie;
        cell.appendChild(a);
      } else if (row.status) {
        const span = document.createElement('span');
        span.className = `status status--${row.status}`;
        span.textContent = row.status;
        cell.appendChild(span);
      } else {
        cell.textContent = row.text;
      }
      frag.appendChild(cell);
    });
    const ref = agenda.children[insertAt];
    if (ref) agenda.insertBefore(frag, ref);
    else agenda.appendChild(frag);
  }

  function approveActiepuntFromProposal(proposal) {
    const ap = proposal.ap;
    const title = proposal.actieTitle || proposal.preview;
    const owner = proposal.assignee || proposal.who;
    const panel = document.querySelector(`.forum-ap[data-ap="${ap}"]`);
    if (!panel || !title) return null;

    const actie = nextActieCode(panel, ap);
    const section = createActiepuntSection({ ap, actie, title });
    const list = section.querySelector('.forum-items-list');
    const itemId = `item-${actie}`;
    const seedItem = createForumItem({
      id: itemId,
      time: proposal.time || nowTimestamp(),
      text: title,
      author: proposalIndiener(proposal),
    });
    list.appendChild(seedItem);
    markItemExternalLinks(seedItem);
    applyItemVotes(seedItem);

    insertActiepuntInPanel(panel, section);
    insertAgendaActiepunt(ap, actie, title, owner);
    applyForumSort();
    updateDeleteNodeVisibility();
    return { actie, forumItemId: itemId };
  }

  function proposalIndiener(proposal) {
    return proposal.submittedBy || proposal.who;
  }

  function approveVoorstelFromProposal(proposal) {
    const res = window.QuoraQueue?.getResolution(proposal.id);
    if (res?.domApplied && res.forumItemId && document.getElementById(res.forumItemId)) {
      return { forumItemId: res.forumItemId };
    }
    if (
      proposal.forumItemId &&
      document.getElementById(proposal.forumItemId) &&
      !res?.domApplied
    ) {
      return { forumItemId: proposal.forumItemId };
    }

    const ap = proposal.ap;
    const panel = document.querySelector(`.forum-ap[data-ap="${ap}"]`);
    if (!panel) return null;

    const text = proposal.reportText || proposal.preview;
    const list = ensureApDirectItemsList(panel);
    const itemId = `item-${ap}-n${Date.now()}`;
    const timeRaw = String(proposal.time || '').replace(/\s+/g, '');
    const item = createForumItem({
      id: itemId,
      time: /^\d{12}$/.test(timeRaw) ? timeRaw : nowTimestamp(),
      text,
      author: proposalIndiener(proposal),
    });
    list.prepend(item);
    markItemExternalLinks(item);
    applyItemVotes(item);
    applyForumSort();
    item.classList.add('is-highlight');
    setTimeout(() => item.classList.remove('is-highlight'), 2500);
    return { forumItemId: itemId };
  }

  function createDeleteNodeButton({ type, ap, actie }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-delete-node';
    btn.dataset.delete = type;
    btn.dataset.ap = ap;
    if (actie) btn.dataset.actie = actie;
    btn.setAttribute(
      'aria-label',
      type === 'ap' ? `Agendapunt ${ap} verwijderen` : `Actiepunt ${actie} verwijderen`
    );
    btn.innerHTML = TRASH_ICON;
    return btn;
  }

  function ensureDeleteButtonOnTitle(titleEl, { type, ap, actie }) {
    if (!titleEl || titleEl.closest('.forum-head-title-row')) return;
    const row = document.createElement('div');
    row.className = 'forum-head-title-row';
    titleEl.parentNode.insertBefore(row, titleEl);
    row.append(titleEl, createDeleteNodeButton({ type, ap, actie }));
  }

  function isForumChair() {
    return document.querySelector('.app--scherm2')?.classList.contains('is-voorzitter');
  }

  /** Alleen leeg agendapunt: geen actiepunten, geen items op AP-niveau, geen open voorstellen. */
  function isApPanelEmpty(panel) {
    if (!panel) return false;
    if (panel.querySelector(':scope > .forum-actiepunt[data-actie]')) return false;
    if (panel.querySelector(':scope > .forum-ap-direct .forum-item')) return false;
    if (window.QuoraQueue?.getOpenProposalsForNode(ap, null)?.length) return false;
    return true;
  }

  /** Alleen leeg actiepunt: geen discussie-items in de thread. */
  function isActiepuntSectionEmpty(section) {
    return Boolean(section && !section.querySelector('.forum-items-list .forum-item'));
  }

  function updateDeleteNodeVisibility() {
    const chair = isForumChair();
    document.querySelectorAll('.btn-delete-node').forEach((btn) => {
      let show = chair;
      if (show && btn.dataset.delete === 'ap') {
        show = isApPanelEmpty(btn.closest('.forum-ap'));
      } else if (show && btn.dataset.delete === 'actie') {
        show = isActiepuntSectionEmpty(btn.closest('.forum-actiepunt'));
      }
      btn.hidden = !show;
    });
  }

  function initForumDeleteButtons() {
    document.querySelectorAll('.forum-ap').forEach((panel) => {
      const ap = panel.dataset.ap;
      if (!ap) return;
      const apTitle = panel.querySelector(':scope > .forum-ap-head .forum-ap-title');
      ensureDeleteButtonOnTitle(apTitle, { type: 'ap', ap });
      panel.querySelectorAll(':scope > .forum-actiepunt[data-actie]').forEach((section) => {
        const actie = section.dataset.actie;
        const actieTitle = section.querySelector('.forum-actiepunt-title');
        ensureDeleteButtonOnTitle(actieTitle, { type: 'actie', ap, actie });
      });
    });
    updateDeleteNodeVisibility();
  }

  function removeAgendaRowByLinkLabel(label) {
    const agenda = document.getElementById('agenda');
    if (!agenda || !label) return;
    const cells = [...agenda.children];
    for (let i = 0; i < cells.length; i += 4) {
      const link = cells[i]?.querySelector('.agenda-link');
      if (link?.textContent?.trim() !== label) continue;
      cells.slice(i, i + 4).forEach((cell) => cell.remove());
      return;
    }
  }

  function removeAgendaRowsForAp(ap) {
    let guard = 0;
    while (guard++ < 64) {
      const link = [...document.querySelectorAll('#agenda .agenda-link')].find((a) => {
        const text = a.textContent.trim();
        return text === ap || text.startsWith(`${ap}-`);
      });
      if (!link) break;
      removeAgendaRowByLinkLabel(link.textContent.trim());
    }
  }

  function dismissCommForAp(ap) {
    document.querySelectorAll('.comm-item').forEach((btn) => {
      const target = resolveAddItemTargetFromComm(btn);
      if (target.ap === ap) btn.closest('li')?.remove();
    });
    sortCommList();
  }

  function dismissCommForActie(ap, actie) {
    document.querySelectorAll('.comm-item').forEach((btn) => {
      const target = resolveAddItemTargetFromComm(btn);
      if (target.ap === ap && target.actie === actie) btn.closest('li')?.remove();
    });
    sortCommList();
  }

  function removeActiepuntProposalsForAp(ap) {
    const panel = document.querySelector(`.forum-ap[data-ap="${ap}"]`);
    if (!panel) return;
    panel.querySelector(':scope > .forum-actiepunt-voorstel')?.remove();
    updateDeleteNodeVisibility();
  }

  function clearSideEffectsForClosedNode(ap, actie) {
    if (actie) {
      const section = document.querySelector(`.forum-actiepunt[data-actie="${actie}"]`);
      const apCode = section?.dataset.ap || ap;
      dismissCommForActie(apCode, actie);
      window.QuoraQueue?.dismissProposalsForClosedNode(apCode, actie);
      return;
    }
    if (ap) {
      dismissCommForAp(ap);
      removeActiepuntProposalsForAp(ap);
      window.QuoraQueue?.dismissProposalsForClosedNode(ap, null);
    }
  }

  function deleteActiepunt(actie, ap) {
    const label = actie || '';
    const section = document.getElementById(`forum-${actie}`);
    if (!label || !isForumChair() || !isActiepuntSectionEmpty(section)) return;
    if (!confirm(`Actiepunt ${label} verwijderen?`)) return;
    section?.remove();
    removeAgendaRowByLinkLabel(actie);
    if (ap) dismissCommForActie(ap, actie);
    updateDeleteNodeVisibility();
  }

  function deleteAgendapunt(ap) {
    const panel = document.querySelector(`.forum-ap[data-ap="${ap}"]`);
    if (!ap || !isForumChair() || !isApPanelEmpty(panel)) return;
    if (!confirm(`Agendapunt ${ap} en alle bijbehorende actiepunten verwijderen?`)) return;
    panel.remove();
    removeAgendaRowsForAp(ap);
    dismissCommForAp(ap);
    if (loadCustomAps().some((e) => e.ap === ap)) {
      saveCustomAps(loadCustomAps().filter((e) => e.ap !== ap));
    }
    updateDeleteNodeVisibility();
  }

  function createActiepuntSection({ ap, actie, title }) {
    const section = document.createElement('section');
    section.className = 'forum-actiepunt is-new';
    section.id = `forum-${actie}`;
    section.dataset.ap = ap;
    section.dataset.actie = actie;

    const header = document.createElement('header');
    header.className = 'forum-actiepunt-head forum-head-row';

    const leading = document.createElement('div');
    leading.className = 'forum-head-leading';
    const toAgenda = document.createElement('a');
    toAgenda.href = '#';
    toAgenda.className = 'btn-to-agenda';
    toAgenda.title = 'Naar boven';
    toAgenda.setAttribute('aria-label', 'Naar boven');
    toAgenda.textContent = '↑';
    const titleRow = document.createElement('div');
    titleRow.className = 'forum-head-title-row';
    const h4 = document.createElement('h4');
    h4.className = 'forum-actiepunt-title fnt-lblue';
    h4.id = `item-${actie}`;
    h4.textContent = `${actie} — ${title}`;
    titleRow.append(h4, createDeleteNodeButton({ type: 'actie', ap, actie }));
    leading.append(toAgenda, titleRow);

    const actieSlot = document.createElement('span');
    actieSlot.className = 'forum-head-slot forum-head-slot--actie';
    actieSlot.setAttribute('aria-hidden', 'true');

    const itemSlot = document.createElement('div');
    itemSlot.className = 'forum-head-slot forum-head-slot--item';
    const addItemBtn = document.createElement('button');
    addItemBtn.type = 'button';
    addItemBtn.className = 'forum-control btn-add-item';
    addItemBtn.dataset.ap = ap;
    addItemBtn.dataset.actie = actie;
    addItemBtn.textContent = '+ Item';
    itemSlot.appendChild(addItemBtn);

    header.append(leading, actieSlot, itemSlot);

    const body = document.createElement('div');
    body.className = 'forum-actiepunt-body';
    const list = document.createElement('div');
    list.className = 'forum-items-list';
    list.dataset.sortScope = 'items';
    body.appendChild(list);

    section.append(header, body);
    return section;
  }

  function insertActiepuntInPanel(panel, section) {
    const voorstel = panel.querySelector('.forum-actiepunt-voorstel');
    if (voorstel) {
      panel.insertBefore(section, voorstel);
      return;
    }
    const last = panel.querySelector('.forum-actiepunt:last-of-type');
    if (last) {
      last.after(section);
      return;
    }
    const direct = panel.querySelector('.forum-ap-direct');
    if (direct) {
      direct.after(section);
      return;
    }
    panel.querySelector('.forum-ap-head')?.after(section);
  }

  function goToActiepunt(actie, ap) {
    openForum(ap, null);
    const section = document.getElementById(`forum-${actie}`);
    if (section) {
      requestAnimationFrame(() => {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        section.classList.add('is-highlight');
        setTimeout(() => section.classList.remove('is-highlight'), 2000);
      });
    }
    history.replaceState(null, '', `#item-${actie}`);
  }

  function openAddActiepuntDialog(ap) {
    if (!canAddActiepuntTo(ap)) return;
    addActiepuntTargetAp = ap;
    if (addActiepuntIndiener) addActiepuntIndiener.textContent = CURRENT_USER;
    if (addActiepuntContext) addActiepuntContext.textContent = getContextLabel(ap, null);
    if (addActiepuntTitleInput) addActiepuntTitleInput.value = '';
    if (addActiepuntAssigneeSelect) addActiepuntAssigneeSelect.value = defaultActiepuntAssignee(ap);
    dialogAddActiepunt?.showModal();
    addActiepuntTitleInput?.focus();
  }

  function cancelAddActiepuntDialog() {
    dialogAddActiepunt?.close();
    addActiepuntTargetAp = null;
    if (addActiepuntTitleInput) addActiepuntTitleInput.value = '';
  }

  function submitActiepunt() {
    const ap = addActiepuntTargetAp;
    const title = addActiepuntTitleInput?.value.trim();
    const owner = addActiepuntAssigneeSelect?.value || defaultActiepuntAssignee(ap);
    if (!ap || !title || !owner || !window.QuoraQueue) return;

    const submittedBy = addActiepuntIndiener?.textContent?.trim() || CURRENT_USER;
    window.QuoraQueue.addProposal({
      type: 'actiepunt',
      ap,
      apLabel: ap,
      contextTitle: getContextLabel(ap, null),
      who: submittedBy,
      submittedBy,
      preview: title,
      actieTitle: title,
      assignee: owner,
      time: nowTimestamp(),
    });

    dialogAddActiepunt?.close();
    addActiepuntTargetAp = null;
    if (addActiepuntTitleInput) addActiepuntTitleInput.value = '';
    window.QuoraQueue.updateProposalBadges();
    updateDeleteNodeVisibility();
  }

  let addVoorstelTargetAp = null;

  function openAddVoorstelDialog(ap) {
    if (!canAddActiepuntTo(ap)) return;
    addVoorstelTargetAp = ap;
    if (addVoorstelIndiener) addVoorstelIndiener.textContent = CURRENT_USER;
    if (addVoorstelContext) addVoorstelContext.textContent = getContextLabel(ap, null);
    if (addVoorstelText) addVoorstelText.value = '';
    dialogAddVoorstel?.showModal();
    addVoorstelText?.focus();
  }

  function cancelAddVoorstelDialog() {
    dialogAddVoorstel?.close();
    addVoorstelTargetAp = null;
    if (addVoorstelText) addVoorstelText.value = '';
  }

  function submitVoorstel() {
    const ap = addVoorstelTargetAp;
    const text = addVoorstelText?.value.trim();
    if (!ap || !text || !window.QuoraQueue) return;

    const submittedBy = addVoorstelIndiener?.textContent?.trim() || CURRENT_USER;
    window.QuoraQueue.addProposal({
      type: 'voorstel',
      ap,
      apLabel: ap,
      contextTitle: getContextLabel(ap, null),
      who: submittedBy,
      submittedBy,
      preview: text.length > 120 ? `${text.slice(0, 117)}…` : text,
      reportText: text,
      time: nowTimestamp(),
    });

    dialogAddVoorstel?.close();
    addVoorstelTargetAp = null;
    if (addVoorstelText) addVoorstelText.value = '';
    window.QuoraQueue.updateProposalBadges();
    updateDeleteNodeVisibility();
  }

  function openAddItemDialog(ap, actie, options = {}) {
    if (!canAddItemTo(ap, actie || null)) return;
    const author = options.author || CURRENT_USER;
    addItemTarget = { ap, actie: actie || null, author };
    if (addItemIndiener) addItemIndiener.textContent = author;
    addItemContext.textContent = getContextLabel(ap, actie);
    addItemText.value = '';
    clearPendingBijlagen();
    clearLinkFields();
    updateAddItemDialogChairUi();
    dialogAddItem.showModal();
    addItemText.focus();
  }

  function placeForumEntry({ isBesluit = false } = {}) {
    const text = addItemText.value.trim();
    if (!text || !addItemTarget) return;
    const { ap, actie } = addItemTarget;
    if (!canAddItemTo(ap, actie)) return;
    const list = resolveItemsList(ap, actie);
    if (!list) return;

    const time = nowTimestamp();
    const suffix = actie || ap;
    const id = isBesluit ? `item-${suffix}-besluit-${Date.now()}` : `item-${suffix}-n${Date.now()}`;
    const files = [...pendingFiles];
    const author = isBesluit ? BESLUIT_AUTHOR : addItemTarget.author || CURRENT_USER;
    const item = createForumItem({
      id,
      time,
      text,
      author,
      attachments: files,
      isBesluit,
    });

    list.prepend(item);
    applyForumSort();
    if (!isBesluit) dismissCommRequestsForTarget(ap, actie);
    dialogAddItem.close();
    addItemTarget = null;
    clearPendingBijlagen();
    clearLinkFields();
    goToForumItem(id, ap);
    recordMeetingActivity(time);
    if (!isBesluit) applyItemVotes(item);
    updateDeleteNodeVisibility();
    if (isBesluit) registerBesluitClose(ap, actie || null);
  }

  function submitAddItem() {
    placeForumEntry({ isBesluit: false });
  }

  function submitBesluit() {
    if (!isForumChair() || !addItemText?.value.trim()) return;
    placeForumEntry({ isBesluit: true });
  }

  function cancelAddItemDialog() {
    dialogAddItem?.close();
    addItemTarget = null;
    clearPendingBijlagen();
    clearLinkFields();
    if (addItemText) addItemText.value = '';
  }

  function addBijlagenToItem(item, fileList) {
    const body = item?.querySelector(':scope > .item-body');
    const files = fileList ? [...fileList] : [];
    if (!body || !files.length) return;
    appendBijlagenToBody(body, files);
    markItemExternalLinks(item);
    item.classList.add('is-highlight');
    setTimeout(() => item.classList.remove('is-highlight'), 1200);
  }

  function closeMeeting(options = {}) {
    persistParticipationSnapshot();
    const closed = getClosedMeetings();
    if (!closed.includes(MEETING_ID)) {
      closed.push(MEETING_ID);
      sessionStorage.setItem(CLOSED_KEY, JSON.stringify(closed));
    }
    const params = new URLSearchParams({ afgesloten: '1' });
    if (options.auto) params.set('auto', '1');
    window.location.href = `quorumz-scherm1-vergaderingen.html?${params}`;
  }

  function guardClosedMeeting() {
    if (isMeetingClosed(MEETING_ID)) {
      window.location.replace('quorumz-scherm1-vergaderingen.html?afgesloten=1');
    }
  }

  sortSelect?.addEventListener('change', applyForumSort);

  document.getElementById('agenda')?.addEventListener('click', (e) => {
    const a = e.target.closest('.agenda-link');
    if (!a) return;
    e.preventDefault();
    const id = (a.getAttribute('href') || '').replace('#', '');
    goToForumItem(id, a.dataset.forum);
  });

  if (forumPane) {
    forumPane.addEventListener('click', (e) => {
      const toAgenda = e.target.closest('.btn-to-agenda');
      if (toAgenda) {
        e.preventDefault();
        e.stopPropagation();
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        return;
      }

      const deleteNode = e.target.closest('.btn-delete-node');
      if (deleteNode) {
        e.preventDefault();
        e.stopPropagation();
        const { delete: kind, ap, actie } = deleteNode.dataset;
        if (kind === 'ap') deleteAgendapunt(ap);
        else if (kind === 'actie') deleteActiepunt(actie, ap);
        return;
      }

      const expand = e.target.closest('.item-kop-expand');
      if (expand) {
        const item = expand.closest('.forum-item');
        const thread = item.querySelector(':scope > .forum-thread');
        const body = item.querySelector(':scope > .item-body');
        const open = expand.getAttribute('aria-expanded') !== 'true';
        expand.setAttribute('aria-expanded', open ? 'true' : 'false');
        item.classList.toggle('is-thread-open', open);
        if (thread) thread.hidden = !open;
        if (body && thread) body.hidden = !open;
        else if (body) body.hidden = false;
        return;
      }

      const vote = e.target.closest('.vote-btn');
      if (vote) {
        e.stopPropagation();
        handleItemVoteClick(vote);
        return;
      }

      const bijlageBtn = e.target.closest('.btn-bijlage');
      if (bijlageBtn) {
        e.stopPropagation();
        bijlageTargetItem = bijlageBtn.closest('.forum-item');
        itemFileInput.value = '';
        itemFileInput.click();
        return;
      }

      const addBtn = e.target.closest('.btn-add-item');
      if (addBtn) {
        e.stopPropagation();
        openAddItemDialog(addBtn.dataset.ap, addBtn.dataset.actie);
        return;
      }

      const addVoorstelBtn = e.target.closest('.btn-add-voorstel');
      if (addVoorstelBtn) {
        e.stopPropagation();
        if (!canAddActiepuntTo(addVoorstelBtn.dataset.ap)) return;
        openAddVoorstelDialog(addVoorstelBtn.dataset.ap);
        return;
      }

      const addActieBtn = e.target.closest('.btn-add-actiepunt');
      if (addActieBtn) {
        e.stopPropagation();
        if (!canAddActiepuntTo(addActieBtn.dataset.ap)) return;
        openAddActiepuntDialog(addActieBtn.dataset.ap);
        return;
      }
    });
  }

  btnAddAgendapunt?.addEventListener('click', openAddAgendapuntDialog);

  formAddAgendapunt?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!addAgendapuntTitleInput?.value.trim()) {
      addAgendapuntTitleInput?.focus();
      return;
    }
    submitAgendapunt();
  });

  dialogAddAgendapunt?.addEventListener('cancel', () => {
    cancelAddAgendapuntDialog();
  });

  formAddActiepunt?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!addActiepuntTitleInput?.value.trim()) {
      addActiepuntTitleInput?.focus();
      return;
    }
    submitActiepunt();
  });

  dialogAddActiepunt?.addEventListener('cancel', () => {
    cancelAddActiepuntDialog();
  });

  formAddVoorstel?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!addVoorstelText?.value.trim()) {
      addVoorstelText?.focus();
      return;
    }
    submitVoorstel();
  });

  dialogAddVoorstel?.addEventListener('cancel', () => {
    cancelAddVoorstelDialog();
  });

  btnInputVragen?.addEventListener('click', openInputRequestDialog);

  inputRequestTarget?.addEventListener('change', () => {
    try {
      const target = JSON.parse(inputRequestTarget.value);
      const owner = getAgendaNodeOwner(target.actie || target.ap);
      if (owner && inputRequestWho && [...inputRequestWho.options].some((o) => o.value === owner)) {
        inputRequestWho.value = owner;
      }
    } catch {
      /* ignore */
    }
  });

  formInputRequest?.addEventListener('submit', (e) => {
    e.preventDefault();
    submitInputRequest();
  });

  dialogInputRequest?.addEventListener('cancel', () => {
    cancelInputRequestDialog();
  });

  document.getElementById('btn-afsluiten')?.addEventListener('click', () => {
    dialogAfsluiten.showModal();
  });

  document.getElementById('afsluiten-bevestigen')?.addEventListener('click', () => {
    dialogAfsluiten.close();
    closeMeeting();
  });

  formAddItem?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!addItemText.value.trim()) {
      addItemText.focus();
      return;
    }
    submitAddItem();
  });

  btnPlaceBesluit?.addEventListener('click', () => {
    if (!addItemText.value.trim()) {
      addItemText.focus();
      return;
    }
    if (maybeWarnBeforeBesluit()) return;
    submitBesluit();
  });

  btnBesluitOpenConfirm?.addEventListener('click', () => {
    dialogBesluitOpen?.close();
    submitBesluit();
  });

  addItemFilesInput?.addEventListener('change', () => {
    const picked = [...(addItemFilesInput.files || [])];
    if (!picked.length) return;
    pendingFiles.push(...picked);
    addItemFilesInput.value = '';
    renderPendingBijlagen();
  });

  addItemBijlagenList?.addEventListener('click', (e) => {
    const btn = e.target.closest('.qz-bijlage-remove');
    if (!btn) return;
    const index = Number(btn.dataset.index);
    if (!Number.isFinite(index)) return;
    pendingFiles.splice(index, 1);
    renderPendingBijlagen();
  });

  addItemLinkAdd?.addEventListener('click', insertLinkInTextarea);

  addItemLinkUrl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      insertLinkInTextarea();
    }
  });

  document.querySelectorAll('[data-dialog-cancel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = btn.closest('dialog');
      if (dlg === dialogAddItem) cancelAddItemDialog();
      else if (dlg === dialogAddActiepunt) cancelAddActiepuntDialog();
      else if (dlg === dialogAddVoorstel) cancelAddVoorstelDialog();
      else if (dlg === dialogAddAgendapunt) cancelAddAgendapuntDialog();
      else if (dlg === dialogInputRequest) cancelInputRequestDialog();
      else dlg?.close();
    });
  });

  dialogAddItem?.addEventListener('cancel', () => {
    cancelAddItemDialog();
  });

  itemFileInput.addEventListener('change', () => {
    if (!bijlageTargetItem) return;
    addBijlagenToItem(bijlageTargetItem, itemFileInput.files);
    itemFileInput.value = '';
    bijlageTargetItem = null;
  });

  commList?.addEventListener('click', (e) => {
    const btn = e.target.closest('.comm-item');
    if (!btn) return;
    const itemId = btn.dataset.itemId;
    const { ap, actie } = resolveAddItemTargetFromComm(btn);
    const who = btn.querySelector('.comm-who')?.textContent?.trim();
    goToForumItem(itemId, ap);
    requestAnimationFrame(() => {
      if (canAddItemTo(ap, actie)) openAddItemDialog(ap, actie, { author: who || CURRENT_USER });
    });
  });

  markItemExternalLinks(forumPane || document);

  setupChairUi();

  populateActiepuntAssigneeSelect();
  renderCustomAps();
  initForumDeleteButtons();
  renderCustomCommRequests();

  guardClosedMeeting();
  applySimulateIdleMeeting();
  checkAutoCloseIdleMeeting();
  sortCommList();
  showAllForumItems();
  initForumVotes();
  applyForumSort();

  window.scrollTo(0, 0);
  if (location.hash) {
    history.replaceState(null, '', location.pathname + location.search);
  }

  function focusAppliedForumItems(applied) {
    if (!applied?.length) return;
    const last = applied[applied.length - 1];
    showAllForumItems();
    applyForumSort();
    QuoraQueue.applyForumMarkers(forumPane || document);
    openForum(last.ap, last.forumItemId);
  }

  function runPendingForumApprovals() {
    if (!window.QuoraQueue) return;
    const applied = QuoraQueue.applyPendingApprovalsToForum() || [];
    let focus = applied;
    if (!focus.length) {
      try {
        const raw = sessionStorage.getItem('qz-focus-after-accept');
        if (raw) {
          const hint = JSON.parse(raw);
          const res = hint.proposalId ? QuoraQueue.getResolution(hint.proposalId) : null;
          if (res?.domApplied && res.forumItemId && hint.ap) {
            focus = [{ ap: hint.ap, forumItemId: res.forumItemId }];
          }
        }
      } catch {
        /* ignore */
      }
    }
    if (focus.length) {
      focusAppliedForumItems(focus);
      try {
        sessionStorage.removeItem('qz-focus-after-accept');
      } catch {
        /* ignore */
      }
    }
    QuoraQueue.applyForumMarkers(forumPane || document);
    QuoraQueue.updateProposalBadges();
  }

  if (window.QuoraQueue) {
    QuoraQueue.registerApprovalHandlers({
      actiepunt: approveActiepuntFromProposal,
      voorstel: approveVoorstelFromProposal,
    });
    runPendingForumApprovals();
  }

  window.addEventListener('pageshow', () => {
    runPendingForumApprovals();
  });

  applyClosedNodesUi();
})();

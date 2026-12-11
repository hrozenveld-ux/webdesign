(function () {
  const CUSTOM_MEETINGS_KEY = 'qz-custom-meetings';
  const CLOSED_KEY = 'qz-closed-meetings';
  const EMAIL_OUTBOX_PREFIX = 'qz-email-outbox-';
  const DEFAULT_CHAIR = 'H. de Vries';
  const PARTICIPANTS = ['A. Jansen', 'B. Bakker', 'C. Smit', 'D. Peters', 'H. de Vries'];
  const PARTICIPANT_EMAILS = {
    'A. Jansen': 'a.jansen@organisatie.nl',
    'B. Bakker': 'b.bakker@organisatie.nl',
    'C. Smit': 'c.smit@organisatie.nl',
    'D. Peters': 'd.peters@organisatie.nl',
    'H. de Vries': 'h.devries@organisatie.nl',
  };

  const panels = document.querySelectorAll('[data-filter-panel]');
  const countEl = document.getElementById('count');
  const listActief = document.getElementById('list-actief');
  const listConcept = document.getElementById('list-concept');
  const btnNewMeeting = document.getElementById('btn-new-meeting');
  const dialogNewMeeting = document.getElementById('dialog-new-meeting');
  const formNewMeeting = document.getElementById('form-new-meeting');
  const inputTitle = document.getElementById('new-meeting-title');
  const inputDate = document.getElementById('new-meeting-date');
  const inputChair = document.getElementById('new-meeting-chair');
  const inviteSummaryEl = document.getElementById('new-meeting-invite-summary');
  const btnAddParticipants = document.getElementById('btn-add-participants');
  const btnSendInvitesMeeting = document.getElementById('btn-send-invites-meeting');
  const btnSaveConcept = document.getElementById('btn-save-concept');
  const btnSaveActive = document.getElementById('btn-save-active');
  const dialogNewMeetingTitle = document.getElementById('dialog-new-meeting-title');
  const dialogInviteTitle = document.getElementById('dialog-invite-members-title');
  const invitePanelSend = document.getElementById('invite-panel-send');
  const btnInviteMembersDone = document.getElementById('btn-invite-members-done');

  const dialogInviteMembers = document.getElementById('dialog-invite-members');
  const formInviteMembers = document.getElementById('form-invite-members');
  const inputInviteSubject = document.getElementById('invite-subject');
  const inputInviteDeadline = document.getElementById('invite-deadline');
  const inviteMembersList = document.getElementById('invite-members-list');
  const inviteMembersEmpty = document.getElementById('invite-members-empty');
  const inputInviteAddName = document.getElementById('invite-add-name');
  const inputInviteAddEmail = document.getElementById('invite-add-email');
  const btnInviteAddMember = document.getElementById('btn-invite-add-member');
  const invitePreviewEl = document.getElementById('invite-preview');
  const btnSendInvites = document.getElementById('btn-send-invites');
  const toastInvitesSent = document.getElementById('toast-invites-sent');

  const labels = { actief: '', concept: '' };

  let draftMeetingId = null;
  let editingMeetingId = null;
  let isNewMeetingDraft = false;
  let pendingInviteMembers = [];
  let inviteMembersDraft = [];
  let reopenNewMeetingDialog = false;
  let returnAfterInviteUrl = null;
  let inviteDialogMode = 'members';

  function buildDiscussHref(meetingId) {
    const url = new URL('quorumz-scherm2-agenda-discussie.html', location.href);
    url.searchParams.set('meeting', meetingId);
    return url.href;
  }

  function loadCustomMeetings() {
    try {
      const raw = sessionStorage.getItem(CUSTOM_MEETINGS_KEY);
      const meetings = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(meetings)) return [];
      let changed = false;
      meetings.forEach((m) => {
        if (!m?.id) return;
        const href = buildDiscussHref(m.id);
        if (m.href !== href) {
          m.href = href;
          changed = true;
        }
        if (Array.isArray(m.invitedMembers)) {
          if (m.invitedMembers.length === 0) {
            if (m.invited?.length) {
              m.invited = [];
              changed = true;
            }
            if (m.participantCount) {
              m.participantCount = 0;
              changed = true;
            }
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
      if (changed) saveCustomMeetings(meetings);
      return meetings;
    } catch {
      return [];
    }
  }

  function saveCustomMeetings(meetings) {
    try {
      sessionStorage.setItem(CUSTOM_MEETINGS_KEY, JSON.stringify(meetings));
    } catch {
      /* ignore */
    }
  }

  function getClosedMeetings() {
    try {
      return JSON.parse(sessionStorage.getItem(CLOSED_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function dateInputToLabel(isoDate) {
    return String(isoDate || '').replace(/-/g, '');
  }

  function labelToIsoDate(dateLabel) {
    const s = String(dateLabel || '');
    if (s.length === 8) {
      return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
    }
    return s;
  }

  function isoDateToDisplay(isoDate) {
    if (!isoDate) return '';
    const [y, m, d] = isoDate.split('-');
    return d && m && y ? `${d}-${m}-${y}` : isoDate;
  }

  function todayIsoDate() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function defaultInviteDeadlineIso() {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function generateMeetingId(dateLabel) {
    const uniq = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    return `${dateLabel}-${uniq}`;
  }

  function assignNewDraftMeetingId(isoDate) {
    const dateLabel = dateInputToLabel(isoDate || todayIsoDate());
    const meetings = loadCustomMeetings();
    let id;
    do {
      id = generateMeetingId(dateLabel);
    } while (meetings.some((m) => m.id === id));
    draftMeetingId = id;
    return draftMeetingId;
  }

  function clearInviteUiState() {
    pendingInviteMembers = [];
    inviteMembersDraft = [];
    if (inputInviteAddName) inputInviteAddName.value = '';
    if (inputInviteAddEmail) inputInviteAddEmail.value = '';
    if (inputInviteSubject) inputInviteSubject.value = '';
    if (inputInviteDeadline) inputInviteDeadline.value = '';
    if (invitePreviewEl) invitePreviewEl.textContent = '';
    renderInviteMembersList();
    updateInviteSummary();
  }

  function ensureDraftMeetingId() {
    if (editingMeetingId) {
      draftMeetingId = editingMeetingId;
      return editingMeetingId;
    }
    if (draftMeetingId) return draftMeetingId;
    return assignNewDraftMeetingId(inputDate?.value);
  }

  function resolveNewMeetingId(dateLabel) {
    const meetings = loadCustomMeetings();
    let meetingId = draftMeetingId || generateMeetingId(dateLabel);
    while (meetings.some((m) => m.id === meetingId)) {
      meetingId = generateMeetingId(dateLabel);
    }
    draftMeetingId = meetingId;
    return meetingId;
  }

  function updateDialogSaveButtons(isEdit) {
    if (btnSaveActive) btnSaveActive.hidden = !isEdit;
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
      ' ' +
      pad2(d.getHours()) +
      pad2(d.getMinutes())
    );
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }

  function getMeetingLink(meetingId) {
    return buildDiscussHref(meetingId);
  }

  function buildInvitationBody(subject, deadlineDisplay, link, chair) {
    return (
      `Onderwerp: ${subject}\n\n` +
      `Deadline: ${deadlineDisplay}\n\n` +
      `Wij nodigen u uit om actief bij te dragen aan deze vergadering, door standpunten met ons te delen, die gebaseerd zijn op uw visie en expertise.\n\n` +
      `Klik op deze link om deel te nemen of gebruik de app.\n${link}\n\n` +
      `m.v.g.\n\n` +
      `${chair}`
    );
  }

  function getInviteContext() {
    return {
      meetingId: ensureDraftMeetingId(),
      subject: inputInviteSubject?.value.trim() || inputTitle?.value.trim() || '',
      deadline: inputInviteDeadline?.value || '',
      chair: inputChair?.value || DEFAULT_CHAIR,
      link: getMeetingLink(ensureDraftMeetingId()),
    };
  }

  function updateInvitePreview() {
    if (!invitePreviewEl) return;
    const { subject, deadline, chair, link } = getInviteContext();
    if (!subject && !deadline) {
      invitePreviewEl.textContent = '';
      return;
    }
    invitePreviewEl.textContent = buildInvitationBody(
      subject || '…',
      deadline ? isoDateToDisplay(deadline) : '…',
      link,
      chair
    );
  }

  function renderInviteMembersList() {
    if (!inviteMembersList) return;
    inviteMembersList.replaceChildren();
    inviteMembersDraft.forEach((member) => {
      const li = document.createElement('li');
      li.className = 'qz-invite-member-row';
      li.dataset.memberId = member.id;
      li.innerHTML = `
        <span class="qz-invite-member-name"></span>
        <span class="qz-invite-member-email"></span>
        <button type="button" class="btn-secondary qz-invite-member-remove" aria-label="Lid verwijderen">Verwijderen</button>
      `;
      li.querySelector('.qz-invite-member-name').textContent = member.name;
      li.querySelector('.qz-invite-member-email').textContent = member.email;
      li.querySelector('.qz-invite-member-remove').addEventListener('click', () => {
        inviteMembersDraft = inviteMembersDraft.filter((m) => m.id !== member.id);
        renderInviteMembersList();
        updateInvitePreview();
      });
      inviteMembersList.appendChild(li);
    });
    if (inviteMembersEmpty) {
      inviteMembersEmpty.hidden = inviteMembersDraft.length > 0;
    }
  }

  function getCustomMeeting(meetingId) {
    return loadCustomMeetings().find((m) => m.id === meetingId) || null;
  }

  function getMeetingStatus(meetingId) {
    return getCustomMeeting(meetingId)?.status || 'actief';
  }

  function hasAgendaItems(meetingId) {
    try {
      const aps = JSON.parse(sessionStorage.getItem(`qz-custom-aps-${meetingId}`) || '[]');
      return Array.isArray(aps) && aps.length > 0;
    } catch {
      return false;
    }
  }

  function persistMembersToMeeting(meetingId) {
    const meetings = loadCustomMeetings();
    const idx = meetings.findIndex((m) => m.id === meetingId);
    if (idx < 0) return;
    const invitedMembers = pendingInviteMembers.map(({ name, email, invited }) => ({
      name,
      email,
      invited: !!invited,
    }));
    meetings[idx].invitedMembers = invitedMembers;
    meetings[idx].invited = invitedMembers.map((m) => m.name);
    meetings[idx].participantCount = invitedMembers.length;
    saveCustomMeetings(meetings);
    const row = document.querySelector(`[data-meeting-id="${meetingId}"] .meeting-meta`);
    if (row) row.textContent = formatMeta(meetings[idx]);
  }

  function updateInviteSummary() {
    if (!inviteSummaryEl) return;
    const n = pendingInviteMembers.length;
    if (!n) {
      inviteSummaryEl.textContent = 'Nog geen deelnemers toegevoegd.';
      updateInviteButtonsState();
      return;
    }
    const names = pendingInviteMembers.map((m) => m.name).join(', ');
    const sent = pendingInviteMembers.some((m) => m.invited);
    inviteSummaryEl.textContent = sent
      ? `${n} ${n === 1 ? 'deelnemer' : 'deelnemers'} · uitnodiging verstuurd (${names})`
      : `${n} ${n === 1 ? 'deelnemer' : 'deelnemers'}: ${names}`;
    updateInviteButtonsState();
  }

  function updateInviteButtonsState() {
    if (!btnSendInvitesMeeting) return;
    const savedConcept =
      editingMeetingId &&
      getMeetingStatus(editingMeetingId) === 'concept' &&
      hasAgendaItems(editingMeetingId);
    const canInvite =
      pendingInviteMembers.length > 0 && (savedConcept || false);
    btnSendInvitesMeeting.disabled = !canInvite;
    btnSendInvitesMeeting.title = canInvite
      ? 'Uitnodigingen versturen'
      : 'Eerst opslaan als concept, agenda opstellen en deelnemers toevoegen';
  }

  function setInviteDialogMode(mode) {
    inviteDialogMode = mode;
    const isInvite = mode === 'invite';
    if (dialogInviteTitle) {
      dialogInviteTitle.textContent = isInvite ? 'Uitnodigen' : 'Deelnemers toevoegen';
    }
    if (invitePanelSend) invitePanelSend.hidden = !isInvite;
    if (btnSendInvites) btnSendInvites.hidden = !isInvite;
    if (btnInviteMembersDone) btnInviteMembersDone.hidden = isInvite;
  }

  function queueInvitationEmails(meetingId, subject, members, body) {
    const key = EMAIL_OUTBOX_PREFIX + meetingId;
    try {
      const outbox = JSON.parse(sessionStorage.getItem(key) || '[]');
      const at = nowTimestamp();
      members.forEach((member) => {
        outbox.push({
          type: 'meeting-invitation',
          to: member.email,
          toName: member.name,
          meetingId,
          subject,
          body,
          at,
        });
      });
      sessionStorage.setItem(key, JSON.stringify(outbox));
    } catch {
      /* ignore */
    }
  }

  function showInviteToast(message) {
    if (!toastInvitesSent) return;
    toastInvitesSent.innerHTML = message;
    toastInvitesSent.hidden = false;
    clearTimeout(showInviteToast._timer);
    showInviteToast._timer = setTimeout(() => {
      toastInvitesSent.hidden = true;
    }, 5000);
  }

  function restoreNewMeetingIfNeeded() {
    if (!reopenNewMeetingDialog || !dialogNewMeeting) return;
    reopenNewMeetingDialog = false;
    dialogNewMeeting.showModal();
  }

  function prepareInviteDialog() {
    ensureDraftMeetingId();
    if (isNewMeetingDraft && !editingMeetingId) {
      pendingInviteMembers = [];
      inviteMembersDraft = [];
    } else {
      inviteMembersDraft = pendingInviteMembers.map((m) => ({ ...m }));
    }
    if (inputInviteAddName) inputInviteAddName.value = '';
    if (inputInviteAddEmail) inputInviteAddEmail.value = '';
    renderInviteMembersList();
  }

  function openInviteDialogCommon(mode, ev) {
    ev?.preventDefault();
    ev?.stopPropagation();
    if (!dialogInviteMembers) return;

    reopenNewMeetingDialog = !!dialogNewMeeting?.open;
    if (reopenNewMeetingDialog) dialogNewMeeting.close();

    setInviteDialogMode(mode);
    prepareInviteDialog();

    if (mode === 'invite') {
      const meeting = getCustomMeeting(editingMeetingId || draftMeetingId);
      if (inputInviteSubject) {
        inputInviteSubject.value = meeting?.title || inputTitle?.value.trim() || '';
      }
      if (inputInviteDeadline && !inputInviteDeadline.value) {
        inputInviteDeadline.value = defaultInviteDeadlineIso();
      }
      updateInvitePreview();
    }

    dialogInviteMembers.showModal();
    if (mode === 'invite') inputInviteSubject?.focus();
    else inputInviteAddName?.focus();
  }

  function openMembersDialog(ev) {
    openInviteDialogCommon('members', ev);
  }

  function openInviteSendDialog(ev) {
    if (!pendingInviteMembers.length) return;
    openInviteDialogCommon('invite', ev);
  }

  function finishMembersDialog() {
    pendingInviteMembers = inviteMembersDraft.map((m) => ({ ...m }));
    const meetingId = editingMeetingId || draftMeetingId;
    if (meetingId && getCustomMeeting(meetingId) && !isNewMeetingDraft) {
      persistMembersToMeeting(meetingId);
    }
    updateInviteSummary();
    dialogInviteMembers?.close();
  }

  function addInviteMember() {
    const name = inputInviteAddName?.value.trim();
    const email = inputInviteAddEmail?.value.trim();
    if (!name) {
      inputInviteAddName?.focus();
      return;
    }
    if (!isValidEmail(email)) {
      inputInviteAddEmail?.focus();
      return;
    }
    const duplicate = inviteMembersDraft.some(
      (m) => m.email.toLowerCase() === email.toLowerCase()
    );
    if (duplicate) {
      inputInviteAddEmail?.focus();
      return;
    }
    inviteMembersDraft.push({
      id: `member-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      email,
      invited: false,
    });
    if (inputInviteAddName) inputInviteAddName.value = '';
    if (inputInviteAddEmail) inputInviteAddEmail.value = '';
    renderInviteMembersList();
    updateInvitePreview();
    inputInviteAddName?.focus();
  }

  function sendInvitations() {
    const subject = inputInviteSubject?.value.trim();
    const deadline = inputInviteDeadline?.value;
    const chair = inputChair?.value || DEFAULT_CHAIR;
    const meetingId = ensureDraftMeetingId();

    if (!subject) {
      inputInviteSubject?.focus();
      return;
    }
    if (!deadline) {
      inputInviteDeadline?.focus();
      return;
    }
    if (!inviteMembersDraft.length) {
      inputInviteAddName?.focus();
      return;
    }

    const link = getMeetingLink(meetingId);
    const body = buildInvitationBody(subject, isoDateToDisplay(deadline), link, chair);
    queueInvitationEmails(meetingId, subject, inviteMembersDraft, body);

    pendingInviteMembers = inviteMembersDraft.map((m) => ({ ...m, invited: true }));
    if (getCustomMeeting(meetingId)) persistMembersToMeeting(meetingId);
    updateInviteSummary();
    dialogInviteMembers?.close();
    showInviteToast(
      `<strong>${pendingInviteMembers.length} uitnodiging${pendingInviteMembers.length === 1 ? '' : 'en'} verstuurd.</strong> Berichten staan in de e-mailwachtrij (prototype).`
    );
    if (returnAfterInviteUrl) {
      location.href = returnAfterInviteUrl;
      return;
    }
  }

  function getInvitedNames() {
    return pendingInviteMembers.map((m) => m.name);
  }

  function formatMeta(meeting) {
    const members = Array.isArray(meeting.invitedMembers)
      ? meeting.invitedMembers
      : Array.isArray(meeting.invited)
        ? meeting.invited
        : [];
    const n = members.length || meeting.participantCount || 0;
    if (meeting.status === 'concept' && !n) {
      return 'Nog in voorbereiding · geen deelnemers';
    }
    const deelnemers = n === 1 ? '1 deelnemer' : `${n} deelnemers`;
    return `Voorzitter ${meeting.chair} · ${deelnemers}`;
  }

  function proposalsMarkup(meeting) {
    if (meeting.status === 'concept') {
      return '<span class="proposals proposals--muted">Nog niet gestart</span>';
    }
    return '<span class="proposals proposals--muted">Geen open voorstellen</span>';
  }

  function createMeetingRow(meeting) {
    const li = document.createElement('li');
    li.className = 'meeting-item';
    li.dataset.meetingId = meeting.id;
    li.dataset.custom = '1';

    const isActief = meeting.status === 'actief';
    const badgeClass = isActief ? 'badge--actief' : 'badge--concept';
    const badgeLabel = isActief ? 'Actief' : 'Concept';

    const link = document.createElement('a');
    link.className = 'meeting';
    link.href = buildDiscussHref(meeting.id);

    link.innerHTML = `
      <span class="meeting-date">${meeting.date}</span>
      <div class="meeting-body">
        <h2></h2>
        <p class="meeting-meta"></p>
      </div>
      <div class="meeting-right">
        <span class="badge ${badgeClass}">${badgeLabel}</span>
        ${proposalsMarkup(meeting)}
      </div>
    `;
    link.querySelector('h2').textContent = meeting.title;
    link.querySelector('.meeting-meta').textContent = formatMeta(meeting);

    li.appendChild(link);

    if (meeting.status === 'concept') {
      const actions = document.createElement('div');
      actions.className = 'meeting-item-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-secondary btn-meeting-edit';
      editBtn.textContent = 'Wijzigen';
      editBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openEditMeetingDialog(meeting.id);
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn-secondary btn-meeting-delete';
      deleteBtn.textContent = 'Verwijder';
      deleteBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        deleteConceptMeeting(meeting.id);
      });

      actions.append(editBtn, deleteBtn);
      li.appendChild(actions);
    }

    return li;
  }

  function refreshCounts() {
    const actiefN = listActief?.querySelectorAll(':scope > li').length || 0;
    const conceptN = listConcept?.querySelectorAll(':scope > li').length || 0;
    labels.actief = actiefN === 1 ? '1 actief' : `${actiefN} actief`;
    labels.concept = conceptN === 1 ? '1 concept' : `${conceptN} concept`;
    const key = document.querySelector('.filter.is-active')?.dataset.filter;
    if (key && countEl) countEl.textContent = labels[key] || '';
  }

  function applyClosedMeetings() {
    const closed = getClosedMeetings();
    closed.forEach((id) => {
      const row = document.querySelector(`[data-meeting-id="${id}"]`);
      row?.closest('[data-filter-panel="actief"]') && row.remove();
    });
    refreshCounts();
  }

  function renderCustomMeetings() {
    const closed = new Set(getClosedMeetings());
    loadCustomMeetings().forEach((meeting) => {
      if (closed.has(meeting.id)) return;
      const list = meeting.status === 'concept' ? listConcept : listActief;
      if (!list) return;
      if (list.querySelector(`[data-meeting-id="${meeting.id}"]`)) return;
      list.appendChild(createMeetingRow(meeting));
    });
    refreshCounts();
  }

  function populateChairSelect() {
    if (!inputChair) return;
    inputChair.replaceChildren();
    PARTICIPANTS.forEach((name) => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      if (name === DEFAULT_CHAIR) opt.selected = true;
      inputChair.appendChild(opt);
    });
  }

  function resetNewMeetingInviteState() {
    draftMeetingId = null;
    editingMeetingId = null;
    isNewMeetingDraft = false;
    reopenNewMeetingDialog = false;
    returnAfterInviteUrl = null;
    clearInviteUiState();
  }

  const MEETING_STORAGE_PREFIXES = [
    'qz-custom-aps-',
    'qz-custom-comm-',
    'qz-email-outbox-',
    'qz-proposal-queue-',
    'qz-custom-proposals-',
    'qz-verslag-entries-',
    'qz-item-votes-',
    'qz-vote-participation-',
    'qz-closed-nodes-',
    'qz-last-activity-',
  ];

  function removeMeetingStorage(meetingId) {
    MEETING_STORAGE_PREFIXES.forEach((prefix) => {
      try {
        sessionStorage.removeItem(prefix + meetingId);
      } catch {
        /* ignore */
      }
    });
  }

  function deleteConceptMeeting(meetingId) {
    const meeting = getCustomMeeting(meetingId);
    if (!meeting || meeting.status !== 'concept') return;
    const label = meeting.title || 'deze vergadering';
    if (!window.confirm(`Concept «${label}» verwijderen? Dit kan niet ongedaan worden gemaakt.`)) {
      return;
    }

    saveCustomMeetings(loadCustomMeetings().filter((m) => m.id !== meetingId));
    removeMeetingStorage(meetingId);
    document.querySelector(`[data-meeting-id="${meetingId}"]`)?.remove();
    refreshCounts();

    if (editingMeetingId === meetingId && dialogNewMeeting?.open) {
      dialogNewMeeting.close();
    }
  }

  function loadMeetingForEdit(meetingId) {
    const meeting = getCustomMeeting(meetingId);
    if (!meeting) return false;
    isNewMeetingDraft = false;
    editingMeetingId = meetingId;
    draftMeetingId = meetingId;
    const storedMembers = Array.isArray(meeting.invitedMembers)
      ? meeting.invitedMembers
      : [];
    pendingInviteMembers = storedMembers.map((m, i) => ({
      id: `member-${meetingId}-${i}`,
      name: typeof m === 'string' ? m : m.name,
      email: typeof m === 'string' ? '' : m.email || '',
      invited: typeof m === 'string' ? false : !!m.invited,
    }));
    updateInviteSummary();
    return true;
  }

  function activateConceptMeeting(meetingId) {
    const meetings = loadCustomMeetings();
    const idx = meetings.findIndex((m) => m.id === meetingId);
    if (idx < 0) return;
    meetings[idx].status = 'actief';
    saveCustomMeetings(meetings);
    const row = document.querySelector(`[data-meeting-id="${meetingId}"]`);
    if (row) {
      row.remove();
      listActief?.appendChild(createMeetingRow(meetings[idx]));
    }
    refreshCounts();
    switchFilter('actief');
  }

  function openNewMeetingDialog() {
    if (!dialogNewMeeting) return;
    if (dialogInviteMembers?.open) {
      reopenNewMeetingDialog = false;
      dialogInviteMembers.close();
    }
    formNewMeeting?.reset();
    resetNewMeetingInviteState();
    isNewMeetingDraft = true;
    populateChairSelect();
    if (inputDate) inputDate.value = todayIsoDate();
    assignNewDraftMeetingId(inputDate.value);
    clearInviteUiState();
    if (dialogNewMeetingTitle) dialogNewMeetingTitle.textContent = 'Nieuwe vergadering';
    updateDialogSaveButtons(false);
    updateInviteButtonsState();
    try {
      dialogNewMeeting.showModal();
    } catch {
      dialogNewMeeting.setAttribute('open', '');
    }
    inputTitle?.focus();
  }

  function openEditMeetingDialog(meetingId) {
    if (!dialogNewMeeting) return;
    clearInviteUiState();
    if (!loadMeetingForEdit(meetingId)) return;
    const meeting = getCustomMeeting(meetingId);
    if (!meeting) return;

    if (inputTitle) inputTitle.value = meeting.title || '';
    if (inputDate) inputDate.value = labelToIsoDate(meeting.date);
    populateChairSelect();
    if (inputChair && meeting.chair) inputChair.value = meeting.chair;

    if (dialogNewMeetingTitle) dialogNewMeetingTitle.textContent = 'Vergadering wijzigen';
    updateDialogSaveButtons(true);
    updateInviteButtonsState();

    try {
      dialogNewMeeting.showModal();
    } catch {
      dialogNewMeeting.setAttribute('open', '');
    }
    inputTitle?.focus();
  }

  function switchFilter(key) {
    document.querySelectorAll('.filter[data-filter]').forEach((btn) => {
      const on = btn.dataset.filter === key;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panels.forEach((p) => {
      p.hidden = p.dataset.filterPanel !== key;
    });
    if (countEl) countEl.textContent = labels[key] || '';
  }

  function saveMeeting(status) {
    const title = inputTitle?.value.trim();
    const isoDate = inputDate?.value;
    if (!title || !isoDate) {
      if (!title) inputTitle?.focus();
      else inputDate?.focus();
      return;
    }

    const dateLabel = dateInputToLabel(isoDate);
    const chair = inputChair?.value || DEFAULT_CHAIR;
    const meetingId = editingMeetingId
      ? editingMeetingId
      : resolveNewMeetingId(dateLabel);
    const invitedMembers = pendingInviteMembers.map(({ name, email, invited }) => ({
      name,
      email,
      invited: !!invited,
    }));
    const invited = getInvitedNames();

    const meeting = {
      id: meetingId,
      date: dateLabel,
      title,
      chair,
      status,
      invited,
      invitedMembers,
      participantCount: invited.length,
      href: buildDiscussHref(meetingId),
    };

    const meetings = loadCustomMeetings();
    const existingIdx = meetings.findIndex((m) => m.id === meetingId);
    if (existingIdx >= 0) meetings[existingIdx] = meeting;
    else meetings.push(meeting);
    saveCustomMeetings(meetings);

    const list = status === 'concept' ? listConcept : listActief;
    const existingRow = list?.querySelector(`[data-meeting-id="${meetingId}"]`);
    if (existingRow) existingRow.remove();
    list?.appendChild(createMeetingRow(meeting));
    refreshCounts();
    switchFilter(status);
    dialogNewMeeting?.close();
    resetNewMeetingInviteState();
  }

  function initFilters() {
    document.querySelectorAll('.filter[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => switchFilter(btn.dataset.filter));
    });
  }

  function initClosedToast() {
    const closeParams = new URLSearchParams(location.search);
    if (closeParams.get('afgesloten') !== '1') return;
    const toast = document.getElementById('toast-afgesloten');
    if (toast) {
      if (closeParams.get('auto') === '1') {
        toast.innerHTML =
          '<strong>Vergadering automatisch afgesloten.</strong> Geen reacties in 3 maanden — notulen (PDF) per e-mail verstuurd; gegevens verwijderd.';
      }
      toast.hidden = false;
    }
    history.replaceState(null, '', location.pathname);
  }

  inputChair?.addEventListener('change', () => {
    updateInvitePreview();
  });

  inputTitle?.addEventListener('input', () => {
    if (dialogInviteMembers?.open && inputInviteSubject && !inputInviteSubject.value.trim()) {
      inputInviteSubject.value = inputTitle.value.trim();
    }
    updateInvitePreview();
  });

  inputDate?.addEventListener('change', () => {
    if (editingMeetingId || !isNewMeetingDraft) return;
    assignNewDraftMeetingId(inputDate?.value);
    clearInviteUiState();
  });

  inputInviteSubject?.addEventListener('input', updateInvitePreview);
  inputInviteDeadline?.addEventListener('change', updateInvitePreview);

  btnInviteAddMember?.addEventListener('click', addInviteMember);
  btnSendInvites?.addEventListener('click', sendInvitations);
  btnInviteMembersDone?.addEventListener('click', finishMembersDialog);
  btnAddParticipants?.addEventListener('click', openMembersDialog);
  btnSendInvitesMeeting?.addEventListener('click', openInviteSendDialog);
  dialogInviteMembers?.addEventListener('close', restoreNewMeetingIfNeeded);

  formInviteMembers?.addEventListener('submit', (e) => e.preventDefault());
  inputInviteAddEmail?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addInviteMember();
    }
  });

  inputInviteAddName?.addEventListener('blur', () => {
    const name = inputInviteAddName?.value.trim();
    const known = name && PARTICIPANT_EMAILS[name];
    if (known && inputInviteAddEmail && !inputInviteAddEmail.value.trim()) {
      inputInviteAddEmail.value = known;
    }
  });

  btnSaveConcept?.addEventListener('click', () => saveMeeting('concept'));
  btnSaveActive?.addEventListener('click', () => saveMeeting('actief'));

  formNewMeeting?.addEventListener('submit', (e) => e.preventDefault());

  dialogNewMeeting?.addEventListener('close', () => {
    if (reopenNewMeetingDialog) return;
    resetNewMeetingInviteState();
    if (dialogNewMeetingTitle) dialogNewMeetingTitle.textContent = 'Nieuwe vergadering';
    updateDialogSaveButtons(false);
  });

  document.querySelectorAll('[data-dialog-cancel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = btn.closest('dialog');
      if (dlg === dialogNewMeeting) {
        reopenNewMeetingDialog = false;
      }
      dlg?.close();
    });
  });

  btnNewMeeting?.addEventListener('click', (e) => {
    e.preventDefault();
    openNewMeetingDialog();
  });

  populateChairSelect();
  updateInviteSummary();
  applyClosedMeetings();
  renderCustomMeetings();
  initFilters();
  initClosedToast();

  function initDeepLinkActions() {
    const params = new URLSearchParams(location.search);
    const meetingId = params.get('meeting');
    const open = params.get('open');
    const returnUrl = params.get('return');
    if (!meetingId || !open) return;
    if (!loadMeetingForEdit(meetingId)) return;
    returnAfterInviteUrl = returnUrl ? decodeURIComponent(returnUrl) : null;
    if (open === 'edit') openEditMeetingDialog(meetingId);
    else if (open === 'participants') openMembersDialog();
    else if (open === 'invite') openInviteSendDialog();
    else if (open === 'activate') {
      activateConceptMeeting(meetingId);
      if (returnAfterInviteUrl) location.href = returnAfterInviteUrl;
    }
    history.replaceState(null, '', location.pathname);
  }

  initDeepLinkActions();

  window.QuoraMeetingActions = {
    loadMeetingForEdit,
    openEditMeetingDialog,
    openNewMeetingDialog,
    openMembersDialog,
    openInviteSendDialog,
    activateConceptMeeting,
    deleteConceptMeeting,
    getMeetingStatus,
    hasAgendaItems,
    getCustomMeeting,
    persistMembersToMeeting,
    updateInviteButtonsState,
  };

  if (window.QuoraQueue) QuoraQueue.updateProposalBadges();
})();

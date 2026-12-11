(function () {
  const Q = window.QuoraQueue;
  if (!Q) return;

  document.querySelectorAll('[data-notulen-ap]').forEach((section) => {
    const ap = section.dataset.notulenAp;
    const list = section.querySelector('.notulen-lijst');
    const empty = section.querySelector('.notulen-leeg');
    const entries = Q.getVerslagEntriesForAp(ap);

    if (!entries.length) return;

    if (empty) empty.hidden = true;

    let ul = list;
    if (!ul) {
      const sub = section.querySelector('.notulen-sub');
      ul = document.createElement('ul');
      ul.className = 'notulen-lijst notulen-lijst--dynamic';
      if (sub) sub.insertAdjacentElement('afterend', ul);
      else section.appendChild(ul);
    }

    entries.forEach((entry) => {
      const li = document.createElement('li');
      li.className = 'notulen-entry--accepted';
      const ref = entry.actie ? ` (${entry.apLabel})` : '';
      li.textContent = `${entry.text} (${entry.who}${ref}).`;
      ul.appendChild(li);
    });
  });
})();

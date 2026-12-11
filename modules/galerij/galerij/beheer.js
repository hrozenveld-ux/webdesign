/* ============================================================
 * module:    galerij/beheer
 * doel:      items toevoegen / verwijderen (lokaal via PHP)
 * exports:   —
 * gebruikt:  ../scripts/kern/dom.js
 * ============================================================ */

import { q, maak } from "../scripts/kern/dom.js";

const API = new URL("php/galerij.php", import.meta.url);

async function api(body) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function laadLijst() {
  const url = new URL(API);
  url.searchParams.set("doen", "lijst");
  const res = await fetch(url);
  return res.json();
}

function tekenLijst(items) {
  const ul = q("#beheer-lijst");
  if (!ul) return;
  ul.replaceChildren();
  for (const it of items) {
    const rij = maak("li", { class: "galerij-beheer__rij" });
    const meta = maak(
      "span",
      { class: "galerij-beheer__meta" },
      `${it.id} · ${it.naam || "—"}`
    );
    const knop = maak(
      "button",
      { type: "button", class: "galerij-beheer__verwijder" },
      "Verwijder"
    );
    knop.addEventListener("click", async () => {
      if (!confirm(`Verwijder ${it.id}?`)) return;
      const r = await api({ doen: "verwijder", id: it.id });
      q("#beheer-status").textContent = r.ok ? "Verwijderd." : r.error || "Mislukt";
      if (r.ok) ververs();
    });
    rij.append(meta, knop);
    ul.append(rij);
  }
}

async function ververs() {
  const r = await laadLijst();
  if (!r.ok) {
    q("#beheer-status").textContent = r.error || "Kon lijst niet laden.";
    return;
  }
  tekenLijst(r.items ?? []);
}

async function start() {
  await ververs();
  q("#beheer-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = q("#veld-id").value.trim();
    const naam = q("#veld-naam").value.trim();
    const regel = q("#veld-regel").value.trim();
    const beeld = q("#veld-beeld").value.trim();
    const hue = Number(q("#veld-hue").value) || 210;
    const omschrijving = q("#veld-omschrijving").value.trim();
    const r = await api({
      doen: "opslaan",
      item: { id, naam, regel, beeld, hue, omschrijving },
    });
    q("#beheer-status").textContent = r.ok ? "Opgeslagen." : r.error || "Mislukt";
    if (r.ok) {
      e.target.reset();
      q("#veld-hue").value = "210";
      ververs();
    }
  });
}

start();
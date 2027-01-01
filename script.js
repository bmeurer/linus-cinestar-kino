const SHEETS_URL =
  "https://script.google.com/macros/s/AKfycbw_W6FNNIJq2HNRp7cdTnKdhHqHajB-fvnU86f_Z8KDm5RIKTpZG_5ZvuBdii7iTlY9/exec";

const preise = {
  Superparkett: 2,
  Parkett: 4,
  Loge: 6,
  Premiumsessel: 8,
  DBox: 12,
  Premiumcouch: 20,
};

const namen = {
  Superparkett: "Superparkett",
  Parkett: "Parkett",
  Loge: "Loge",
  Premiumsessel: "Premiumsessel",
  DBox: "D-Box",
  Premiumcouch: "Premiumcouch (Partnersitz)",
};

const farben = {
  Superparkett: "#14b8a6",
  Parkett: "#38bdf8",
  Loge: "#2563eb",
  Premiumsessel: "#ec4899",
  DBox: "#f97316",
  Premiumcouch: "#9333ea",
};

const R = (art, anzahl) => Array(anzahl).fill(art);

const saele = {
  1: {
    reihen: [
      R("Parkett", 6),
      R("Parkett", 6),
      R("Parkett", 6),
      R("Loge", 6),
      R("Loge", 6),
      R("Loge", 6),
      R("Loge", 6),
    ],
    couch: 0,
    couchReihen: 0,
  },
  2: {
    reihen: [
      R("Parkett", 6),
      R("Parkett", 6),
      R("Parkett", 6),
      R("DBox", 6),
      R("Loge", 6),
      R("Loge", 6),
      R("Loge", 6),
    ],
    couch: 4,
    couchReihen: 1,
  },
  3: {
    reihen: [
      R("Superparkett", 4),
      R("Parkett", 4),
      R("Parkett", 4),
      R("Loge", 4),
      R("Loge", 4),
    ],
    couch: 0,
    couchReihen: 0,
  },
  4: {
    reihen: [
      R("Parkett", 6),
      R("Parkett", 6),
      R("Loge", 6),
      R("Loge", 6),
    ],
    couch: 3,
    couchReihen: 2,
  },
};

const saalTitel = {
  1: "Saal 1 - 2D - 3D",
  2: "Saal 2 - Dolby Atmos - D-Box - 3D - 2D - 4K - OV",
  3: "Saal 3 - 4K - 2D - 3D",
  4: "Saal 4 - 2D - 3D - 4K - OV Originalfassung",
};

let tage = [];
let daten = {};
let filme = [];

let filmNr = 0;
let tag = "";
let vorstellung = "";
let zeit = "";
let saal = 1;
let format = "";
let technik = "";
let aufschlag = 0;
let aufschlagListe = [];
let gewaehlt = [];

let gebucht = {};
let meineKarten = [];
let besucher = (localStorage.getItem("cinestarBesucher") || "").trim();

const $ = (id) => document.getElementById(id);
const letztesHTML = new Map();

function setHTML(id, html) {
  if (letztesHTML.get(id) === html) return;
  letztesHTML.set(id, html);
  $(id).innerHTML = html;
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sheetsUrlMitBesucher(name = besucher) {
  const url = new URL(SHEETS_URL);
  if (name) url.searchParams.set("besucher", name);
  return url.toString();
}

function dialogOeffnen({
  titel = "Hinweis",
  text = "",
  okText = "OK",
  abbrechenText = null,
  mitEingabe = false,
  eingabeWert = "",
  platzhalter = "",
  validieren = null,
  rot = false,
}) {
  return new Promise((resolve) => {
    const overlay = $("dialogOverlay");
    const titelEl = $("dialogTitel");
    const textEl = $("dialogText");
    const inputEl = $("dialogEingabe");
    const fehlerEl = $("dialogFehler");
    const okBtn = $("dialogOk");
    const abbrechenBtn = $("dialogAbbrechen");

    titelEl.textContent = titel;
    textEl.textContent = text;
    fehlerEl.textContent = "";
    fehlerEl.classList.add("versteckt");

    okBtn.textContent = okText;
    okBtn.classList.toggle("ticket", rot);

    if (abbrechenText) {
      abbrechenBtn.textContent = abbrechenText;
      abbrechenBtn.classList.remove("versteckt");
    } else {
      abbrechenBtn.classList.add("versteckt");
    }

    if (mitEingabe) {
      inputEl.value = eingabeWert;
      inputEl.placeholder = platzhalter;
      inputEl.classList.remove("versteckt");
    } else {
      inputEl.classList.add("versteckt");
    }

    overlay.classList.remove("versteckt");
    if (mitEingabe) {
      inputEl.focus();
      inputEl.select();
    } else {
      okBtn.focus();
    }

    const aufraeumen = (ergebnis) => {
      overlay.classList.add("versteckt");
      okBtn.removeEventListener("click", onOk);
      abbrechenBtn.removeEventListener("click", onAbbrechen);
      overlay.removeEventListener("keydown", onKeydown);
      resolve(ergebnis);
    };

    const onOk = () => {
      if (mitEingabe) {
        const wert = inputEl.value.trim();
        if (validieren) {
          const fehler = validieren(wert);
          if (fehler) {
            fehlerEl.textContent = fehler;
            fehlerEl.classList.remove("versteckt");
            inputEl.focus();
            return;
          }
        }
        aufraeumen(wert);
        return;
      }
      aufraeumen(true);
    };

    const onAbbrechen = () => aufraeumen(mitEingabe ? null : false);

    const onKeydown = (e) => {
      if (e.key === "Escape" && abbrechenText) {
        e.preventDefault();
        onAbbrechen();
      } else if (e.key === "Escape" && !abbrechenText) {
        e.preventDefault();
        onOk();
      } else if (e.key === "Enter") {
        e.preventDefault();
        onOk();
      }
    };

    okBtn.addEventListener("click", onOk);
    abbrechenBtn.addEventListener("click", onAbbrechen);
    overlay.addEventListener("keydown", onKeydown);
  });
}

function dialogHinweis(text, titel = "Hinweis") {
  return dialogOeffnen({ titel, text, okText: "OK" });
}

function dialogBestaetigen(
  text,
  titel = "Bitte bestätigen",
  okText = "Bestätigen",
  rot = false
) {
  return dialogOeffnen({
    titel,
    text,
    okText,
    abbrechenText: "Abbrechen",
    rot,
  });
}

function dialogEingabe(
  text,
  titel = "Willkommen im CineStar",
  standardwert = "",
  platzhalter = "z. B. Hannah oder Linus"
) {
  return dialogOeffnen({
    titel,
    text,
    okText: "Speichern",
    abbrechenText: standardwert ? "Abbrechen" : null,
    mitEingabe: true,
    eingabeWert: standardwert,
    platzhalter,
    validieren: (wert) => (wert ? null : "Bitte gib einen Namen ein."),
  });
}

async function besucherFragen(erzwingen = false) {
  if (besucher && !erzwingen) return besucher;
  const name = await dialogEingabe(
    "Wie heißt du?",
    erzwingen ? "Name ändern" : "Willkommen im CineStar",
    besucher || "",
    "z. B. Hannah oder Linus"
  );
  if (!name) return "";
  besucher = name;
  localStorage.setItem("cinestarBesucher", besucher);
  return besucher;
}

let ladeZaehler = 0;

async function mitLadeOverlay(text, fn) {
  ladeZaehler++;
  $("ladeText").textContent = text;
  $("ladeOverlay").classList.remove("versteckt");
  try {
    return await fn();
  } finally {
    ladeZaehler = Math.max(0, ladeZaehler - 1);
    if (ladeZaehler === 0) {
      $("ladeOverlay").classList.add("versteckt");
    }
  }
}

async function besucherAendern() {
  if (await besucherFragen(true)) {
    await mitLadeOverlay("Filmkarten werden geladen…", async () => {
      await ladeBuchungen();
      kartenZeigen();
    });
  }
}

function zeige(id) {
  document.querySelectorAll(".seite").forEach((s) => s.classList.remove("aktiv"));
  $(id).classList.add("aktiv");
  if (id === "karten") {
    kartenZeigen();
  }
  if (id === "programm") {
    aktuellZeigen();
    morgenZeigen();
  }
}

function geld(n) {
  return n.toFixed(2).replace(".", ",") + " €";
}

function ende(z, dauer) {
  const teile = z.split(":");
  const minuten = +teile[0] * 60 + +teile[1] + dauer;
  return (
    String(Math.floor(minuten / 60)).padStart(2, "0") +
    ":" +
    String(minuten % 60).padStart(2, "0")
  );
}

function vorbei(tg, z, dauer) {
  const endzeit = new Date(daten[tg] + "T" + z + ":00");
  endzeit.setMinutes(endzeit.getMinutes() + dauer);
  return endzeit <= new Date();
}

function kommend(film, tg) {
  return film.vorstellungen.filter(
    (v) => v.tag === tg && !vorbei(tg, v.uhrzeit, film.dauer)
  );
}

function tagNormal(t) {
  const str = String(t || "").trim();
  if (daten[str]) return str;
  if (str.includes("T")) {
    const d = new Date(str);
    if (!Number.isNaN(d.getTime())) {
      return new Intl.DateTimeFormat("de-DE", {
        timeZone: "Europe/Berlin",
        day: "2-digit",
        month: "2-digit",
      }).format(d);
    }
  }
  return str;
}

function zeitNormal(z) {
  const str = String(z || "").trim();
  if (str.includes("T")) {
    const d = new Date(str);
    if (!Number.isNaN(d.getTime())) {
      return new Intl.DateTimeFormat("de-DE", {
        timeZone: "Europe/Berlin",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(d);
    }
  }
  const teile = str.split(":");
  return (
    String(teile[0]).padStart(2, "0") +
    ":" +
    String(teile[1] || 0).padStart(2, "0")
  );
}

function berechneAufschlag(dauer, fmt, tech) {
  let summe = 0;
  if (fmt === "3D") summe += 1.5;
  if (tech.includes("Dolby Atmos")) summe += 1;
  if (tech.includes("4K")) summe += 0.5;
  if (tech.includes("Preview")) summe += 1;
  if (dauer >= 180) summe += 1;
  else if (dauer >= 120) summe += 0.5;
  return summe;
}

function sitzArt(saalNr, sitzId) {
  const m = String(sitzId).match(/^Reihe\s+(\d+)-(\d+)$/);
  if (!m || !saele[saalNr]) return null;
  const plan = reihenPlan(saalNr);
  const reihe = plan[Number(m[1]) - 1];
  return reihe?.sitze[Number(m[2]) - 1] || null;
}

function karteAusBuchung(b) {
  const tg = tagNormal(b.tag);
  const z = zeitNormal(b.uhrzeit);
  const s = Number(b.saal);
  const film = filme.find((f) => f.titel === b.film);
  const vorst = film?.vorstellungen.find(
    (v) => v.tag === tg && v.uhrzeit === z && v.saal === s
  );
  const fmt = vorst?.format || "";
  const tech = vorst?.technik || "";
  const artKey = sitzArt(s, b.sitz);
  const preisZahl =
    artKey != null
      ? preise[artKey] + berechneAufschlag(film?.dauer || 0, fmt, tech)
      : null;

  return {
    film: b.film,
    plakat: film?.plakat || "",
    tag: tg,
    zeit: z,
    ende: film?.dauer ? ende(z, film.dauer) : "23:59",
    saal: s,
    sitz: b.sitz,
    art: artKey ? namen[artKey] : "",
    format: fmt,
    technik: tech,
    preis: preisZahl != null ? geld(preisZahl) : "",
    code: b.code || "",
    besucher: String(b.besucher || "").trim(),
  };
}

async function ladeBuchungen() {
  try {
    const antwort = await (await fetch(sheetsUrlMitBesucher())).json();
    const belegtListe = Array.isArray(antwort) ? antwort : antwort.belegt || [];
    const meineListe = Array.isArray(antwort) ? [] : antwort.meine || [];

    const neuGebucht = {};
    belegtListe.forEach((b) => {
      const tg = tagNormal(b.tag);
      const z = zeitNormal(b.uhrzeit);
      const k = tg + "|" + z + "|Saal" + b.saal;
      neuGebucht[k] = neuGebucht[k] || [];
      if (!neuGebucht[k].includes(b.sitz)) neuGebucht[k].push(b.sitz);
    });

    gebucht = neuGebucht;
    meineKarten = meineListe.map(karteAusBuchung);
    kartenAufraeumen();
  } catch (e) {
    console.error("Buchungen konnten nicht aus dem Sheet geladen werden:", e);
  }
}

function kartenAufraeumen() {
  meineKarten = meineKarten.filter(
    (k) =>
      daten[k.tag] &&
      new Date(daten[k.tag] + "T" + (k.ende || "23:59") + ":00") > new Date()
  );
}

function heuteTag() {
  const heute = new Date().toISOString().slice(0, 10);
  return (
    tage.find((t) => daten[t] === heute) ||
    tage.find((t) => new Date(daten[t]) > new Date()) ||
    tage[0]
  );
}

function morgenTag() {
  const i = tage.indexOf(heuteTag());
  return tage[i + 1] || null;
}

function programmAnsicht(a) {
  $("alleFilme").style.display = a === 0 ? "block" : "none";
  $("aktuellesProgramm").style.display = a === 1 ? "block" : "none";
  $("morgigesProgramm").style.display = a === 2 ? "block" : "none";
  if (a === 1) aktuellZeigen();
  if (a === 2) morgenZeigen();
}

function badge(f) {
  const cls = f === "3D" ? "badge-3d" : "badge-2d";
  return `<b class="badge ${cls}">${f}</b>`;
}

function programmListe(tg, titel) {
  if (!tg) return `<h3 class="gelb">${titel}</h3><p>Kein Programm mehr.</p>`;
  const liste = [];
  filme.forEach((film, i) =>
    kommend(film, tg).forEach((v) => liste.push({ i, film, v }))
  );
  liste.sort((a, b) => a.v.uhrzeit.localeCompare(b.v.uhrzeit));
  return (
    `<h3 class="gelb">${titel}, ${tg}</h3>` +
    (liste.length
      ? liste
          .map(
            (x) => `<div class="zeit" onclick="filmOeffnen(${x.i})">
              <img class="zeit-plakat" src="${x.film.plakat}" alt="${x.film.titel}">
              <b>${x.film.titel}</b>
              <span><b class="gelb">${x.v.uhrzeit} Uhr</b><br><small>endet ${ende(x.v.uhrzeit, x.film.dauer)} Uhr</small></span>
              <span>Saal ${x.v.saal}</span><small>${x.v.technik}</small>${badge(x.v.format)}
            </div>`
          )
          .join("")
      : "<p>Kein Film mehr.</p>")
  );
}

function aktuellZeigen() {
  setHTML(
    "aktuellesProgramm",
    programmListe(heuteTag(), "Aktuelles Programm heute")
  );
}

function morgenZeigen() {
  setHTML("morgigesProgramm", programmListe(morgenTag(), "Morgiges Programm"));
}

function saalProgramm(s) {
  return (
    `<h3>Das läuft in Saal ${s} in den nächsten Tagen:</h3>` +
    tage
      .map((tg) => {
        const liste = [];
        filme.forEach((film, i) =>
          kommend(film, tg)
            .filter((v) => v.saal === s)
            .forEach((v) => liste.push({ i, film, v }))
        );
        liste.sort((a, b) => a.v.uhrzeit.localeCompare(b.v.uhrzeit));
        return (
          `<h3 class="gelb">${tg}</h3>` +
          (liste.length
            ? liste
                .map(
                  (x) => `<div class="zeit" onclick="filmOeffnen(${x.i})">
                    <img class="zeit-plakat" src="${x.film.plakat}" alt="${x.film.titel}">
                    <b>${x.film.titel}</b>
                    <span><b class="gelb">${x.v.uhrzeit} Uhr</b><br><small>endet ${ende(x.v.uhrzeit, x.film.dauer)} Uhr</small></span>
                    <small>${x.v.technik}</small>${badge(x.v.format)}
                  </div>`
                )
                .join("")
            : "<p>Kein Film mehr.</p>")
        );
      })
      .join("")
  );
}

function filmKarten() {
  const karte = (film, i, extra = "") =>
    `<div class="film" onclick="filmOeffnen(${i})">
      <img src="${film.plakat}" alt="${film.titel}">
      <h3>${film.titel}</h3>
      <p>${film.dauer} Min.</p>${extra}
    </div>`;

  setHTML(
    "filme",
    filme.map((film, i) => (film.vorschau ? "" : karte(film, i))).join("")
  );

  const naechste = [];
  tage.forEach((tg) =>
    filme.forEach((film, i) =>
      kommend(film, tg).forEach((v) =>
        naechste.push({
          i,
          film,
          tg,
          v,
          start: new Date(daten[tg] + "T" + v.uhrzeit + ":00"),
        })
      )
    )
  );
  naechste.sort((a, b) => a.start - b.start);

  const gesehen = [];
  const top3 = naechste
    .filter((x) => (gesehen.includes(x.i) ? false : (gesehen.push(x.i), true)))
    .slice(0, 3);

  setHTML(
    "startFilme",
    top3.length
      ? top3
          .map((x) =>
            karte(
              x.film,
              x.i,
              `<p><b class="gelb">${x.tg} ${x.v.uhrzeit} Uhr</b><br>endet ${ende(x.v.uhrzeit, x.film.dauer)} Uhr<br>Saal ${x.v.saal} • ${x.v.format}</p>`
            )
          )
          .join("")
      : "<p>Heute kommt kein Film mehr.</p>"
  );

  setHTML(
    "vorschauFilme",
    filme
      .map((film, i) => {
        if (!film.vorschau) return "";
        const beschreibung = (film.vorschauText || "").replace(/\n/g, "<br>");
        if (film.buchbar) {
          return karte(
            film,
            i,
            `<p>${beschreibung}</p>
             <p><b class="buchbar-hinweis">Tickets schon buchbar</b></p>
             <button class="ticket">Tickets buchen</button>`
          );
        }
        return `<div class="film">
          <img src="${film.plakat}" alt="${film.titel}">
          <h3>${film.titel}</h3>
          <p>${beschreibung}</p>
          <p><b>Noch nicht buchbar<br>Zeiten stehen noch nicht fest</b></p>
        </div>`;
      })
      .join("")
  );
}

function filmOeffnen(i) {
  filmNr = i;
  const film = filme[i];
  $("filmTitel").textContent = film.titel;
  $("filmPlakat").src = film.plakat;
  $("filmPlakat").alt = film.titel;
  $("filmInfo").innerHTML =
    film.dauer +
    ` Min.<br><br><button class="trailer-btn" onclick="window.open('https://www.youtube.com/results?search_query=${encodeURIComponent(film.titel + " Trailer deutsch")}','_blank')">▶ Trailer angucken</button>`;

  $("zeitenListe").innerHTML = tage
    .map((tg) => {
      const zeiten = kommend(film, tg);
      return (
        `<h3 class="gelb zeiten-tag">${tg}</h3>` +
        (zeiten.length
          ? zeiten
              .map(
                (v) =>
                  `<div class="zeit" onclick="tag='${tg}';buchenOeffnen('${v.uhrzeit}',${v.saal},'${v.format}','${v.technik}')">
                    <span><b class="gelb">${v.uhrzeit} Uhr</b><br><small>endet ${ende(v.uhrzeit, film.dauer)} Uhr</small></span>
                    <span>Saal ${v.saal}</span><small>${v.technik}</small>${badge(v.format)}
                    <button class="ticket">Tickets buchen</button>
                  </div>`
              )
              .join("")
          : "<p>Keine Vorstellung mehr</p>")
      );
    })
    .join("");
  zeige("zeiten");
}

function aufschlaege() {
  aufschlag = 0;
  aufschlagListe = [];
  const add = (betrag, text) => {
    aufschlag += betrag;
    aufschlagListe.push(text + " +" + geld(betrag));
  };
  if (format === "3D") add(1.5, "3D");
  if (technik.includes("Dolby Atmos")) add(1, "Dolby Atmos");
  if (technik.includes("4K")) add(0.5, "4K");
  if (technik.includes("Preview")) add(1, "Preview");
  if (filme[filmNr].dauer >= 180) add(1, "Überlänge ab 3 Stunden");
  else if (filme[filmNr].dauer >= 120) add(0.5, "Überlänge ab 2 Stunden");
}

function reihenPlan(s) {
  const plan = saele[s].reihen.map((r, i) => ({
    name: "Reihe " + (i + 1),
    sitze: r,
  }));
  let nr = saele[s].reihen.length;
  for (let i = 0; i < saele[s].couchReihen; i++) {
    plan.push({
      name: "Reihe " + ++nr,
      sitze: R("Premiumcouch", saele[s].couch),
    });
  }
  return plan;
}

function saalHTML(s, buchen) {
  const plan = reihenPlan(s);
  const arten = [...new Set(plan.flatMap((r) => r.sitze))];
  if (!arten.includes("Premiumsessel")) arten.push("Premiumsessel");

  let html = `<h2>${saalTitel[s]}</h2>
    <div class="tueren"><div class="tuer">🚪 Eingangstür</div></div>
    <div class="leinwand">LEINWAND</div>`;

  plan.forEach((r) => {
    html += `<div class="reihe"><span class="treppe">◀ ${r.name}</span>`;
    r.sitze.forEach((art, i) => {
      const id = r.name + "-" + (i + 1);
      const couchCls = art === "Premiumcouch" ? " couch" : "";
      const belegtCls =
        buchen && gebucht[vorstellung]?.includes(id) ? " belegt" : "";
      const gewCls =
        buchen && gewaehlt.some((x) => x.id === id) ? " gewaehlt" : "";
      const onclick = buchen
        ? `onclick="sitzWaehlen(this,'${id}','${art}')"`
        : "";
      html += `<button class="sitz ${art}${couchCls}${belegtCls}${gewCls}" ${onclick}><span>${i + 1}</span></button>`;
    });
    html += `<span class="treppe">${r.name} ▶</span></div>`;
  });

  html +=
    `<div class="legende">` +
    arten
      .map((a) => `<span><b style="color:${farben[a]}">■</b> ${namen[a]}</span>`)
      .join("") +
    `<span><b style="color:#475569">■</b> Belegt</span></div>`;

  if (!buchen) html += saalProgramm(s);
  return html;
}

function saalZeigen(s) {
  $("saalAnsicht").innerHTML = saalHTML(s, false);
}

async function buchenOeffnen(z, s, f, t) {
  zeit = z;
  saal = s;
  format = f;
  technik = t;
  gewaehlt = [];
  vorstellung = tag + "|" + zeit + "|Saal" + saal;
  aufschlaege();
  await mitLadeOverlay("Sitzplan wird geladen…", ladeBuchungen);

  const film = filme[filmNr];
  $("buchTitel").textContent =
    film.titel + " - " + tag + " " + zeit + " Uhr - Saal " + saal;
  $("buchPlakat").src = film.plakat;
  $("buchPlakat").alt = film.titel;
  setHTML(
    "buchSaal",
    `<p>endet ${ende(zeit, film.dauer)} Uhr • ${format}${technik ? " • " + technik : ""}</p>` +
      saalHTML(s, true)
  );
  updateAuswahl();
  zeige("buchen");
}

function sitzWaehlen(el, id, art) {
  if (gebucht[vorstellung]?.includes(id)) {
    dialogHinweis("Dieser Sitz ist schon belegt.", "Sitz belegt");
    return;
  }
  const i = gewaehlt.findIndex((x) => x.id === id);
  if (i >= 0) {
    gewaehlt.splice(i, 1);
    el.classList.remove("gewaehlt");
  } else {
    gewaehlt.push({ id, a: art });
    el.classList.add("gewaehlt");
  }
  updateAuswahl();
}

function sitzPreis(art) {
  return preise[art] + aufschlag;
}

function updateAuswahl() {
  $("auswahl").innerHTML = gewaehlt.length
    ? gewaehlt
        .map((x) => x.id + " - " + namen[x.a] + " - " + geld(sitzPreis(x.a)))
        .join("<br>")
    : "Noch keine Sitze gewählt";
  if (aufschlagListe.length) {
    $("auswahl").innerHTML +=
      "<br><small>Aufschläge pro Sitz: " + aufschlagListe.join(", ") + "</small>";
  }
  $("gesamt").textContent =
    "Gesamt zu bezahlen: " +
    geld(gewaehlt.reduce((summe, x) => summe + sitzPreis(x.a), 0));
}

async function jetztBuchen() {
  if (!gewaehlt.length) {
    await dialogHinweis("Wähle erst mindestens einen Sitz aus.", "Keine Sitze gewählt");
    return;
  }
  const name = await besucherFragen();
  if (!name) return;

  const gebuchtStatus = await mitLadeOverlay(
    "Buchung wird gespeichert…",
    async () => {
      await ladeBuchungen();
      if (gewaehlt.some((x) => gebucht[vorstellung]?.includes(x.id))) {
        return "belegt";
      }

      const film = filme[filmNr];
      const anfragen = gewaehlt.map((x) => {
        const code = Math.random().toString(36).slice(2, 8).toUpperCase();
        return fetch(sheetsUrlMitBesucher(name), {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            film: film.titel,
            tag,
            uhrzeit: zeit,
            saal,
            sitze: [x.id],
            code,
            besucher: name,
          }),
        }).then((res) => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        });
      });

      try {
        await Promise.all(anfragen);
      } catch (err) {
        console.error("Buchung konnte nicht im Sheet gespeichert werden:", err);
        return "fehler";
      }

      gewaehlt = [];
      await ladeBuchungen();
      return "ok";
    }
  );

  if (gebuchtStatus === "belegt") {
    await dialogHinweis(
      "Ein Sitz wurde gerade schon gebucht. Bitte wähle einen anderen.",
      "Sitz bereits vergeben"
    );
    buchenOeffnen(zeit, saal, format, technik);
    return;
  }
  if (gebuchtStatus === "fehler") {
    await dialogHinweis(
      "Fehler beim Speichern der Buchung im Google Sheet.",
      "Buchung fehlgeschlagen"
    );
    return;
  }

  await dialogHinweis(
    "Deine Filmkarten sind jetzt unter „Filmkarten“ zu finden.",
    "Gebucht!"
  );
  zeige("karten");
}

async function stornieren(index) {
  const k = meineKarten[index];
  if (!k) return;
  const bestaetigt = await dialogBestaetigen(
    `Möchtest du das Ticket für „${k.film}“ (${k.tag} ${k.zeit} Uhr, Saal ${k.saal}, ${k.sitz}) wirklich stornieren?`,
    "Ticket stornieren",
    "Ja, stornieren",
    true
  );
  if (!bestaetigt) return;

  const ergebnis = await mitLadeOverlay("Ticket wird storniert…", async () => {
    try {
      const res = await fetch(sheetsUrlMitBesucher(besucher), {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "stornieren",
          code: k.code,
          sitz: k.sitz,
          besucher,
        }),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const antwort = await res.json();
      if (!antwort.ok) {
        return { ok: false, fehler: antwort.fehler || "Stornierung fehlgeschlagen." };
      }
    } catch (err) {
      console.error("Fehler beim Stornieren:", err);
      return { ok: false, fehler: "Fehler beim Stornieren der Buchung im Google Sheet." };
    }

    await ladeBuchungen();
    kartenZeigen();
    return { ok: true };
  });

  if (!ergebnis.ok) {
    await dialogHinweis(ergebnis.fehler, "Stornierung fehlgeschlagen");
    return;
  }
  await dialogHinweis("Dein Ticket wurde storniert.", "Storniert");
}

function kartenZeigen() {
  kartenAufraeumen();
  setHTML(
    "besucherInfo",
    besucher
      ? `Besucher: <b>${escapeHTML(besucher)}</b> <button onclick="besucherAendern()">Name ändern</button>`
      : `<button onclick="besucherAendern()">Namen eingeben</button>`
  );

  const sichtbareKarten = besucher ? meineKarten : [];

  const badgeEl = $("kartenBadge");
  if (badgeEl) {
    badgeEl.textContent = String(sichtbareKarten.length);
    badgeEl.classList.toggle("versteckt", sichtbareKarten.length === 0);
  }

  $("keineKarten").style.display = sichtbareKarten.length ? "none" : "block";
  $("keineKarten").textContent = besucher
    ? `Keine Filmkarten für ${besucher} gefunden. Buche erst einen Film.`
    : "Du hast noch keine Filmkarte. Buche erst einen Film oder gib deinen Namen ein.";

  setHTML(
    "kartenListe",
    sichtbareKarten
      .map(
        (k, i) => `<div class="film karte">
          <img class="plakat" src="${k.plakat}" alt="${escapeHTML(k.film)}">
          <h3>${escapeHTML(k.film)}</h3>
          <p>${k.tag} • ${k.zeit} bis ${k.ende} Uhr<br>Saal ${k.saal}<br>${escapeHTML(k.sitz)}<br>${escapeHTML(k.art)}<br>${k.format}${k.technik ? " • " + escapeHTML(k.technik) : ""}<br>Besucher: <b>${escapeHTML(k.besucher)}</b><br><b>${k.preis}</b></p>
          <img class="qr" src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(k.code + " " + k.besucher + " " + k.film + " " + k.tag + " " + k.zeit + " Saal" + k.saal + " " + k.sitz)}" alt="QR-Code ${k.code}">
          <p><b>${escapeHTML(k.code)}</b></p>
          <button class="ticket" onclick="stornieren(${i})">Stornieren</button>
        </div>`
      )
      .join("")
  );
}

async function init() {
  try {
    const el = $("filmdaten");
    if (!el) throw new Error("Element #filmdaten fehlt im HTML.");
    const data = JSON.parse(el.textContent);
    tage = data.tage.map((t) => t.label);
    daten = Object.fromEntries(data.tage.map((t) => [t.label, t.datum]));
    filme = data.filme;
    tag = tage[0] || "";
  } catch (err) {
    $("startFilme").innerHTML =
      "<p>Filmdaten konnten nicht geladen werden. Bitte JSON im #filmdaten-Block prüfen.</p>";
    console.error("Fehler beim Lesen der Filmdaten:", err);
    return;
  }

  filmKarten();
  saalZeigen(1);
  kartenZeigen();
  aktuellZeigen();
  morgenZeigen();
  await besucherFragen();
  mitLadeOverlay("Buchungen werden geladen…", async () => {
    await ladeBuchungen();
    kartenZeigen();
  });

  setInterval(async () => {
    await ladeBuchungen();
    filmKarten();
    kartenZeigen();
    aktuellZeigen();
    morgenZeigen();
    if ($("buchen").classList.contains("aktiv")) {
      const film = filme[filmNr];
      setHTML(
        "buchSaal",
        `<p>endet ${ende(zeit, film.dauer)} Uhr • ${format}${technik ? " • " + technik : ""}</p>` +
          saalHTML(saal, true)
      );
    }
  }, 15000);
}

init();

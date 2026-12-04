const $ = id => document.getElementById(id);
const state = { data: [], error: false, loading: false, tests: [] };

// Profil fictif utilisé uniquement pour démontrer le contrôle d'accès.
const CURRENT_PROFILE = { type: "CHAUFFEUR", id: "SIM-CHF-02" };

const fmt = n => Number(n ?? 0).toLocaleString("fr-FR");
const escapeHTML = s => String(s ?? "—").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

function loadBL() {
  return new Promise((resolve, reject) => setTimeout(() => {
    if (state.error) return reject(new Error("Erreur simulée : mock local indisponible."));
    resolve({
      data: MOCK_BL.map(x => ({ ...x })),
      meta: { ...MOCK_META, loaded_at: new Date().toISOString() }
    });
  }, 350));
}

// Gère explicitement tous les états de la zone de consultation.
function setView(name) {
  ["loading", "error", "denied", "empty", "table-panel"].forEach(id => {
    const el = $(id);
    if (el) el.classList.toggle("hidden", id !== name);
  });
}

async function refresh() {
  state.loading = true;
  $("detail").classList.add("hidden");
  setView("loading");

  try {
    const result = await loadBL();
    state.data = result.data;
    $("updated").textContent =
      `Source locale : ${result.meta.row_count} lignes · ${new Date(result.meta.loaded_at).toLocaleTimeString("fr-FR")}`;
    state.loading = false;
    populateClients();
    render();
  } catch (e) {
    state.loading = false;
    $("error-message").textContent = e.message;
    setView("error");
    kpis([]);
  }
}

function populateClients() {
  const el = $("client");
  const old = el.value;
  el.innerHTML = '<option value="">Tous les clients</option>';
  [...new Map(state.data.map(x => [x.client_id, `${x.client_id} — ${x.client_libelle}`])).entries()]
    .forEach(([value, label]) => el.add(new Option(label, value)));
  el.value = old;
}

function filters() {
  return {
    q: $("search").value.trim().toLowerCase(),
    client: $("client").value,
    product: $("product").value,
    delivery: $("delivery").value,
    validation: $("validation").value,
    from: $("from").value,
    to: $("to").value,
    anomaly: $("anomaly").checked
  };
}

// Fonction commune utilisée par l'affichage et les tests T02/T03/T04.
function filterRows(rows, f) {
  if (f.from && f.to && f.from > f.to) return null;

  return rows.filter(b =>
    (!f.q || [b.numero_bl, b.bl_id, b.reference_facture]
      .some(v => String(v ?? "").toLowerCase().includes(f.q))) &&
    (!f.client || b.client_id === f.client) &&
    (!f.product || b.produit === f.product) &&
    (!f.delivery || b.statut_livraison === f.delivery) &&
    (!f.validation || (b.statut_validation || "NON_FOURNI") === f.validation) &&
    (!f.from || b.date_livraison >= f.from) &&
    (!f.to || b.date_livraison <= f.to) &&
    (!f.anomaly || b.anomalie)
  ).sort((a, b) =>
    b.date_livraison.localeCompare(a.date_livraison) || a.bl_id - b.bl_id
  );
}

function getFiltered() {
  return filterRows(state.data, filters());
}

function kpis(list) {
  $("k-total").textContent = list.length;
  $("k-anomaly").textContent = list.filter(x => x.anomalie).length;
  $("k-review").textContent =
    list.filter(x => ["SOUMIS", "A_EXAMINER"].includes(x.statut_validation)).length;
  $("k-valid").textContent = list.filter(x => x.statut_validation === "VALIDE").length;
}

function render() {
  if (state.error) {
    $("error-message").textContent = "Erreur simulée : mock local indisponible.";
    setView("error");
    return;
  }

  const f = filters();
  const list = getFiltered();
  const invalidDates = !!(f.from && f.to && f.from > f.to);
  $("date-warning").classList.toggle("hidden", !invalidDates);

  if (invalidDates || !list || !list.length) {
    setView("empty");
    $("count").textContent = `0 résultat sur ${state.data.length} lignes chargées`;
    kpis([]);
    return;
  }

  kpis(list);
  $("count").textContent = `${list.length} résultat(s) sur ${state.data.length} lignes chargées`;
  setView("table-panel");

  $("rows").innerHTML = list.map(b => `
    <tr class="${b.anomalie ? "anomaly" : ""}">
      <td><b>${escapeHTML(b.numero_bl)}</b><small>bl_id ${b.bl_id}</small></td>
      <td>${escapeHTML(b.client_id)}<small>${escapeHTML(b.client_libelle)}</small></td>
      <td>${escapeHTML(b.date_livraison)}</td>
      <td>${escapeHTML(b.produit)}</td>
      <td>${fmt(b.volume_livre_l)} L / ${fmt(b.volume_charge_l)} L</td>
      <td><span class="pill">${escapeHTML(b.statut_livraison)}</span></td>
      <td><span class="pill ${b.statut_validation === "VALIDE" ? "good" : b.statut_validation === "A_CORRIGER" ? "bad" : ""}">${escapeHTML(b.statut_validation)}</span></td>
      <td>${escapeHTML(b.reference_facture)}</td>
      <td>${b.anomalie ? '<span class="pill bad">Anomalie</span>' : "—"}</td>
      <td><button class="btn small" type="button" data-id="${b.bl_id}">Détail</button></td>
    </tr>
  `).join("");

  document.querySelectorAll("[data-id]").forEach(btn =>
    btn.addEventListener("click", () => openDetail(Number(btn.dataset.id)))
  );
}

// Même règle d'habilitation appelée par l'interface et le test T06.
function canAccessBL(bl, profile = CURRENT_PROFILE) {
  if (!bl) return false;
  if (profile.type === "ADMIN" || profile.type === "CONTROLEUR") return true;
  if (profile.type === "CHAUFFEUR") {
    return Boolean(bl.chauffeur_id) && bl.chauffeur_id === profile.id;
  }
  return false;
}

function showDenied() {
  $("detail").classList.add("hidden");
  setView("denied");
  $("denied").scrollIntoView({ behavior: "smooth", block: "center" });
}

function openDetail(id) {
  const bl = state.data.find(x => x.bl_id === id);
  if (!bl) return false;

  if (!canAccessBL(bl)) {
    showDenied();
    return false;
  }

  $("denied").classList.add("hidden");
  $("detail-title").textContent = `Détail — ${bl.numero_bl}`;

  const fields = {
    Identifiant: bl.numero_bl,
    Client: `${bl.client_id} — ${bl.client_libelle}`,
    Mission: "Non disponible dans la source",
    "Date départ": bl.date_depart,
    "Date livraison": bl.date_livraison,
    Produit: bl.produit,
    Chauffeur: bl.chauffeur_id,
    Véhicule: bl.vehicule_id,
    "Volume chargé": `${fmt(bl.volume_charge_l)} L`,
    "Volume livré": `${fmt(bl.volume_livre_l)} L`,
    "Statut livraison": bl.statut_livraison,
    "Validation documentaire": bl.statut_validation,
    "Référence facture": bl.reference_facture,
    Anomalie: bl.details
  };

  $("detail-content").innerHTML = Object.entries(fields)
    .map(([key, value]) =>
      `<article><small>${escapeHTML(key)}</small><b>${escapeHTML(value)}</b></article>`
    ).join("");

  $("detail").classList.remove("hidden");
  return true;
}

function reset() {
  ["search", "client", "product", "delivery", "validation", "from", "to"]
    .forEach(id => $(id).value = "");
  $("anomaly").checked = false;
  $("date-warning").classList.add("hidden");
}

function logTest(id, expected, obtained, pass) {
  state.tests.push({
    id, expected, obtained, pass,
    time: new Date().toLocaleString("fr-FR")
  });

  $("test-results").innerHTML = state.tests.map(t => `
    <tr>
      <td>${t.id}</td>
      <td>${escapeHTML(t.expected)}</td>
      <td>${escapeHTML(t.obtained)}</td>
      <td><span class="pill ${t.pass ? "good" : "bad"}">${t.pass ? "Conforme" : "Écart"}</span></td>
      <td>${escapeHTML(t.time)}</td>
    </tr>
  `).join("");
}

async function runTests() {
  if (!state.data.length) {
    $("test-results").innerHTML =
      '<tr><td colspan="5">Tests impossibles : le mock local n’est pas chargé.</td></tr>';
    return;
  }

  state.tests = [];
  $("test-results").innerHTML =
    '<tr><td colspan="5">Exécution des scénarios…</td></tr>';

  const all = state.data;

  // T01 : nombre de lignes réellement présentes dans le mock local.
  logTest(
    "T01",
    `Liste nominale : ${MOCK_META.row_count} lignes du mock local`,
    `${all.length} ligne(s) chargée(s)`,
    all.length === MOCK_META.row_count && all.length > 0
  );

  // T02 : recherche d'un identifiant présent une seule fois dans le mock.
  const one = filterRows(all, {
    q: "sim-bl-0001", client: "", product: "", delivery: "",
    validation: "", from: "", to: "", anomaly: false
  });
  logTest(
    "T02", "Recherche SIM-BL-0001 : une ligne",
    `${one ? one.length : 0} ligne(s) retournée(s)`,
    !!one && one.length === 1
  );

  // T03 : CLI-002 est bien l'identifiant du client dans le mock local.
  const combo = filterRows(all, {
    q: "", client: "CLI-002", product: "", delivery: "",
    validation: "", from: "", to: "", anomaly: true
  });
  logTest(
    "T03", "Mock local : client CLI-002 ET anomalie = 1 ligne",
    `${combo ? combo.length : 0} ligne(s) retournée(s)`,
    !!combo && combo.length === 1
  );

  // T04 : recherche d'un identifiant absent.
  const none = filterRows(all, {
    q: "sim-bl-9999", client: "", product: "", delivery: "",
    validation: "", from: "", to: "", anomaly: false
  });
  logTest(
    "T04", "Recherche SIM-BL-9999 : aucun résultat",
    `${none ? none.length : 0} ligne(s) retournée(s)`,
    !!none && none.length === 0
  );

  // T05 : vérifie le rejet contrôlé de la fonction de chargement.
  const previousError = state.error;
  let errorCaught = false;
  state.error = true;
  try {
    await loadBL();
  } catch (e) {
    errorCaught = e.message.includes("mock local indisponible");
  } finally {
    state.error = previousError;
  }
  logTest(
    "T05", "loadBL() doit rejeter avec une erreur contrôlée",
    errorCaught ? "Rejet attendu intercepté par le test" : "Aucun rejet intercepté",
    errorCaught
  );

  // T06 : dans le mock local, SIM-BL-0001 appartient à SIM-CHF-01,
  // alors que le profil de test est SIM-CHF-02.
  const target = all.find(x => x.numero_bl === "SIM-BL-0001");
  const accessGranted = canAccessBL(target, CURRENT_PROFILE);
  logTest(
    "T06",
    "Mock local : SIM-CHF-02 refusé sur SIM-BL-0001 (SIM-CHF-01)",
    accessGranted ? "Accès autorisé à tort" : "Accès refusé par la règle d’habilitation",
    !!target && !accessGranted
  );

  render();
  if (target && !accessGranted) showDenied();
}

$("retry").addEventListener("click", () => {
  state.error = false;
  refresh();
});
$("simulate-error").addEventListener("click", () => {
  state.error = true;
  refresh();
});
$("reset").addEventListener("click", () => {
  reset();
  render();
});
$("close-detail").addEventListener("click", () =>
  $("detail").classList.add("hidden")
);
$("close-denied").addEventListener("click", () => {
  $("denied").classList.add("hidden");
  render();
});
["search", "client", "product", "delivery", "validation", "from", "to", "anomaly"]
  .forEach(id => $(id).addEventListener("input", render));

$("try-denied").addEventListener("click", () => {
  const target = state.data.find(x => x.numero_bl === "SIM-BL-0001");
  if (target) openDetail(target.bl_id);
});
$("run-tests").addEventListener("click", runTests);

refresh();

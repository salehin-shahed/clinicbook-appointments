"use strict";
/* ClinicBook — appointment booking for clinics.
   Pure HTML/CSS/JS demo: availability is generated deterministically so the
   diary always looks realistic, and your bookings persist in localStorage. */

const $ = (id) => document.getElementById(id);
const money = (n) => "£" + n.toFixed(2).replace(/\.00$/, "");
const pad = (n) => String(n).padStart(2, "0");
const isoOf = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const dateOf = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const c = new Date(d); c.setDate(c.getDate() + n); return c; };
const prettyDate = (iso) => dateOf(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const shortDate = (iso) => dateOf(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const toMins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const toTime = (mins) => pad(Math.floor(mins / 60)) + ":" + pad(mins % 60);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* Deterministic hash so the same slot is always booked/free on every visit. */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}

const state = {
  practitionerId: PRACTITIONERS[0].id,
  treatmentId: null,
  date: null,
  time: null,
  search: "",
  specialty: "",
  sort: "rating",
  adminSearch: ""
};

const practitioner = () => PRACTITIONERS.find((p) => p.id === state.practitionerId);
const treatment = () => TREATMENTS.find((t) => t.id === state.treatmentId);
const treatmentsFor = (p) => TREATMENTS.filter((t) => t.specialty === p.specialty);
const startingFee = (p) => Math.min(...treatmentsFor(p).map((t) => t.price));

/* ---------- availability ---------- */
function openingHours(iso) {
  const day = dateOf(iso).getDay(); // 0 Sun … 6 Sat
  if (day === 0) return null;
  if (day === 6) return { open: 9 * 60, close: 13 * 60, lunchStart: null, lunchEnd: null };
  return { open: 9 * 60, close: 17 * 60, lunchStart: 13 * 60, lunchEnd: 14 * 60 };
}

function loadBookings() {
  try { return JSON.parse(localStorage.getItem("clinicbook-v2") || "[]"); }
  catch (e) { return []; }
}
function saveBookings(list) { localStorage.setItem("clinicbook-v2", JSON.stringify(list)); }

function slotStarts(iso) {
  const hours = openingHours(iso);
  if (!hours) return [];
  const starts = [];
  for (let m = hours.open; m < hours.close; m += 30) {
    if (hours.lunchStart !== null && m >= hours.lunchStart && m < hours.lunchEnd) continue;
    starts.push(m);
  }
  return starts;
}

/* Is this start time bookable for the selected treatment duration? */
function slotState(practitionerId, iso, startMins, duration) {
  const hours = openingHours(iso);
  if (!hours) return "closed";
  const end = startMins + duration;
  if (end > hours.close) return "too-late";
  if (hours.lunchStart !== null && startMins < hours.lunchStart && end > hours.lunchStart) return "lunch";
  const now = new Date();
  if (iso === isoOf(now) && startMins <= now.getHours() * 60 + now.getMinutes()) return "past";
  // Seeded diary: ~38% of slots already taken.
  if (hash(practitionerId + "|" + iso + "|" + startMins) % 100 < 38) return "booked";
  // The visitor's own bookings block overlapping time with that practitioner.
  const clash = loadBookings().some((b) =>
    b.practitionerId === practitionerId && b.date === iso &&
    startMins < toMins(b.time) + b.duration && toMins(b.time) < end);
  if (clash) return "booked";
  return "free";
}

function freeSlots(practitionerId, iso, duration) {
  return slotStarts(iso).filter((m) => slotState(practitionerId, iso, m, duration) === "free");
}

function earliestSlot(practitionerId, duration) {
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const iso = isoOf(addDays(today, i));
    const free = freeSlots(practitionerId, iso, duration);
    if (free.length) return { date: iso, time: toTime(free[0]) };
  }
  return null;
}

function next14Days() {
  const today = new Date();
  return Array.from({ length: 14 }, (_, i) => isoOf(addDays(today, i)));
}

/* ---------- rendering: practitioners ---------- */
function visiblePractitioners() {
  const q = state.search.trim().toLowerCase();
  let list = PRACTITIONERS.filter((p) => {
    if (state.specialty && p.specialty !== state.specialty) return false;
    if (!q) return true;
    const hay = (p.name + " " + p.specialty + " " + p.role + " " +
      treatmentsFor(p).map((t) => t.name).join(" ")).toLowerCase();
    return hay.includes(q);
  });
  const firstDuration = (p) => treatmentsFor(p)[0].duration;
  if (state.sort === "rating") list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
  if (state.sort === "fee") list.sort((a, b) => startingFee(a) - startingFee(b));
  if (state.sort === "experience") list.sort((a, b) => b.experience - a.experience);
  if (state.sort === "earliest") {
    const key = (p) => { const e = earliestSlot(p.id, firstDuration(p)); return e ? e.date + e.time : "9999"; };
    list.sort((a, b) => key(a).localeCompare(key(b)));
  }
  return list;
}

function renderPractitioners() {
  const list = visiblePractitioners();
  $("noPractitioners").hidden = list.length > 0;
  $("practitionerGrid").innerHTML = list.map((p) => {
    const e = earliestSlot(p.id, treatmentsFor(p)[0].duration);
    const selected = p.id === state.practitionerId;
    return `<button type="button" class="practitioner ${selected ? "selected" : ""}" data-practitioner="${p.id}" aria-pressed="${selected}">
      ${selected ? '<span class="selected-tick" aria-hidden="true">✓</span>' : ""}
      <span class="top"><span class="avatar" style="background:linear-gradient(140deg,${p.colour},${p.colour}bb)">${p.initials}</span>
      <span><span class="name">${esc(p.name)}</span><br><span class="role">${esc(p.role)} · ${p.experience} yrs experience</span></span></span>
      <span><span class="spec-pill">${esc(p.specialty)}</span></span>
      <span class="meta"><span class="stars">★ ${p.rating.toFixed(1)}</span> (${p.reviews} reviews) · ${esc(p.room)}</span>
      <span class="meta">🌐 ${esc(p.languages)}</span>
      <span class="fee">From ${money(startingFee(p))}</span>
      <span class="next-slot ${e ? "" : "full"}">${e ? "⚡ Next: " + shortDate(e.date) + " at " + e.time : "Fully booked for 14 days"}</span>
    </button>`;
  }).join("");
  document.querySelectorAll("[data-practitioner]").forEach((btn) =>
    btn.addEventListener("click", () => selectPractitioner(btn.dataset.practitioner)));
}

function selectPractitioner(id) {
  state.practitionerId = id;
  state.treatmentId = treatmentsFor(practitioner())[0].id;
  state.time = null;
  ensureValidDate();
  renderAll();
}

/* ---------- rendering: treatments, days, slots ---------- */
function renderTreatments() {
  $("treatmentGrid").innerHTML = treatmentsFor(practitioner()).map((t) => `
    <button type="button" class="treatment ${t.id === state.treatmentId ? "selected" : ""}" data-treatment="${t.id}" aria-pressed="${t.id === state.treatmentId}">
      ${t.id === state.treatmentId ? '<span class="selected-tick" aria-hidden="true">✓</span>' : ""}
      <span class="name">${esc(t.name)}</span>
      <span class="desc">${esc(t.desc)}</span>
      <span class="price-row"><span class="price">${money(t.price)}</span><span class="dur">◷ ${t.duration} minutes</span></span>
    </button>`).join("");
  document.querySelectorAll("[data-treatment]").forEach((btn) =>
    btn.addEventListener("click", () => { state.treatmentId = btn.dataset.treatment; state.time = null; ensureValidDate(); renderAll(); }));
}

function ensureValidDate() {
  const days = next14Days();
  if (!state.date || !days.includes(state.date) || !openingHours(state.date)) {
    state.date = days.find((iso) => openingHours(iso)) || days[0];
  }
}

function renderDays() {
  const dur = treatment().duration;
  $("dayStrip").innerHTML = next14Days().map((iso) => {
    const d = dateOf(iso);
    const open = openingHours(iso);
    const free = open ? freeSlots(state.practitionerId, iso, dur).length : 0;
    return `<button type="button" class="day ${iso === state.date ? "selected" : ""}" data-day="${iso}" ${open ? "" : "disabled"} aria-pressed="${iso === state.date}">
      ${iso === isoOf(new Date()) ? '<span class="today-tag">Today</span>' : ""}
      <span class="dow">${d.toLocaleDateString("en-GB", { weekday: "short" })}</span>
      <span class="dnum">${d.getDate()}</span>
      <span class="mon">${d.toLocaleDateString("en-GB", { month: "short" })}</span>
      <span class="free">${open ? (free ? free + " free" : "Full") : "Closed"}</span>
    </button>`;
  }).join("");
  document.querySelectorAll("[data-day]").forEach((btn) =>
    btn.addEventListener("click", () => { state.date = btn.dataset.day; state.time = null; renderAll(); }));
}

function renderSlots() {
  const dur = treatment().duration;
  const starts = slotStarts(state.date);
  let freeCount = 0;
  let lastPeriod = "";
  $("slotGrid").innerHTML = starts.map((m) => {
    const s = slotState(state.practitionerId, state.date, m, dur);
    const t = toTime(m);
    if (s === "free") freeCount++;
    const label = s === "booked" ? t + " booked" : s === "past" ? t + " past" : t;
    const period = m < 12 * 60 ? "Morning" : m < 17 * 60 ? "Afternoon" : "Evening";
    const heading = period !== lastPeriod ? `<span class="slot-period">${period}</span>` : "";
    lastPeriod = period;
    return heading + `<button type="button" class="slot ${state.time === t ? "selected" : ""}" data-slot="${t}" ${s === "free" ? "" : "disabled"} aria-pressed="${state.time === t}" aria-label="${label}">${state.time === t ? "✓ " : ""}${t}</button>`;
  }).join("");
  document.querySelectorAll("[data-slot]").forEach((btn) =>
    btn.addEventListener("click", () => { state.time = btn.dataset.slot; renderAll(); }));
  $("slotMessage").textContent = freeCount
    ? freeCount + " appointment" + (freeCount === 1 ? "" : "s") + " available with " + practitioner().name + " on " + shortDate(state.date) + "."
    : "No " + dur + "-minute appointments left on " + shortDate(state.date) + " — try the earliest-slot button below.";
}

/* ---------- summary ---------- */
function renderSummary() {
  const p = practitioner(), t = treatment();
  const deposit = Math.round(t.price * CLINIC.depositRate);
  const rows = [
    ["Practitioner", p.name + " · " + p.role],
    ["Treatment", t.name],
    ["When", state.time ? prettyDate(state.date) + " at " + state.time : shortDate(state.date) + " — pick a time"],
    ["Duration", t.duration + " minutes"],
    ["Location", CLINIC.name + ", " + CLINIC.address],
    ["Treatment fee", money(t.price)],
    ["Deposit to secure slot", money(deposit)]
  ];
  $("summaryList").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
  $("summaryDue").textContent = money(t.price - deposit);
  $("confirmBtn").textContent = state.time
    ? "Confirm booking — " + shortDate(state.date) + " at " + state.time
    : "Pick a time to confirm";
}

/* ---------- booking ---------- */
function confirmationText(b) {
  const p = PRACTITIONERS.find((x) => x.id === b.practitionerId);
  const t = TREATMENTS.find((x) => x.id === b.treatmentId);
  return "Hello " + b.patient + ", your appointment is confirmed.\n" +
    "Reference: " + b.ref + "\n" +
    t.name + " with " + p.name + " (" + p.role + ")\n" +
    prettyDate(b.date) + " at " + b.time + " (" + t.duration + " minutes)\n" +
    CLINIC.name + ", " + CLINIC.address + "\n" +
    "Fee " + money(t.price) + " · deposit paid " + money(b.deposit) + " · " + money(t.price - b.deposit) + " due at the clinic.\n" +
    "Need to change it? Call " + CLINIC.phone + " at least 24 hours before.";
}

function validateForm() {
  const name = $("patientName").value.trim();
  const phone = $("patientPhone").value.trim();
  const email = $("patientEmail").value.trim();
  let ok = true;
  $("errName").textContent = name.length >= 2 ? "" : "Please enter your full name.";
  if (name.length < 2) ok = false;
  const digits = phone.replace(/\D/g, "");
  $("errPhone").textContent = digits.length >= 10 && digits.length <= 15 ? "" : "Enter a valid mobile number (10–15 digits).";
  if (!(digits.length >= 10 && digits.length <= 15)) ok = false;
  const emailOk = !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  $("errEmail").textContent = emailOk ? "" : "That email does not look right.";
  if (!emailOk) ok = false;
  return ok ? { name, phone, email } : null;
}

function confirmBooking(event) {
  event.preventDefault();
  $("formError").textContent = "";
  if (!state.time) { $("formError").textContent = "Please pick an available time in step 3 first."; return; }
  const details = validateForm();
  if (!details) { $("formError").textContent = "Please fix the highlighted details."; return; }
  // Re-check the slot is still free at the moment of confirming.
  if (slotState(state.practitionerId, state.date, toMins(state.time), treatment().duration) !== "free") {
    $("formError").textContent = "Sorry — that time has just been taken. Please choose another.";
    state.time = null; renderAll(); return;
  }
  const t = treatment();
  const booking = {
    ref: "CB-" + hash(details.name + state.date + state.time + Date.now()).toString(36).toUpperCase().slice(0, 6),
    practitionerId: state.practitionerId,
    treatmentId: state.treatmentId,
    date: state.date,
    time: state.time,
    duration: t.duration,
    patient: details.name,
    phone: details.phone,
    email: details.email,
    patientType: $("patientType").value,
    reason: $("patientReason").value.trim(),
    reminder: $("reminderCheck").checked,
    price: t.price,
    deposit: Math.round(t.price * CLINIC.depositRate),
    createdAt: new Date().toISOString()
  };
  const list = loadBookings();
  list.push(booking);
  saveBookings(list);
  state.time = null;
  showConfirmation(booking);
  renderAll();
  toast("Booked — reference " + booking.ref);
}

function showConfirmation(b) {
  const box = $("confirmation");
  box.hidden = false;
  box.innerHTML = `<h3>🎉 Appointment confirmed — ${esc(b.ref)}</h3>
    <p>${b.reminder ? "We will remind you the day before. " : ""}Add it to your calendar or send yourself the confirmation:</p>
    <pre>${esc(confirmationText(b))}</pre>
    <div class="actions">
      <button type="button" class="btn small" id="copyConfirmBtn">💬 Copy confirmation (WhatsApp-ready)</button>
      <button type="button" class="btn small" id="downloadIcsBtn">📅 Download calendar file (.ics)</button>
    </div>`;
  $("copyConfirmBtn").addEventListener("click", () => copyText(confirmationText(b), "Confirmation copied — paste it into WhatsApp or email."));
  $("downloadIcsBtn").addEventListener("click", () => downloadIcs(b));
  box.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function downloadIcs(b) {
  const p = PRACTITIONERS.find((x) => x.id === b.practitionerId);
  const t = TREATMENTS.find((x) => x.id === b.treatmentId);
  const start = dateOf(b.date); start.setHours(...b.time.split(":").map(Number), 0, 0);
  const end = new Date(start.getTime() + t.duration * 60000);
  const fmt = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "T" + pad(d.getHours()) + pad(d.getMinutes()) + "00";
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ClinicBook//EN", "BEGIN:VEVENT",
    "UID:" + b.ref + "@clinicbook", "DTSTART:" + fmt(start), "DTEND:" + fmt(end),
    "SUMMARY:" + t.name + " with " + p.name,
    "LOCATION:" + CLINIC.name + "\\, " + CLINIC.address,
    "DESCRIPTION:Booking reference " + b.ref, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  download("clinicbook-" + b.ref + ".ics", ics, "text/calendar");
  toast("Calendar file downloaded.");
}

function download(filename, content, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function copyText(text, message) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast(message), () => toast("Copy failed — select the text manually."));
  } else {
    toast("Copy is not available in this browser — select the text manually.");
  }
}

let toastTimer = null;
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3400);
}

/* ---------- my bookings ---------- */
function isPast(b) {
  const now = new Date();
  return b.date < isoOf(now) || (b.date === isoOf(now) && toMins(b.time) <= now.getHours() * 60 + now.getMinutes());
}

function renderMyBookings() {
  const list = loadBookings().slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (!list.length) {
    $("myBookings").innerHTML = `<p class="empty">No bookings yet. Pick a practitioner above and your confirmed appointments will appear here.</p>`;
    return;
  }
  $("myBookings").innerHTML = list.map((b) => {
    const p = PRACTITIONERS.find((x) => x.id === b.practitionerId);
    const t = TREATMENTS.find((x) => x.id === b.treatmentId);
    const past = isPast(b);
    return `<div class="booking-row">
      <div>
        <span class="ref">${esc(b.ref)}</span>
        <span class="pill ${past ? "past" : "upcoming"}">${past ? "Past" : "Upcoming"}</span>
        <div class="when">${esc(t.name)} with ${esc(p.name)}</div>
        <div class="meta">${prettyDate(b.date)} at ${b.time} · ${t.duration} min · ${esc(p.room)} · fee ${money(b.price)} (deposit ${money(b.deposit)})</div>
        <div class="meta">Patient: ${esc(b.patient)} · ${esc(b.patientType)}${b.reminder ? " · reminder on" : ""}</div>
      </div>
      <div class="actions">
        <button type="button" class="btn ghost small" data-copy="${esc(b.ref)}">Copy confirmation</button>
        ${past ? "" : `<button type="button" class="btn danger small" data-cancel="${esc(b.ref)}">Cancel booking</button>`}
      </div>
    </div>`;
  }).join("");
  document.querySelectorAll("[data-cancel]").forEach((btn) =>
    btn.addEventListener("click", () => {
      saveBookings(loadBookings().filter((b) => b.ref !== btn.dataset.cancel));
      toast("Booking " + btn.dataset.cancel + " cancelled — the slot is free again.");
      renderAll();
    }));
  document.querySelectorAll("[data-copy]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const b = loadBookings().find((x) => x.ref === btn.dataset.copy);
      if (b) copyText(confirmationText(b), "Confirmation copied.");
    }));
}

/* ---------- clinic day view (staff demo) ---------- */
function seededDayAppointments(iso) {
  if (!openingHours(iso)) return [];
  const rows = [];
  PRACTITIONERS.forEach((p) => {
    slotStarts(iso).forEach((m) => {
      if (hash(p.id + "|" + iso + "|" + m) % 100 < 38) {
        const options = treatmentsFor(p);
        const t = options[hash(p.id + iso + m + "t") % options.length];
        rows.push({
          time: toTime(m), practitioner: p, treatment: t,
          patient: SEEDED_PATIENTS[hash(p.id + iso + m + "n") % SEEDED_PATIENTS.length],
          price: t.price, mine: false, ref: ""
        });
      }
    });
  });
  return rows;
}

function dayAppointments(iso) {
  const seeded = seededDayAppointments(iso);
  const mine = loadBookings().filter((b) => b.date === iso).map((b) => ({
    time: b.time,
    practitioner: PRACTITIONERS.find((p) => p.id === b.practitionerId),
    treatment: TREATMENTS.find((t) => t.id === b.treatmentId),
    patient: b.patient, price: b.price, mine: true, ref: b.ref
  }));
  return seeded.concat(mine).sort((a, b) => a.time.localeCompare(b.time) || a.practitioner.name.localeCompare(b.practitioner.name));
}

function renderAdmin() {
  const iso = $("adminDate").value || isoOf(new Date());
  const rows = dayAppointments(iso);
  const totalSlots = PRACTITIONERS.reduce((sum) => sum + slotStarts(iso).length, 0);
  const revenue = rows.reduce((sum, r) => sum + r.price, 0);
  const byPractitioner = PRACTITIONERS.map((p) => ({
    p, count: rows.filter((r) => r.practitioner.id === p.id).length
  }));
  const busiest = byPractitioner.slice().sort((a, b) => b.count - a.count)[0];

  $("adminCount").textContent = rows.length;
  $("adminUtilisation").textContent = totalSlots ? Math.round((rows.length / totalSlots) * 100) + "%" : "Closed";
  $("adminRevenue").textContent = money(revenue);
  $("adminBusiest").textContent = rows.length ? busiest.p.name.replace(/^Dr /, "") + " (" + busiest.count + ")" : "—";
  drawChart(byPractitioner);

  const q = state.adminSearch.trim().toLowerCase();
  const visible = q ? rows.filter((r) => (r.patient + " " + r.practitioner.name + " " + r.treatment.name).toLowerCase().includes(q)) : rows;
  $("adminList").innerHTML = visible.length ? visible.map((r) => `
    <div class="admin-row ${r.mine ? "mine" : ""}">
      <span class="time">${r.time}</span>
      <span class="who">${esc(r.patient)}${r.mine ? " · you (" + esc(r.ref) + ")" : ""}</span>
      <span class="what">${esc(r.treatment.name)} · ${r.treatment.duration} min</span>
      <span class="room">${esc(r.practitioner.name)} · ${esc(r.practitioner.room)}</span>
      <span class="price">${money(r.price)}</span>
    </div>`).join("")
    : `<p class="empty">${openingHours(iso) ? "No appointments match that search." : "The clinic is closed on Sundays — pick another day."}</p>`;
}

function drawChart(byPractitioner) {
  const canvas = $("adminChart");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const max = Math.max(4, ...byPractitioner.map((x) => x.count));
  const padL = 44, padB = 42, padT = 26;
  const chartW = W - padL - 16, chartH = H - padT - padB;
  ctx.strokeStyle = "#e2ecf1"; ctx.fillStyle = "#8aa3b1"; ctx.font = "600 12px Inter, system-ui";
  for (let i = 0; i <= 4; i++) {
    const y = padT + chartH - (chartH * i) / 4;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - 16, y); ctx.stroke();
    ctx.fillText(String(Math.round((max * i) / 4)), 14, y + 4);
  }
  const slot = chartW / byPractitioner.length;
  byPractitioner.forEach((x, i) => {
    const barW = Math.min(72, slot * 0.58);
    const barH = (x.count / max) * chartH;
    const x0 = padL + slot * i + (slot - barW) / 2;
    const y0 = padT + chartH - barH;
    ctx.fillStyle = x.p.colour;
    ctx.beginPath();
    ctx.roundRect(x0, y0, barW, Math.max(barH, 3), [8, 8, 3, 3]);
    ctx.fill();
    ctx.fillStyle = "#0a2233"; ctx.font = "800 14px Inter, system-ui"; ctx.textAlign = "center";
    ctx.fillText(String(x.count), x0 + barW / 2, y0 - 7);
    ctx.fillStyle = "#5d7484"; ctx.font = "600 12px Inter, system-ui";
    ctx.fillText(x.p.name.replace(/^Dr /, "").split(" ").pop(), x0 + barW / 2, H - 22);
    ctx.fillText(x.p.specialty.split(" ")[0], x0 + barW / 2, H - 7);
    ctx.textAlign = "left";
  });
  ctx.fillStyle = "#0a2233"; ctx.font = "800 13px Inter, system-ui";
  ctx.fillText("Appointments per practitioner", padL, 16);
}

function exportCsv() {
  const iso = $("adminDate").value || isoOf(new Date());
  const rows = dayAppointments(iso);
  const lines = [["Date", "Time", "Patient", "Treatment", "Duration (min)", "Practitioner", "Room", "Fee (GBP)", "Source"]]
    .concat(rows.map((r) => [iso, r.time, r.patient, r.treatment.name, r.treatment.duration, r.practitioner.name, r.practitioner.room, r.price, r.mine ? "Online booking " + r.ref : "Clinic diary"]));
  const csv = lines.map((row) => row.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(",")).join("\n");
  download("clinicbook-day-" + iso + ".csv", csv, "text/csv");
  toast("Day list exported (" + rows.length + " appointments).");
}

/* ---------- hero stats & wiring ---------- */
function renderHeroStats() {
  $("statPractitioners").textContent = PRACTITIONERS.length;
  $("statTreatments").textContent = TREATMENTS.length;
  let free = 0;
  next14Days().forEach((iso) => PRACTITIONERS.forEach((p) => { free += freeSlots(p.id, iso, 30).length; }));
  $("statSlots").textContent = free;
}

function renderAll() {
  renderPractitioners();
  renderTreatments();
  renderDays();
  renderSlots();
  renderSummary();
  renderMyBookings();
  renderAdmin();
  renderHeroStats();
}

function init() {
  const specialties = [...new Set(PRACTITIONERS.map((p) => p.specialty))];
  $("specialtyFilter").innerHTML = `<option value="">All specialties</option>` +
    specialties.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
  state.treatmentId = treatmentsFor(practitioner())[0].id;
  ensureValidDate();
  $("adminDate").value = isoOf(new Date());

  $("searchInput").addEventListener("input", (e) => { state.search = e.target.value; renderPractitioners(); });
  $("specialtyFilter").addEventListener("change", (e) => { state.specialty = e.target.value; renderPractitioners(); });
  $("sortSelect").addEventListener("change", (e) => { state.sort = e.target.value; renderPractitioners(); });
  $("earliestBtn").addEventListener("click", () => {
    const e = earliestSlot(state.practitionerId, treatment().duration);
    if (!e) { toast("No free slots in the next 14 days for this treatment."); return; }
    state.date = e.date; state.time = e.time; renderAll();
    toast("Earliest slot: " + shortDate(e.date) + " at " + e.time + " with " + practitioner().name + ".");
  });
  $("bookingForm").addEventListener("submit", confirmBooking);
  ["patientName", "patientPhone", "patientEmail"].forEach((id) =>
    $(id).addEventListener("input", () => { if ($("formError").textContent) validateForm(); }));
  $("clearPastBtn").addEventListener("click", () => {
    const before = loadBookings().length;
    saveBookings(loadBookings().filter((b) => !isPast(b)));
    toast(before === loadBookings().length ? "No past bookings to clear." : "Past bookings cleared.");
    renderAll();
  });
  $("adminDate").addEventListener("change", renderAdmin);
  $("adminSearch").addEventListener("input", (e) => { state.adminSearch = e.target.value; renderAdmin(); });
  $("exportCsvBtn").addEventListener("click", exportCsv);
  renderAll();
}

document.addEventListener("DOMContentLoaded", init);

/* Clickable progress steps: scroll to section + active state */
(function(){
  var btns=[].slice.call(document.querySelectorAll('.progress-btn'));
  if(!btns.length) return;
  function setActive(id){
    btns.forEach(function(b){
      var on=b.getAttribute('data-scroll')===id;
      b.parentElement.classList.toggle('active',on);
      if(on) b.setAttribute('aria-current','step'); else b.removeAttribute('aria-current');
    });
  }
  btns.forEach(function(b){
    b.addEventListener('click',function(){
      var el=document.getElementById(b.getAttribute('data-scroll'));
      if(!el) return;
      setActive(el.id);
      el.scrollIntoView({behavior:'smooth',block:'start'});
    });
  });
  if('IntersectionObserver' in window){
    var obs=new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(e.isIntersecting) setActive(e.target.id); });
    },{rootMargin:'-30% 0px -55% 0px'});
    btns.forEach(function(b){ var el=document.getElementById(b.getAttribute('data-scroll')); if(el) obs.observe(el); });
  }
})();

/* Mobile hamburger menu */
(function(){
  var btn=document.getElementById('menuBtn'),menu=document.getElementById('mobileMenu');
  if(!btn||!menu)return;
  function set(open){menu.hidden=!open;btn.classList.toggle('open',open);btn.setAttribute('aria-expanded',String(open));btn.setAttribute('aria-label',open?'Close menu':'Open menu');}
  btn.addEventListener('click',function(){set(menu.hidden);});
  menu.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){set(false);});});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')set(false);});
})();

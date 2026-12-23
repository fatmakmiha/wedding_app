// Noces & Sens — Fiche prestataire : calendrier de réservation

// ---------- Navigation (menu mobile, identique à index) ----------
const nav = document.getElementById('nav');
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
  nav.classList.toggle('nav--solid', window.scrollY > 40);
}, { passive: true });

burger.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  burger.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
});
navLinks.querySelectorAll('a').forEach((a) =>
  a.addEventListener('click', () => {
    navLinks.classList.remove('open');
    burger.classList.remove('open');
  })
);

// ---------- Calendrier ----------
const calGrid = document.getElementById('calGrid');
const calMonth = document.getElementById('calMonth');
const calPrev = document.getElementById('calPrev');
const calNext = document.getElementById('calNext');
const slotStep = document.getElementById('slotStep');
const slotsEl = document.getElementById('slots');
const summaryStep = document.getElementById('summaryStep');
const summaryEl = document.getElementById('summary');
const doneStep = document.getElementById('doneStep');
const doneText = document.getElementById('doneText');

const today = new Date();
today.setHours(0, 0, 0, 0);

let viewYear = today.getFullYear();
let viewMonth = today.getMonth(); // 0-indexed
let selectedDate = null; // Date
let selectedSlot = null; // "14h00"

const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

// Hash déterministe par date → même résultat à chaque affichage
function hashDate(d) {
  return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
}
function pseudoRandom(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

// Une date est "occupée" ~30 % du temps (davantage le week-end)
function isBusy(d) {
  const seed = hashDate(d);
  const weekend = d.getDay() === 0 || d.getDay() === 6 ? 0.15 : 0;
  return pseudoRandom(seed) < 0.3 + weekend;
}

// Un créneau horaire est indisponible ~20 % du temps
function isSlotBusy(date, slotHour) {
  const seed = hashDate(date) * 100 + slotHour;
  return pseudoRandom(seed) < 0.2;
}

function renderCalendar() {
  calMonth.textContent = `${MONTHS[viewMonth]} ${viewYear}`;
  calGrid.innerHTML = '';

  const firstDay = new Date(viewYear, viewMonth, 1);
  // Lundi = premier jour de la semaine
  let startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  for (let i = 0; i < startOffset; i++) {
    calGrid.appendChild(makeDay(''));
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(viewYear, viewMonth, d);
    calGrid.appendChild(makeDay(d, date));
  }
}

function makeDay(label, date) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cal__day';
  btn.textContent = label;

  if (!date) {
    btn.classList.add('cal__day--empty');
    btn.disabled = true;
    return btn;
  }

  if (date < today) {
    btn.classList.add('cal__day--past');
    btn.disabled = true;
    return btn;
  }

  if (isBusy(date)) {
    btn.classList.add('cal__day--busy');
    btn.disabled = true;
    return btn;
  }

  btn.classList.add('cal__day--free');
  if (
    selectedDate &&
    date.getFullYear() === selectedDate.getFullYear() &&
    date.getMonth() === selectedDate.getMonth() &&
    date.getDate() === selectedDate.getDate()
  ) {
    btn.classList.add('cal__day--selected');
  }
  btn.addEventListener('click', () => selectDate(date));
  return btn;
}

calPrev.addEventListener('click', () => shiftMonth(-1));
calNext.addEventListener('click', () => shiftMonth(1));

function shiftMonth(delta) {
  viewMonth += delta;
  if (viewMonth < 0) { viewMonth = 11; viewYear--; }
  if (viewMonth > 11) { viewMonth = 0; viewYear++; }
  renderCalendar();
}

// ---------- Sélection date → créneaux ----------
function selectDate(date) {
  selectedDate = date;
  selectedSlot = null;
  renderCalendar();
  renderSlots();
  slotStep.hidden = false;
  summaryStep.hidden = true;
  doneStep.hidden = true;
  document.getElementById('reserver').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function renderSlots() {
  slotsEl.innerHTML = '';
  // Créneaux de 10h à 18h
  for (let h = 10; h <= 18; h++) {
    const label = `${h}h00`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slot';
    btn.textContent = label;

    if (isSlotBusy(selectedDate, h)) {
      btn.disabled = true;
    } else {
      if (selectedSlot === label) btn.classList.add('slot--selected');
      btn.addEventListener('click', () => selectSlot(label, btn));
    }
    slotsEl.appendChild(btn);
  }
}

function selectSlot(label, btn) {
  selectedSlot = label;
  slotsEl.querySelectorAll('.slot').forEach((s) => s.classList.remove('slot--selected'));
  btn.classList.add('slot--selected');
  renderSummary();
  summaryStep.hidden = false;
}

function renderSummary() {
  const fmt = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  summaryEl.innerHTML = `
    <div><span>Date</span><span>${fmt.format(selectedDate)}</span></div>
    <div><span>Créneau</span><span>${selectedSlot}</span></div>
    <div><span>Lieu</span><span>Domaine des Roseraies</span></div>
    <div><span>Estimation</span><span>à partir de 4 900 Dt</span></div>
  `;
}

// ---------- Soumission ----------
document.getElementById('reserveForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const fmt = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
  doneText.textContent =
    `Votre demande de réservation pour le ${fmt.format(selectedDate)} à ${selectedSlot} ` +
    `a bien été transmise au Domaine des Roseraies. Vous recevrez une confirmation sous 24 h.`;
  summaryStep.hidden = true;
  slotStep.hidden = true;
  doneStep.hidden = false;
});

renderCalendar();

const STORAGE_KEY = "logopedia-citas-v1";
const PROFESSIONAL_NAME = "Rebeca Ramos Carballo";

const serviceDurations = {
  "Primera visita": 60,
  "Sesion de logopedia": 45,
  Evaluacion: 75,
  Seguimiento: 30,
  "Consulta online": 45,
};

const sampleAppointments = [
  {
    id: createId(),
    clientName: "Ana Martinez",
    clientPhone: "622 410 884",
    service: "Primera visita",
    date: formatDateInput(new Date()),
    time: "10:00",
    stylist: PROFESSIONAL_NAME,
    notes: "Valoracion inicial del lenguaje.",
  },
  {
    id: createId(),
    clientName: "Carlos Ruiz",
    clientPhone: "699 221 430",
    service: "Sesion de logopedia",
    date: formatDateInput(new Date()),
    time: "12:30",
    stylist: PROFESSIONAL_NAME,
    notes: "Trabajo de articulacion.",
  },
];

const state = {
  appointments: loadAppointments(),
  currentWeek: startOfWeek(new Date()),
  search: "",
  service: "all",
};

const elements = {
  form: document.querySelector("#appointmentForm"),
  appointmentId: document.querySelector("#appointmentId"),
  clientName: document.querySelector("#clientName"),
  clientPhone: document.querySelector("#clientPhone"),
  service: document.querySelector("#service"),
  date: document.querySelector("#date"),
  time: document.querySelector("#time"),
  stylist: document.querySelector("#stylist"),
  notes: document.querySelector("#notes"),
  cancelEdit: document.querySelector("#cancelEdit"),
  editingLabel: document.querySelector("#editingLabel"),
  calendarGrid: document.querySelector("#calendarGrid"),
  appointmentList: document.querySelector("#appointmentList"),
  weekTitle: document.querySelector("#weekTitle"),
  todayCount: document.querySelector("#todayCount"),
  weekCount: document.querySelector("#weekCount"),
  listCount: document.querySelector("#listCount"),
  prevWeek: document.querySelector("#prevWeek"),
  nextWeek: document.querySelector("#nextWeek"),
  todayButton: document.querySelector("#todayButton"),
  searchInput: document.querySelector("#searchInput"),
  serviceFilter: document.querySelector("#serviceFilter"),
  template: document.querySelector("#appointmentCardTemplate"),
};

elements.date.value = formatDateInput(new Date());
elements.time.value = "09:00";
elements.stylist.value = PROFESSIONAL_NAME;

elements.form.addEventListener("submit", handleSubmit);
elements.cancelEdit.addEventListener("click", resetForm);
elements.prevWeek.addEventListener("click", () => moveWeek(-1));
elements.nextWeek.addEventListener("click", () => moveWeek(1));
elements.todayButton.addEventListener("click", () => {
  state.currentWeek = startOfWeek(new Date());
  elements.date.value = formatDateInput(new Date());
  render();
});
elements.searchInput.addEventListener("input", (event) => {
  state.search = event.target.value.trim().toLowerCase();
  render();
});
elements.serviceFilter.addEventListener("change", (event) => {
  state.service = event.target.value;
  render();
});

render();

function handleSubmit(event) {
  event.preventDefault();

  const appointment = {
    id: elements.appointmentId.value || createId(),
    clientName: elements.clientName.value.trim(),
    clientPhone: elements.clientPhone.value.trim(),
    service: elements.service.value,
    date: elements.date.value,
    time: elements.time.value,
    stylist: PROFESSIONAL_NAME,
    notes: elements.notes.value.trim(),
  };

  const conflict = state.appointments.find((item) => {
    return (
      item.id !== appointment.id &&
      item.date === appointment.date &&
      item.time === appointment.time &&
      item.stylist === appointment.stylist
    );
  });

  if (conflict) {
    alert(`${appointment.stylist} ya tiene una cita a esa hora.`);
    return;
  }

  const existingIndex = state.appointments.findIndex((item) => item.id === appointment.id);
  if (existingIndex >= 0) {
    state.appointments[existingIndex] = appointment;
  } else {
    state.appointments.push(appointment);
  }

  state.currentWeek = startOfWeek(parseDate(appointment.date));
  saveAppointments();
  resetForm();
  render();
}

function render() {
  renderWeekTitle();
  renderCalendar();
  renderList();
  renderStats();
}

function renderWeekTitle() {
  const weekEnd = addDays(state.currentWeek, 6);
  elements.weekTitle.textContent = `${formatShortDate(state.currentWeek)} - ${formatShortDate(weekEnd)}`;
}

function renderCalendar() {
  elements.calendarGrid.innerHTML = "";
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(state.currentWeek, index));
  const appointments = filteredAppointments();

  weekDays.forEach((day) => {
    const dayKey = formatDateInput(day);
    const column = document.createElement("section");
    column.className = "day-column";

    const header = document.createElement("div");
    header.className = `day-header${isSameDate(day, new Date()) ? " is-today" : ""}`;
    header.innerHTML = `<strong>${weekdayName(day)}</strong><span>${formatShortDate(day)}</span>`;

    const body = document.createElement("div");
    body.className = "day-body";

    const dayAppointments = appointments
      .filter((appointment) => appointment.date === dayKey)
      .sort(sortByDateTime);

    if (dayAppointments.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-day";
      empty.textContent = "Sin citas programadas.";
      body.append(empty);
    } else {
      dayAppointments.forEach((appointment) => {
        const chip = document.createElement("button");
        chip.className = "appointment-chip";
        chip.type = "button";
        chip.dataset.service = appointment.service;
        chip.innerHTML = `
          <strong>${escapeHtml(appointment.time)} - ${escapeHtml(appointment.clientName)}</strong>
          <span>${escapeHtml(appointment.service)} con ${escapeHtml(appointment.stylist)}</span>
        `;
        chip.addEventListener("click", () => editAppointment(appointment.id));
        body.append(chip);
      });
    }

    column.append(header, body);
    elements.calendarGrid.append(column);
  });
}

function renderList() {
  const upcoming = filteredAppointments()
    .filter((appointment) => toDateTime(appointment) >= startOfDay(new Date()))
    .sort(sortByDateTime)
    .slice(0, 8);

  elements.appointmentList.innerHTML = "";
  elements.listCount.textContent = `${upcoming.length} ${upcoming.length === 1 ? "cita" : "citas"}`;

  if (upcoming.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No hay citas proximas con los filtros actuales.";
    elements.appointmentList.append(empty);
    return;
  }

  upcoming.forEach((appointment) => {
    const card = elements.template.content.firstElementChild.cloneNode(true);
    card.querySelector(".card-time").innerHTML = `${appointment.time}<br><small>${formatShortDate(parseDate(appointment.date))}</small>`;
    card.querySelector("h3").textContent = appointment.clientName;
    card.querySelector(".service-pill").textContent = appointment.service;
    card.querySelector(".card-meta").textContent = `${appointment.stylist} - ${serviceDurations[appointment.service]} min - ${appointment.clientPhone || "Sin telefono"}`;
    card.querySelector(".card-notes").textContent = appointment.notes || "Sin notas";
    card.querySelector(".edit-button").addEventListener("click", () => editAppointment(appointment.id));
    card.querySelector(".delete-button").addEventListener("click", () => deleteAppointment(appointment.id));
    elements.appointmentList.append(card);
  });
}

function renderStats() {
  const todayKey = formatDateInput(new Date());
  const weekEnd = addDays(state.currentWeek, 6);
  const currentWeekAppointments = state.appointments.filter((appointment) => {
    const date = parseDate(appointment.date);
    return date >= state.currentWeek && date <= weekEnd;
  });

  elements.todayCount.textContent = state.appointments.filter((appointment) => appointment.date === todayKey).length;
  elements.weekCount.textContent = currentWeekAppointments.length;
}

function editAppointment(id) {
  const appointment = state.appointments.find((item) => item.id === id);
  if (!appointment) return;

  elements.appointmentId.value = appointment.id;
  elements.clientName.value = appointment.clientName;
  elements.clientPhone.value = appointment.clientPhone;
  elements.service.value = appointment.service;
  elements.date.value = appointment.date;
  elements.time.value = appointment.time;
  elements.stylist.value = PROFESSIONAL_NAME;
  elements.notes.value = appointment.notes;
  elements.cancelEdit.hidden = false;
  elements.editingLabel.textContent = "Editando cita";
  elements.clientName.focus();
}

function deleteAppointment(id) {
  const appointment = state.appointments.find((item) => item.id === id);
  if (!appointment || !confirm(`Eliminar la cita de ${appointment.clientName}?`)) return;

  state.appointments = state.appointments.filter((item) => item.id !== id);
  saveAppointments();
  resetForm();
  render();
}

function resetForm() {
  elements.form.reset();
  elements.appointmentId.value = "";
  elements.date.value = formatDateInput(new Date());
  elements.time.value = "09:00";
  elements.stylist.value = PROFESSIONAL_NAME;
  elements.cancelEdit.hidden = true;
  elements.editingLabel.textContent = "Reserva rapida";
}

function moveWeek(direction) {
  state.currentWeek = addDays(state.currentWeek, direction * 7);
  render();
}

function filteredAppointments() {
  return state.appointments.filter((appointment) => {
    const haystack = `${appointment.clientName} ${appointment.clientPhone} ${appointment.service} ${appointment.stylist} ${appointment.notes}`.toLowerCase();
    const matchesSearch = !state.search || haystack.includes(state.search);
    const matchesService = state.service === "all" || appointment.service === state.service;
    return matchesSearch && matchesService;
  });
}

function loadAppointments() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return sampleAppointments;

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : sampleAppointments;
  } catch {
    return sampleAppointments;
  }
}

function saveAppointments() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.appointments));
}

function startOfWeek(date) {
  const copy = startOfDay(date);
  const day = copy.getDay() || 7;
  copy.setDate(copy.getDate() - day + 1);
  return copy;
}

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function parseDate(value) {
  return new Date(`${value}T00:00:00`);
}

function toDateTime(appointment) {
  return new Date(`${appointment.date}T${appointment.time}:00`);
}

function sortByDateTime(a, b) {
  return toDateTime(a) - toDateTime(b);
}

function isSameDate(a, b) {
  return formatDateInput(a) === formatDateInput(b);
}

function formatDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatShortDate(date) {
  return new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short" }).format(date);
}

function weekdayName(date) {
  return new Intl.DateTimeFormat("es-ES", { weekday: "long" }).format(date);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `cita-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

(function () {
  const page = document.querySelector('.dashboard-page');
  if (!page) return;

  const locale = 'pt-BR';
  const today = startOfDay(new Date());
  const API_BASE = typeof API_URL !== 'undefined' ? API_URL : '/api';
  const userId = window.SessionManager?.getOrCreateUserId();
  const state = {
    classes: [],
    events: [],
    monthCursor: new Date(today.getFullYear(), today.getMonth(), 1),
  };

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function toIso(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function fromIso(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    if (!match) return new Date(NaN);
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    })[character]);
  }

  async function api(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': userId,
        ...(options.headers || {}),
      },
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || payload.message || `Erro ${response.status}`);
    }
    return response.status === 204 ? null : response.json();
  }

  function classSessions() {
    return state.classes.flatMap((item) => {
      return (item.scheduleByDay || []).flatMap((day) => {
        const slots = day.slots?.length ? day.slots : [{ start: day.start, end: day.end }];
        return slots.map((slot, index) => ({
          id: `class-${item.classId}-${day.date}-${index}`,
          classId: item.classId,
          name: item.name,
          date: day.date,
          time: slot.start || '',
          endTime: slot.end || '',
          type: 'Aula',
          isClassSession: true,
        }));
      });
    });
  }

  function allAgendaItems() {
    return [
      ...state.events.map((event) => ({ ...event, id: event.eventId, type: 'Evento' })),
      ...classSessions(),
    ];
  }

  function startOfWeek() {
    const date = new Date(today);
    date.setDate(date.getDate() - date.getDay());
    return date;
  }

  function isInCurrentWeek(date) {
    const start = startOfWeek();
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return date >= start && date <= end;
  }

  function renderSummary() {
    const todayIso = toIso(today);
    const todayEvents = state.events.filter((event) => event.date === todayIso);
    const weekEvents = state.events.filter((event) => isInCurrentWeek(fromIso(event.date)));
    const totalScheduled = state.classes.reduce((sum, item) => sum + (Number(item.totalClasses) || 0), 0);
    const totalAbsences = state.classes.reduce((sum, item) => sum + (Number(item.absences) || 0), 0);
    const presence = totalScheduled > 0
      ? Math.max(0, Math.round(((totalScheduled - totalAbsences) / totalScheduled) * 100))
      : 100;

    document.getElementById('events-today-count').textContent = todayEvents.length;
    document.getElementById('events-week-count').textContent = weekEvents.length;
    document.getElementById('classes-count').textContent = state.classes.length;
    document.getElementById('classes-count-label').textContent = state.classes.length === 1
      ? 'Aula cadastrada'
      : 'Aulas cadastradas';
    document.getElementById('presence-rate').textContent = `${presence}%`;
  }

  function renderTodayEvents() {
    const todayIso = toIso(today);
    const events = state.events
      .filter((event) => event.date === todayIso)
      .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    const container = document.getElementById('today-events-list');
    document.getElementById('today-events-label').textContent = `${events.length} ${events.length === 1 ? 'evento' : 'eventos'}`;

    if (!events.length) {
      container.innerHTML = '<div class="empty-dashboard">Nenhum evento para hoje.</div>';
      return;
    }

    container.innerHTML = events.map((event) => {
      const className = state.classes.find((item) => item.classId === event.classId)?.name;
      return `
        <article class="timeline-item">
          <time class="timeline-time">${escapeHtml(event.time || '--:--')}</time>
          <div class="timeline-content">
            <img src="../images/book.svg" alt="">
            <h3>${escapeHtml(event.name || 'Evento')}</h3>
            <p>${escapeHtml(className || 'Sem aula vinculada')}</p>
            <span class="type-chip">Evento</span>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderWeekEvents() {
    const items = allAgendaItems()
      .filter((item) => isInCurrentWeek(fromIso(item.date)))
      .sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`));
    const container = document.getElementById('week-events-list');

    if (!items.length) {
      container.innerHTML = '<div class="empty-dashboard">Nenhum compromisso nesta semana.</div>';
      return;
    }

    container.innerHTML = items.slice(0, 4).map((item) => {
      const date = fromIso(item.date);
      const timeRange = item.time
        ? `${item.time}${item.endTime ? ` – ${item.endTime}` : ''}`
        : 'Sem horário';
      const suffix = item.isClassSession
        ? 'Aula recorrente'
        : state.classes.find((entry) => entry.classId === item.classId)?.name || 'Evento';
      return `
        <article class="week-item">
          <div class="week-date">
            <strong>${date.getDate()}</strong>
            <span>${date.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '').toUpperCase()}</span>
          </div>
          <div>
            <h3>${escapeHtml(item.name || 'Evento')}</h3>
            <p>${escapeHtml(timeRange)} · ${escapeHtml(suffix)}</p>
          </div>
          <span class="item-chip">${escapeHtml(item.type)}</span>
        </article>
      `;
    }).join('');
  }

  function renderMiniCalendar() {
    const year = state.monthCursor.getFullYear();
    const month = state.monthCursor.getMonth();
    const first = new Date(year, month, 1);
    const firstOffset = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const itemDates = new Set(allAgendaItems().map((item) => item.date));
    const days = [];

    for (let index = firstOffset - 1; index >= 0; index -= 1) {
      const date = new Date(year, month, -index);
      days.push(`<button type="button" class="mini-calendar-day is-out" disabled>${date.getDate()}</button>`);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(year, month, day);
      const iso = toIso(date);
      const classes = [
        'mini-calendar-day',
        iso === toIso(today) ? 'is-today' : '',
        itemDates.has(iso) ? 'has-items' : '',
      ].filter(Boolean).join(' ');
      days.push(`<button type="button" class="${classes}" data-date="${iso}">${day}</button>`);
    }

    const remaining = (7 - (days.length % 7)) % 7;
    for (let day = 1; day <= remaining; day += 1) {
      days.push(`<button type="button" class="mini-calendar-day is-out" disabled>${day}</button>`);
    }

    document.getElementById('mini-month-label').textContent = state.monthCursor
      .toLocaleDateString(locale, { month: 'long', year: 'numeric' })
      .replace(/^./, (character) => character.toUpperCase());
    document.getElementById('mini-calendar').innerHTML = days.join('');
    document.querySelectorAll('.mini-calendar-day[data-date]').forEach((button) => {
      button.addEventListener('click', () => {
        window.location.href = `/dashboard/calendar/?date=${encodeURIComponent(button.dataset.date)}`;
      });
    });
  }

  function renderDateLabels() {
    document.getElementById('dashboard-today').textContent = today.toLocaleDateString(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).replace(/^./, (character) => character.toUpperCase());
    document.getElementById('today-date-label').textContent = today.toLocaleDateString(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).replace(/^./, (character) => character.toUpperCase());

    const weekStart = startOfWeek();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    const first = weekStart.toLocaleDateString(locale, { day: 'numeric' });
    const last = weekEnd.toLocaleDateString(locale, { day: 'numeric', month: 'long' });
    document.getElementById('week-range-label').textContent = `${first} a ${last}`;
  }

  function render() {
    renderDateLabels();
    renderSummary();
    renderTodayEvents();
    renderWeekEvents();
    renderMiniCalendar();
  }

  function openEventModal() {
    const backdrop = document.createElement('div');
    backdrop.className = 'dashboard-modal-backdrop';
    const classOptions = state.classes.map((item) => (
      `<option value="${escapeHtml(item.classId)}">${escapeHtml(item.name)}</option>`
    )).join('');
    backdrop.innerHTML = `
      <section class="dashboard-modal" role="dialog" aria-modal="true" aria-labelledby="new-event-title">
        <h2 id="new-event-title">Adicionar evento</h2>
        <form>
          <label>Nome do evento
            <input name="name" required autocomplete="off">
          </label>
          <label>Aula
            <select name="classId" required ${state.classes.length ? '' : 'disabled'}>
              <option value="">Selecione uma aula</option>
              ${classOptions}
            </select>
          </label>
          <label>Data
            <input name="date" type="date" min="${toIso(today)}" value="${toIso(today)}" required>
          </label>
          <label>Horário
            <input name="time" type="time">
          </label>
          <div class="dashboard-modal-actions">
            <button type="button" data-action="cancel">Cancelar</button>
            <button type="submit" ${state.classes.length ? '' : 'disabled'}>Salvar</button>
          </div>
        </form>
      </section>
    `;
    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close();
    });
    backdrop.querySelector('[data-action="cancel"]').addEventListener('click', close);
    backdrop.querySelector('form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      try {
        await api('/events', {
          method: 'POST',
          body: JSON.stringify({
            name: formData.get('name'),
            classId: formData.get('classId'),
            date: formData.get('date'),
            time: formData.get('time'),
            color: 'blue-alert',
          }),
        });
        close();
        await load();
      } catch (error) {
        alert(error.message);
      }
    });

    if (!state.classes.length) {
      backdrop.querySelector('form').insertAdjacentHTML(
        'afterbegin',
        '<p class="empty-dashboard">Cadastre uma aula antes de adicionar um evento.</p>'
      );
    }
  }

  async function load() {
    try {
      const [classes, events] = await Promise.all([
        api('/classes'),
        api('/events'),
      ]);
      state.classes = Array.isArray(classes) ? classes : [];
      state.events = Array.isArray(events) ? events : [];
      render();
    } catch (error) {
      console.error('Erro ao carregar dashboard', error);
      page.insertAdjacentHTML('beforeend', `<p class="empty-dashboard">${escapeHtml(error.message)}</p>`);
    }
  }

  document.querySelectorAll('[data-action="new-event"]').forEach((button) => {
    button.addEventListener('click', openEventModal);
  });
  document.querySelector('[data-action="new-class"]')?.addEventListener('click', () => {
    window.location.href = '/dashboard/classes/';
  });
  document.querySelector('[data-action="register-absence"]')?.addEventListener('click', () => {
    window.location.href = '/dashboard/classes/';
  });
  document.querySelector('[data-action="previous-month"]')?.addEventListener('click', () => {
    state.monthCursor = new Date(state.monthCursor.getFullYear(), state.monthCursor.getMonth() - 1, 1);
    renderMiniCalendar();
  });
  document.querySelector('[data-action="next-month"]')?.addEventListener('click', () => {
    state.monthCursor = new Date(state.monthCursor.getFullYear(), state.monthCursor.getMonth() + 1, 1);
    renderMiniCalendar();
  });

  load();
})();

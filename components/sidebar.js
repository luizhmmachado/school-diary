class AppSidebar extends HTMLElement {
  connectedCallback() {
    const currentPath = window.location.pathname;
    const activeTab = currentPath.includes('/calendar/')
      ? 'calendar'
      : currentPath.includes('/classes/')
        ? 'classes'
        : 'dashboard';

    this.innerHTML = `
      <aside id="sidebar" class="sidebar">
        <div class="sidebar-header">
          <div class="brand">
            <img src="/images/school-diary.svg" alt="" class="brand-logo">
            <span class="brand-name">Minha agenda</span>
          </div>
          <button class="sidebar-toggle" data-role="sidebar-toggle" aria-label="Abrir/fechar menu">
            <img src="/images/menu.svg" alt="Menu" class="toggle-icon">
          </button>
        </div>
        <nav class="sidebar-nav">
          <a href="#" class="nav-item${activeTab === 'dashboard' ? ' active' : ''}" data-tab="dashboard">
            <img src="/images/home.svg" alt="Dashboard" class="nav-icon">
            <span class="nav-label">Dashboard</span>
          </a>
          <a href="#" class="nav-item${activeTab === 'calendar' ? ' active' : ''}" data-tab="calendar">
            <img src="/images/calendar.svg" alt="Calendário" class="nav-icon">
            <span class="nav-label">Calendário</span>
          </a>
          <a href="#" class="nav-item${activeTab === 'classes' ? ' active' : ''}" data-tab="classes">
            <img src="/images/book.svg" alt="Aulas" class="nav-icon">
            <span class="nav-label">Aulas</span>
          </a>
        </nav>
        <div class="sidebar-profile">
          <a href="#" class="nav-item" data-tab="profile">
            <img src="/images/avatar.svg" alt="Perfil" class="nav-icon">
            <span class="nav-label">Perfil</span>
          </a>
        </div>
        <footer class="sidebar-footer">
          <p>Seu semestre, organizado.</p>
          <span>2026 · 2º semestre</span>
        </footer>
      </aside>
    `;
  }
}
customElements.define('app-sidebar', AppSidebar);

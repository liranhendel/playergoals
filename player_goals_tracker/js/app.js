// Main Application Entry Point
document.addEventListener('DOMContentLoaded', async () => {
    // Initialize Store (connect to Firebase and fetch initial data)
    await window.App.store.init();

    // Render Settings (Subtitle & Icon)
    const settings = window.App.store.getSettings();

    const subtitleEl = document.getElementById('app-subtitle');
    if (subtitleEl && settings.subtitle) {
        subtitleEl.textContent = settings.subtitle;
    }

    const iconEl = document.getElementById('app-icon');
    if (iconEl && settings.icon) {
        iconEl.textContent = settings.icon;
    }

    // Initialize Auth
    window.App.auth.init();

    // Initialize Router
    window.App.router.init();

    // Hide loading
    document.getElementById('loading').classList.add('hidden');
});

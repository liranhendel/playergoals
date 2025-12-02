// Imports removed

const routes = {
    'login': 'login',
    'admin': 'admin',
    'player': 'player',
    'staff': 'staff'
};

class Router {
    constructor() {
        this.container = document.getElementById('main-content');
        this.navContainer = document.getElementById('bottom-nav'); // Updated ID
    }

    init() {
        // Initial check
        this.updateNavigation();
    }

    updateNavigation() {
        const user = window.App.auth.getCurrentUser();
        const logoutBtn = document.getElementById('logout-btn');

        if (!user) {
            this.navContainer.classList.add('hidden');
            if (logoutBtn) logoutBtn.classList.add('hidden');
            this.navigateTo('login');
            return;
        }

        this.navContainer.classList.remove('hidden');
        if (logoutBtn) {
            logoutBtn.classList.remove('hidden');
            logoutBtn.textContent = `התנתק`;
        }

        // Render Bottom Nav based on role
        this.renderBottomNav(user);

        // Redirect if on login page or no route set
        if (!this.currentRoute || this.currentRoute === 'login') {
            this.navigateTo(user.role);
        }
    }

    renderBottomNav(user) {
        const nav = this.navContainer;
        nav.innerHTML = '';

        let items = [];

        if (user.role === 'admin') {
            items = [
                { id: 'admin-users', label: 'משתמשים', icon: '👥', action: () => this.navigateTo('admin', 'users') },
                { id: 'admin-games', label: 'משחקים', icon: '🏀', action: () => this.navigateTo('admin', 'games') },
                { id: 'admin-settings', label: 'הגדרות', icon: '⚙️', action: () => this.navigateTo('admin', 'settings') }
            ];
        } else if (user.role === 'staff') {
            items = [
                { id: 'staff-dashboard', label: 'ראשי', icon: '📊', action: () => this.navigateTo('staff') },
            ];
        } else {
            items = [
                { id: 'player-dashboard', label: 'ראשי', icon: '🏠', action: () => this.navigateTo('player') },
            ];
        }

        items.forEach(item => {
            const el = document.createElement('div');
            el.className = 'nav-item cursor-pointer';
            el.innerHTML = `
                <span class="nav-icon">${item.icon}</span>
                <span>${item.label}</span>
            `;
            el.onclick = () => {
                // Update active state
                nav.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
                el.classList.add('active');
                item.action();
            };

            // Set initial active state
            // Check if currentTab matches item.id OR if it's the first item and no tab is set
            if (this.currentTab === item.id || (!this.currentTab && items.indexOf(item) === 0)) {
                el.classList.add('active');
                if (!this.currentTab) this.currentTab = item.id;
            }

            nav.appendChild(el);
        });
    }

    navigateTo(routeKey, subView = null) {
        this.currentRoute = routeKey;
        if (subView) {
            // Map subView to tab ID convention
            if (routeKey === 'admin') {
                this.currentTab = `admin-${subView}`;
            } else {
                this.currentTab = `${routeKey}-dashboard`;
            }
        }

        // Update active state in nav if it exists
        if (this.navContainer) {
            const activeItem = Array.from(this.navContainer.querySelectorAll('.nav-item')).find(el => {
                // This is a bit loose, but works for now. 
                // Ideally we'd store the ID on the element more robustly
                return el.textContent.includes(subView === 'users' ? 'משתמשים' :
                    subView === 'games' ? 'משחקים' :
                        subView === 'settings' ? 'הגדרות' : 'ראשי');
            });

            if (activeItem) {
                this.navContainer.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
                activeItem.classList.add('active');
            }
        }

        // Map role to view name
        const viewName = routes[routeKey];
        const viewModule = window.App.views[viewName];

        if (viewModule) {
            this.container.innerHTML = '';
            // Pass subView to render method if supported
            if (typeof viewModule.render === 'function') {
                viewModule.render(this.container, subView);
            } else {
                console.error(`View ${viewName} does not have a render method`);
            }
        } else {
            this.container.innerHTML = '<div>דף לא נמצא</div>';
        }
    }
}

window.App.router = new Router();

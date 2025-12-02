// import { store } from './store.js'; // Removed

class Auth {
    constructor() {
        this.currentUser = null;
    }

    login(username, password) {
        const users = window.App.store.getUsers();
        const user = users.find(u => u.username === username && u.password === password);

        if (user) {
            this.currentUser = user;
            // In a real app we would save a token, here we just save the user ID to persist session
            localStorage.setItem('current_user_id', user.id);
            window.App.router.updateNavigation();
            return { success: true };
        }
        return { success: false, message: 'שם משתמש או סיסמה שגויים' };
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('current_user_id');
        window.App.router.updateNavigation();
    }

    init() {
        // Restore session
        const storedId = localStorage.getItem('current_user_id');
        if (storedId) {
            const user = window.App.store.getUser(storedId);
            if (user) {
                this.currentUser = user;
            }
        }
    }

    getCurrentUser() {
        return this.currentUser;
    }

    isAdmin() { return this.currentUser?.role === 'admin'; }
    isStaff() { return this.currentUser?.role === 'staff'; }
    isPlayer() { return this.currentUser?.role === 'player'; }
}

window.App.auth = new Auth();

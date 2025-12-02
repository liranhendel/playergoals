window.App.views.admin = {
    render(container, activeTab = 'users') {
        // Handle null/undefined explicitly if passed from router
        activeTab = activeTab || 'users';

        const games = window.App.store.getGames();
        const users = window.App.store.getUsers();
        const settings = window.App.store.getSettings();

        let content = '';

        if (activeTab === 'games') {
            content = `
                <div class="card bg-blue-50 border-blue-200 mb-4">
                    <h2 class="text-blue-800">ניהול משחקים</h2>
                    <p class="mb-4 text-sm">הוסף משחקים חדשים וצפה בהיסטוריה.</p>
                    <button class="btn btn-primary w-full" onclick="document.getElementById('add-game-form').classList.toggle('hidden')">הוסף משחק חדש +</button>
                    
                    <form id="add-game-form" class="hidden mt-4 p-4 bg-white rounded border">
                        <div class="mb-2">
                            <label class="block text-sm font-bold mb-1">שם היריבה</label>
                            <input type="text" id="opponent" class="w-full p-2 border rounded" required>
                        </div>
                        <div class="mb-2">
                            <label class="block text-sm font-bold mb-1">תאריך</label>
                            <input type="date" id="game-date" class="w-full p-2 border rounded" required>
                        </div>
                        <button type="submit" class="btn btn-success w-full">שמור משחק</button>
                    </form>
                </div>

                <div class="card">
                    <h2>רשימת משחקים</h2>
                    <div class="responsive-table mt-4">
                        <div class="flex flex-col gap-4">
                        ${games.length === 0 ? '<p class="text-center text-muted">אין משחקים להצגה</p>' : ''}
                        ${games.map(game => `
                            <div class="bg-white border rounded p-4 shadow-sm">
                                <div class="flex justify-between items-center mb-2">
                                    <span class="font-bold text-lg">${game.opponent}</span>
                                    <button onclick="window.deleteGame('${game.id}')" class="text-red-600 hover:text-red-800 text-sm font-bold bg-red-50 px-2 py-1 rounded">מחק</button>
                                </div>
                                <div class="grid grid-cols-2 gap-4">
                                    <div>
                                        <label class="text-xs text-gray-500 block">יריבה</label>
                                        <input type="text" value="${game.opponent}" 
                                            onchange="window.updateGame('${game.id}', 'opponent', this.value)"
                                            class="border rounded p-2 w-full text-sm"
                                        >
                                    </div>
                                    <div>
                                        <label class="text-xs text-gray-500 block">תאריך</label>
                                        <input type="date" value="${game.date}" 
                                            onchange="window.updateGame('${game.id}', 'date', this.value)"
                                            class="border rounded p-2 w-full text-sm"
                                        >
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                        </div>
                    </div>
                </div>
            `;
        } else if (activeTab === 'users') {
            content = `
                <div class="card bg-purple-50 border-purple-200 mb-4">
                    <h2 class="text-purple-800">ניהול משתמשים</h2>
                    <p class="mb-4 text-sm">צפה ברשימת השחקנים והצוות, הוסף משתמשים חדשים.</p>
                    <button class="btn btn-primary w-full bg-purple-600 hover:bg-purple-700" onclick="document.getElementById('add-user-form').classList.toggle('hidden')">הוסף משתמש חדש +</button>
                    
                    <form id="add-user-form" class="hidden mt-4 p-4 bg-white rounded border">
                        <div class="grid grid-cols-2 gap-2 mb-2">
                            <div>
                                <label class="block text-sm font-bold mb-1">שם מלא</label>
                                <input type="text" name="name" class="w-full p-2 border rounded" required>
                            </div>
                            <div>
                                <label class="block text-sm font-bold mb-1">תפקיד</label>
                                <select name="role" class="w-full p-2 border rounded" onchange="window.toggleUserFields(this)">
                                    <option value="player">שחקן</option>
                                    <option value="staff">צוות</option>
                                    <option value="admin">מנהל</option>
                                </select>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-2 mb-2">
                            <div>
                                <label class="block text-sm font-bold mb-1">שם משתמש</label>
                                <input type="text" name="username" class="w-full p-2 border rounded" required>
                            </div>
                            <div>
                                <label class="block text-sm font-bold mb-1">סיסמה</label>
                                <input type="text" name="password" class="w-full p-2 border rounded" required>
                            </div>
                        </div>
                        <div class="mb-2">
                            <label class="block text-sm font-bold mb-1">מספר חולצה (לשחקנים)</label>
                            <input type="number" name="jerseyNumber" class="w-full p-2 border rounded">
                        </div>
                        <div id="staff-permissions" class="hidden flex items-center mb-2">
                            <input type="checkbox" name="canComment" id="canComment">
                            <label for="canComment" class="mr-2 text-sm">רשאי להגיב?</label>
                        </div>
                        <button type="submit" class="btn btn-success w-full">צור משתמש</button>
                    </form>
                </div>

                <div class="card mt-6">
                    <h2>משתמשים במערכת</h2>
                    <div class="mt-4 space-y-2">
                        ${this.renderUserList(users)}
                    </div>
                </div>
            `;
        } else if (activeTab === 'settings') {
            content = `
                <div class="card mb-6 border-gray-200">
                    <h2 class="text-gray-800">הגדרות כלליות</h2>
                    <form id="general-settings-form" class="mt-4">
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-3">
                            <div class="md:col-span-1">
                                <label class="block text-sm font-bold mb-1">אייקון</label>
                                <select name="icon" class="w-full p-2 border rounded">
                                    <option value="🏀" ${settings.icon === '🏀' ? 'selected' : ''}>🏀 כדורסל</option>
                                    <option value="⚽" ${settings.icon === '⚽' ? 'selected' : ''}>⚽ כדורגל</option>
                                    <option value="🏐" ${settings.icon === '🏐' ? 'selected' : ''}>🏐 כדורעף</option>
                                    <option value="🎾" ${settings.icon === '🎾' ? 'selected' : ''}>🎾 טניס</option>
                                    <option value="🤝" ${settings.icon === '🤝' ? 'selected' : ''}>🤝 כללי</option>
                                </select>
                            </div>
                            <div class="md:col-span-3">
                                <label class="block text-sm font-bold mb-1">כותרת משנה (מתחת ללוגו)</label>
                                <input type="text" name="subtitle" value="${settings.subtitle || ''}" class="w-full p-2 border rounded" placeholder="לדוגמה: עונת 2024/25 - קבוצת נערים ב'">
                            </div>
                        </div>
                        <div class="flex justify-end">
                            <button type="submit" class="btn btn-primary w-auto px-8">שמור הגדרות</button>
                        </div>
                    </form>
                </div>
            `;
        }

        container.innerHTML = content;

        // Add accordion toggle helper
        window.toggleUserDetails = (userId) => {
            // Close all others first
            const allDetails = document.querySelectorAll('[id^="user-details-"]');
            const allIcons = document.querySelectorAll('[id^="user-icon-"]');

            allDetails.forEach(el => {
                if (el.id !== `user-details-${userId}`) {
                    el.classList.add('hidden');
                }
            });
            allIcons.forEach(el => {
                if (el.id !== `user-icon-${userId}`) {
                    el.style.transform = 'rotate(0deg)';
                }
            });

            // Toggle current
            const details = document.getElementById(`user-details-${userId}`);
            const icon = document.getElementById(`user-icon-${userId}`);
            if (details.classList.contains('hidden')) {
                details.classList.remove('hidden');
                icon.style.transform = 'rotate(180deg)';
            } else {
                details.classList.add('hidden');
                icon.style.transform = 'rotate(0deg)';
            }
        };

        // Event Listeners

        // Settings Form
        const settingsForm = container.querySelector('#general-settings-form');
        if (settingsForm) {
            settingsForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const btn = e.target.querySelector('button');
                const originalText = btn.textContent;

                try {
                    btn.disabled = true;
                    btn.textContent = 'שומר...';

                    await window.App.store.saveSettings({
                        subtitle: formData.get('subtitle'),
                        icon: formData.get('icon')
                    });

                    // Update UI immediately
                    const iconEl = document.getElementById('app-icon');
                    if (iconEl) iconEl.textContent = formData.get('icon');

                    const subtitleEl = document.getElementById('app-subtitle');
                    if (subtitleEl) subtitleEl.textContent = formData.get('subtitle');

                    alert('ההגדרות נשמרו בהצלחה');
                } catch (error) {
                    console.error('Error saving settings:', error);
                    alert('שגיאה בשמירת ההגדרות: ' + error.message);
                } finally {
                    btn.disabled = false;
                    btn.textContent = originalText;
                }
            });
        }

        // Add Game Form
        const addGameForm = container.querySelector('#add-game-form');
        if (addGameForm) {
            addGameForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const opponent = document.getElementById('opponent').value;
                const date = document.getElementById('game-date').value;

                if (opponent && date) {
                    window.App.store.addGame({ opponent, date });
                    this.render(container); // Re-render to show new game
                }
            });
        }

        // Add User Form
        const addUserForm = container.querySelector('#add-user-form');
        if (addUserForm) {
            addUserForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const role = formData.get('role');

                const newUser = {
                    name: formData.get('name'),
                    username: formData.get('username'),
                    password: formData.get('password'),
                    role: role,
                };

                if (role === 'player') {
                    newUser.jerseyNumber = formData.get('jerseyNumber');
                } else if (role === 'staff') {
                    newUser.permissions = {
                        canComment: formData.get('canComment') === 'on'
                    };
                }

                window.App.store.addUser(newUser);
                this.render(container);
            });
        }

        // Helpers for inline editing
        window.toggleUserFields = (select) => {
            const form = select.closest('form');
            const jerseyInput = form.querySelector('input[name="jerseyNumber"]');
            const staffPerms = form.querySelector('#staff-permissions');

            if (select.value === 'player') {
                jerseyInput.classList.remove('hidden');
                staffPerms.classList.add('hidden');
            } else {
                jerseyInput.classList.add('hidden');
                staffPerms.classList.remove('hidden');
            }
        };

        window.updateUser = (userId, field, value) => {
            const update = { id: userId };
            update[field] = value;
            window.App.store.updateUser(update);
        };

        window.deleteUser = (userId) => {
            if (confirm('האם אתה בטוח שברצונך למחוק משתמש זה?')) {
                window.App.store.deleteUser(userId);
                this.render(container);
            }
        };

        window.updateGame = (gameId, field, value) => {
            const update = { id: gameId };
            update[field] = value;
            window.App.store.updateGame(update);
        };

        window.deleteGame = (gameId) => {
            if (confirm('האם אתה בטוח שברצונך למחוק משחק זה?')) {
                window.App.store.deleteGame(gameId);
                this.render(container);
            }
        };

    },

    renderUserList(users) {
        const admins = users.filter(u => u.role === 'admin');
        const staff = users.filter(u => u.role === 'staff');
        const players = users.filter(u => u.role === 'player');

        const renderGroup = (title, groupUsers) => {
            if (groupUsers.length === 0) return '';
            return `
                <div class="mb-4">
                    <h3 class="font-bold text-gray-700 mb-2 border-b pb-1">${title}</h3>
                    <div class="flex flex-col gap-2">
                        ${groupUsers.map(user => this.renderUserItem(user)).join('')}
                    </div>
                </div>
            `;
        };

        return `
            ${renderGroup('מנהלים', admins)}
            ${renderGroup('צוות מקצועי', staff)}
            ${renderGroup('שחקנים', players)}
        `;
    },

    renderUserItem(user) {
        const isMe = user.id === window.App.auth.getCurrentUser().id;

        return `
            <div class="bg-white border rounded shadow-sm overflow-hidden">
                <!-- Header (Always Visible) -->
                <div class="p-3 flex justify-between items-center cursor-pointer bg-gray-50 hover:bg-gray-100 transition"
                     onclick="window.toggleUserDetails('${user.id}')">
                    <div class="flex items-center gap-2">
                        <span id="user-icon-${user.id}" class="transition-transform duration-200">▼</span>
                        <span class="font-bold">${user.name}</span>
                        ${user.role === 'player' ? `<span class="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">#${user.jerseyNumber || '?'}</span>` : ''}
                    </div>
                    <div class="text-xs text-muted">${user.username}</div>
                </div>

                <!-- Details (Hidden by default) -->
                <div id="user-details-${user.id}" class="hidden border-t p-4 bg-white">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-gray-500 mb-1">שם מלא</label>
                            <input type="text" value="${user.name}" 
                                onchange="window.updateUser('${user.id}', 'name', this.value)"
                                class="border rounded p-2 w-full"
                                ${user.role === 'admin' ? 'disabled' : ''}
                            >
                        </div>
                        
                        <div>
                            <label class="block text-xs font-bold text-gray-500 mb-1">תפקיד</label>
                            <div class="p-2 bg-gray-50 rounded border text-sm">
                                ${user.role === 'admin' ? 'מנהל מערכת' : (user.role === 'staff' ? 'איש צוות' : 'שחקן')}
                            </div>
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-gray-500 mb-1">שם משתמש</label>
                            <input type="text" value="${user.username}" 
                                onchange="window.updateUser('${user.id}', 'username', this.value)"
                                class="border rounded p-2 w-full text-right" dir="ltr"
                            >
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-gray-500 mb-1">סיסמה</label>
                            <input type="text" value="${user.password}" 
                                onchange="window.updateUser('${user.id}', 'password', this.value)"
                                class="border rounded p-2 w-full text-right" dir="ltr"
                            >
                        </div>

                        ${user.role === 'player' ? `
                            <div>
                                <label class="block text-xs font-bold text-gray-500 mb-1">מספר חולצה</label>
                                <input type="number" value="${user.jerseyNumber || ''}" 
                                    onchange="window.updateUser('${user.id}', 'jerseyNumber', this.value)"
                                    class="border rounded p-2 w-full"
                                >
                            </div>
                        ` : ''}

                        ${user.role === 'staff' ? `
                            <div class="flex items-center mt-4">
                                <label class="flex items-center cursor-pointer">
                                    <input type="checkbox" ${user.permissions?.canComment ? 'checked' : ''}
                                        onchange="window.updateUser('${user.id}', 'permissions', { canComment: this.checked })"
                                        class="ml-2"
                                    >
                                    <span class="text-sm">רשאי להגיב</span>
                                </label>
                            </div>
                        ` : ''}

                        ${!isMe ? `
                            <div class="md:col-span-2 mt-2 pt-2 border-t flex justify-end">
                                <button onclick="window.deleteUser('${user.id}')" class="btn btn-sm text-red-600 hover:bg-red-50 border border-red-200">
                                    מחק משתמש
                                </button>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }
};

const STORAGE_KEY = 'player_goals_tracker_data_v3';

class Store {
    constructor() {
        this.db = window.App.db;
        this.data = {
            users: [],
            games: [],
            goals: [],
            feedback: [],
            comments: [],
            settings: [] // { id: 'general', subtitle: '' }
        };
        this.initialized = false;
    }

    async init() {
        if (this.initialized) return;

        const collections = ['users', 'games', 'goals', 'feedback', 'comments', 'settings'];
        const promises = collections.map(collectionName => {
            return new Promise((resolve, reject) => {
                this.db.collection(collectionName).onSnapshot(snapshot => {
                    this.data[collectionName] = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));

                    // If this is the first load, resolve the promise
                    resolve();

                    // If the app is already running, we might want to trigger a re-render here
                    if (this.initialized && window.App.router) {
                        // Optional: Refresh current view if needed
                    }
                }, error => {
                    console.error(`Error loading ${collectionName}:`, error);
                    reject(error);
                });
            });
        });

        try {
            await Promise.all(promises);
            this.initialized = true;

            // Seed initial data if empty (only for users to ensure admin exists)
            if (this.data.users.length === 0) {
                await this.seedInitialData();
            }

            // Cleanup duplicate goals (One-time fix for data integrity)
            await this.cleanupDuplicateGoals();

        } catch (error) {
            console.error("Failed to initialize store:", error);
        }
    }

    async cleanupDuplicateGoals() {
        const goalsByPlayer = {};
        this.data.goals.forEach(goal => {
            if (!goalsByPlayer[goal.playerId]) {
                goalsByPlayer[goal.playerId] = [];
            }
            goalsByPlayer[goal.playerId].push(goal);
        });

        for (const playerId in goalsByPlayer) {
            const playerGoals = goalsByPlayer[playerId];
            if (playerGoals.length > 3) {
                console.log(`Cleaning up ${playerGoals.length - 3} extra goals for player ${playerId}`);
                // We'll just keep the first 3 in the array
                const goalsToDelete = playerGoals.slice(3);
                for (const goal of goalsToDelete) {
                    await this.deleteGoal(goal.id);
                }
            }
        }
    }

    async seedInitialData() {
        const initialUsers = [
            { name: 'מנהל מערכת', role: 'admin', username: 'admin', password: 'admin', permissions: { canComment: true } },
            { name: 'מאמן ראשי', role: 'staff', username: 'coach', password: '123', permissions: { canComment: true } },
            { name: 'ערן זהבי', role: 'player', username: 'zahavi', password: '123', jerseyNumber: 7 },
            { name: 'דור פרץ', role: 'player', username: 'peretz', password: '123', jerseyNumber: 42 }
        ];

        for (const user of initialUsers) {
            await this.addUser(user);
        }
    }

    // Users
    getUsers() { return this.data.users; }
    getUser(id) { return this.data.users.find(u => u.id === id); }

    async addUser(user) {
        const { id, ...userData } = user;
        await this.db.collection('users').add(userData);
    }

    async updateUser(updatedUser) {
        const { id, ...userData } = updatedUser;
        if (!id) return;
        await this.db.collection('users').doc(id).update(userData);
    }

    async deleteUser(userId) {
        await this.db.collection('users').doc(userId).delete();
    }

    // Games
    getGames() { return this.data.games; }
    async addGame(game) {
        const { id, ...gameData } = game;
        await this.db.collection('games').add(gameData);
    }

    async updateGame(updatedGame) {
        const { id, ...gameData } = updatedGame;
        if (!id) return;
        await this.db.collection('games').doc(id).update(gameData);
    }

    async deleteGame(gameId) {
        await this.db.collection('games').doc(gameId).delete();
    }

    // Goals
    getPlayerGoals(playerId) {
        return this.data.goals.filter(g => g.playerId === playerId);
    }
    async addGoal(goal) {
        const { id, ...goalData } = goal;
        return await this.db.collection('goals').add(goalData);
    }

    async updateGoal(updatedGoal) {
        const { id, ...goalData } = updatedGoal;
        if (!id) return;
        await this.db.collection('goals').doc(id).update(goalData);
    }

    async deleteGoal(goalId) {
        await this.db.collection('goals').doc(goalId).delete();
    }

    // Feedback
    getFeedback(gameId, playerId) {
        return this.data.feedback.filter(f => f.gameId === gameId && f.playerId === playerId);
    }

    async saveFeedback(feedbackItem) {
        // Check if exists
        const existing = this.data.feedback.find(f =>
            f.gameId === feedbackItem.gameId &&
            f.goalId === feedbackItem.goalId
        );

        if (existing) {
            const { id, ...data } = feedbackItem;
            await this.db.collection('feedback').doc(existing.id).update(data);
        } else {
            const { id, ...data } = feedbackItem;
            await this.db.collection('feedback').add(data);
        }
    }

    // Comments
    getComments(feedbackId) {
        return this.data.comments.filter(c => c.feedbackId === feedbackId);
    }

    async addComment(comment) {
        const { id, ...commentData } = comment;
        await this.db.collection('comments').add({
            ...commentData,
            timestamp: Date.now()
        });
    }

    // Settings
    getSettings() {
        return (this.data.settings && this.data.settings.find(s => s.id === 'general')) || { subtitle: '' };
    }

    async saveSettings(settings) {
        // Always use the 'general' document for settings
        await this.db.collection('settings').doc('general').set(settings, { merge: true });

        // Update UI immediately if possible
        const subtitleEl = document.getElementById('app-subtitle');
        if (subtitleEl) subtitleEl.textContent = settings.subtitle;
    }
}

window.App.store = new Store();

window.App.views.player = {
    async render(container) {
        const user = window.App.auth.getCurrentUser();
        if (!user) return;

        const goals = window.App.store.getPlayerGoals(user.id);
        const games = [...window.App.store.getGames()].sort((a, b) => new Date(a.date) - new Date(b.date));

        // Auto-fix orphaned feedback (historical data repair)
        if (goals.length > 0) {
            const fixed = await this.fixOrphanedFeedback(user, goals);
            if (fixed) {
                // If we fixed data, we need to wait for the store to update via onSnapshot
                // For now, a simple reload is the safest way to ensure consistent state
                console.log("Data repaired, reloading...");
                return;
            }
        }

        // 1. Goal Setup Flow
        if (goals.length === 0) {
            this.renderGoalSetup(container, user);
            return;
        }

        // 2. Main Dashboard Flow
        this.renderDashboard(container, user, goals, games);
    },

    renderGoalSetup(container, user) {
        container.innerHTML = `
            <div class="card">
                <h2>הגדרת מטרות לעונה</h2>
                <p class="mb-4">שלום ${user.name}, כדי להתחיל אנא הגדר 3 מטרות אישיות לעונה הקרובה.</p>
                
                <form id="goal-setup-form">
                    ${[1, 2, 3].map(i => `
                        <div class="mb-4 p-4 border rounded bg-gray-50">
                            <h3 class="font-bold mb-2">מטרה ${i}</h3>
                            <div class="flex flex-col gap-2">
                                <input type="text" name="goal_${i}_text" placeholder="תיאור המטרה (לדוגמה: לשפר דיוק במסירה)" required>
                                <label class="text-sm">דירוג התחלתי (1-10):</label>
                                <input type="number" name="goal_${i}_rating" min="1" max="10" required>
                            </div>
                        </div>
                    `).join('')}
                    <button type="submit" class="btn btn-primary w-full">שמור מטרות והתחל</button>
                </form>
            </div>
        `;

        container.querySelector('#goal-setup-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = e.target.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'שומר...';

            const formData = new FormData(e.target);
            const promises = [];

            for (let i = 1; i <= 3; i++) {
                promises.push(window.App.store.addGoal({
                    playerId: user.id,
                    text: formData.get(`goal_${i}_text`),
                    initialRating: parseInt(formData.get(`goal_${i}_rating`))
                }));
            }

            await Promise.all(promises);
            this.render(container); // Reload to show dashboard
        });
    },

    renderDashboard(container, user, goals, games) {
        const goalsHtml = `
            <div class="card mb-4">
                <div class="flex justify-between items-center mb-2">
                    <h2>המטרות שלי</h2>
                    <button class="btn btn-sm btn-link" onclick="window.toggleGoalEdit()">ערוך מטרות</button>
                </div>
                
                <div id="goals-display">
                    <div class="grid gap-4 mt-2">
                        ${goals.map((goal, idx) => `
                            <div class="p-3 border rounded bg-blue-50">
                                <strong>${idx + 1}. ${goal.text}</strong>
                                <div class="text-sm text-muted">דירוג התחלתי: ${goal.initialRating}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div id="goals-edit-form" class="hidden mt-4">
                    <!-- Form will be rendered here -->
                </div>
                
                <div class="mt-6">
                    <h3 class="font-bold mb-2">גרף התקדמות</h3>
                    <canvas id="player-progress-chart"></canvas>
                </div>
            </div>
        `;

        // Helper to toggle edit mode
        window.toggleGoalEdit = () => {
            const display = document.getElementById('goals-display');
            const editForm = document.getElementById('goals-edit-form');

            if (editForm.classList.contains('hidden')) {
                display.classList.add('hidden');
                editForm.classList.remove('hidden');
                this.renderGoalEditForm(editForm, goals, container);
            } else {
                display.classList.remove('hidden');
                editForm.classList.add('hidden');
            }
        };

        const gamesHtml = `
            <div class="card">
                <h2>משחקים ומשוב</h2>
                <div class="games-list mt-4">
                    ${games.length === 0 ? '<p>טרם נוספו משחקים.</p>' : ''}
                    ${games.map(game => {
            const feedback = window.App.store.getFeedback(game.id, user.id);
            const isRated = feedback.length > 0;

            return `
                            <div class="border-b p-4 ${isRated ? 'bg-green-50' : ''}">
                                <div class="flex justify-between items-center mb-2">
                                    <div>
                                        <strong>נגד ${game.opponent}</strong>
                                        <span class="text-sm text-muted mx-2">${new Date(game.date).toLocaleDateString('he-IL')}</span>
                                    </div>
                                    ${isRated
                    ? '<span class="text-green-600 font-bold">✓ הושלם</span>'
                    : `<button class="btn btn-primary btn-sm" onclick="window.openFeedback('${game.id}')">דרג ביצועים</button>`
                }
                                </div>
                                ${isRated ? this.renderFeedbackSummary(feedback, goals) : ''}
                                <div id="feedback-form-${game.id}" class="hidden mt-4 p-4 border rounded bg-white"></div>
                            </div>
                        `;
        }).join('')}
                </div>
            </div>
        `;

        container.innerHTML = goalsHtml + gamesHtml;

        // Render Chart
        const allFeedback = window.App.store.data.feedback.filter(f => f.playerId === user.id);
        setTimeout(() => {
            if (window.App.utils && window.App.utils.renderGoalProgressChart) {
                window.App.utils.renderGoalProgressChart('player-progress-chart', goals, games, allFeedback);
            }
        }, 0);

        // Expose helper for the onclick handler (quick hack for vanilla JS event delegation)
        window.openFeedback = (gameId) => {
            const formContainer = document.getElementById(`feedback-form-${gameId}`);
            if (formContainer.classList.contains('hidden')) {
                this.renderFeedbackForm(formContainer, gameId, goals, user, container);
                formContainer.classList.remove('hidden');
            } else {
                formContainer.classList.add('hidden');
            }
        };

        window.editFeedback = (gameId) => {
            const formContainer = document.getElementById(`feedback-form-${gameId}`);
            // If hidden, show it. If already shown, just re-render (edit mode)
            this.renderFeedbackForm(formContainer, gameId, goals, user, container);
            formContainer.classList.remove('hidden');
        };
    },

    renderFeedbackSummary(feedbackList, goals) {
        const note = feedbackList[0].note || '';
        const mainFeedbackId = feedbackList[0].id;
        const comments = window.App.store.getComments(mainFeedbackId);
        const gameId = feedbackList[0].gameId;
        const playerId = feedbackList[0].playerId;

        return `
            <div class="mt-2 bg-gray-50 p-3 rounded text-sm">
                
                <div class="grid gap-1 mb-3">
                    ${feedbackList.sort((a, b) => {
            const idxA = goals.findIndex(g => g.id === a.goalId);
            const idxB = goals.findIndex(g => g.id === b.goalId);
            return idxA - idxB;
        }).map(f => {
            const goal = goals.find(g => g.id === f.goalId);
            const trend = this.getTrend(f.goalId, gameId, f.rating, playerId);
            return `
                            <div class="flex justify-between text-xs text-gray-600">
                                <span>${goal ? goal.text : 'מטרה'}:</span>
                                <div class="flex items-center">
                                    ${trend}
                                    <span class="font-medium">${f.rating}</span>
                                </div>
                            </div>
                        `;
        }).join('')}
                </div>

                ${note ? `
                    <div class="mb-3">
                        <span class="font-bold text-xs block mb-1">הערה שלך:</span>
                        <p class="text-sm text-gray-600">"${note}"</p>
                    </div>
                ` : ''}

                <div class="mb-3">
                    <button class="btn btn-sm btn-outline-primary w-full" onclick="window.editFeedback('${gameId}')">ערוך משוב</button>
                </div>

                ${comments.length > 0 ? `
                    <div class="border-t pt-2 mt-2">
                        <span class="font-bold text-xs block mb-2">תגובות צוות:</span>
                        ${comments.map(c => {
            const author = window.App.store.getUser(c.authorId);
            return `
                                <div class="mb-2 last:mb-0 bg-blue-50 p-2 rounded">
                                    <div class="flex justify-between text-xs text-gray-500 mb-1">
                                        <strong>${author?.name || 'צוות'}</strong>
                                        <span>${new Date(c.timestamp).toLocaleDateString('he-IL')}</span>
                                    </div>
                                    <p class="text-gray-800">${c.text}</p>
                                </div>
                            `;
        }).join('')}
                    </div>
                ` : '<div class="text-xs text-muted mt-2">אין תגובות עדיין.</div>'}
            </div>
        `;
    },

    getTrend(goalId, currentGameId, currentRating, playerId) {
        const games = window.App.store.getGames().sort((a, b) => new Date(a.date) - new Date(b.date));
        const currentGameIndex = games.findIndex(g => g.id === currentGameId);

        if (currentGameIndex === -1) return '';

        let previousRating;

        if (currentGameIndex === 0) {
            const goal = window.App.store.data.goals.find(g => g.id === goalId);
            previousRating = goal ? goal.initialRating : null;
        } else {
            const allFeedback = window.App.store.data.feedback.filter(f => f.goalId === goalId && f.playerId === playerId);
            const previousGames = games.slice(0, currentGameIndex).reverse();

            for (const prevGame of previousGames) {
                const fb = allFeedback.find(f => f.gameId === prevGame.id);
                if (fb) {
                    previousRating = fb.rating;
                    break;
                }
            }

            if (previousRating === undefined) {
                const goal = window.App.store.data.goals.find(g => g.id === goalId);
                previousRating = goal ? goal.initialRating : null;
            }
        }

        if (previousRating === null || previousRating === undefined) return '';

        if (currentRating > previousRating) return '<span class="text-green-600 text-xs mx-1">▲</span>';
        if (currentRating < previousRating) return '<span class="text-red-600 text-xs mx-1">▼</span>';
        return '';
    },

    renderFeedbackForm(container, gameId, goals, user, mainContainer) {
        const existingFeedback = window.App.store.getFeedback(gameId, user.id);
        const existingNote = existingFeedback.length > 0 ? existingFeedback[0].note : '';

        container.innerHTML = `
            <h4 class="mb-2 font-bold">${existingFeedback.length > 0 ? 'עריכת משוב' : 'איך היית במשחק?'}</h4>
            <form class="feedback-submission-form">
                ${goals.map(goal => {
            const feedback = existingFeedback.find(f => f.goalId === goal.id);
            const rating = feedback ? feedback.rating : '';
            return `
                    <div class="mb-3">
                        <label class="block text-sm font-medium mb-1">${goal.text}</label>
                        <div class="flex items-center gap-2">
                            <span>דירוג (1-10):</span>
                            <input type="number" name="rating_${goal.id}" value="${rating}" min="1" max="10" required class="w-20">
                        </div>
                    </div>
                    `;
        }).join('')}
                <div class="mb-3">
                    <label class="block text-sm font-medium mb-1">הערה כללית למשחק:</label>
                    <textarea name="game_note" rows="2" class="w-full">${existingNote || ''}</textarea>
                </div>
                <div class="flex gap-2">
                    <button type="submit" class="btn btn-primary flex-1">שמור משוב</button>
                    <button type="button" class="btn btn-link flex-1" onclick="window.openFeedback('${gameId}')">ביטול</button>
                </div>
            </form>
        `;

        container.querySelector('form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const note = formData.get('game_note');
            const promises = [];

            goals.forEach(goal => {
                const rating = formData.get(`rating_${goal.id}`);
                window.App.store.saveFeedback({
                    gameId,
                    goalId: goal.id,
                    playerId: user.id,
                    rating: parseInt(rating),
                    note: note
                });
            });

            await Promise.all(promises);
            this.render(mainContainer);
        });
    },

    renderGoalEditForm(container, goals, mainContainer) {
        const slots = [0, 1, 2].map(i => goals[i] || null);

        container.innerHTML = `
            <form class="p-4 border rounded bg-gray-50">
                ${slots.map((goal, idx) => `
                    <div class="mb-4">
                        <label class="block font-bold mb-1">מטרה ${idx + 1}</label>
                        <input type="text" name="goal_text_${idx}" value="${goal ? goal.text : ''}" class="mb-2 w-full p-2 border rounded" required placeholder="הכנס מטרה חדשה">
                        <label class="text-sm text-muted">דירוג התחלתי:</label>
                        <input type="number" name="goal_rating_${idx}" value="${goal ? goal.initialRating : ''}" min="1" max="10" class="w-20 p-2 border rounded" required>
                        ${!goal ? '<input type="hidden" name="is_new_' + idx + '" value="true">' : ''}
                        ${goal ? '<input type="hidden" name="goal_id_' + idx + '" value="' + goal.id + '">' : ''}
                    </div>
                `).join('')}
                <div class="flex gap-2 mt-4">
                    <button type="submit" class="btn btn-primary flex-1">שמור שינויים</button>
                    <button type="button" class="btn btn-link flex-1" onclick="window.toggleGoalEdit()">ביטול</button>
                </div>
            </form>
        `;

        container.querySelector('form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const promises = [];
            const user = window.App.auth.getCurrentUser();

            const allFeedback = window.App.store.data.feedback.filter(f => f.playerId === user.id);
            const currentGoalIds = goals.map(g => g.id);
            const orphanedFeedback = allFeedback.filter(f => !currentGoalIds.includes(f.goalId));
            const orphanedGoalIds = [...new Set(orphanedFeedback.map(f => f.goalId))];

            for (let i = 0; i < 3; i++) {
                const text = formData.get(`goal_text_${i}`);
                const rating = parseInt(formData.get(`goal_rating_${i}`));
                const isNew = formData.get(`is_new_${i}`) === 'true';
                const goalId = formData.get(`goal_id_${i}`);

                if (isNew && text) {
                    const newGoalRef = await window.App.store.addGoal({
                        playerId: user.id,
                        text: text,
                        initialRating: rating
                    });

                    if (orphanedGoalIds.length > 0) {
                        const oldGoalId = orphanedGoalIds.shift();
                        const feedbackToUpdate = orphanedFeedback.filter(f => f.goalId === oldGoalId);

                        for (const fb of feedbackToUpdate) {
                            await window.App.store.saveFeedback({ ...fb, goalId: newGoalRef.id });
                            await window.App.store.db.collection('feedback').doc(fb.id).update({ goalId: newGoalRef.id });
                        }
                    }

                } else if (goalId && text) {
                    promises.push(window.App.store.updateGoal({
                        id: goalId,
                        text: text,
                        initialRating: rating
                    }));
                }
            }

            await Promise.all(promises);
            this.render(mainContainer);
        });
    },

    async fixOrphanedFeedback(user, goals) {
        const allFeedback = window.App.store.data.feedback.filter(f => f.playerId === user.id);
        const currentGoalIds = goals.map(g => g.id);
        const orphanedFeedback = allFeedback.filter(f => !currentGoalIds.includes(f.goalId));

        if (orphanedFeedback.length === 0) return false;

        let changed = false;
        const games = window.App.store.getGames();

        for (const game of games) {
            // Get orphans for this game
            const gameOrphans = orphanedFeedback.filter(f => f.gameId === game.id);
            if (gameOrphans.length === 0) continue;

            // Get valid feedback for this game (to see which goals are already covered)
            const validGameFeedback = allFeedback.filter(f => f.gameId === game.id && currentGoalIds.includes(f.goalId));
            const coveredGoalIds = validGameFeedback.map(f => f.goalId);

            // Find goals that DON'T have feedback for this game
            const unratedGoals = goals.filter(g => !coveredGoalIds.includes(g.id));

            // Heuristic: If we have exactly 1 orphan and exactly 1 unrated goal, they must match.
            if (gameOrphans.length === 1 && unratedGoals.length === 1) {
                const orphan = gameOrphans[0];
                const targetGoal = unratedGoals[0];

                console.log(`Auto - fixing orphan feedback: ${orphan.id} -> Goal ${targetGoal.id} `);
                await window.App.store.db.collection('feedback').doc(orphan.id).update({ goalId: targetGoal.id });
                changed = true;
            }
        }

        return changed;
    }
};

window.App.views.staff = {
    render(container) {
        const currentUser = window.App.auth.getCurrentUser();
        const players = window.App.store.getUsers().filter(u => u.role === 'player');

        container.innerHTML = `
            <div class="card">
                <h2>מעקב שחקנים</h2>
                <div class="players-list mt-4 grid gap-4">
                    ${players.map(player => `
                        <div class="border p-4 rounded hover:bg-gray-50 cursor-pointer" onclick="window.togglePlayerDetails('${player.id}')">
                            <div class="flex justify-between items-center">
                                <h3 class="font-bold text-lg">${player.name}</h3>
                                <span class="text-sm text-muted">מספר חולצה: ${player.jerseyNumber || '-'}</span>
                            </div>
                            <div id="player-details-${player.id}" class="hidden mt-4 border-t pt-4" onclick="event.stopPropagation()"></div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        window.togglePlayerDetails = (playerId) => {
            const detailsContainer = document.getElementById(`player-details-${playerId}`);
            if (detailsContainer.classList.contains('hidden')) {
                this.renderPlayerDetails(detailsContainer, playerId, currentUser);
                detailsContainer.classList.remove('hidden');
            } else {
                detailsContainer.classList.add('hidden');
            }
        };
    },

    renderPlayerDetails(container, playerId, currentUser) {
        const goals = window.App.store.getPlayerGoals(playerId);
        const games = [...window.App.store.getGames()].sort((a, b) => new Date(a.date) - new Date(b.date));
        console.log("Staff Debug: All Games:", games);

        if (goals.length === 0) {
            container.innerHTML = '<p class="text-muted">השחקן טרם הגדיר מטרות.</p>';
            return;
        }

        const goalsHtml = `
            <div class="mb-4">
                <h4 class="font-bold mb-2">מטרות העונה:</h4>
                <ul class="list-disc list-inside">
                    ${goals.map(g => `<li>${g.text} (התחלה: ${g.initialRating})</li>`).join('')}
                </ul>
                
                <div class="mt-4 h-64">
                    <canvas id="staff-player-chart-${playerId}"></canvas>
                </div>
            </div>
        `;

        const gamesHtml = `
            <h4 class="font-bold mb-2">ביצועים במשחקים:</h4>
            <div class="space-y-4">
                ${games.map(game => {
            const feedback = window.App.store.getFeedback(game.id, playerId);
            console.log(`Staff Debug: Game ${game.opponent} (${game.id}), Feedback Count: ${feedback.length}`);
            if (feedback.length === 0) return ''; // Skip games with no feedback

            const note = feedback[0].note || ''; // Take note from first item
            const mainFeedbackId = feedback[0].id;
            const comments = window.App.store.getComments(mainFeedbackId);

            return `
                        <div class="bg-white p-3 border rounded shadow-sm">
                            <div class="flex justify-between mb-2">
                                <div>
                                    <strong>נגד ${game.opponent}</strong>
                                </div>
                                <span class="text-sm">${new Date(game.date).toLocaleDateString('he-IL')}</span>
                            </div>
                            
                            <div class="grid gap-1 mb-3 bg-blue-50 p-2 rounded">
                                ${feedback.sort((a, b) => {
                const idxA = goals.findIndex(g => g.id === a.goalId);
                const idxB = goals.findIndex(g => g.id === b.goalId);
                return idxA - idxB;
            }).map(f => {
                const goal = goals.find(g => g.id === f.goalId);
                const trend = this.getTrend(f.goalId, game.id, f.rating, playerId);
                return `
                                        <div class="flex justify-between text-xs text-gray-700">
                                            <span>${goal ? goal.text : 'מטרה'}:</span>
                                            <div class="flex items-center">
                                                ${trend}
                                                <span class="font-bold">${f.rating}</span>
                                            </div>
                                        </div>
                                    `;
            }).join('')}
                            </div>

                            ${note ? `<p class="text-sm text-gray-600 mb-2">"${note}"</p>` : ''}
                            
                            <!-- Comments Section -->
                            <div class="bg-gray-50 p-2 rounded text-sm">
                                ${comments.map(c => {
                const author = window.App.store.getUser(c.authorId);
                return `
                                        <div class="mb-1 border-b pb-1 last:border-0">
                                            <strong>${author?.name || 'צוות'}:</strong> ${c.text}
                                        </div>
                                    `;
            }).join('')}
                                
                                ${currentUser.permissions?.canComment ? `
                                    <form onsubmit="window.submitComment(event, '${mainFeedbackId}', '${playerId}')" class="mt-2 flex gap-2">
                                        <input type="text" name="comment" placeholder="כתוב תגובה..." class="flex-1 text-sm p-1" required>
                                        <button type="submit" class="btn btn-primary btn-sm">שלח</button>
                                    </form>
                                ` : ''}
                            </div>
                        </div>
                    `;
        }).join('')}
            </div>
        `;

        container.innerHTML = goalsHtml + gamesHtml;

        // Render Chart
        const allFeedback = window.App.store.data.feedback.filter(f => f.playerId === playerId);
        setTimeout(() => {
            if (window.App.utils && window.App.utils.renderGoalProgressChart) {
                window.App.utils.renderGoalProgressChart(`staff-player-chart-${playerId}`, goals, games, allFeedback);
            }
        }, 0);

        window.submitComment = (e, feedbackId, playerId) => {
            e.preventDefault();
            e.stopPropagation(); // Prevent toggling the details
            const input = e.target.comment;
            const text = input.value;

            if (text) {
                window.App.store.addComment({
                    feedbackId,
                    authorId: currentUser.id,
                    text
                });
                // Re-render details
                const detailsContainer = document.getElementById(`player-details-${playerId}`);
                this.renderPlayerDetails(detailsContainer, playerId, currentUser);
            }
        };
    },

    getTrend(goalId, currentGameId, currentRating, playerId) {
        const games = window.App.store.getGames().sort((a, b) => new Date(a.date) - new Date(b.date));
        const currentGameIndex = games.findIndex(g => g.id === currentGameId);

        if (currentGameIndex === -1) return '';

        let previousRating;

        if (currentGameIndex === 0) {
            // First game, compare with initial rating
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
    }
};

window.App.utils = window.App.utils || {};

window.App.utils.renderGoalProgressChart = (canvasId, goals, games, feedback) => {
    const ctx = document.getElementById(canvasId).getContext('2d');

    // Sort games by date
    const sortedGames = [...games].sort((a, b) => new Date(a.date) - new Date(b.date));

    // Prepare datasets
    const datasets = goals.map((goal, index) => {
        const data = sortedGames.map(game => {
            const fb = feedback.find(f => f.gameId === game.id && f.goalId === goal.id);
            return fb ? fb.rating : null; // null for missing data points
        });

        // Add initial rating at the beginning
        data.unshift(goal.initialRating);

        // High Contrast Palette: Deep Blue, Teal, Orange
        const colors = ['#2546bc', '#05cd99', '#f59e0b'];

        return {
            label: goal.text,
            data: data,
            borderColor: colors[index % colors.length],
            backgroundColor: colors[index % colors.length],
            tension: 0.4, // Smoother curves
            pointRadius: 4,
            pointBackgroundColor: '#ffffff',
            pointBorderWidth: 2,
            spanGaps: true
        };
    });

    // Mobile Optimization
    const isMobile = window.innerWidth < 768;
    const fontSize = isMobile ? 10 : 12;

    if (window.myChart) {
        window.myChart.destroy();
    }

    // Prepare labels
    const gameLabels = sortedGames.map(g => {
        const date = new Date(g.date);
        return isMobile
            ? `${date.getDate()}/${date.getMonth() + 1}` // Short date for mobile
            : `${g.opponent} (${date.toLocaleDateString('he-IL')})`;
    });

    // Add 'Start' label at the beginning
    const labels = ['התחלה', ...gameLabels];

    window.myChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: true, // Let Chart.js handle it based on aspectRatio
            aspectRatio: isMobile ? 1.5 : 2, // 1.5 on mobile (wider/shorter), 2 on desktop
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        boxWidth: isMobile ? 10 : 40,
                        font: { size: fontSize }
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                }
            },
            scales: {
                y: {
                    min: 0,
                    max: 10,
                    ticks: {
                        stepSize: 1,
                        font: { size: fontSize }
                    }
                },
                x: {
                    ticks: {
                        font: { size: fontSize },
                        maxRotation: isMobile ? 45 : 0,
                        minRotation: isMobile ? 45 : 0
                    }
                }
            }
        }
    });
};

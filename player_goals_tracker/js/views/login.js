window.App.views.login = {
    render(container) {
        container.innerHTML = `
            <div class="flex flex-col items-center justify-center" style="min-height: 60vh;">
                <div class="card w-full" style="max-width: 400px;">
                    <h2 class="text-center mb-6 text-primary">התחברות למערכת</h2>
                    
                    <form id="login-form" class="flex flex-col gap-4">
                        <div>
                            <label class="block text-sm font-medium mb-1">שם משתמש</label>
                            <input type="text" name="username" required dir="ltr" class="text-right">
                        </div>
                        
                        <div>
                            <label class="block text-sm font-medium mb-1">סיסמה</label>
                            <input type="password" name="password" required dir="ltr" class="text-right">
                        </div>

                        <div id="login-error" class="text-red-600 text-sm text-center hidden"></div>
                        
                        <button type="submit" class="btn btn-primary w-full mt-2">התחבר</button>
                    </form>
                </div>
            </div>
        `;

        const form = container.querySelector('#login-form');
        const errorDiv = container.querySelector('#login-error');

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const result = window.App.auth.login(
                formData.get('username'),
                formData.get('password')
            );

            if (result.success) {
                // Router will handle navigation inside login() or we do it here
                // auth.login calls updateNavigation which calls navigateTo
            } else {
                errorDiv.textContent = result.message;
                errorDiv.classList.remove('hidden');
            }
        });
    }
};

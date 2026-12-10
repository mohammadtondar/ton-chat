// Public sign-up UI for the SillyTavern login page.
// Adds a "Sign up" link + form that calls the public-signup server plugin.
// Loaded by login.html AFTER scripts/login.js.

const BASE = '/api/users';

let csrfToken = '';

async function getCsrfToken() {
    if (csrfToken) {
        return csrfToken;
    }
    const response = await fetch('/csrf-token');
    const data = await response.json();
    csrfToken = data.token;
    return csrfToken;
}

function setMessage(text, isError) {
    const el = document.getElementById('signupMessage');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('error', !!isError);
    el.classList.toggle('success', !!text && !isError);
}

function showLogin() {
    $('#handleEntryBlock').show();
    $('#passwordEntryBlock').show();
    $('#signupBlock').hide();
    $('#signupToggle').show();
}

function showSignup() {
    $('#handleEntryBlock').hide();
    $('#passwordEntryBlock').hide();
    $('#signupBlock').show();
    $('#signupToggle').hide();
    setMessage('');
    $('#signupHandle').trigger('focus');
}

async function submitSignup() {
    const handle = String($('#signupHandle').val() || '').trim();
    const name = String($('#signupName').val() || '').trim();
    const password = String($('#signupPassword').val() || '');
    const confirm = String($('#signupConfirm').val() || '');

    if (!handle || !password) {
        setMessage('نام کاربری و رمز عبور لازم است.', true);
        return;
    }
    if (password !== confirm) {
        setMessage('رمز عبور و تکرار آن یکسان نیست.', true);
        return;
    }

    setMessage('در حال ساخت حساب…');
    try {
        const token = await getCsrfToken();
        const response = await fetch(`${BASE}/signup`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-Token': token,
            },
            body: JSON.stringify({ handle, name, password }),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            setMessage(data.error || 'ساخت حساب ناموفق بود.', true);
            return;
        }

        // Success: go back to login and prefill the handle.
        $('#signupHandle, #signupName, #signupPassword, #signupConfirm').val('');
        showLogin();
        $('#userHandle').val(data.handle || handle);
        $('#userPassword').trigger('focus');
        $('#errorMessage').text('حساب ساخته شد؛ حالا با رمز خود وارد شوید.');
    } catch (error) {
        setMessage(String(error && error.message ? error.message : error), true);
    }
}

function buildUI() {
    const host = document.getElementById('userListBlock');
    if (!host) {
        return;
    }

    const toggle = document.createElement('a');
    toggle.id = 'signupToggle';
    toggle.href = '#';
    toggle.className = 'signup-toggle';
    toggle.textContent = 'ثبت‌نام حساب جدید';
    host.appendChild(toggle);

    const block = document.createElement('div');
    block.id = 'signupBlock';
    block.className = 'flex-container flexFlowColumn alignItemsCenter';
    block.style.display = 'none';
    block.innerHTML = [
        '<h3 class="signup-title">ساخت حساب جدید</h3>',
        '<input id="signupHandle" class="text_pole" type="text" placeholder="نام کاربری (لاتین، ۲ تا ۳۲ نویسه)" autocomplete="username" maxlength="32">',
        '<input id="signupName" class="text_pole" type="text" placeholder="نام نمایشی (اختیاری)" maxlength="64">',
        '<input id="signupPassword" class="text_pole" type="password" placeholder="رمز عبور (حداقل ۶ نویسه)" autocomplete="new-password">',
        '<input id="signupConfirm" class="text_pole" type="password" placeholder="تکرار رمز عبور" autocomplete="new-password">',
        '<div id="signupMessage" class="signup-message"></div>',
        '<div class="flex-container flexGap10 signup-actions">',
        '<div id="signupSubmit" class="menu_button">ساخت حساب</div>',
        '<div id="signupCancel" class="menu_button">بازگشت به ورود</div>',
        '</div>',
    ].join('');
    host.appendChild(block);

    $('#signupToggle').on('click', (e) => {
        e.preventDefault();
        showSignup();
    });
    $('#signupCancel').on('click', () => showLogin());
    $('#signupSubmit').on('click', () => submitSignup());

    // Enter inside the signup form submits it (and does not trigger the login button).
    $('#signupBlock').on('keydown', 'input', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            submitSignup();
        }
    });
}

(async function main() {
    // Only add the UI when the signup feature is enabled on the server.
    // CSRF is fetched lazily on submit, so the login page does fewer requests on load.
    let enabled = true;
    try {
        const response = await fetch(`${BASE}/signup-status`);
        const data = await response.json();
        enabled = !!data.enabled;
    } catch {
        enabled = false;
    }

    if (enabled) {
        buildUI();
    }
})();

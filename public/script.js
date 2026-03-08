// Central client-side script for login and register pages

const API_BASE = ""; // keep empty if frontend served from same backend

// ---------- LOGIN ----------
async function handleLogin(e) {
  e.preventDefault();

  const emailEl = document.getElementById("email");
  const pwEl = document.getElementById("password");
  if (!emailEl || !pwEl) return;

  const email = emailEl.value.trim();
  const password = pwEl.value;

  if (!email.endsWith("@college.edu")) {
    alert("Access Denied: Please use your official @college.edu email.");
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      alert(data.message || "Login failed ❌");
      return;
    }

    // ✅ Login success → redirect
    window.location.href = data.redirect || "index.html";

  } catch (err) {
    console.error(err);
    alert("Login request failed. Ensure backend is running.");
  }
}

// ---------- REGISTER ----------
async function handleRegister(e) {
  e.preventDefault();

  const nameEl = document.getElementById("name");
  const emailEl = document.getElementById("regEmail");
  const pwEl = document.getElementById("regPassword");
  const confirmEl = document.getElementById("regConfirm");
  if (!emailEl || !pwEl || !confirmEl || !nameEl) return;

  const name = nameEl.value.trim();
  const email = emailEl.value.trim();
  const password = pwEl.value;
  const confirm = confirmEl.value;

  if (!email.endsWith("@college.edu")) {
    alert("Please register with your official @college.edu email.");
    return;
  }
  if (password.length < 6) {
    alert("Password must be at least 6 characters.");
    return;
  }
  if (password !== confirm) {
    alert("Passwords do not match.");
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: name,
        email,
        password,
      }),
    });

    const text = await res.text(); // register still returns text
    alert(text);

    if (res.ok) {
      window.location.href = "login.html";
    }

  } catch (err) {
    console.error(err);
    alert("Registration request failed.");
  }
}

// ---------- Attach Events ----------
document.addEventListener("DOMContentLoaded", function () {
  const loginForm = document.getElementById("loginForm");
  if (loginForm) loginForm.addEventListener("submit", handleLogin);

  const registerForm = document.getElementById("registerForm");
  if (registerForm) registerForm.addEventListener("submit", handleRegister);
});
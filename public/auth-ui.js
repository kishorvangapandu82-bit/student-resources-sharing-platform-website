document.addEventListener("DOMContentLoaded", async () => {

  const loginLink   = document.getElementById("navLoginLink");
  const profileMenu = document.getElementById("profileMenu");
  const navUserText = document.getElementById("navUserText");
  const navPhoto    = document.getElementById("navPhoto");

  const profileBtn  = document.getElementById("profileBtn");
  const dropdown    = document.getElementById("profileDropdown");
  const logoutLink  = document.getElementById("logoutLink");

  try {

    const res = await fetch("/api/profile", { credentials: "include" });

    /* ===== NOT LOGGED IN ===== */
    if (!res.ok) {
      if (loginLink) loginLink.style.display = "inline";
      if (profileMenu) profileMenu.style.display = "none";
      return;
    }

    const data = await res.json();
    const u = data.user;

    /* ===== LOGGED IN ===== */
    if (loginLink) loginLink.style.display = "none";
    if (profileMenu) profileMenu.style.display = "flex";

    if (navUserText) {
      navUserText.textContent = u.first_name || u.username || "User";
    }

    if (navPhoto && u.photo) {
      navPhoto.src = "/uploads/" + u.photo;
    }

    /* ===== DROPDOWN TOGGLE ===== */
    if (profileBtn && dropdown) {

      profileBtn.addEventListener("click", (e) => {
        e.stopPropagation();

        dropdown.style.display =
          dropdown.style.display === "block" ? "none" : "block";
      });

      /* close dropdown if clicked outside */
      document.addEventListener("click", (e) => {
        if (!profileMenu.contains(e.target)) {
          dropdown.style.display = "none";
        }
      });

    }

    /* ===== LOGOUT ===== */
    if (logoutLink) {
      logoutLink.addEventListener("click", async (e) => {
        e.preventDefault();

        await fetch("/api/logout", {
          method: "POST",
          credentials: "include"
        });

        window.location.href = "/login.html";
      });
    }

  } catch (err) {
    console.log("Auth UI error:", err);
  }

});
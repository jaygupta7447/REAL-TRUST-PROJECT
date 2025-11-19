// OPEN / CLOSE LOGIN POPUP
const loginModal = document.getElementById("loginModal");
const openLogin = document.getElementById("openLogin");
const closeLogin = document.getElementById("closeLogin");

openLogin.onclick = () => loginModal.style.display = "flex";
closeLogin.onclick = () => loginModal.style.display = "none";

// CLOSE WHEN CLICK OUTSIDE BOX
window.onclick = (e) => {
    if (e.target === loginModal) loginModal.style.display = "none";
};

// LOGIN FUNCTIONALITY (EVERY LOGIN → admin.html)
document.getElementById("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    const role = document.getElementById("loginRole").value;

    if (email === "" || password === "" || role === "") {
        alert("Please fill all fields!");
        return;
    }

    // Direct login — no validation
    alert("Login Successful!");
    window.location.href = "admin.html";
});

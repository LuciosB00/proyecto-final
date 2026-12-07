
const TOKEN_KEY = "stockVentasToken";

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");

const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

// Mostrar u ocultar contraseña.
togglePassword.addEventListener("click", () => {

    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";

    togglePassword.innerHTML = isPassword
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';
});

// Mostrar mensajes.
function showMessage(message, type = "danger") {

    loginMessage.textContent = message;

    loginMessage.className = `alert alert-${type}`;

}

// Enviar credenciales.
loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
        showMessage("Completá todos los campos.");
        return;
    }

    loginButton.disabled = true;

    loginButton.innerHTML = `
        <span>Verificando...</span>
        <span class="spinner-border spinner-border-sm"></span>
    `;

    loginMessage.classList.add("d-none");

    try {

        const response = await fetch("/api/auth/login", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                username,
                password
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.mensaje || "Usuario o contraseña incorrectos."
            );
        }

        if (!data.token) {
            throw new Error("El servidor no devolvió un token válido.");
        }

        sessionStorage.setItem(TOKEN_KEY, data.token);

        console.log("LOGIN: token guardado:",
            !!sessionStorage.getItem(TOKEN_KEY));

        // Guardar el JWT para esta sesión del navegador.
        sessionStorage.setItem(TOKEN_KEY, data.token);

        showMessage("Inicio de sesión correcto. Redirigiendo...", "success");

        window.location.replace("/index.html");

    } catch (error) {

        showMessage(error.message);

        passwordInput.value = "";

    } finally {

        loginButton.disabled = false;

        loginButton.innerHTML = `
            <span>Iniciar sesión</span>
            <i class="bi bi-arrow-right"></i>
        `;

    }

});

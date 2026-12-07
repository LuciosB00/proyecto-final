
(function () {
    const TOKEN_KEY = "stockVentasToken";

    // Conservar la función fetch original.
    const originalFetch = window.fetch.bind(window);

    // Interceptar todas las peticiones.
    window.fetch = async function (resource, options = {}) {

        const url = new URL(
            resource instanceof Request ? resource.url : resource,
            window.location.origin
        );

        // Conservar los encabezados originales.
        const headers = new Headers(
            resource instanceof Request ? resource.headers : undefined
        );

        // Incorporar los encabezados adicionales.
        const additionalHeaders = new Headers(options.headers || {});
        additionalHeaders.forEach((value, key) => {
            headers.set(key, value);
        });

        // Obtener el token actualizado.
        const token = sessionStorage.getItem(TOKEN_KEY);

        // Agregar autenticación a las peticiones propias.
        if (token && url.origin === window.location.origin) {
            headers.set("Authorization", `Bearer ${token}`);
        }

        const response = await originalFetch(resource, {
            ...options,
            headers
        });

        // Si la API rechaza la autenticación.
        if (
            url.origin === window.location.origin &&
            url.pathname.startsWith("/api/") &&
            response.status === 401
        ) {
            sessionStorage.removeItem(TOKEN_KEY);
            window.location.replace("/login.html");
        }

        return response;
    };

    // Redirigir si no existe una sesión.
    if (!sessionStorage.getItem(TOKEN_KEY)) {
        window.location.replace("/login.html");
    }

    console.log("Autenticación inicializada correctamente.");
})();

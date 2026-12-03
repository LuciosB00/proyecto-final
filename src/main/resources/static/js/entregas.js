
// ==========================================
// CONFIGURACIÓN
// ==========================================

const API_ENTREGAS = "/api/ventas";

let listaEntregas = [];


// ==========================================
// INICIALIZACIÓN
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    document
        .getElementById("btnActualizarEntregas")
        .addEventListener("click", cargarEntregas);

    document
        .getElementById("buscarEntrega")
        .addEventListener("input", renderizarEntregas);

    document
        .getElementById("filtroEstadoEntrega")
        .addEventListener("change", renderizarEntregas);

    document
        .getElementById("tablaEntregas")
        .addEventListener("click", manejarAccionEntrega);

    cargarEntregas();
});


// ==========================================
// CARGAR ENTREGAS
// ==========================================

async function cargarEntregas() {

    const tabla = document.getElementById("tablaEntregas");

    tabla.innerHTML = `
        <tr>
            <td colspan="7" class="text-center text-muted">
                Cargando entregas...
            </td>
        </tr>
    `;

    try {

        const response = await fetch(
            `${API_ENTREGAS}?estado=PAGADO`
        );

        const ventas = await obtenerRespuestaEntrega(response);

        if (!Array.isArray(ventas)) {
            throw new Error("La respuesta del servidor no es válida.");
        }

        // Solo mostramos ventas que requieren seguimiento
        listaEntregas = ventas.filter(venta =>
            venta.estado === "PAGADO" &&
            (
                venta.modalidadEntrega === "DELIVERY" ||
                venta.modalidadEntrega === "RETIRO_LOCAL"
            )
        );

        actualizarMetricasEntregas();
        renderizarEntregas();

    } catch (error) {

        tabla.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger">
                    No se pudieron cargar las entregas.
                </td>
            </tr>
        `;

        mostrarMensajeEntrega(error.message, "danger");
    }
}


// ==========================================
// NORMALIZAR ESTADO
// ==========================================

function obtenerEstadoVisual(venta) {

    if (
        venta.modalidadEntrega === "RETIRO_LOCAL" &&
        venta.estadoEntrega === "NO_APLICA"
    ) {
        return "PENDIENTE";
    }

    return venta.estadoEntrega;
}


function obtenerTextoEstado(venta) {

    const estado = obtenerEstadoVisual(venta);

    if (
        venta.modalidadEntrega === "RETIRO_LOCAL" &&
        estado === "PENDIENTE"
    ) {
        return "Pendiente de retiro";
    }

    const textos = {
        PENDIENTE: "Pendiente",
        EN_CAMINO: "En camino",
        ENTREGADO: "Entregado"
    };

    return textos[estado] || estado || "Sin estado";
}


// ==========================================
// MÉTRICAS
// ==========================================

function actualizarMetricasEntregas() {

    let pendientes = 0;
    let enCamino = 0;
    let entregadas = 0;

    listaEntregas.forEach(venta => {

        const estado = obtenerEstadoVisual(venta);

        if (estado === "PENDIENTE") pendientes++;
        if (estado === "EN_CAMINO") enCamino++;
        if (estado === "ENTREGADO") entregadas++;

    });

    document.getElementById("entregasPendientes").textContent =
        pendientes;

    document.getElementById("entregasEnCamino").textContent =
        enCamino;

    document.getElementById("entregasCompletadas").textContent =
        entregadas;
}


// ==========================================
// MOSTRAR ENTREGAS
// ==========================================

function renderizarEntregas() {

    const tabla = document.getElementById("tablaEntregas");

    const busqueda = document
        .getElementById("buscarEntrega")
        .value.trim().toLowerCase();

    const filtro = document
        .getElementById("filtroEstadoEntrega")
        .value;

    const filtradas = listaEntregas.filter(venta => {

        const estado = obtenerEstadoVisual(venta);

        const coincideEstado =
            filtro === "TODOS" || estado === filtro;

        const direccion = venta.direccionEntrega || "Retiro en local";

        const coincideBusqueda =
            String(venta.id).includes(busqueda) ||
            direccion.toLowerCase().includes(busqueda);

        return coincideEstado && coincideBusqueda;
    });

    if (filtradas.length === 0) {

        tabla.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted py-4">
                    No hay entregas para mostrar.
                </td>
            </tr>
        `;

        return;
    }

    tabla.innerHTML = filtradas.map(venta => {

        const estado = obtenerEstadoVisual(venta);
        const textoEstado = obtenerTextoEstado(venta);

        const modalidad =
            venta.modalidadEntrega === "DELIVERY"
                ? "Delivery"
                : "Retiro local";

        const destino =
            venta.modalidadEntrega === "DELIVERY"
                ? venta.direccionEntrega || "Sin dirección"
                : "Retiro en local";

        const fecha = venta.fecha
            ? new Date(venta.fecha).toLocaleDateString("es-AR")
            : "-";

        const total = Number(venta.total || 0).toLocaleString(
            "es-AR",
            {
                style: "currency",
                currency: "ARS"
            }
        );

        let badge = "bg-secondary";

        if (estado === "PENDIENTE") badge = "bg-warning text-dark";
        if (estado === "EN_CAMINO") badge = "bg-primary";
        if (estado === "ENTREGADO") badge = "bg-success";

        return `
            <tr>
                <td>#${venta.id}</td>

                <td>${fecha}</td>

                <td>${modalidad}</td>

                <td>${escaparHtmlEntrega(destino)}</td>

                <td>${total}</td>

                <td>
                    <span class="badge ${badge}">
                        ${textoEstado}
                    </span>
                </td>

                <td>
                    ${renderizarAccionesEntrega(venta)}
                </td>
            </tr>
        `;

    }).join("");
}


// ==========================================
// ACCIONES DISPONIBLES
// ==========================================

function renderizarAccionesEntrega(venta) {

    const estado = obtenerEstadoVisual(venta);

    if (
        venta.modalidadEntrega === "DELIVERY" &&
        estado === "PENDIENTE"
    ) {
        return `
            <button
                class="btn btn-sm btn-outline-primary"
                data-accion="en-camino"
                data-id="${venta.id}">
                <i class="bi bi-truck"></i>
                Enviar
            </button>
        `;
    }

    if (
        venta.modalidadEntrega === "DELIVERY" &&
        estado === "EN_CAMINO"
    ) {
        return `
            <button
                class="btn btn-sm btn-outline-success"
                data-accion="entregada"
                data-id="${venta.id}">
                <i class="bi bi-check-circle"></i>
                Entregar
            </button>
        `;
    }

    if (
        venta.modalidadEntrega === "RETIRO_LOCAL" &&
        estado === "PENDIENTE"
    ) {
        return `
            <button
                class="btn btn-sm btn-outline-success"
                data-accion="entregada"
                data-id="${venta.id}">
                <i class="bi bi-check-circle"></i>
                Confirmar retiro
            </button>
        `;
    }

    if (estado === "ENTREGADO") {
        return `
            <span class="text-success">
                <i class="bi bi-check-circle-fill"></i>
                Completado
            </span>
        `;
    }

    return "-";
}


// ==========================================
// EJECUTAR ACCIONES
// ==========================================

async function manejarAccionEntrega(event) {

    const boton = event.target.closest("button[data-accion]");

    if (!boton) return;

    const id = boton.dataset.id;
    const accion = boton.dataset.accion;

    let mensajeConfirmacion = "";
    let endpoint = "";

    if (accion === "en-camino") {

        mensajeConfirmacion =
            `¿Confirmás que la venta #${id} salió para su entrega?`;

        endpoint = `${API_ENTREGAS}/${id}/en-camino`;

    } else if (accion === "entregada") {

        mensajeConfirmacion =
            `¿Confirmás que la venta #${id} fue entregada al cliente?`;

        endpoint = `${API_ENTREGAS}/${id}/entregada`;

    } else {
        return;
    }

    if (!confirm(mensajeConfirmacion)) return;

    boton.disabled = true;

    try {

        const response = await fetch(endpoint, {
            method: "PATCH"
        });

        await obtenerRespuestaEntrega(response);

        mostrarMensajeEntrega(
            accion === "en-camino"
                ? "El pedido ahora está en camino."
                : "La entrega se registró correctamente.",
            "success"
        );

        await cargarEntregas();

    } catch (error) {

        mostrarMensajeEntrega(error.message, "danger");

        boton.disabled = false;
    }
}


// ==========================================
// UTILIDADES
// ==========================================

async function obtenerRespuestaEntrega(response) {

    const texto = await response.text();

    let datos = null;

    try {
        datos = texto ? JSON.parse(texto) : null;
    } catch {
        datos = null;
    }

    if (!response.ok) {

        throw new Error(
            datos?.mensaje ||
            datos?.message ||
            texto ||
            `Error HTTP ${response.status}`
        );
    }

    return datos;
}


function escaparHtmlEntrega(texto) {

    return String(texto).replace(/[&<>"']/g, caracter => {

        const entidades = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entidades[caracter];
    });
}


function mostrarMensajeEntrega(mensaje, tipo) {

    const contenedor = document.getElementById("mensajeEntregas");

    contenedor.innerHTML = `
        <div class="alert alert-${tipo} alert-dismissible fade show"
             role="alert">

            ${escaparHtmlEntrega(mensaje)}

            <button type="button"
                    class="btn-close"
                    data-bs-dismiss="alert">
            </button>

        </div>
    `;
}

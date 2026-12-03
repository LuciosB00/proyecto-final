
const API_VENTAS = "/api/ventas";
const API_PRODUCTOS_VENTA = "/api/productos";

let ventas = [];
let productosVenta = [];

let modalVenta;
let modalDetalleVenta;

document.addEventListener("DOMContentLoaded", () => {
    const elementoModalVenta = document.getElementById("modalVenta");
    const elementoModalDetalle = document.getElementById("modalDetalleVenta");

    modalVenta = new bootstrap.Modal(elementoModalVenta);
    modalDetalleVenta = new bootstrap.Modal(elementoModalDetalle);

    document.getElementById("btnNuevaVenta")
        .addEventListener("click", abrirFormularioVenta);

    document.getElementById("btnActualizarVentas")
        .addEventListener("click", cargarVentas);

    document.getElementById("buscarVenta")
        .addEventListener("input", cargarVentas);

    document.getElementById("filtroEstadoVenta")
        .addEventListener("change", cargarVentas);

    document.getElementById("filtroDesdeVenta")
        .addEventListener("change", cargarVentas);

    document.getElementById("filtroHastaVenta")
        .addEventListener("change", cargarVentas);

    document.getElementById("btnAgregarDetalleVenta")
        .addEventListener("click", agregarFilaProducto);

    document.getElementById("contenedorDetallesVenta")
        .addEventListener("change", manejarCambioProducto);

    document.getElementById("contenedorDetallesVenta")
        .addEventListener("input", manejarCambioCantidad);

    document.getElementById("contenedorDetallesVenta")
        .addEventListener("click", manejarEliminarProducto);

    document.getElementById("modalidadEntregaVenta")
        .addEventListener("change", actualizarModalidadEntrega);

    document.getElementById("costoEnvioVenta")
        .addEventListener("input", actualizarTotales);

    document.getElementById("formVenta")
        .addEventListener("submit", guardarVenta);

    document.getElementById("tablaVentas")
        .addEventListener("click", manejarAccionVenta);

    document.getElementById("accionesDetalleVenta")
        .addEventListener("click", manejarAccionVenta);

    cargarVentas();
});


// ==========================================
// UTILIDADES
// ==========================================

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

function formatoMoneda(valor) {
    return new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS"
    }).format(Number(valor) || 0);
}

function formatoFecha(fecha) {
    if (!fecha) return "-";

    const fechaConvertida = new Date(fecha);

    if (Number.isNaN(fechaConvertida.getTime())) {
        return fecha;
    }

    return fechaConvertida.toLocaleString("es-AR");
}

function obtenerSaldo(venta) {
    return Math.max(
        Number(venta.total || 0) - Number(venta.montoPagado || 0),
        0
    );
}

async function obtenerRespuesta(response) {
    const texto = await response.text();

    let datos = null;

    try {
        datos = texto ? JSON.parse(texto) : null;
    } catch {
        datos = texto;
    }

    if (!response.ok) {
        let mensaje = "Ocurrió un error en la operación.";

        if (typeof datos === "string" && datos.trim()) {
            mensaje = datos;
        } else if (datos?.message) {
            mensaje = datos.message;
        } else if (datos?.error) {
            mensaje = datos.error;
        } else if (datos?.errors) {
            mensaje = Object.values(datos.errors).join(", ");
        }

        throw new Error(mensaje);
    }

    return datos;
}

function mostrarMensaje(mensaje, tipo = "info") {
    const contenedor = document.getElementById("mensajeVentas");

    contenedor.innerHTML = `
        <div class="alert alert-${tipo} alert-dismissible fade show" role="alert">
            ${escaparHTML(mensaje)}
            <button type="button" class="btn-close"
                    data-bs-dismiss="alert" aria-label="Cerrar"></button>
        </div>
    `;
}

function mostrarErrorFormulario(mensaje) {
    document.getElementById("errorFormularioVenta").innerHTML = `
        <div class="alert alert-danger">
            ${escaparHTML(mensaje)}
        </div>
    `;
}

function limpiarErrorFormulario() {
    document.getElementById("errorFormularioVenta").innerHTML = "";
}

function obtenerClaseEstado(estado) {
    const clases = {
        EN_ESPERA: "secondary",
        DEBE: "warning",
        PAGADO: "success",
        CANCELADO: "danger"
    };

    return clases[estado] || "secondary";
}

function nombreEstado(estado) {
    const nombres = {
        EN_ESPERA: "En espera",
        DEBE: "Debe",
        PAGADO: "Pagado",
        CANCELADO: "Cancelado"
    };

    return nombres[estado] || estado || "-";
}

function nombreEntrega(estado) {
    const nombres = {
        NO_APLICA: "No aplica",
        PENDIENTE: "Pendiente",
        EN_CAMINO: "En camino",
        ENTREGADO: "Entregado"
    };

    return nombres[estado] || estado || "-";
}

function nombreModalidad(modalidad) {
    const nombres = {
        RETIRO_LOCAL: "Retiro local",
        DELIVERY: "Delivery"
    };

    return nombres[modalidad] || modalidad || "-";
}


// ==========================================
// CARGAR VENTAS
// ==========================================

async function cargarVentas() {
    const tabla = document.getElementById("tablaVentas");

    tabla.innerHTML = `
        <tr>
            <td colspan="9" class="text-center text-muted">
                Cargando ventas...
            </td>
        </tr>
    `;

    try {
        const parametros = new URLSearchParams();

        const producto = document.getElementById("buscarVenta").value.trim();
        const estado = document.getElementById("filtroEstadoVenta").value;
        const desde = document.getElementById("filtroDesdeVenta").value;
        const hasta = document.getElementById("filtroHastaVenta").value;

        if (producto) parametros.append("producto", producto);
        if (estado) parametros.append("estado", estado);
        if (desde) parametros.append("desde", desde);
        if (hasta) parametros.append("hasta", hasta);

        const url = parametros.toString()
            ? `${API_VENTAS}?${parametros.toString()}`
            : API_VENTAS;

        const response = await fetch(url);
        ventas = await obtenerRespuesta(response);

        renderizarVentas();

    } catch (error) {
        tabla.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-danger">
                    No se pudieron cargar las ventas.
                </td>
            </tr>
        `;

        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// RENDERIZAR TABLA
// ==========================================

function renderizarVentas() {
    const tabla = document.getElementById("tablaVentas");

    if (!Array.isArray(ventas) || ventas.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-muted py-4">
                    No hay ventas para mostrar.
                </td>
            </tr>
        `;
        return;
    }

    tabla.innerHTML = ventas.map(venta => `
        <tr>
            <td>#${venta.id}</td>

            <td>${escaparHTML(formatoFecha(venta.fecha))}</td>

            <td>${escaparHTML(nombreModalidad(venta.modalidadEntrega))}</td>

            <td>${formatoMoneda(venta.total)}</td>

            <td>${formatoMoneda(venta.montoPagado)}</td>

            <td>${formatoMoneda(obtenerSaldo(venta))}</td>

            <td>
                <span class="badge text-bg-${obtenerClaseEstado(venta.estado)}">
                    ${escaparHTML(nombreEstado(venta.estado))}
                </span>
            </td>

            <td>${escaparHTML(nombreEntrega(venta.estadoEntrega))}</td>

            <td>
                <button class="btn btn-sm btn-outline-primary"
                        data-action="detalle"
                        data-id="${venta.id}"
                        title="Ver detalle">
                    <i class="bi bi-eye"></i>
                </button>
            </td>
        </tr>
    `).join("");
}


// ==========================================
// FORMULARIO DE CREACIÓN
// ==========================================

async function abrirFormularioVenta() {
    limpiarErrorFormulario();

    try {
        const response = await fetch(API_PRODUCTOS_VENTA);
        productosVenta = await obtenerRespuesta(response);

        if (!Array.isArray(productosVenta) || productosVenta.length === 0) {
            mostrarMensaje(
                "Primero necesitás registrar al menos un producto.",
                "warning"
            );
            return;
        }

        document.getElementById("formVenta").reset();
        document.getElementById("contenedorDetallesVenta").innerHTML = "";

        document.getElementById("modalidadEntregaVenta").value = "RETIRO_LOCAL";
        document.getElementById("montoPagadoVenta").value = "0";
        document.getElementById("costoEnvioVenta").value = "0";

        actualizarModalidadEntrega();
        agregarFilaProducto();
        actualizarTotales();

        modalVenta.show();

    } catch (error) {
        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// PRODUCTOS Y CANTIDADES
// ==========================================

function agregarFilaProducto() {
    const contenedor = document.getElementById("contenedorDetallesVenta");

    const opciones = productosVenta.map(producto => `
        <option value="${producto.id}">
            ${escaparHTML(producto.nombre)}
            - ${formatoMoneda(producto.precio)}
            (Stock: ${producto.stock})
        </option>
    `).join("");

    const fila = document.createElement("div");

    fila.className = "row g-2 align-items-end mb-3 fila-detalle-venta";

    fila.innerHTML = `
        <div class="col-md-7">
            <label class="form-label">Producto</label>
            <select class="form-select producto-detalle" required>
                <option value="">Seleccionar producto</option>
                ${opciones}
            </select>
        </div>

        <div class="col-md-3">
            <label class="form-label">Cantidad</label>
            <input type="number" class="form-control cantidad-detalle"
                   min="1" step="1" value="1" required>
        </div>

        <div class="col-md-2">
            <button type="button"
                    class="btn btn-outline-danger w-100 btn-eliminar-detalle"
                    title="Eliminar producto">
                <i class="bi bi-trash"></i>
            </button>
        </div>

        <div class="col-12">
            <small class="text-muted subtotal-detalle">
                Subtotal: ${formatoMoneda(0)}
            </small>
        </div>
    `;

    contenedor.appendChild(fila);
    actualizarTotales();
}

function manejarCambioProducto(event) {
    if (event.target.classList.contains("producto-detalle")) {
        actualizarTotales();
    }
}

function manejarCambioCantidad(event) {
    if (event.target.classList.contains("cantidad-detalle")) {
        actualizarTotales();
    }
}

function manejarEliminarProducto(event) {
    const boton = event.target.closest(".btn-eliminar-detalle");

    if (!boton) return;

    const filas = document.querySelectorAll(".fila-detalle-venta");

    if (filas.length <= 1) {
        mostrarErrorFormulario(
            "La venta debe contener al menos un producto."
        );
        return;
    }

    boton.closest(".fila-detalle-venta").remove();

    limpiarErrorFormulario();
    actualizarTotales();
}

function obtenerProductoSeleccionado(id) {
    return productosVenta.find(
        producto => Number(producto.id) === Number(id)
    );
}


// ==========================================
// CÁLCULO DE TOTALES
// ==========================================

function actualizarTotales() {
    let subtotal = 0;

    document.querySelectorAll(".fila-detalle-venta").forEach(fila => {
        const productoId = fila.querySelector(".producto-detalle").value;
        const cantidad = Number(
            fila.querySelector(".cantidad-detalle").value
        );

        const producto = obtenerProductoSeleccionado(productoId);

        const importe = producto && cantidad > 0
            ? Number(producto.precio) * cantidad
            : 0;

        subtotal += importe;

        fila.querySelector(".subtotal-detalle").textContent =
            `Subtotal: ${formatoMoneda(importe)}`;
    });

    const modalidad = document.getElementById("modalidadEntregaVenta").value;

    const costoEnvio = modalidad === "DELIVERY"
        ? Math.max(
            Number(document.getElementById("costoEnvioVenta").value) || 0,
            0
        )
        : 0;

    document.getElementById("subtotalVenta").textContent =
        formatoMoneda(subtotal);

    document.getElementById("resumenEnvioVenta").textContent =
        formatoMoneda(costoEnvio);

    document.getElementById("totalVenta").textContent =
        formatoMoneda(subtotal + costoEnvio);
}


// ==========================================
// MODALIDAD DE ENTREGA
// ==========================================

function actualizarModalidadEntrega() {
    const modalidad = document.getElementById("modalidadEntregaVenta").value;
    const camposDelivery = document.getElementById("camposDeliveryVenta");

    const esDelivery = modalidad === "DELIVERY";

    camposDelivery.classList.toggle("d-none", !esDelivery);

    document.getElementById("direccionEntregaVenta").required = esDelivery;

    if (!esDelivery) {
        document.getElementById("direccionEntregaVenta").value = "";
        document.getElementById("costoEnvioVenta").value = "0";
    }

    actualizarTotales();
}


// ==========================================
// GUARDAR VENTA
// ==========================================

async function guardarVenta(event) {
    event.preventDefault();
    limpiarErrorFormulario();

    const filas = document.querySelectorAll(".fila-detalle-venta");
    const detalles = [];

    for (const fila of filas) {
        const productoId = Number(
            fila.querySelector(".producto-detalle").value
        );

        const cantidad = Number(
            fila.querySelector(".cantidad-detalle").value
        );

        if (!productoId || !Number.isInteger(cantidad) || cantidad <= 0) {
            mostrarErrorFormulario(
                "Seleccioná un producto e ingresá una cantidad válida."
            );
            return;
        }

        detalles.push({
            productoId,
            cantidad
        });
    }

    if (detalles.length === 0) {
        mostrarErrorFormulario("Agregá al menos un producto.");
        return;
    }

    const modalidadEntrega =
        document.getElementById("modalidadEntregaVenta").value;

    const direccionEntrega =
        document.getElementById("direccionEntregaVenta").value.trim();

    const costoEnvio = modalidadEntrega === "DELIVERY"
        ? Number(document.getElementById("costoEnvioVenta").value)
        : 0;

    const montoPagado =
        Number(document.getElementById("montoPagadoVenta").value);

    if (!Number.isFinite(costoEnvio) || costoEnvio < 0) {
        mostrarErrorFormulario("El costo de envío no es válido.");
        return;
    }

    if (!Number.isFinite(montoPagado) || montoPagado < 0) {
        mostrarErrorFormulario("El monto pagado no es válido.");
        return;
    }

    if (modalidadEntrega === "DELIVERY" && !direccionEntrega) {
        mostrarErrorFormulario(
            "Ingresá la dirección de entrega."
        );
        return;
    }

    const datosVenta = {
        montoPagado,
        costoEnvio,
        modalidadEntrega,
        direccionEntrega: modalidadEntrega === "DELIVERY"
            ? direccionEntrega
            : null,
        detalles
    };

    const boton = document.getElementById("btnGuardarVenta");
    boton.disabled = true;
    boton.textContent = "Guardando...";

    try {
        const response = await fetch(API_VENTAS, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datosVenta)
        });

        await obtenerRespuesta(response);

        modalVenta.hide();

        mostrarMensaje(
            "La venta se creó correctamente y quedó en espera.",
            "success"
        );

        await cargarVentas();

    } catch (error) {
        mostrarErrorFormulario(error.message);

    } finally {
        boton.disabled = false;
        boton.textContent = "Crear venta";
    }
}


// ==========================================
// VER DETALLE DE VENTA
// ==========================================

async function mostrarDetalleVenta(id) {
    try {
        const response = await fetch(`${API_VENTAS}/${id}`);
        const venta = await obtenerRespuesta(response);

        const detalles = Array.isArray(venta.detalles)
            ? venta.detalles
            : [];

        const filas = detalles.map(detalle => `
            <tr>
                <td>${escaparHTML(detalle.producto?.nombre || "Producto")}</td>
                <td>${detalle.cantidad}</td>
                <td>${formatoMoneda(detalle.precioUnitario)}</td>
                <td>${formatoMoneda(detalle.subtotal)}</td>
            </tr>
        `).join("");

        document.getElementById("tituloDetalleVenta").textContent =
            `Venta #${venta.id}`;

        document.getElementById("contenidoDetalleVenta").innerHTML = `
            <div class="row g-3 mb-4">
                <div class="col-md-6">
                    <strong>Fecha:</strong>
                    <div>${escaparHTML(formatoFecha(venta.fecha))}</div>
                </div>

                <div class="col-md-6">
                    <strong>Estado:</strong>
                    <div>${escaparHTML(nombreEstado(venta.estado))}</div>
                </div>

                <div class="col-md-6">
                    <strong>Modalidad:</strong>
                    <div>${escaparHTML(nombreModalidad(venta.modalidadEntrega))}</div>
                </div>

                <div class="col-md-6">
                    <strong>Estado de entrega:</strong>
                    <div>${escaparHTML(nombreEntrega(venta.estadoEntrega))}</div>
                </div>

                ${venta.direccionEntrega ? `
                    <div class="col-12">
                        <strong>Dirección:</strong>
                        <div>${escaparHTML(venta.direccionEntrega)}</div>
                    </div>
                ` : ""}
            </div>

            <h6>Productos</h6>

            <div class="table-responsive">
                <table class="table table-sm">
                    <thead>
                        <tr>
                            <th>Producto</th>
                            <th>Cantidad</th>
                            <th>Precio unitario</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${filas}
                    </tbody>
                </table>
            </div>

            <hr>

            <div class="row justify-content-end">
                <div class="col-md-6">
                    <div class="d-flex justify-content-between mb-2">
                        <span>Envío</span>
                        <strong>${formatoMoneda(venta.costoEnvio)}</strong>
                    </div>

                    <div class="d-flex justify-content-between mb-2">
                        <span>Total</span>
                        <strong>${formatoMoneda(venta.total)}</strong>
                    </div>

                    <div class="d-flex justify-content-between mb-2">
                        <span>Pagado</span>
                        <strong>${formatoMoneda(venta.montoPagado)}</strong>
                    </div>

                    <div class="d-flex justify-content-between">
                        <span>Saldo pendiente</span>
                        <strong>${formatoMoneda(obtenerSaldo(venta))}</strong>
                    </div>
                </div>
            </div>
        `;

        renderizarAccionesVenta(venta);

        modalDetalleVenta.show();

    } catch (error) {
        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// ACCIONES DISPONIBLES SEGÚN ESTADO
// ==========================================

function renderizarAccionesVenta(venta) {
    const contenedor = document.getElementById("accionesDetalleVenta");

    let botones = "";

    if (venta.estado === "EN_ESPERA") {
        botones += `
            <button class="btn btn-primary"
                    data-action="confirmar"
                    data-id="${venta.id}">
                Confirmar venta
            </button>
        `;
    }

    if (venta.estado === "DEBE") {
        botones += `
            <button class="btn btn-success"
                    data-action="pago"
                    data-id="${venta.id}">
                Registrar pago
            </button>
        `;
    }

    if (
        venta.estado === "PAGADO" &&
        venta.modalidadEntrega === "DELIVERY" &&
        venta.estadoEntrega === "PENDIENTE"
    ) {
        botones += `
            <button class="btn btn-primary"
                    data-action="en-camino"
                    data-id="${venta.id}">
                Marcar en camino
            </button>
        `;
    }

    if (
        venta.estado === "PAGADO" &&
        (
            (venta.modalidadEntrega === "DELIVERY" &&
                venta.estadoEntrega === "EN_CAMINO") ||
            (venta.modalidadEntrega === "RETIRO_LOCAL" &&
                venta.estadoEntrega === "NO_APLICA")
        )
    ) {
        botones += `
            <button class="btn btn-success"
                    data-action="entregada"
                    data-id="${venta.id}">
                Marcar entregada
            </button>
        `;
    }

    contenedor.innerHTML = `
        <button type="button" class="btn btn-secondary"
                data-bs-dismiss="modal">
            Cerrar
        </button>
        ${botones}
    `;
}


// ==========================================
// MANEJAR ACCIONES
// ==========================================

async function manejarAccionVenta(event) {
    const boton = event.target.closest("[data-action]");

    if (!boton) return;

    const accion = boton.dataset.action;
    const id = boton.dataset.id;

    if (!id) return;

    if (accion === "detalle") {
        await mostrarDetalleVenta(id);
        return;
    }

    if (accion === "confirmar" || accion === "pago") {
        await registrarPago(id);
        return;
    }

    if (accion === "en-camino") {
        await cambiarEstadoEntrega(
            id,
            "en-camino",
            "¿Confirmás que el pedido está en camino?"
        );
        return;
    }

    if (accion === "entregada") {
        await cambiarEstadoEntrega(
            id,
            "entregada",
            "¿Confirmás que el pedido fue entregado al cliente?"
        );
    }
}


// ==========================================
// CONFIRMAR VENTA Y REGISTRAR PAGOS
// ==========================================

async function registrarPago(id) {
    const venta = ventas.find(
        item => Number(item.id) === Number(id)
    );

    let ventaActual = venta;

    if (!ventaActual) {
        try {
            const response = await fetch(`${API_VENTAS}/${id}`);
            ventaActual = await obtenerRespuesta(response);
        } catch (error) {
            mostrarMensaje(error.message, "danger");
            return;
        }
    }

    const total = Number(ventaActual.total);
    const pagadoActual = Number(ventaActual.montoPagado || 0);
    const saldoPendiente = Math.max(total - pagadoActual, 0);

    if (saldoPendiente <= 0) {
        mostrarMensaje("Esta venta ya está completamente pagada.", "info");
        return;
    }

    const entrada = prompt(
        `Venta #${id}\n` +
        `Total: ${formatoMoneda(total)}\n` +
        `Pagado hasta ahora: ${formatoMoneda(pagadoActual)}\n` +
        `Saldo pendiente: ${formatoMoneda(saldoPendiente)}\n\n` +
        "Ingresá el importe del NUEVO pago:"
    );

    if (entrada === null) return;

    const nuevoPago = Number(entrada.trim().replace(",", "."));

    if (!Number.isFinite(nuevoPago) || nuevoPago <= 0) {
        mostrarMensaje("Ingresá un importe válido mayor a cero.", "warning");
        return;
    }

    if (nuevoPago > saldoPendiente) {
        mostrarMensaje(
            `El importe supera el saldo pendiente de ${formatoMoneda(saldoPendiente)}.`,
            "warning"
        );
        return;
    }

    const nuevoMontoAcumulado = pagadoActual + nuevoPago;

    const nuevoEstado = nuevoMontoAcumulado >= total
        ? "PAGADO"
        : "DEBE";

    if (!confirm(
        `¿Confirmás el pago de ${formatoMoneda(nuevoPago)}?\n\n` +
        `Nuevo total abonado: ${formatoMoneda(nuevoMontoAcumulado)}\n` +
        `Saldo restante: ${formatoMoneda(total - nuevoMontoAcumulado)}`
    )) {
        return;
    }

    try {
        const response = await fetch(`${API_VENTAS}/${id}/pago`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                estado: nuevoEstado,
                montoPagado: nuevoMontoAcumulado
            })
        });

        await obtenerRespuesta(response);

        mostrarMensaje(
            nuevoEstado === "PAGADO"
                ? "¡Venta completamente pagada!"
                : "Pago registrado correctamente.",
            "success"
        );

        document.activeElement?.blur();
        modalDetalleVenta.hide();

        await cargarVentas();

    } catch (error) {
        mostrarMensaje(error.message, "danger");
    }
}

// ==========================================
// ACTUALIZAR ESTADO DE ENTREGA
// ==========================================

async function cambiarEstadoEntrega(id, accion, confirmacion) {
    if (!confirm(confirmacion)) return;

    try {
        const response = await fetch(
            `${API_VENTAS}/${id}/${accion}`,
            { method: "PATCH" }
        );

        await obtenerRespuesta(response);

        mostrarMensaje(
            accion === "en-camino"
                ? "El pedido fue marcado en camino."
                : "El pedido fue marcado como entregado.",
            "success"
        );

        modalDetalleVenta.hide();
        await cargarVentas();

    } catch (error) {
        mostrarMensaje(error.message, "danger");
    }
}

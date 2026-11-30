
// ========================================
// PRODUCTOS - CONFIGURACIÓN
// ========================================

const API_PRODUCTOS = "/api/productos";

let productos = [];
let modalProducto;

// Formato monetario argentino
const formatoPrecio = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS"
});

// ========================================
// ELEMENTOS DEL DOM
// ========================================

const tablaProductos = document.getElementById("tablaProductos");
const buscarProducto = document.getElementById("buscarProducto");
const filtroStock = document.getElementById("filtroStock");

const totalProductos = document.getElementById("totalProductos");
const productosStockBajo = document.getElementById("productosStockBajo");

const mensajeProductos = document.getElementById("mensajeProductos");

const formProducto = document.getElementById("formProducto");
const modalElemento = document.getElementById("modalProducto");

const productoId = document.getElementById("productoId");
const nombreProducto = document.getElementById("nombreProducto");
const precioProducto = document.getElementById("precioProducto");
const stockProducto = document.getElementById("stockProducto");

const tituloModalProducto = document.getElementById("tituloModalProducto");
const btnGuardarProducto = document.getElementById("btnGuardarProducto");
const errorFormularioProducto = document.getElementById("errorFormularioProducto");

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    modalProducto = new bootstrap.Modal(modalElemento);

    document.getElementById("btnNuevoProducto")
        .addEventListener("click", abrirFormularioNuevo);

    buscarProducto.addEventListener("input", renderizarProductos);

    filtroStock.addEventListener("change", renderizarProductos);

    formProducto.addEventListener("submit", guardarProducto);

    modalElemento.addEventListener("hidden.bs.modal", () => {
        formProducto.reset();
        productoId.value = "";
        ocultarErrorFormulario();
    });

    cargarProductos();
});

// ========================================
// PETICIONES HTTP
// ========================================

async function solicitarAPI(url, opciones = {}) {

    const respuesta = await fetch(url, {
        ...opciones,
        headers: {
            "Content-Type": "application/json",
            ...opciones.headers
        }
    });

    if (!respuesta.ok) {

        if (respuesta.status === 204) {
            return null;
        }

        const texto = await respuesta.text();

        let mensaje = texto;

        try {
            const error = JSON.parse(texto);
            mensaje = error.message || error.detail || error.error || texto;
        } catch {
            // La respuesta no contiene JSON.
        }

        throw new Error(mensaje || `Error HTTP ${respuesta.status}`);
    }

    if (respuesta.status === 204) {
        return null;
    }

    return respuesta.json();
}

// ========================================
// CARGAR PRODUCTOS
// ========================================

async function cargarProductos() {

    tablaProductos.innerHTML = `
        <tr>
            <td colspan="5" class="text-center py-4">
                Cargando productos...
            </td>
        </tr>
    `;

    try {

        productos = await solicitarAPI(API_PRODUCTOS);

        actualizarIndicadores();
        renderizarProductos();

        mensajeProductos.textContent =
            "Catálogo actualizado correctamente.";

    } catch (error) {

        console.error("Error al cargar productos:", error);

        tablaProductos.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger py-4">
                    No se pudieron cargar los productos.
                </td>
            </tr>
        `;

        mensajeProductos.textContent =
            "Verificá la conexión con el servidor.";

    }
}

// ========================================
// INDICADORES
// ========================================

function actualizarIndicadores() {

    totalProductos.textContent = productos.length;

    const cantidadStockBajo = productos.filter(
        producto => producto.stock <= 5
    ).length;

    productosStockBajo.textContent = cantidadStockBajo;
}

// ========================================
// RENDERIZAR TABLA
// ========================================

function renderizarProductos() {

    const busqueda = buscarProducto.value.trim().toLowerCase();
    const filtro = filtroStock.value;

    const filtrados = productos.filter(producto => {

        const coincideNombre = producto.nombre
            .toLowerCase()
            .includes(busqueda);

        const coincideStock =
            filtro === "todos" ||
            (filtro === "bajo" && producto.stock <= 5) ||
            (filtro === "normal" && producto.stock > 5);

        return coincideNombre && coincideStock;
    });

    if (filtrados.length === 0) {

        tablaProductos.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    No se encontraron productos.
                </td>
            </tr>
        `;

        return;
    }

    tablaProductos.innerHTML = filtrados.map(producto => {

        const stockBajo = producto.stock <= 5;

        return `
            <tr>

                <td>
                    <div class="fw-semibold">
                        ${escaparHTML(producto.nombre)}
                    </div>
                    <small class="text-muted">
                        ID: ${producto.id}
                    </small>
                </td>

                <td>
                    ${formatoPrecio.format(Number(producto.precio))}
                </td>

                <td>
                    <span class="badge ${
            stockBajo
                ? "text-bg-warning"
                : "text-bg-light"
        }">
                        ${producto.stock} unidades
                    </span>
                </td>

                <td>
                    <span class="badge text-bg-success">
                        Activo
                    </span>
                </td>

                <td class="text-end">

                    <button class="btn btn-sm btn-outline-primary me-1"
                            title="Editar"
                            data-accion="editar"
                            data-id="${producto.id}">
                        <i class="bi bi-pencil"></i>
                    </button>

                    <button class="btn btn-sm btn-outline-danger"
                            title="Desactivar"
                            data-accion="desactivar"
                            data-id="${producto.id}">
                        <i class="bi bi-trash"></i>
                    </button>

                </td>

            </tr>
        `;

    }).join("");
}

// ========================================
// EVITAR INYECCIÓN HTML
// ========================================

function escaparHTML(valor) {

    return String(valor ?? "").replace(/[&<>"']/g, caracter => {

        const entidades = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entidades[caracter];
    });
}

// ========================================
// EVENTOS DE LA TABLA
// ========================================

tablaProductos.addEventListener("click", evento => {

    const boton = evento.target.closest("button[data-accion]");

    if (!boton) {
        return;
    }

    const id = Number(boton.dataset.id);
    const accion = boton.dataset.accion;

    if (accion === "editar") {
        abrirFormularioEdicion(id);
    }

    if (accion === "desactivar") {
        desactivarProducto(id);
    }
});

// ========================================
// FORMULARIO: NUEVO PRODUCTO
// ========================================

function abrirFormularioNuevo() {

    formProducto.reset();

    productoId.value = "";

    tituloModalProducto.textContent = "Nuevo producto";
    btnGuardarProducto.textContent = "Guardar producto";

    ocultarErrorFormulario();

    modalProducto.show();
}

// ========================================
// FORMULARIO: EDITAR PRODUCTO
// ========================================

function abrirFormularioEdicion(id) {

    const producto = productos.find(p => p.id === id);

    if (!producto) {
        return;
    }

    productoId.value = producto.id;
    nombreProducto.value = producto.nombre;
    precioProducto.value = producto.precio;
    stockProducto.value = producto.stock;

    tituloModalProducto.textContent = "Editar producto";
    btnGuardarProducto.textContent = "Guardar cambios";

    ocultarErrorFormulario();

    modalProducto.show();
}

// ========================================
// CREAR / ACTUALIZAR PRODUCTO
// ========================================

async function guardarProducto(evento) {

    evento.preventDefault();

    ocultarErrorFormulario();

    const id = productoId.value;

    const datos = {
        nombre: nombreProducto.value.trim(),
        precio: Number(precioProducto.value),
        stock: Number(stockProducto.value)
    };

    if (!datos.nombre || !Number.isFinite(datos.precio) ||
        datos.precio <= 0 || !Number.isInteger(datos.stock) ||
        datos.stock < 0) {

        mostrarErrorFormulario(
            "Verificá los datos. El precio debe ser mayor a cero y el stock no puede ser negativo."
        );

        return;
    }

    btnGuardarProducto.disabled = true;
    btnGuardarProducto.textContent = "Guardando...";

    try {

        if (id) {

            await solicitarAPI(`${API_PRODUCTOS}/${id}`, {
                method: "PUT",
                body: JSON.stringify(datos)
            });

            mensajeProductos.textContent =
                "Producto actualizado correctamente.";

        } else {

            await solicitarAPI(API_PRODUCTOS, {
                method: "POST",
                body: JSON.stringify(datos)
            });

            mensajeProductos.textContent =
                "Producto registrado correctamente.";
        }

        modalProducto.hide();

        await cargarProductos();

    } catch (error) {

        console.error("Error al guardar producto:", error);

        mostrarErrorFormulario(
            "No se pudo guardar el producto. " + error.message
        );

    } finally {

        btnGuardarProducto.disabled = false;

        btnGuardarProducto.textContent = id
            ? "Guardar cambios"
            : "Guardar producto";
    }
}

// ========================================
// DESACTIVAR PRODUCTO
// ========================================

async function desactivarProducto(id) {

    const producto = productos.find(p => p.id === id);

    if (!producto) {
        return;
    }

    const confirmar = confirm(
        `¿Querés desactivar el producto "${producto.nombre}"?`
    );

    if (!confirmar) {
        return;
    }

    try {

        await solicitarAPI(`${API_PRODUCTOS}/${id}`, {
            method: "DELETE"
        });

        mensajeProductos.textContent =
            "Producto desactivado correctamente.";

        await cargarProductos();

    } catch (error) {

        console.error("Error al desactivar producto:", error);

        mensajeProductos.textContent =
            "No se pudo desactivar el producto: " + error.message;
    }
}

// ========================================
// MENSAJES DEL FORMULARIO
// ========================================

function mostrarErrorFormulario(mensaje) {

    errorFormularioProducto.textContent = mensaje;

    errorFormularioProducto.classList.remove("d-none");
}

function ocultarErrorFormulario() {

    errorFormularioProducto.textContent = "";

    errorFormularioProducto.classList.add("d-none");
}

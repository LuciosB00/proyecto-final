
// ========================================
// INVENTARIO - CONFIGURACIÓN
// ========================================

const API_INVENTARIO_PRODUCTOS = "/api/productos";
const API_INVENTARIO_STOCK_BAJO = "/api/productos/stock-bajo";

let inventarioProductos = [];
let inventarioStockBajoIds = new Set();

// Formato monetario argentino
const inventarioFormatoPrecio = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS"
});

// ========================================
// ELEMENTOS DEL DOM
// ========================================

const invTotalProductos = document.getElementById("invTotalProductos");
const invTotalUnidades = document.getElementById("invTotalUnidades");
const invStockBajo = document.getElementById("invStockBajo");
const invAgotados = document.getElementById("invAgotados");

const invBuscarProducto = document.getElementById("invBuscarProducto");
const invFiltroStock = document.getElementById("invFiltroStock");
const invTablaProductos = document.getElementById("invTablaProductos");
const invMensaje = document.getElementById("invMensaje");
const btnActualizarInventario = document.getElementById("btnActualizarInventario");

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener("DOMContentLoaded", () => {

    btnActualizarInventario.addEventListener(
        "click",
        cargarInventario
    );

    invBuscarProducto.addEventListener(
        "input",
        renderizarInventario
    );

    invFiltroStock.addEventListener(
        "change",
        renderizarInventario
    );

    cargarInventario();
});

// ========================================
// CONSULTAR API
// ========================================

async function obtenerDatosInventario(url) {

    const respuesta = await fetch(url);

    if (!respuesta.ok) {
        throw new Error(`Error HTTP ${respuesta.status}`);
    }

    return respuesta.json();
}

// ========================================
// CARGAR INVENTARIO
// ========================================

async function cargarInventario() {

    invMensaje.textContent = "Actualizando inventario...";

    btnActualizarInventario.disabled = true;

    try {

        const [productos, productosStockBajo] = await Promise.all([
            obtenerDatosInventario(API_INVENTARIO_PRODUCTOS),
            obtenerDatosInventario(API_INVENTARIO_STOCK_BAJO)
        ]);

        inventarioProductos = productos;

        inventarioStockBajoIds = new Set(
            productosStockBajo.map(producto => producto.id)
        );

        actualizarIndicadoresInventario();
        renderizarInventario();

        invMensaje.textContent =
            "Inventario actualizado correctamente.";

    } catch (error) {

        console.error("Error al cargar inventario:", error);

        invMensaje.textContent =
            "No se pudo obtener el inventario. Verificá la conexión con el servidor.";

        invTablaProductos.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-danger py-4">
                    Error al cargar las existencias.
                </td>
            </tr>
        `;

    } finally {

        btnActualizarInventario.disabled = false;
    }
}

// ========================================
// INDICADORES
// ========================================

function actualizarIndicadoresInventario() {

    const cantidadProductos = inventarioProductos.length;

    const totalUnidades = inventarioProductos.reduce(
        (total, producto) => total + Number(producto.stock),
        0
    );

    const cantidadStockBajo = inventarioStockBajoIds.size;

    const cantidadAgotados = inventarioProductos.filter(
        producto => Number(producto.stock) === 0
    ).length;

    invTotalProductos.textContent =
        cantidadProductos.toLocaleString("es-AR");

    invTotalUnidades.textContent =
        totalUnidades.toLocaleString("es-AR");

    invStockBajo.textContent =
        cantidadStockBajo.toLocaleString("es-AR");

    invAgotados.textContent =
        cantidadAgotados.toLocaleString("es-AR");
}

// ========================================
// RENDERIZAR TABLA
// ========================================

function renderizarInventario() {

    const busqueda = invBuscarProducto.value
        .trim()
        .toLowerCase();

    const filtro = invFiltroStock.value;

    const filtrados = inventarioProductos.filter(producto => {

        const nombre = String(producto.nombre ?? "").toLowerCase();

        const stock = Number(producto.stock);

        const coincideNombre = nombre.includes(busqueda);

        let coincideFiltro = true;

        if (filtro === "normal") {
            coincideFiltro = stock > 5;
        }

        if (filtro === "bajo") {
            coincideFiltro = stock > 0 && stock <= 5;
        }

        if (filtro === "agotado") {
            coincideFiltro = stock === 0;
        }

        return coincideNombre && coincideFiltro;
    });

    if (filtrados.length === 0) {

        invTablaProductos.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted py-4">
                    No se encontraron productos.
                </td>
            </tr>
        `;

        return;
    }

    invTablaProductos.innerHTML = filtrados.map(producto => {

        const stock = Number(producto.stock);

        let estado;
        let claseEstado;

        if (stock === 0) {
            estado = "Agotado";
            claseEstado = "text-bg-danger";
        } else if (stock <= 5) {
            estado = "Stock bajo";
            claseEstado = "text-bg-warning";
        } else {
            estado = "Normal";
            claseEstado = "text-bg-success";
        }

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
                    ${inventarioFormatoPrecio.format(
            Number(producto.precio)
        )}
                </td>

                <td>
                    <span class="fw-semibold">
                        ${stock.toLocaleString("es-AR")}
                    </span>
                    <small class="text-muted"> unidades</small>
                </td>

                <td>
                    <span class="badge ${claseEstado}">
                        ${estado}
                    </span>
                </td>

            </tr>
        `;

    }).join("");
}

// ========================================
// ESCAPAR CONTENIDO HTML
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

const API_REPORTES = "/api/reportes";

let graficoVentasMes = null;
let graficoEstados = null;

document.addEventListener("DOMContentLoaded", () => {
    const btnActualizar = document.getElementById("btnActualizarReportes");

    if (btnActualizar) {
        btnActualizar.addEventListener("click", cargarReportes);
    }

    cargarReportes();
});

async function cargarReportes() {
    const mensaje = document.getElementById("mensajeReportes");

    try {
        mostrarMensajeReporte("", "");

        const respuesta = await fetch(API_REPORTES);

        if (!respuesta.ok) {
            throw new Error("No se pudieron obtener los reportes.");
        }

        const datos = await respuesta.json();

        renderizarIndicadores(datos);
        renderizarGraficoVentasMes(datos.ventasPorMes || []);
        renderizarGraficoEstados(datos.ventasPorEstado || []);
        renderizarProductoMasVendido(datos.productoMasVendido);
        renderizarStockBajo(datos.productosConStockBajo || []);

    } catch (error) {
        console.error("Error al cargar reportes:", error);

        mostrarMensajeReporte(
            "No se pudieron cargar los reportes. Verificá que el servidor esté funcionando e intentá nuevamente.",
            "danger"
        );
    }
}

// INDICADORES

function renderizarIndicadores(datos) {
    document.getElementById("reporteTotalVendido").textContent =
        formatearMoneda(datos.totalVendido);

    document.getElementById("reporteTotalAdeudado").textContent =
        formatearMoneda(datos.totalAdeudado);

    document.getElementById("reporteCantidadVentas").textContent =
        datos.cantidadVentas ?? 0;
}

// GRÁFICO DE VENTAS POR MES

function renderizarGraficoVentasMes(ventasPorMes) {
    const canvas = document.getElementById("reporteGraficoVentasMes");

    if (graficoVentasMes) {
        graficoVentasMes.destroy();
    }

    const registros = ventasPorMes.map(registro => {
        const [mes, importe] = registro.split(":");

        return {
            mes: mes.trim(),
            importe: Number(importe.trim())
        };
    });

    const etiquetas = registros.map(registro => formatearMes(registro.mes));
    const valores = registros.map(registro => registro.importe);

    graficoVentasMes = new Chart(canvas, {
        type: "bar",
        data: {
            labels: etiquetas,
            datasets: [{
                label: "Total vendido",
                data: valores,
                borderRadius: 6,
                backgroundColor: "#3b82f6"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: contexto => formatearMoneda(contexto.raw)
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: valor => formatearMoneda(valor)
                    }
                }
            }
        }
    });
}

// GRÁFICO DE ESTADOS

function renderizarGraficoEstados(ventasPorEstado) {
    const canvas = document.getElementById("reporteGraficoEstados");

    if (graficoEstados) {
        graficoEstados.destroy();
    }

    const registros = ventasPorEstado.map(registro => {
        const [estado, cantidad] = registro.split(":");

        return {
            estado: estado.trim(),
            cantidad: Number(cantidad.trim())
        };
    });

    const nombresEstados = {
        EN_ESPERA: "En espera",
        DEBE: "Debe",
        PAGADO: "Pagado",
        CANCELADO: "Cancelado"
    };

    const etiquetas = registros.map(registro =>
        nombresEstados[registro.estado] || registro.estado
    );

    const valores = registros.map(registro => registro.cantidad);

    graficoEstados = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels: etiquetas,
            datasets: [{
                data: valores,
                backgroundColor: [
                    "#f59e0b",
                    "#ef4444",
                    "#22c55e",
                    "#6b7280"
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}

// PRODUCTO MÁS VENDIDO

function renderizarProductoMasVendido(nombre) {
    const contenedor = document.getElementById("reporteProductoMasVendido");

    const producto = nombre || "Sin ventas";

    contenedor.innerHTML = `
        <div class="d-flex align-items-center gap-3">
            <div class="rounded-circle bg-warning bg-opacity-10 p-3">
                <i class="bi bi-star-fill fs-3 text-warning"></i>
            </div>
            <div>
                <h5 class="mb-1">${escaparHtmlReporte(producto)}</h5>
                <p class="text-muted mb-0">Producto con mayor cantidad de unidades vendidas</p>
            </div>
        </div>
    `;
}

// STOCK BAJO

function renderizarStockBajo(productos) {
    const tabla = document.getElementById("reporteTablaStockBajo");
    const cantidad = document.getElementById("reporteCantidadStockBajo");

    cantidad.textContent = productos.length;

    if (productos.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="2" class="text-center text-muted py-3">
                    No hay productos con stock bajo.
                </td>
            </tr>
        `;
        return;
    }

    tabla.innerHTML = productos.map(producto => `
        <tr>
            <td>${escaparHtmlReporte(producto.nombre)}</td>
            <td class="text-end">
                <span class="badge ${producto.stock === 0 ? "bg-danger" : "bg-warning text-dark"}">
                    ${producto.stock} unidades
                </span>
            </td>
        </tr>
    `).join("");
}

// UTILIDADES

function formatearMoneda(valor) {
    return new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS",
        maximumFractionDigits: 2
    }).format(Number(valor) || 0);
}

function formatearMes(mes) {
    const [anio, numeroMes] = mes.split("-");

    const fecha = new Date(Number(anio), Number(numeroMes) - 1, 1);

    return fecha.toLocaleDateString("es-AR", {
        month: "short",
        year: "numeric"
    });
}

function escaparHtmlReporte(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

function mostrarMensajeReporte(texto, tipo) {
    const mensaje = document.getElementById("mensajeReportes");

    mensaje.textContent = texto;
    mensaje.className = tipo
        ? `alert alert-${tipo}`
        : "alert d-none";
}
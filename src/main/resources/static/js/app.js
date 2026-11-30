
// ========================================
// CONFIGURACIÓN DE LAS SECCIONES
// ========================================

const pageInformation = {
    inicio: {
        title: "Inicio",
        subtitle: "Resumen general del sistema"
    },
    productos: {
        title: "Productos",
        subtitle: "Administración del catálogo"
    },
    inventario: {
        title: "Inventario",
        subtitle: "Control de existencias"
    },
    ventas: {
        title: "Ventas",
        subtitle: "Administración de operaciones comerciales"
    },
    entregas: {
        title: "Entregas",
        subtitle: "Seguimiento de envíos y retiros"
    },
    reportes: {
        title: "Reportes",
        subtitle: "Consultas y estadísticas"
    }
};

// ========================================
// NAVEGACIÓN
// ========================================

const navigationLinks = document.querySelectorAll(".nav-link-custom");
const views = document.querySelectorAll(".view-section");

const pageTitle = document.getElementById("pageTitle");
const pageSubtitle = document.getElementById("pageSubtitle");
const sidebar = document.getElementById("sidebar");

navigationLinks.forEach(link => {
    link.addEventListener("click", () => {
        const viewName = link.dataset.view;

        if (!pageInformation[viewName]) {
            return;
        }

        // Actualizar navegación
        navigationLinks.forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");

        // Mostrar sección seleccionada
        views.forEach(view => {
            view.classList.remove("active");
        });

        const selectedView = document.getElementById(viewName);

        if (selectedView) {
            selectedView.classList.add("active");
        }

        // Actualizar encabezado
        pageTitle.textContent = pageInformation[viewName].title;
        pageSubtitle.textContent = pageInformation[viewName].subtitle;

        // Cerrar menú móvil
        sidebar.classList.remove("open");
    });
});

// Menú responsive
document.getElementById("menuToggle").addEventListener("click", () => {
    sidebar.classList.toggle("open");
});

// ========================================
// DASHBOARD
// ========================================

let salesByMonthChart = null;
let salesByStatusChart = null;

// Formato monetario argentino
const currencyFormatter = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS"
});

// Elementos del dashboard
const metricTotalVendido = document.getElementById("metricTotalVendido");
const metricTotalAdeudado = document.getElementById("metricTotalAdeudado");
const metricCantidadVentas = document.getElementById("metricCantidadVentas");
const metricStockBajo = document.getElementById("metricStockBajo");

const bestSellingProduct = document.getElementById("bestSellingProduct");
const lowStockList = document.getElementById("lowStockList");
const dashboardMessage = document.getElementById("dashboardMessage");
const refreshDashboard = document.getElementById("refreshDashboard");

// Evitar insertar contenido HTML proveniente de la API sin escapar
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

// ========================================
// CARGA DE INFORMACIÓN
// ========================================

async function loadDashboard() {
    dashboardMessage.textContent = "Actualizando información...";

    if (refreshDashboard) {
        refreshDashboard.disabled = true;
    }

    try {
        const response = await fetch("/api/reportes");

        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }

        const report = await response.json();

        updateDashboard(report);

        dashboardMessage.textContent = "Información actualizada correctamente.";

    } catch (error) {
        console.error("Error al cargar el dashboard:", error);

        dashboardMessage.textContent =
            "No se pudo obtener la información. Verificá que el servidor esté funcionando.";

    } finally {
        if (refreshDashboard) {
            refreshDashboard.disabled = false;
        }
    }
}

// ========================================
// ACTUALIZACIÓN DE INDICADORES
// ========================================

function updateDashboard(report) {

    metricTotalVendido.textContent =
        currencyFormatter.format(Number(report.totalVendido ?? 0));

    metricTotalAdeudado.textContent =
        currencyFormatter.format(Number(report.totalAdeudado ?? 0));

    metricCantidadVentas.textContent =
        Number(report.cantidadVentas ?? 0).toLocaleString("es-AR");

    const lowStockProducts = report.productosConStockBajo ?? [];

    metricStockBajo.textContent = lowStockProducts.length.toLocaleString("es-AR");

    // Producto más vendido
    bestSellingProduct.textContent =
        report.productoMasVendido || "Sin ventas registradas";

    // Lista de productos con stock bajo
    renderLowStockList(lowStockProducts);

    // Gráficos
    renderSalesByMonth(report.ventasPorMes ?? []);
    renderSalesByStatus(report.ventasPorEstado ?? []);
}

// ========================================
// LISTA DE PRODUCTOS CON STOCK BAJO
// ========================================

function renderLowStockList(products) {

    if (!products.length) {
        lowStockList.innerHTML = `
            <p class="text-muted mb-0">
                No hay productos con stock bajo.
            </p>
        `;
        return;
    }

    lowStockList.innerHTML = products.map(product => `
        <div class="d-flex justify-content-between align-items-center
                    border-bottom py-2 gap-3">

            <span>${escapeHtml(product.nombre)}</span>

            <span class="badge text-bg-warning">
                ${escapeHtml(product.stock)} unidades
            </span>

        </div>
    `).join("");
}

// ========================================
// GRÁFICO: VENTAS POR MES
// ========================================

function renderSalesByMonth(monthData) {

    const canvas = document.getElementById("salesByMonthChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    const labels = [];
    const values = [];

    monthData.forEach(item => {

        const separator = item.indexOf(":");

        if (separator === -1) {
            return;
        }

        const month = item.substring(0, separator).trim();
        const amount = Number(item.substring(separator + 1).trim());

        if (!Number.isFinite(amount)) {
            return;
        }

        labels.push(formatMonth(month));
        values.push(amount);
    });

    if (salesByMonthChart) {
        salesByMonthChart.destroy();
    }

    salesByMonthChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: labels,

            datasets: [{
                label: "Ventas",
                data: values,
                backgroundColor: "#4389e8",
                borderRadius: 6,
                maxBarThickness: 45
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
                        label: context =>
                            currencyFormatter.format(context.raw)
                    }
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: value =>
                            currencyFormatter.format(value)
                    }
                },

                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// Convertir yyyy-MM a un nombre de mes
function formatMonth(value) {

    const parts = value.split("-");

    if (parts.length !== 2) {
        return value;
    }

    const year = Number(parts[0]);
    const month = Number(parts[1]);

    if (!Number.isInteger(year) || month < 1 || month > 12) {
        return value;
    }

    const date = new Date(year, month - 1, 1);

    return new Intl.DateTimeFormat("es-AR", {
        month: "short",
        year: "numeric"
    }).format(date);
}

// ========================================
// GRÁFICO: VENTAS POR ESTADO
// ========================================

function renderSalesByStatus(statusData) {

    const canvas = document.getElementById("salesByStatusChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    const labels = [];
    const values = [];

    statusData.forEach(item => {

        const separator = item.indexOf(":");

        if (separator === -1) {
            return;
        }

        const status = item.substring(0, separator).trim();
        const quantity = Number(item.substring(separator + 1).trim());

        if (!Number.isFinite(quantity)) {
            return;
        }

        labels.push(formatStatus(status));
        values.push(quantity);
    });

    if (salesByStatusChart) {
        salesByStatusChart.destroy();
    }

    salesByStatusChart = new Chart(canvas, {
        type: "doughnut",

        data: {
            labels: labels,

            datasets: [{
                data: values,

                backgroundColor: [
                    "#4389e8",
                    "#f59e0b",
                    "#22c55e",
                    "#a855f7"
                ],

                borderWidth: 0,
                hoverOffset: 6
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        usePointStyle: true,
                        padding: 18
                    }
                }
            },

            cutout: "65%"
        }
    });
}

// Mostrar estados de forma más legible
function formatStatus(status) {

    const names = {
        EN_ESPERA: "En espera",
        DEBE: "Debe",
        PAGADO: "Pagado",
        CANCELADO: "Cancelado"
    };

    return names[status] || status;
}

// ========================================
// ACTUALIZAR DASHBOARD
// ========================================

if (refreshDashboard) {
    refreshDashboard.addEventListener("click", loadDashboard);
}

// Cargar información al iniciar
loadDashboard();

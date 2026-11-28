// =========================================================
// MEKE CARD COLLECTOR — CARRITO
// Lee los productos que el catálogo guardó en localStorage.
// =========================================================


// ==========================================
// CONFIGURACIÓN
// ==========================================

const WHATSAPP_NUMERO = "522218413308";

// ⚠️ CARRITO_CLAVE debe ser IGUAL a la de catalogo.js
const CARRITO_CLAVE  = "mekeCarrito";
const TERMINOS_CLAVE = "mekeTerminosAceptados";

const PORCENTAJE_ANTICIPO = 0.10;      // 10 %
const CANTIDAD_MAXIMA = 99;

// URL de la implementación (Web app) de Google Apps Script
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwWW2K6dxFVhq7xC4oo2PZFmILq9fNEj09sJr4vy9CSwzSwrzwYYxViSDy1ACzTspmk5g/exec";
const TIEMPO_MAXIMO_REGISTRO = 20000;  // 20 s

const ETIQUETAS_CATEGORIA = {
    tcg: "TCG",
    mochilas: "Mochilas",
    accesorios: "Accesorios"
};

const formatoMoneda = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN"
});

const dinero = numero => formatoMoneda.format(numero);


// ==========================================
// ELEMENTOS DEL DOM
// ==========================================

const contenedorPrincipal = document.querySelector(".cart-container");
const lista        = document.querySelector(".product-list");
const mensajeVacio = document.querySelector(".empty-cart");

const textoCantidad = document.getElementById("product-count");
const textoTotal    = document.getElementById("cart-total");
const textoAnticipo = document.getElementById("cart-deposit");
const botonContinuar = document.querySelector(".next-step");

const pasos   = document.querySelectorAll(".step");
const paneles = document.querySelectorAll(".cart-panel");

const formulario = document.getElementById("customer-form");
const campoTelefono = formulario.elements["telefono"];

const confirmNombre   = document.getElementById("confirm-name");
const confirmCorreo   = document.getElementById("confirm-email");
const confirmCantidad = document.getElementById("confirm-count");
const confirmTotal    = document.getElementById("confirm-total");
const confirmAnticipo = document.getElementById("confirm-deposit");

const botonApartar    = document.getElementById("reserve-button");
const mensajeApartado = document.getElementById("reservation-message");

const bloqueConfirmar = document.getElementById("confirm-block");
const botonConfirmar  = document.getElementById("confirm-button");

const modalTerminos = document.getElementById("terms-modal");
const casillaTerminos = document.getElementById("accept-checkbox");
const botonAceptar = document.getElementById("accept-terms-button");


// ==========================================
// CARRITO (localStorage)
// ==========================================

function leerCarrito() {
    try {
        const datos = JSON.parse(localStorage.getItem(CARRITO_CLAVE));
        return Array.isArray(datos) ? datos : [];
    } catch (error) {
        return [];
    }
}

function guardarCarrito(carrito) {
    try {
        localStorage.setItem(CARRITO_CLAVE, JSON.stringify(carrito));
    } catch (error) {
        console.error("No se pudo guardar el carrito:", error);
    }
}

function calcularTotales(carrito) {

    const cantidad = carrito.reduce(
        (suma, item) => suma + (Number(item.cantidad) || 0), 0
    );

    const total = Math.round(
        carrito.reduce(
            (suma, item) =>
                suma + (Number(item.precio) || 0) * (Number(item.cantidad) || 0),
            0
        ) * 100
    ) / 100;

    const anticipo = Math.round(total * PORCENTAJE_ANTICIPO * 100) / 100;

    return { cantidad, total, anticipo };
}


// ==========================================
// DIBUJAR EL CARRITO
// ==========================================

function crearTarjetaCarrito(item) {

    const tarjeta = document.createElement("article");
    tarjeta.classList.add("product-card");
    tarjeta.dataset.id = item.id;

    // ----- Imagen -----
    const contenedorImagen = document.createElement("div");
    contenedorImagen.classList.add("product-image");

    if (item.imagen) {
        const imagen = document.createElement("img");
        imagen.src = item.imagen;
        imagen.alt = "";
        imagen.onerror = () => {
            imagen.remove();
            contenedorImagen.textContent = "Sin imagen";
        };
        contenedorImagen.appendChild(imagen);
    } else {
        contenedorImagen.textContent = "Sin imagen";
    }

    // ----- Información -----
    const info = document.createElement("div");
    info.classList.add("product-info");

    const nombre = document.createElement("h3");
    nombre.textContent = item.nombre;

    const descripcion = document.createElement("p");
    descripcion.textContent =
        item.descripcion || ETIQUETAS_CATEGORIA[item.categoria] || "";

    const precio = document.createElement("span");
    precio.classList.add("product-price");
    precio.textContent = `${dinero(Number(item.precio) || 0)} c/u`;

    const etiqueta = document.createElement("label");
    etiqueta.classList.add("quantity-label");
    etiqueta.append("Cantidad ");

    const entrada = document.createElement("input");
    entrada.classList.add("quantity");
    entrada.type = "number";
    entrada.min = "1";
    entrada.max = String(CANTIDAD_MAXIMA);
    entrada.value = String(item.cantidad);
    entrada.inputMode = "numeric";
    etiqueta.appendChild(entrada);

    info.append(nombre);
    if (descripcion.textContent) info.append(descripcion);
    info.append(precio, etiqueta);

    // ----- Eliminar -----
    const eliminar = document.createElement("button");
    eliminar.classList.add("remove-product");
    eliminar.type = "button";
    eliminar.textContent = "×";
    eliminar.setAttribute("aria-label", `Eliminar ${item.nombre}`);

    // ----- Eventos -----

    // Mientras escribe: si el valor es válido, se guarda y se recalcula
    entrada.addEventListener("input", () => {
        const valor = parseInt(entrada.value, 10);
        if (valor >= 1 && valor <= CANTIDAD_MAXIMA) {
            cambiarCantidad(item.id, valor);
        }
    });

    // Al salir del campo: corrige valores vacíos o fuera de rango
    entrada.addEventListener("change", () => {
        let valor = parseInt(entrada.value, 10);
        if (isNaN(valor) || valor < 1) valor = 1;
        if (valor > CANTIDAD_MAXIMA) valor = CANTIDAD_MAXIMA;
        entrada.value = String(valor);
        cambiarCantidad(item.id, valor);
    });

    eliminar.addEventListener("click", () => quitarProducto(item.id));

    tarjeta.append(contenedorImagen, info, eliminar);

    return tarjeta;
}

function renderizarCarrito() {

    const carrito = leerCarrito();

    lista.querySelectorAll(".product-card").forEach(el => el.remove());

    carrito.forEach(item => {
        lista.insertBefore(crearTarjetaCarrito(item), mensajeVacio);
    });

    mensajeVacio.hidden = carrito.length > 0;

    actualizarResumen();
}

function actualizarResumen() {

    const carrito = leerCarrito();
    const { cantidad, total, anticipo } = calcularTotales(carrito);

    textoCantidad.textContent = String(cantidad);
    textoTotal.textContent    = dinero(total);
    textoAnticipo.textContent = dinero(anticipo);

    botonContinuar.disabled = carrito.length === 0;
}

function cambiarCantidad(id, cantidad) {
    const carrito = leerCarrito();
    const item = carrito.find(i => i.id === id);
    if (!item) return;

    item.cantidad = cantidad;
    guardarCarrito(carrito);
    actualizarResumen();
}

function quitarProducto(id) {
    guardarCarrito(leerCarrito().filter(i => i.id !== id));
    renderizarCarrito();
}


// ==========================================
// PASOS: RESUMEN → DATOS → APARTADO
// ==========================================

function llenarConfirmacion() {

    const { cantidad, total, anticipo } = calcularTotales(leerCarrito());

    confirmNombre.textContent   = formulario.elements["nombre"].value.trim() || "—";
    confirmCorreo.textContent   = formulario.elements["correo"].value.trim() || "—";
    confirmCantidad.textContent = String(cantidad);
    confirmTotal.textContent    = dinero(total);
    confirmAnticipo.textContent = dinero(anticipo);
}

function irAPaso(nombre) {

    const hayProductos = leerCarrito().length > 0;
    let destino = nombre;
    let pedirCorregirFormulario = false;

    // Sin productos solo se puede ver el resumen
    if (destino !== "resumen" && !hayProductos) {
        destino = "resumen";
    }

    // Para llegar al apartado, el formulario debe estar completo
    if (destino === "apartado" && !formulario.checkValidity()) {
        destino = "datos";
        pedirCorregirFormulario = true;
    }

    paneles.forEach(panel => {
        const activo = panel.id === destino;
        panel.hidden = !activo;
        panel.classList.toggle("active", activo);
    });

    pasos.forEach(boton => {
        const activo = boton.dataset.step === destino;
        boton.classList.toggle("active", activo);

        if (activo) boton.setAttribute("aria-current", "step");
        else boton.removeAttribute("aria-current");
    });

    if (destino === "apartado") llenarConfirmacion();

    mensajeApartado.hidden = true;
    ocultarConfirmacion();

    document.querySelector(".cart-steps")
        .scrollIntoView({ behavior: "smooth", block: "start" });

    // El aviso de campos faltantes solo se puede mostrar con el panel visible
    if (pedirCorregirFormulario) formulario.reportValidity();
}

pasos.forEach(boton => {
    boton.addEventListener("click", () => irAPaso(boton.dataset.step));
});

document.querySelectorAll("[data-next]").forEach(boton => {
    boton.addEventListener("click", () => irAPaso(boton.dataset.next));
});

formulario.addEventListener("submit", evento => {
    evento.preventDefault();
    irAPaso("apartado");
});

// Teléfono: al menos 10 dígitos
campoTelefono.addEventListener("input", () => {
    const digitos = campoTelefono.value.replace(/\D/g, "");
    campoTelefono.setCustomValidity(
        digitos.length >= 10 ? "" : "Escribe un teléfono de al menos 10 dígitos."
    );
});


// ==========================================
// SOLICITAR APARTADO (por WhatsApp)
// ==========================================

function crearMensajeApartado(carrito, numeroPedido) {

    const { cantidad, total, anticipo } = calcularTotales(carrito);
    const datos = formulario.elements;

    const productos = carrito.map(item =>
        `• ${item.cantidad} × ${item.nombre} — ${dinero(Number(item.precio) || 0)} c/u`
    );

    return [
        "Hola, quiero solicitar un apartado en MEKE Card Collector.",
        ...(numeroPedido ? [`No. de pedido: ${numeroPedido}`] : []),
        "",
        `Titular: ${datos["nombre"].value.trim()}`,
        `Edad: ${datos["edad"].value}`,
        `Teléfono: ${datos["telefono"].value.trim()}`,
        `Correo: ${datos["correo"].value.trim()}`,
        "",
        "Productos:",
        ...productos,
        "",
        `Total de productos: ${cantidad}`,
        `Total de compra: ${dinero(total)}`,
        `Anticipo mínimo (10%): ${dinero(anticipo)}`
    ].join("\n");
}

function abrirEnlace(url) {
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
}

function mostrarMensajeApartado(texto, url = null) {

    mensajeApartado.textContent = texto;

    if (url) {
        mensajeApartado.append(" ");
        const enlace = document.createElement("a");
        enlace.href = url;
        enlace.target = "_blank";
        enlace.rel = "noopener noreferrer";
        enlace.textContent = "Abrir WhatsApp de nuevo";
        mensajeApartado.appendChild(enlace);
    }

    mensajeApartado.hidden = false;
}

// Envía el pedido a Google Sheets y devuelve el número de pedido
async function registrarPedido(carrito) {

    const { cantidad, total, anticipo } = calcularTotales(carrito);

    const pedido = {
        nombre: formulario.elements["nombre"].value.trim(),
        cantidad,
        total,
        anticipo,
        articulos: carrito.map(item => ({
            nombre: item.nombre,
            cantidad: Number(item.cantidad) || 0,
            precio: Number(item.precio) || 0
        }))
    };

    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), TIEMPO_MAXIMO_REGISTRO);

    try {
        // text/plain evita la petición previa (preflight) que Apps Script no soporta
        const respuesta = await fetch(APPS_SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(pedido),
            signal: controlador.signal
        });

        const resultado = await respuesta.json();

        if (!resultado.ok) throw new Error(resultado.error || "Error al registrar el pedido.");

        return resultado.pedido;

    } finally {
        clearTimeout(temporizador);
    }
}

// ----- Utilidades del bloque de confirmación -----

function ocultarConfirmacion() {
    if (bloqueConfirmar) bloqueConfirmar.hidden = true;
    botonApartar.textContent = "Enviar apartado por WhatsApp";
}

function mostrarConfirmacion() {
    if (bloqueConfirmar) bloqueConfirmar.hidden = false;
    botonApartar.textContent = "Abrir WhatsApp de nuevo";
}

function configuracionIncompleta() {
    return WHATSAPP_NUMERO.includes("X") || APPS_SCRIPT_URL.startsWith("PEGA_AQUI");
}

// ----- PASO A: primero se envía el mensaje por WhatsApp -----

botonApartar.addEventListener("click", () => {

    const carrito = leerCarrito();

    if (carrito.length === 0) { irAPaso("resumen"); return; }
    if (!formulario.checkValidity()) { irAPaso("datos"); return; }

    if (configuracionIncompleta()) {
        console.error("Falta configurar WHATSAPP_NUMERO o APPS_SCRIPT_URL en carrito.js");
        mostrarMensajeApartado(
            "No se pudo preparar el apartado porque falta configurar la tienda."
        );
        return;
    }

    // Todavía no hay número de pedido: se genera hasta confirmar en la página
    const url =
        `https://wa.me/${WHATSAPP_NUMERO}?text=` +
        encodeURIComponent(crearMensajeApartado(carrito));

    abrirEnlace(url);

    mostrarConfirmacion();
    mostrarMensajeApartado(
        "Envía el mensaje en WhatsApp y después regresa aquí para confirmar tu apartado.",
        url
    );
});

// ----- PASO B: después se confirma en la página (registro + número de pedido) -----

if (botonConfirmar) botonConfirmar.addEventListener("click", async () => {

    if (botonConfirmar.disabled) return;

    const carrito = leerCarrito();

    if (carrito.length === 0) { irAPaso("resumen"); return; }
    if (!formulario.checkValidity()) { irAPaso("datos"); return; }

    const textoOriginal = botonConfirmar.textContent;
    botonConfirmar.disabled = true;
    botonApartar.disabled = true;
    botonConfirmar.textContent = "Confirmando apartado…";
    mensajeApartado.hidden = true;

    try {
        const numeroPedido = await registrarPedido(carrito);

        // Carrito y formulario limpios
        guardarCarrito([]);
        formulario.reset();
        renderizarCarrito();
        irAPaso("resumen");

        alert(
            `¡Apartado confirmado! Tu número de pedido es ${numeroPedido}.\n\n` +
            "Menciónalo en tu conversación de WhatsApp para coordinar el anticipo."
        );

    } catch (error) {
        console.error("No se pudo registrar el pedido:", error);

        mostrarMensajeApartado(
            "No se pudo confirmar tu apartado. Revisa tu conexión e inténtalo de nuevo; tu carrito sigue intacto."
        );

    } finally {
        botonConfirmar.disabled = false;
        botonApartar.disabled = false;
        botonConfirmar.textContent = textoOriginal;
    }
});


// ==========================================
// POP-UP DE TÉRMINOS (obligatorio)
// ==========================================

function terminosYaAceptados() {
    try {
        return sessionStorage.getItem(TERMINOS_CLAVE) === "si";
    } catch (error) {
        return false;
    }
}

function cerrarTerminos() {
    modalTerminos.hidden = true;
    document.body.classList.remove("modal-open");
    contenedorPrincipal.inert = false;
}

function abrirTerminos() {

    modalTerminos.hidden = false;
    document.body.classList.add("modal-open");
    contenedorPrincipal.inert = true;       // nada de atrás recibe foco ni clicks

    const tarjeta = modalTerminos.querySelector(".terms-card");
    tarjeta.tabIndex = -1;
    tarjeta.focus();
}

casillaTerminos.addEventListener("change", () => {
    botonAceptar.disabled = !casillaTerminos.checked;
});

botonAceptar.addEventListener("click", () => {
    if (!casillaTerminos.checked) return;

    try {
        sessionStorage.setItem(TERMINOS_CLAVE, "si");
    } catch (error) { /* sin sessionStorage: se mostrará de nuevo */ }

    cerrarTerminos();
});

// Mantiene el Tab dentro del pop-up
modalTerminos.addEventListener("keydown", evento => {

    if (evento.key !== "Tab") return;

    const enfocables = [...modalTerminos.querySelectorAll(
        "input:not(:disabled), button:not(:disabled), a[href], [tabindex]:not([tabindex='-1'])"
    )];

    if (enfocables.length === 0) return;

    const primero = enfocables[0];
    const ultimo  = enfocables[enfocables.length - 1];

    if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
    }
});


// ==========================================
// SINCRONIZACIÓN Y ARRANQUE
// ==========================================

// Si el carrito cambia en otra pestaña, se actualiza aquí
window.addEventListener("storage", evento => {
    if (evento.key === CARRITO_CLAVE) renderizarCarrito();
});

// Al volver con el botón "atrás" del navegador
window.addEventListener("pageshow", renderizarCarrito);

renderizarCarrito();

if (!terminosYaAceptados()) abrirTerminos();
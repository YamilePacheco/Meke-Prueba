
 // ==========================================
 // GOOGLE SHEETS
 // ==========================================

const SHEET_ID = "1UHl9fNqFCFzCRuKQ_2LLUsy1S-jlKyQVvN8AQg5yOsU";

const HOJAS = [
    { hoja: "TCG", categoria: "tcg" },
    { hoja: "Mochilas", categoria: "mochilas" },
    { hoja: "Accesorios", categoria: "accesorios" }
];

const productos = {
    tcg: [],
    mochilas: [],
    accesorios: []
};


// ==========================================
// CONFIGURACIÓN DEL CARRITO
// ==========================================

const CARRITO_CLAVE = "mekeCarrito";
const URL_CARRITO = "carrito.html";
const TEXTO_AGREGAR = "Agregar al carrito";


// ==========================================
// CARGAR UNA PESTAÑA DE GOOGLE SHEETS
// ==========================================

async function cargarProductos(nombreHoja, categoria) {

    const url =
        `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(nombreHoja)}`;

    try {
        const respuesta = await fetch(url);

        if (!respuesta.ok) {
            throw new Error(`Google respondió con ${respuesta.status}`);
        }

        const csv = await respuesta.text();
        productos[categoria] = convertirCSV(csv);

        console.log(
            `${nombreHoja}: ${productos[categoria].length} productos`
        );

    } catch (error) {
        console.error(`Error cargando ${nombreHoja}:`, error);
        productos[categoria] = [];
    }
}


// ==========================================
// CONVERTIR CSV A ARRAY DE OBJETOS
// ==========================================

function convertirCSV(csv) {

    const filas = [];
    let fila = [];
    let valor = "";
    let dentroComillas = false;

    for (let i = 0; i < csv.length; i++) {

        const caracter = csv[i];

        if (caracter === '"') {

            if (dentroComillas && csv[i + 1] === '"') {
                valor += '"';
                i++;
            } else {
                dentroComillas = !dentroComillas;
            }

        } else if (caracter === "," && !dentroComillas) {

            fila.push(valor.trim());
            valor = "";

        } else if (
            (caracter === "\n" || caracter === "\r") &&
            !dentroComillas
        ) {

            if (caracter === "\r" && csv[i + 1] === "\n") {
                i++;
            }

            fila.push(valor.trim());
            filas.push(fila);

            fila = [];
            valor = "";

        } else {
            valor += caracter;
        }
    }

    if (valor !== "" || fila.length > 0) {
        fila.push(valor.trim());
        filas.push(fila);
    }

    if (filas.length < 2) return [];

    // Encabezados en minúsculas, sin BOM ni acentos
    const encabezados = filas[0].map(e =>
        normalizarTexto(e.replace(/\uFEFF/g, "").replace(/\u00A0/g, " "))
    );

    return filas
        .slice(1)
        .filter(f => f.some(v => v.trim() !== ""))
        .map(f => {

            const producto = {};

            encabezados.forEach((encabezado, index) => {
                producto[encabezado] = (f[index] || "").trim();
            });

            return producto;
        });
}


// ==========================================
// ELEMENTOS DEL DOM
// ==========================================

const botonesCategoria = document.querySelectorAll(".category-button");
const viewport = document.querySelector(".carousel-viewport");
const track = document.querySelector(".carousel-track");
const flechaIzq = document.querySelector(".carousel-arrow-left");
const flechaDer = document.querySelector(".carousel-arrow-right");
const contador = document.querySelector(".carousel-counter");
const mensajeBusqueda = document.querySelector("#search-results-message");


// ==========================================
// ESTADO DEL CARRUSEL
// ==========================================

let categoriaActual = "tcg";
let indice = 0;
let cambioEnCurso = 0;
let ignorarClick = false;


// Cuántas tarjetas se muestran según el CSS
function tarjetasVisibles() {

    const valor = getComputedStyle(document.documentElement)
        .getPropertyValue("--visible");

    return parseInt(valor, 10) || 1;
}


function totalTarjetas() {
    return track.querySelectorAll(".product-card").length;
}


function indiceMaximo() {
    return Math.max(0, totalTarjetas() - tarjetasVisibles());
}


// ==========================================
// NORMALIZAR TEXTO
// ==========================================

function normalizarTexto(texto) {

    return String(texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}


// ==========================================
// MOVER EL CARRUSEL
// ==========================================

function actualizarCarrusel() {

    const tarjetas = track.querySelectorAll(".product-card");
    const total = tarjetas.length;
    const maximo = indiceMaximo();

    indice = Math.min(Math.max(indice, 0), maximo);

    if (total > 0) {

        const gap = parseFloat(
            getComputedStyle(track).columnGap
        ) || 0;

        const paso = tarjetas[0].offsetWidth + gap;

        track.style.transform = `translateX(${-indice * paso}px)`;

    } else {

        track.style.transform = "none";
    }

    // Solo las tarjetas visibles reciben foco con Tab
    tarjetas.forEach((tarjeta, i) => {

        const frente = tarjeta.querySelector(".product-front");

        if (frente) {
            const visible =
                i >= indice &&
                i < indice + tarjetasVisibles();

            frente.tabIndex = visible ? 0 : -1;
        }
    });

    // Activar o desactivar flechas
    const hayNavegacion = maximo > 0;

    flechaIzq.disabled = !hayNavegacion;
    flechaDer.disabled = !hayNavegacion;

    // Contador
    if (total === 0) {

        contador.textContent = "";

    } else {

        const desde = indice + 1;
        const hasta = Math.min(
            indice + tarjetasVisibles(),
            total
        );

        contador.textContent = desde === hasta
            ? `Producto ${desde} de ${total}`
            : `Mostrando ${desde}–${hasta} de ${total}`;
    }
}


function siguiente() {

    cerrarTarjetas();

    indice = indice >= indiceMaximo()
        ? 0
        : indice + 1;

    actualizarCarrusel();
}


function anterior() {

    cerrarTarjetas();

    indice = indice <= 0
        ? indiceMaximo()
        : indice - 1;

    actualizarCarrusel();
}


// Eventos de las flechas
flechaDer.addEventListener("click", siguiente);
flechaIzq.addEventListener("click", anterior);


// ==========================================
// CARRITO: LOCAL STORAGE
// ==========================================

function leerCarrito() {

    try {

        const datos = JSON.parse(
            localStorage.getItem(CARRITO_CLAVE)
        );

        return Array.isArray(datos) ? datos : [];

    } catch (error) {

        console.error("Error leyendo el carrito:", error);
        return [];
    }
}


function guardarCarrito(carrito) {

    try {

        localStorage.setItem(
            CARRITO_CLAVE,
            JSON.stringify(carrito)
        );

        return true;

    } catch (error) {

        console.error("No se pudo guardar el carrito:", error);
        return false;
    }
}


// ==========================================
// CONVERTIR PRECIO A NÚMERO
// ==========================================

function convertirPrecio(texto) {

    const limpio = String(texto || "")
        .replace(/[^\d.,]/g, "");

    if (!limpio) return 0;

    const ultimaComa = limpio.lastIndexOf(",");
    const ultimoPunto = limpio.lastIndexOf(".");
    const posicion = Math.max(ultimaComa, ultimoPunto);

    if (posicion === -1) {
        return Number(limpio) || 0;
    }

    const separador = limpio[posicion];

    const repeticiones =
        limpio.split(separador).length - 1;

    const decimales = limpio.length - posicion - 1;

    const hayAmbos =
        ultimaComa !== -1 && ultimoPunto !== -1;

    const esDecimal =
        hayAmbos ||
        (repeticiones === 1 && decimales !== 3);

    if (!esDecimal) {
        return Number(limpio.replace(/[.,]/g, "")) || 0;
    }

    const entero = limpio
        .slice(0, posicion)
        .replace(/[.,]/g, "");

    const decimal = limpio.slice(posicion + 1);

    return Number(`${entero || 0}.${decimal}`) || 0;
}


// ==========================================
// IDENTIFICAR PRODUCTOS
// ==========================================

function crearIdProducto(categoria, nombre) {

    return `${categoria}::${normalizarTexto(nombre)}`;
}


// ==========================================
// AGREGAR PRODUCTOS AL CARRITO
// ==========================================

function agregarAlCarrito(producto) {

    const carrito = leerCarrito();

    const existente = carrito.find(
        item => item.id === producto.id
    );

    if (existente) {

        existente.cantidad = Math.min(
            99,
            (Number(existente.cantidad) || 0) + 1
        );

    } else {

        carrito.push({
            ...producto,
            cantidad: 1
        });
    }

    if (!guardarCarrito(carrito)) return null;

    return existente
        ? existente.cantidad
        : 1;
}


function cantidadEnCarrito(id) {

    const item = leerCarrito().find(
        i => i.id === id
    );

    return item
        ? Number(item.cantidad) || 0
        : 0;
}


// ==========================================
// GIRAR TARJETAS
// ==========================================

function voltearTarjeta(tarjeta, reverso, enfocar = true) {

    const frente = tarjeta.querySelector(".product-front");
    const atras = tarjeta.querySelector(".product-back");

    tarjeta.classList.toggle("is-flipped", reverso);

    frente.inert = reverso;
    atras.inert = !reverso;

    atras.setAttribute("aria-hidden", String(!reverso));
    frente.setAttribute("aria-expanded", String(reverso));

    if (enfocar) {

        const destino = reverso
            ? atras.querySelector(".product-order")
            : frente;

        destino.focus({ preventScroll: true });
    }
}


function cerrarTarjetas(excepto = null) {

    track.querySelectorAll(".product-card.is-flipped")
        .forEach(tarjeta => {

            if (tarjeta !== excepto) {
                voltearTarjeta(tarjeta, false, false);
            }
        });
}


// ==========================================
// ICONO PARA GIRAR TARJETAS
// ==========================================

const ICONO_GIRAR =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M20 11a8 8 0 0 0-14.9-3.5M4 4v4h4M4 13a8 8 0 0 0 14.9 3.5M20 20v-4h-4"/>' +
    '</svg>';


// ==========================================
// CREAR TARJETAS DE PRODUCTOS
// ==========================================

function crearTarjeta(producto, categoria) {

    const nombreTexto = producto["nombre"] || "Producto";
    const textoPrecio = producto["precio por unidad"] || "";

    const tarjeta = document.createElement("article");
    tarjeta.classList.add("product-card");

    const interior = document.createElement("div");
    interior.classList.add("product-card-inner");


    // --------------------------------------
    // CARA FRONTAL
    // --------------------------------------

    const frente = document.createElement("div");

    frente.classList.add("product-face", "product-front");
    frente.setAttribute("role", "button");
    frente.setAttribute("aria-expanded", "false");

    frente.setAttribute(
        "aria-label",
        `${nombreTexto}. Ver opciones para agregar al carrito`
    );

    frente.tabIndex = 0;


    // Imagen
    const contenedorImagen = document.createElement("div");
    contenedorImagen.classList.add("product-image-wrap");

    function mostrarSinImagen() {

        contenedorImagen.classList.add("is-empty");
        contenedorImagen.textContent = "Imagen del producto";
    }

    if (producto["imagen"]) {

        const imagen = document.createElement("img");

        imagen.classList.add("product-image");
        imagen.src = producto["imagen"];
        imagen.alt = nombreTexto;
        imagen.loading = "lazy";
        imagen.draggable = false;

        imagen.onerror = () => {

            console.warn("No se pudo cargar:", imagen.src);

            contenedorImagen.textContent = "";
            mostrarSinImagen();
        };

        contenedorImagen.appendChild(imagen);

    } else {

        mostrarSinImagen();
    }

    frente.appendChild(contenedorImagen);


    // Nombre y precio
    const info = document.createElement("div");
    info.classList.add("product-info");

    const nombre = document.createElement("h3");
    nombre.classList.add("product-name");
    nombre.textContent = nombreTexto;

    info.appendChild(nombre);

    if (textoPrecio) {

        const precio = document.createElement("p");
        precio.classList.add("product-price");
        precio.textContent = textoPrecio;

        info.appendChild(precio);
    }

    frente.appendChild(info);


    // Icono para girar
    const pista = document.createElement("span");

    pista.classList.add("product-flip-hint");
    pista.innerHTML = ICONO_GIRAR;

    frente.appendChild(pista);


    // Girar con clic
    frente.addEventListener("click", () => {

        if (ignorarClick) return;

        actualizarEnCarrito();

        cerrarTarjetas(tarjeta);

        voltearTarjeta(tarjeta, true);
    });


    // Girar con teclado
    frente.addEventListener("keydown", evento => {

        if (evento.key === "Enter" || evento.key === " ") {

            evento.preventDefault();
            frente.click();
        }
    });


    // --------------------------------------
    // CARA TRASERA
    // --------------------------------------

    const atras = document.createElement("div");

    atras.classList.add("product-face", "product-back");
    atras.inert = true;
    atras.setAttribute("aria-hidden", "true");


    // Nombre
    const nombreAtras = document.createElement("h3");

    nombreAtras.classList.add("product-back-name");
    nombreAtras.textContent = nombreTexto;

    atras.appendChild(nombreAtras);


    // Precio
    if (textoPrecio) {

        const precioAtras = document.createElement("p");

        precioAtras.classList.add("product-back-price");
        precioAtras.textContent = textoPrecio;

        atras.appendChild(precioAtras);
    }


    // Botón agregar
    const idProducto = crearIdProducto(categoria, nombreTexto);

    let temporizador = null;

    const agregar = document.createElement("button");

    agregar.classList.add("product-order");
    agregar.type = "button";
    agregar.textContent = TEXTO_AGREGAR;

    atras.appendChild(agregar);


    // Información del carrito
    const enCarrito = document.createElement("p");

    enCarrito.classList.add("product-in-cart");
    enCarrito.hidden = true;

    const textoEnCarrito = document.createElement("span");

    const enlaceCarrito = document.createElement("a");

    enlaceCarrito.href = URL_CARRITO;
    enlaceCarrito.textContent = "Ver carrito";

    enCarrito.append(
        textoEnCarrito,
        " · ",
        enlaceCarrito
    );

    atras.appendChild(enCarrito);


    function actualizarEnCarrito() {

        const cantidad = cantidadEnCarrito(idProducto);

        enCarrito.hidden = cantidad === 0;

        textoEnCarrito.textContent =
            `En tu carrito: ${cantidad}`;
    }

    actualizarEnCarrito();


    // Mensaje accesible
    const estado = document.createElement("span");

    estado.classList.add("sr-only");
    estado.setAttribute("role", "status");


    // Evento para agregar producto
    agregar.addEventListener("click", () => {

        const cantidad = agregarAlCarrito({

            id: idProducto,
            nombre: nombreTexto,
            precio: convertirPrecio(textoPrecio),
            imagen: producto["imagen"] || "",
            categoria: categoria,
            descripcion: producto["descripcion"] || ""

        });

        clearTimeout(temporizador);

        if (cantidad === null) {

            agregar.textContent = "No se pudo agregar";

            estado.textContent =
                "No se pudo agregar al carrito.";

        } else {

            agregar.textContent = "Agregado ✓";

            agregar.classList.add("is-added");

            estado.textContent =
                `${nombreTexto} agregado al carrito. Cantidad: ${cantidad}.`;

            actualizarEnCarrito();
        }

        temporizador = setTimeout(() => {

            agregar.textContent = TEXTO_AGREGAR;
            agregar.classList.remove("is-added");

        }, 1800);
    });


    // Botón volver
    const volver = document.createElement("button");

    volver.classList.add("product-back-return");
    volver.type = "button";
    volver.textContent = "Volver";

    atras.appendChild(volver);
    atras.appendChild(estado);


    // Regresar al frente al tocar la cara trasera
    atras.addEventListener("click", evento => {

        if (evento.target.closest(".product-order, .product-in-cart")) {
            return;
        }

        if (ignorarClick) return;

        voltearTarjeta(tarjeta, false);
    });


    // Unir las dos caras
    interior.appendChild(frente);
    interior.appendChild(atras);

    tarjeta.appendChild(interior);

    return tarjeta;
}


// ==========================================
// MOSTRAR UNA CATEGORÍA
// ==========================================

function renderizarCategoria(categoria) {

    const lista = productos[categoria] || [];

    track.innerHTML = "";
    indice = 0;

    if (lista.length === 0) {

        const mensaje = document.createElement("p");

        mensaje.classList.add("carousel-message");
        mensaje.textContent =
            "Por ahora no hay productos en esta categoría.";

        track.appendChild(mensaje);

    } else {

        lista.forEach(producto => {

            track.appendChild(
                crearTarjeta(producto, categoria)
            );
        });
    }

    actualizarCarrusel();
}


// ==========================================
// BUSCADOR DE PRODUCTOS
// ==========================================

function buscarProductos(termino) {

    const busqueda = normalizarTexto(termino);

    const todosLosProductos = Object.entries(productos).flatMap(
        ([categoria, lista]) =>

            lista.map(producto => ({
                producto,
                categoria
            }))
    );


    // Buscar por nombre o descripción
    const resultados = todosLosProductos.filter(
        ({ producto }) => {

            const nombre = normalizarTexto(producto["nombre"]);
            const descripcion = normalizarTexto(producto["descripcion"]);

            return nombre.includes(busqueda) ||
                   descripcion.includes(busqueda);
        }
    );


    cerrarTarjetas();

    track.innerHTML = "";
    indice = 0;


    if (resultados.length === 0) {

        if (mensajeBusqueda) {

            mensajeBusqueda.textContent =
                `No encontramos productos para "${termino}". Intenta con otra búsqueda.`;
        }

        const mensaje = document.createElement("p");

        mensaje.classList.add("carousel-message");
        mensaje.textContent =
            "No hay productos que coincidan con tu búsqueda.";

        track.appendChild(mensaje);

    } else {

        if (mensajeBusqueda) {

            mensajeBusqueda.textContent =
                `Encontramos ${resultados.length} producto(s) para "${termino}".`;
        }

        resultados.forEach(({ producto, categoria }) => {

            track.appendChild(
                crearTarjeta(producto, categoria)
            );
        });
    }

    actualizarCarrusel();
}


// ==========================================
// LIMPIAR BÚSQUEDA
// ==========================================

function limpiarBusqueda() {

    if (mensajeBusqueda) {
        mensajeBusqueda.textContent = "";
    }

    const parametros = new URLSearchParams(
        window.location.search
    );

    if (parametros.has("q")) {

        parametros.delete("q");

        const nuevaURL = parametros.toString()
            ? `${window.location.pathname}?${parametros.toString()}`
            : window.location.pathname;

        window.history.replaceState({}, "", nuevaURL);
    }
}


// ==========================================
// CAMBIAR CATEGORÍA
// ==========================================

function mostrarCategoria(categoria) {

    categoriaActual = categoria;

    const token = ++cambioEnCurso;

    viewport.classList.add("is-switching");

    setTimeout(() => {

        if (token !== cambioEnCurso) return;

        renderizarCategoria(categoria);

        viewport.classList.remove("is-switching");

    }, 200);
}


// ==========================================
// BOTONES DE CATEGORÍA
// ==========================================

botonesCategoria.forEach(boton => {

    boton.addEventListener("click", () => {

        const categoria = boton.dataset.category;

        limpiarBusqueda();

        botonesCategoria.forEach(otro => {

            const activo = otro === boton;

            otro.classList.toggle("active", activo);

            otro.setAttribute(
                "aria-selected",
                String(activo)
            );
        });

        mostrarCategoria(categoria);
    });
});


// ==========================================
// TECLADO Y GESTOS TÁCTILES
// ==========================================

// Flechas del teclado
viewport.addEventListener("keydown", evento => {

    if (evento.key === "ArrowRight") {

        evento.preventDefault();
        siguiente();
    }

    if (evento.key === "ArrowLeft") {

        evento.preventDefault();
        anterior();
    }

    if (evento.key === "Escape") {

        const abierta = track.querySelector(
            ".product-card.is-flipped"
        );

        if (abierta) {
            voltearTarjeta(abierta, false);
        }
    }
});


// Deslizar con el dedo o mouse
let inicioX = null;

viewport.addEventListener("pointerdown", evento => {

    inicioX = evento.clientX;
});

viewport.addEventListener("pointerup", evento => {

    if (inicioX === null) return;

    const diferencia = evento.clientX - inicioX;

    inicioX = null;

    if (Math.abs(diferencia) > 10) {

        ignorarClick = true;

        setTimeout(() => {
            ignorarClick = false;
        }, 50);
    }

    if (Math.abs(diferencia) > 50) {

        diferencia < 0
            ? siguiente()
            : anterior();
    }
});

viewport.addEventListener("pointercancel", () => {

    inicioX = null;
});


// ==========================================
// REAJUSTAR AL CAMBIAR TAMAÑO DE PANTALLA
// ==========================================

window.addEventListener("resize", actualizarCarrusel);


// ==========================================
// INICIAR CATÁLOGO
// ==========================================

async function iniciarCatalogo() {

    const cargando = document.createElement("p");

    cargando.classList.add("carousel-message");
    cargando.textContent = "Cargando productos…";

    track.innerHTML = "";
    track.appendChild(cargando);

    flechaIzq.disabled = true;
    flechaDer.disabled = true;


    // Cargar las tres pestañas de Google Sheets
    await Promise.all(
        HOJAS.map(({ hoja, categoria }) =>

            cargarProductos(hoja, categoria)
        )
    );


    // Comprobar si hay una búsqueda en la URL
    const parametros = new URLSearchParams(
        window.location.search
    );

    const termino = parametros.get("q");


    if (termino && termino.trim() !== "") {

        buscarProductos(termino);

    } else {

        renderizarCategoria(categoriaActual);
    }
}


// Ejecutar catálogo
iniciarCatalogo();

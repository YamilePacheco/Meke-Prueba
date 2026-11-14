/* =========================================
   HEADER - FUNCIONALIDAD
========================================= */


/* =========================================
   MENÚ HAMBURGUESA
========================================= */

const menuToggle =
    document.getElementById("menu-toggle");

const mainNav =
    document.getElementById("main-nav");


if (menuToggle && mainNav) {

    menuToggle.addEventListener(
        "click",
        () => {

            const isOpen =
                mainNav.classList.toggle("active");

            menuToggle.classList.toggle(
                "active"
            );

            menuToggle.setAttribute(
                "aria-expanded",
                isOpen
            );

        }
    );


    /* Cerrar menú al seleccionar una opción */

    const navLinks =
        mainNav.querySelectorAll("a");

    navLinks.forEach(link => {

        link.addEventListener(
            "click",
            () => {

                mainNav.classList.remove(
                    "active"
                );

                menuToggle.classList.remove(
                    "active"
                );

                menuToggle.setAttribute(
                    "aria-expanded",
                    "false"
                );

            }
        );

    });

}


/* =========================================
   BUSCADOR
========================================= */

const searchForm =
    document.getElementById("search-form");

const searchInput =
    document.getElementById("search-input");

const searchMessage =
    document.getElementById("search-message");


if (
    searchForm &&
    searchInput &&
    searchMessage
) {

    searchForm.addEventListener(
        "submit",
        function(event) {

            event.preventDefault();

            const search =
                searchInput.value
                    .trim()
                    .toLowerCase();


            /* Si está vacío */

            if (search === "") {

                showSearchMessage(
                    "Escribe algo para buscar."
                );

                searchInput.focus();

                return;
            }


            /* Buscar dentro de la página */

            const content =
                document.querySelectorAll(
                    "main h1, main h2, main h3, main p"
                );


            let found = false;


            content.forEach(element => {

                const text =
                    element.textContent
                        .toLowerCase();

                if (
                    text.includes(search)
                ) {

                    found = true;

                    element.scrollIntoView({
                        behavior: "smooth",
                        block: "center"
                    });

                }

            });


            if (found) {

                showSearchMessage(
                    "Resultado encontrado."
                );

            } else {

                showSearchMessage(
                    `No encontramos resultados para "${search}".`
                );

            }

        }
    );

}


/* =========================================
   MENSAJE DEL BUSCADOR
========================================= */

function showSearchMessage(message) {

    if (!searchMessage) return;

    searchMessage.textContent =
        message;

    searchMessage.classList.add("show");


    setTimeout(() => {

        searchMessage.classList.remove(
            "show"
        );

    }, 3000);

}
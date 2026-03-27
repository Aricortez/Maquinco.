+document.addEventListener('DOMContentLoaded', () => {
    // 1. LÓGICA DEL CARRITO
    let contador = 0;
    const countDisplay = document.getElementById('cart-count');
    const botones = document.querySelectorAll('.btn-add-cart');

    if (botones.length > 0) {
        botones.forEach(boton => {
            boton.addEventListener('click', () => {
                contador++;
                if (countDisplay) {
                    countDisplay.innerText = contador;
                    // Animación de escala al contador para que se note el cambio
                    countDisplay.style.transform = "scale(1.3)";
                    setTimeout(() => countDisplay.style.transform = "scale(1)", 200);
                }
                
                // Guardamos el estilo original (naranja o el que tenga en CSS)
                const originalHTML = boton.innerHTML;
                const originalBG = boton.style.background;
                
                // Efecto visual de éxito
                boton.innerHTML = '<i class="fas fa-check"></i> Añadido';
                boton.style.background = "#25d366"; // Verde WhatsApp
                boton.style.color = "#fff";
                
                setTimeout(() => {
                    boton.innerHTML = originalHTML;
                    boton.style.background = originalBG;
                    boton.style.color = "";
                }, 1000);
            });
        });
    }

    // 2. LÓGICA DEL BUSCADOR
    const inputBusqueda = document.querySelector('.input-busqueda');
    const tarjetas = document.querySelectorAll('.card-producto');

    if (inputBusqueda) {
        inputBusqueda.addEventListener('input', () => {
            const texto = inputBusqueda.value.toLowerCase().trim();

            tarjetas.forEach(tarjeta => {
                // Buscamos dentro del H3 y el P para ser más precisos
                const titulo = tarjeta.querySelector('h3').innerText.toLowerCase();
                const descripcion = tarjeta.querySelector('p').innerText.toLowerCase();
                
                if (titulo.includes(texto) || descripcion.includes(texto)) {
                    tarjeta.style.display = "block";
                } else {
                    tarjeta.style.display = "none";
                }
            });
        });
    }
});
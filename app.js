document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('order-form');
    const clientNameInput = document.getElementById('client-name');
    const clientPhoneInput = document.getElementById('client-phone');
    const totalPriceInput = document.getElementById('total-price');
    const ordersList = document.getElementById('orders-list');
    const searchInput = document.getElementById('search-order');
    const activeOrdersEl = document.getElementById('active-orders');

    let orders = JSON.parse(localStorage.getItem('lavanderia_wa_orders')) || [];

    // ==========================================
    // RESTRICCIONES EN TIEMPO REAL EN LOS INPUTS
    // ==========================================

    // 1. Nombre del cliente: solo letras (incluye tildes y ñ) y espacios
    clientNameInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]/g, '');
    });

    // 2. Número de celular: solo números
    clientPhoneInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '');
    });

    // 3. Valor total: solo números
    totalPriceInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '');
    });

    // ==========================================
    // FUNCIONES AUXILIARES
    // ==========================================

    const formatCurrency = (val) => '$' + Number(val || 0).toLocaleString('es-CO');

    function formatColombianPhone(rawPhone) {
        let digits = rawPhone.replace(/\D/g, '');
        if (digits.length === 10) {
            digits = '57' + digits;
        }
        return digits;
    }

    function saveAndRender() {
        localStorage.setItem('lavanderia_wa_orders', JSON.stringify(orders));
        renderOrders(searchInput.value);
        updateCounter();
    }

    function updateCounter() {
        const pending = orders.filter(o => !o.notified).length;
        activeOrdersEl.textContent = pending;
    }

    // ==========================================
    // REGISTRO Y GESTIÓN DE PEDIDOS
    // ==========================================

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const client = clientNameInput.value.replace(/\s+/g, ' ').trim();
        const phone = formatColombianPhone(clientPhoneInput.value.trim());
        const service = document.getElementById('service-type').value.trim();
        const total = parseInt(totalPriceInput.value, 10) || 0;

        if (!client) {
            alert('Ingresa un nombre válido (solo letras).');
            return;
        }

        if (phone.length < 10) {
            alert('Ingresa un número de celular válido de al menos 10 dígitos.');
            return;
        }

        if (total <= 0) {
            alert('Ingresa un valor mayor a 0.');
            return;
        }

        const newOrder = {
            id: 'PED-' + Math.floor(1000 + Math.random() * 9000),
            client,
            phone,
            service,
            total,
            notified: false
        };

        orders.unshift(newOrder);
        form.reset();
        saveAndRender();
    });

    window.notifyReadyWhatsApp = (id) => {
        const order = orders.find(o => o.id === id);
        if (!order) return;

        const message = `Estimado(a) cliente, le saludamos cordialmente de la lavandería. Le informamos que su pedido , por un valor total de ${formatCurrency(order.total)}, se encuentra listo para ser retirado en nuestras instalaciones. Quedamos atentos a su visita. Muchas gracias.`;
        
        const waUrl = `https://wa.me/${order.phone}?text=${encodeURIComponent(message)}`;

        order.notified = true;
        saveAndRender();

        window.open(waUrl, '_blank');
    };

    window.deleteOrder = (id) => {
        orders = orders.filter(o => o.id !== id);
        saveAndRender();
    };

    function renderOrders(filter = '') {
        const q = filter.trim().toLowerCase();
        const filtered = orders.filter(o =>
            o.client.toLowerCase().includes(q) ||
            o.id.toLowerCase().includes(q) ||
            o.service.toLowerCase().includes(q)
        );

        ordersList.innerHTML = '';

        if (filtered.length === 0) {
            ordersList.innerHTML = '<p class="empty-msg">No hay pedidos para mostrar.</p>';
            return;
        }

        filtered.forEach(order => {
            const card = document.createElement('div');
            card.className = `order-card ${order.notified ? 'listo' : ''}`;

            card.innerHTML = `
                <div class="order-meta">
                    <h3>${order.client} <span style="color:#00d2ff;">(${order.id})</span></h3>
                    <p>${order.service} • Tel: +${order.phone} • <strong>${formatCurrency(order.total)}</strong></p>
                    <span class="badge-status">${order.notified ? 'Listo / Avisado por WhatsApp' : 'En proceso'}</span>
                </div>
                <div class="order-actions">
                    <button type="button" class="btn-whatsapp" onclick="notifyReadyWhatsApp('${order.id}')">
                        Avisar por WhatsApp
                    </button>
                    <button type="button" class="btn-delete" onclick="deleteOrder('${order.id}')" title="Eliminar">✕</button>
                </div>
            `;

            ordersList.appendChild(card);
        });
    }

    searchInput.addEventListener('input', (e) => renderOrders(e.target.value));

    saveAndRender();
});
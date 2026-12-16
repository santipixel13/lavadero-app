document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('order-form');
    const receiptNumberInput = document.getElementById('receipt-number');
    const clientNameInput = document.getElementById('client-name');
    const clientPhoneInput = document.getElementById('client-phone');
    const garmentQtyInput = document.getElementById('garment-qty');
    const serviceTypeSelect = document.getElementById('service-type');
    const garmentDescInput = document.getElementById('garment-desc');
    const btnAddGarment = document.getElementById('btn-add-garment');
    const addedGarmentsList = document.getElementById('added-garments-list');
    const totalPriceInput = document.getElementById('total-price');
    const ordersList = document.getElementById('orders-list');
    const searchInput = document.getElementById('search-order');
    const activeOrdersEl = document.getElementById('active-orders');

    let orders = JSON.parse(localStorage.getItem('lavanderia_wa_orders')) || [];
    let currentGarments = [];

    // ==========================================
    // GENERADOR AUTOMÁTICO DESDE 00001
    // ==========================================

    function formatReceiptNumber(num) {
        return String(num).padStart(5, '0');
    }

    function getNextReceiptNumber() {
        let lastNumber = parseInt(localStorage.getItem('lavanderia_last_receipt_v2'), 10);
        if (isNaN(lastNumber)) {
            lastNumber = 0;
        }
        return lastNumber + 1;
    }

    function updateReceiptPreview() {
        receiptNumberInput.value = 'No. ' + formatReceiptNumber(getNextReceiptNumber());
    }

    // ==========================================
    // RESTRICCIONES EN TIEMPO REAL EN LOS INPUTS
    // ==========================================

    // 1. Nombre del cliente: solo letras y espacios
    clientNameInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]/g, '');
    });

    // 2. Número de celular: solo números
    clientPhoneInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '');
    });

    // 3. Cantidad de prendas: solo números
    garmentQtyInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '');
    });

    // 4. Valor total: solo números
    totalPriceInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '');
    });

    // ==========================================
    // GESTIÓN DE MÚLTIPLES PRENDAS CON DESCRIPCIÓN
    // ==========================================

    function formatGarmentText(item) {
        return item.desc ? `${item.qty} ${item.name} (${item.desc})` : `${item.qty} ${item.name}`;
    }

    function renderCurrentGarments() {
        addedGarmentsList.innerHTML = '';
        if (currentGarments.length === 0) {
            addedGarmentsList.innerHTML = '<small class="muted-hint">Aún no has agregado prendas.</small>';
            return;
        }

        currentGarments.forEach((item, index) => {
            const chip = document.createElement('span');
            chip.className = 'garment-chip';
            chip.innerHTML = `
                ${formatGarmentText(item)}
                <button type="button" onclick="removeGarment(${index})" title="Quitar">✕</button>
            `;
            addedGarmentsList.appendChild(chip);
        });
    }

    btnAddGarment.addEventListener('click', () => {
        const qty = parseInt(garmentQtyInput.value, 10) || 0;
        const name = serviceTypeSelect.value;
        const desc = garmentDescInput.value.trim();

        if (qty <= 0) {
            alert('Ingresa una cantidad válida mayor a 0.');
            return;
        }

        const existing = currentGarments.find(g => g.name === name && g.desc.toLowerCase() === desc.toLowerCase());
        if (existing) {
            existing.qty += qty;
        } else {
            currentGarments.push({ name, qty, desc });
        }

        garmentQtyInput.value = '1';
        garmentDescInput.value = '';
        renderCurrentGarments();
    });

    window.removeGarment = (index) => {
        currentGarments.splice(index, 1);
        renderCurrentGarments();
    };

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
        updateReceiptPreview();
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
        const total = parseInt(totalPriceInput.value, 10) || 0;

        if (!client) {
            alert('Ingresa un nombre válido (solo letras).');
            return;
        }

        if (!phone) {
            alert('Ingresa un número de celular válido.');
            return;
        }

        if (currentGarments.length === 0) {
            const fallbackQty = parseInt(garmentQtyInput.value, 10) || 1;
            const fallbackDesc = garmentDescInput.value.trim();
            currentGarments.push({ name: serviceTypeSelect.value, qty: fallbackQty, desc: fallbackDesc });
        }

        if (total <= 0) {
            alert('Ingresa un valor mayor a 0.');
            return;
        }

        const nextReceipt = getNextReceiptNumber();
        const formattedCode = formatReceiptNumber(nextReceipt);
        const serviceSummary = currentGarments.map(formatGarmentText).join(', ');

        const newOrder = {
            uid: Date.now().toString(),
            id: 'No. ' + formattedCode,
            client,
            phone,
            service: serviceSummary,
            total,
            notified: false
        };

        // Guarda el nuevo consecutivo alcanzado
        localStorage.setItem('lavanderia_last_receipt_v2', nextReceipt.toString());

        orders.unshift(newOrder);
        form.reset();
        garmentQtyInput.value = '1';
        currentGarments = [];
        renderCurrentGarments();
        saveAndRender();
    });

    window.notifyReadyWhatsApp = (uid) => {
        const order = orders.find(o => o.uid === uid);
        if (!order) return;

        const message = `Estimado(a) cliente, le saludamos cordialmente de la lavandería. Le informamos que su pedido , por un valor total de ${formatCurrency(order.total)}, se encuentra listo para ser retirado en nuestras instalaciones. Quedamos atentos a su visita. Muchas gracias.`;
        
        const waUrl = `https://wa.me/${order.phone}?text=${encodeURIComponent(message)}`;

        order.notified = true;
        saveAndRender();

        window.open(waUrl, '_blank');
    };

    window.deleteOrder = (uid) => {
        orders = orders.filter(o => o.uid !== uid);
        saveAndRender();
    };

    function renderOrders(filter = '') {
        const q = filter.trim().toLowerCase();
        const qDigits = q.replace(/\D/g, '');

        const filtered = orders.filter(o => {
            const matchText =
                o.client.toLowerCase().includes(q) ||
                o.id.toLowerCase().includes(q) ||
                o.service.toLowerCase().includes(q);

            const matchPhone = qDigits.length > 0 && String(o.phone).includes(qDigits);

            return matchText || matchPhone;
        });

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
                    <p><strong>Prendas:</strong> ${order.service}</p>
                    <p>Tel: +${order.phone} • Total: <strong>${formatCurrency(order.total)}</strong></p>
                    <span class="badge-status">${order.notified ? 'Listo / Avisado por WhatsApp' : 'En proceso'}</span>
                </div>
                <div class="order-actions">
                    <button type="button" class="btn-whatsapp" onclick="notifyReadyWhatsApp('${order.uid}')">
                        Avisar por WhatsApp
                    </button>
                    <button type="button" class="btn-delete" onclick="deleteOrder('${order.uid}')" title="Eliminar">✕</button>
                </div>
            `;

            ordersList.appendChild(card);
        });
    }

    searchInput.addEventListener('input', (e) => renderOrders(e.target.value));

    saveAndRender();
});

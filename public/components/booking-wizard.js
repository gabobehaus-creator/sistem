class BookingWizard extends HTMLElement {
    constructor() {
        super();
        const shadow = this.attachShadow({ mode: 'open' });
        
        this.step = 1;
        this.rooms = [];
        this.bookingData = {
            id: null,
            source: 'Directo',
            room_id: '',
            start_date: '',
            end_date: '',
            time_slot: 'full-day',
            early_checkin: false,
            late_checkout: false,
            adults: 1,
            children: 0,
            children_ages: [],
            babies: 0,
            bed_configuration: 'Matrimonial',
            client_name: '',
            document_number: '',
            nationality: '',
            phone: '',
            email: '',
            companions: [],
            eta: '',
            has_parking: false,
            license_plate: '',
            has_pets: false,
            special_requests: '',
            invoice_type: 'B',
            cuit: '',
            business_name: '',
            address: '',
            payment_method: 'Efectivo',
            total_amount: 0,
            deposit_amount: 0
        };
        this.savedBookingResult = null;

        shadow.innerHTML = `
            <style>
                :host {
                    display: none;
                    position: fixed;
                    top: 0; left: 0; width: 100%; height: 100%;
                    background: rgba(0,0,0,0.5);
                    z-index: 1000;
                    justify-content: center;
                    align-items: center;
                }
                :host([active]) {
                    display: flex;
                }
                .modal-content {
                    background: white;
                    width: 700px;
                    max-width: 95%;
                    max-height: 90vh;
                    border-radius: 8px;
                    display: flex;
                    flex-direction: column;
                    box-shadow: 0 4px 20px rgba(0,0,0,0.15);
                    overflow: hidden;
                }
                .modal-header {
                    padding: 16px 20px;
                    background: #0056b3;
                    color: white;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .modal-header h2 { margin: 0; font-size: 1.2rem; }
                .close-btn { background: none; border: none; color: white; font-size: 1.5rem; cursor: pointer; }
                
                /* Progress Bar */
                .progress-container {
                    background: #e2e8f0;
                    display: flex;
                    justify-content: space-between;
                    padding: 10px 20px;
                    font-size: 0.85rem;
                    font-weight: 600;
                    color: #4a5568;
                }
                .progress-step {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    cursor: pointer;
                    background: none;
                    border: none;
                    font: inherit;
                    padding: 0;
                }
                .progress-step.active { color: #0056b3; }
                .progress-step.completed { color: #38a169; }
                .progress-step:hover { text-decoration: underline; }

                .modal-body {
                    padding: 20px;
                    overflow-y: auto;
                    flex: 1;
                }
                .form-group {
                    margin-bottom: 15px;
                }
                .form-row {
                    display: flex;
                    gap: 15px;
                }
                .form-row .form-group {
                    flex: 1;
                }
                label {
                    display: block;
                    margin-bottom: 5px;
                    font-weight: 500;
                    font-size: 0.9rem;
                    color: #2d3748;
                }
                input, select, textarea {
                    width: 100%;
                    padding: 8px 12px;
                    border: 1px solid #cbd5e0;
                    border-radius: 4px;
                    box-sizing: border-box;
                    font-size: 0.9rem;
                }
                input:focus, select:focus, textarea:focus {
                    outline: none;
                    border-color: #0056b3;
                }
                .alert-box {
                    background: #fffaf0;
                    border-left: 4px solid #dd6b20;
                    padding: 10px;
                    margin-bottom: 15px;
                    font-size: 0.85rem;
                    color: #c05621;
                }
                .companion-row {
                    display: flex;
                    gap: 10px;
                    margin-bottom: 10px;
                    align-items: center;
                }
                .btn {
                    padding: 8px 16px;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    font-weight: 600;
                    font-size: 0.9rem;
                }
                .btn-primary { background: #0056b3; color: white; }
                .btn-primary:hover { background: #004494; }
                .btn-secondary { background: #e2e8f0; color: #4a5568; }
                .btn-secondary:hover { background: #cbd5e0; }
                .btn-danger { background: #e53e3e; color: white; }
                .btn-success { background: #38a169; color: white; }
                
                .modal-footer {
                    padding: 15px 20px;
                    background: #f8f9fa;
                    border-top: 1px solid #e2e8f0;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .summary-card {
                    background: #f7fafc;
                    border: 1px solid #e2e8f0;
                    padding: 15px;
                    border-radius: 6px;
                    margin-bottom: 15px;
                }
                .summary-card p { margin: 5px 0; font-size: 0.9rem; }
                label.required::after {
                    content: " *";
                    color: #e53e3e;
                }
            </style>

            <div class="modal-content">
                <div class="modal-header">
                    <h2 id="modalTitle">Nueva Reserva</h2>
                    <button class="close-btn" id="closeModal">&times;</button>
                </div>
                
                <div class="progress-container" id="progressBar">
                    <button type="button" class="progress-step active" data-step="1">1. Fechas</button>
                    <button type="button" class="progress-step" data-step="2">2. Huésped</button>
                    <button type="button" class="progress-step" data-step="3">3. Extras</button>
                    <button type="button" class="progress-step" data-step="4">4. Pago</button>
                    <button type="button" class="progress-step" data-step="5" id="step5Progress">5. Confirmación</button>
                </div>

                <div class="modal-body" id="wizardBody">
                    <!-- Dynamic Step Content -->
                </div>

                <div class="modal-footer" id="wizardFooter">
                    <div style="display: flex; gap: 10px;">
                        <button class="btn btn-secondary" id="prevBtn" style="display:none;">Anterior</button>
                        <button class="btn btn-danger" id="deleteBtn" style="display:none;">Eliminar Reserva</button>
                    </div>
                    <div style="margin-left: auto; display: flex; gap: 10px;">
                        <button class="btn btn-secondary" id="cancelBtn">Cancelar</button>
                        <button class="btn btn-success" id="checkinBtn" style="display:none;">Realizar Check-in</button>
                        <button class="btn btn-primary" id="nextBtn">Siguiente</button>
                    </div>
                </div>
            </div>
        `;
    }

    async connectedCallback() {
        this.shadowRoot.getElementById('closeModal').addEventListener('click', () => this.close());
        this.shadowRoot.getElementById('cancelBtn').addEventListener('click', () => this.close());
        this.shadowRoot.getElementById('prevBtn').addEventListener('click', () => this.changeStep(-1));
        this.shadowRoot.getElementById('nextBtn').addEventListener('click', () => this.handleNext());
        this.shadowRoot.getElementById('deleteBtn').addEventListener('click', () => this.deleteBooking());
        this.shadowRoot.getElementById('checkinBtn').addEventListener('click', () => this.performCheckin());

        this.shadowRoot.querySelectorAll('.progress-step').forEach(stepEl => {
            stepEl.addEventListener('click', (e) => {
                const targetStep = parseInt(e.currentTarget.dataset.step);
                this.navigateToStep(targetStep);
            });
        });

        await this.fetchRooms();
        this.renderStep();
    }

    open(detail) {
        if (detail) {
            this.bookingData = {
                id: detail.bookingId || null,
                source: detail.source || 'Directo',
                room_id: detail.roomId || '',
                start_date: detail.startDate || '',
                end_date: detail.endDate || '',
                time_slot: detail.timeSlot || 'full-day',
                early_checkin: detail.early_checkin || false,
                late_checkout: detail.late_checkout || false,
                adults: detail.adults || 1,
                children: detail.children || 0,
                children_ages: detail.children_ages || [],
                babies: detail.babies || 0,
                bed_configuration: detail.bed_configuration || 'Matrimonial',
                client_name: detail.clientName || '',
                document_number: detail.document_number || '',
                nationality: detail.nationality || '',
                phone: detail.phone || '',
                email: detail.clientEmail || '',
                companions: detail.companions || [],
                eta: detail.eta || '',
                has_parking: detail.has_parking || false,
                license_plate: detail.license_plate || '',
                has_pets: detail.has_pets || false,
                special_requests: detail.notes || '',
                invoice_type: detail.invoice_type || 'B',
                cuit: detail.cuit || '',
                business_name: detail.business_name || '',
                address: detail.address || '',
                payment_method: detail.payment_method || 'Efectivo',
                total_amount: detail.total_amount || (detail.roomPrice ? detail.roomPrice : 0),
                deposit_amount: detail.deposit_amount || 0
            };
        }
        this.step = 1;
        this.setAttribute('active', '');
        this.renderStep();
    }

    async fetchRooms() {
        try {
            const res = await fetch('/api/rooms');
            if (res.ok) {
                const data = await res.json();
                this.rooms = data.data || data;
            }
        } catch (e) {
            console.error("Error fetching rooms", e);
        }
    }

    open(detail) {
        if (detail) {
            this.bookingData = {
                id: detail.bookingId || null,
                source: detail.source || 'Directo',
                room_id: detail.roomId || '',
                start_date: detail.startDate || '',
                end_date: detail.endDate || '',
                time_slot: detail.timeSlot || 'full-day',
                adults: detail.adults || 1,
                children: detail.children || 0,
                children_ages: detail.children_ages || [],
                babies: detail.babies || 0,
                bed_configuration: detail.bed_configuration || 'Matrimonial',
                client_name: detail.clientName || '',
                document_number: detail.document_number || '',
                nationality: detail.nationality || '',
                phone: detail.phone || '',
                email: detail.clientEmail || '',
                companions: detail.companions || [],
                eta: detail.eta || '',
                has_parking: detail.has_parking || false,
                license_plate: detail.license_plate || '',
                has_pets: detail.has_pets || false,
                special_requests: detail.notes || '',
                invoice_type: detail.invoice_type || 'B',
                cuit: detail.cuit || '',
                business_name: detail.business_name || '',
                address: detail.address || '',
                payment_method: detail.payment_method || 'Efectivo',
                total_amount: detail.total_amount || (detail.roomPrice ? detail.roomPrice : 0),
                deposit_amount: detail.deposit_amount || 0
            };
        }
        this.step = 1;
        this.setAttribute('active', '');
        this.renderStep();
    }

    close() {
        this.removeAttribute('active');
        document.dispatchEvent(new CustomEvent('booking-saved'));
    }

    changeStep(offset) {
        this.step += offset;
        if (this.step < 1) this.step = 1;
        const maxStep = this.bookingData.id && !this.savedBookingResult ? 4 : 5;
        if (this.step > maxStep) this.step = maxStep;
        this.renderStep();
    }

    validateStep(stepNum) {
        if (stepNum === 1) {
            if (!this.bookingData.start_date || !this.bookingData.end_date) {
                alert("Por favor, seleccione las fechas de Check-in y Check-out.");
                return false;
            }
            if (new Date(this.bookingData.start_date) > new Date(this.bookingData.end_date)) {
                alert("La fecha de check-in no puede ser posterior a la fecha de check-out.");
                return false;
            }
        } else if (stepNum === 2) {
            if (!this.bookingData.client_name.trim() || !this.bookingData.document_number.trim()) {
                alert("Por favor, complete el nombre del huésped y el DNI/Pasaporte.");
                return false;
            }
        }
        return true;
    }

    navigateToStep(targetStep) {
        if (targetStep === this.step) return;

        // Collecting data from current step before moving
        this.collectStepData();

        if (targetStep < this.step) {
            // Moving backwards is always allowed
            this.step = targetStep;
            this.renderStep();
        } else if (targetStep > this.step) {
            // Moving forwards: can only go to immediate next step if current is valid, or validate all steps sequentially up to targetStep
            for (let s = this.step; s < targetStep; s++) {
                if (!this.validateStep(s)) {
                    return;
                }
            }
            this.step = targetStep;
            this.renderStep();
        }
    }

    collectStepData() {
        const body = this.shadowRoot.getElementById('wizardBody');
        if (this.step === 1) {
            this.bookingData.source = body.querySelector('#source').value;
            this.bookingData.room_id = body.querySelector('#room_id').value;
            this.bookingData.start_date = body.querySelector('#start_date').value;
            this.bookingData.end_date = body.querySelector('#end_date').value;
            this.bookingData.time_slot = body.querySelector('#time_slot').value;
            this.bookingData.early_checkin = body.querySelector('#early_checkin') ? body.querySelector('#early_checkin').checked : false;
            this.bookingData.late_checkout = body.querySelector('#late_checkout') ? body.querySelector('#late_checkout').checked : false;
            this.bookingData.adults = parseInt(body.querySelector('#adults').value) || 1;
            this.bookingData.children = parseInt(body.querySelector('#children').value) || 0;
            this.bookingData.babies = parseInt(body.querySelector('#babies').value) || 0;
            this.bookingData.bed_configuration = body.querySelector('#bed_configuration').value;

            const ageInputs = body.querySelectorAll('.child-age-input');
            this.bookingData.children_ages = Array.from(ageInputs).map(inp => parseInt(inp.value) || 0);
        } else if (this.step === 2) {
            this.bookingData.client_name = body.querySelector('#client_name').value;
            this.bookingData.document_number = body.querySelector('#document_number').value;
            this.bookingData.nationality = body.querySelector('#nationality').value;
            this.bookingData.phone = body.querySelector('#phone').value;
            this.bookingData.email = body.querySelector('#email').value;
            
            const companionRows = body.querySelectorAll('.companion-row');
            this.bookingData.companions = Array.from(companionRows).map(row => ({
                name: row.querySelector('.comp-name').value,
                document: row.querySelector('.comp-doc').value
            })).filter(c => c.name);
        } else if (this.step === 3) {
            this.bookingData.eta = body.querySelector('#eta').value;
            this.bookingData.has_parking = body.querySelector('#has_parking').checked;
            this.bookingData.license_plate = body.querySelector('#license_plate').value;
            this.bookingData.has_pets = body.querySelector('#has_pets').checked;
            this.bookingData.special_requests = body.querySelector('#special_requests').value;
        } else if (this.step === 4) {
            this.bookingData.invoice_type = body.querySelector('#invoice_type').value;
            this.bookingData.cuit = body.querySelector('#cuit').value;
            this.bookingData.business_name = body.querySelector('#business_name').value;
            this.bookingData.address = body.querySelector('#address').value;
            this.bookingData.payment_method = body.querySelector('#payment_method').value;
            this.bookingData.total_amount = parseFloat(body.querySelector('#total_amount').value) || 0;
            this.bookingData.deposit_amount = parseFloat(body.querySelector('#deposit_amount').value) || 0;
        }
    }

    async handleNext() {
        this.collectStepData();

        if (!this.validateStep(this.step)) {
            return;
        }

        if (this.step === 4) {
            // Save booking
            await this.saveBooking();
            if (this.bookingData.id && !this.savedBookingResult) {
                this.close();
            }
            return;
        }
        const maxStep = (this.bookingData.id && !this.savedBookingResult) ? 4 : 5;
        if (this.step < maxStep) {
            this.step++;
            this.renderStep();
        }
    }

    async saveBooking() {
        try {
            const isEditing = !!this.bookingData.id;
            const method = isEditing ? 'PUT' : 'POST';
            const url = isEditing ? `/api/bookings/${this.bookingData.id}` : '/api/bookings';
            
            const payload = {
                ...this.bookingData,
                status: isEditing ? (this.bookingData.status || 'reserved') : 'reserved',
                confirmed: true
            };

            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const result = await response.json();
                this.savedBookingResult = result.data || result;
                if (!isEditing) {
                    this.step = 5;
                    this.renderStep();
                } else {
                    alert("Reserva actualizada con éxito");
                    this.close();
                }
            } else {
                alert("Error al guardar la reserva");
            }
        } catch (e) {
            console.error("Error saving booking", e);
            alert("Error de red al guardar la reserva");
        }
    }

    async deleteBooking() {
        if (!this.bookingData.id) return;
        if (!confirm("¿Está seguro de que desea eliminar esta reserva?")) return;

        try {
            const response = await fetch(`/api/bookings/${this.bookingData.id}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' }
            });
            if (response.ok) {
                alert("Reserva eliminada con éxito");
                this.close();
            } else {
                alert("Error al eliminar la reserva");
            }
        } catch (e) {
            console.error("Error deleting booking", e);
            alert("Error de red al eliminar la reserva");
        }
    }

    async performCheckin() {
        if (!this.bookingData.id) return;
        try {
            const response = await fetch(`/api/bookings/${this.bookingData.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...this.bookingData,
                    status: 'occupied'
                })
            });
            if (response.ok) {
                alert("Check-in realizado con éxito");
                this.close();
            } else {
                alert("Error al realizar el check-in");
            }
        } catch (e) {
            console.error("Error performing check-in", e);
            alert("Error de red al realizar el check-in");
        }
    }

    renderProgress() {
        const step5Progress = this.shadowRoot.getElementById('step5Progress');
        const showStep5 = (this.step === 5 || this.savedBookingResult !== null);
        if (step5Progress) {
            step5Progress.style.display = showStep5 ? 'flex' : 'none';
        }

        const steps = this.shadowRoot.querySelectorAll('.progress-step');
        steps.forEach(s => {
            const sNum = parseInt(s.dataset.step);
            if (sNum === 5 && !showStep5) return;
            s.classList.remove('active', 'completed');
            if (sNum === this.step) s.classList.add('active');
            else if (sNum < this.step) s.classList.add('completed');
        });
    }

    renderStep() {
        this.renderProgress();
        const body = this.shadowRoot.getElementById('wizardBody');
        const prevBtn = this.shadowRoot.getElementById('prevBtn');
        const nextBtn = this.shadowRoot.getElementById('nextBtn');
        const title = this.shadowRoot.getElementById('modalTitle');

        const isEditing = !!this.bookingData.id;
        const deleteBtn = this.shadowRoot.getElementById('deleteBtn');
        const checkinBtn = this.shadowRoot.getElementById('checkinBtn');
        const checkoutBtn = this.shadowRoot.getElementById('checkoutBtn');
        const paymentBtn = this.shadowRoot.getElementById('paymentBtn');

        prevBtn.style.display = (this.step > 1 && this.step < 5) ? 'block' : 'none';
        deleteBtn.style.display = (isEditing && this.bookingData.status !== 'occupied' && this.bookingData.status !== 'checked-out') ? 'block' : 'none';
        checkinBtn.style.display = (isEditing && this.bookingData.status === 'reserved') ? 'block' : 'none';
        if (checkoutBtn) checkoutBtn.style.display = (isEditing && this.bookingData.status === 'occupied') ? 'block' : 'none';
        if (paymentBtn) paymentBtn.style.display = (isEditing && this.bookingData.status !== 'checked-out' && (this.bookingData.total_amount - this.bookingData.deposit_amount > 0)) ? 'block' : 'none';

        if (this.step === 5) {
            nextBtn.style.display = 'none';
            prevBtn.style.display = 'none';
            deleteBtn.style.display = 'none';
            checkinBtn.style.display = 'none';
            title.textContent = 'Reserva Confirmada';
        } else {
            nextBtn.style.display = 'block';
            if (this.step === 4) {
                nextBtn.textContent = isEditing ? 'Guardar Cambios' : 'Confirmar Reserva';
            } else {
                nextBtn.textContent = 'Siguiente';
            }
            title.textContent = isEditing ? 'Editar Reserva' : 'Nueva Reserva';
        }

        if (this.step === 1) {
            body.innerHTML = `
                <div class="form-row">
                    <div class="form-group">
                        <label>Canal de Origen</label>
                        <select id="source">
                            <option value="Directo" ${this.bookingData.source === 'Directo' ? 'selected' : ''}>Directo</option>
                            <option value="WhatsApp" ${this.bookingData.source === 'WhatsApp' ? 'selected' : ''}>WhatsApp</option>
                            <option value="Web" ${this.bookingData.source === 'Web' ? 'selected' : ''}>Web</option>
                            <option value="OTA" ${this.bookingData.source === 'OTA' ? 'selected' : ''}>OTA</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Habitación / Depto</label>
                        <select id="room_id">
                            ${this.rooms.map(r => `<option value="${r.id}" ${this.bookingData.room_id == r.id ? 'selected' : ''}>${r.name}</option>`).join('')}
                        </select>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="required">Check-in</label>
                        <input type="date" id="start_date" value="${this.bookingData.start_date}">
                    </div>
                    <div class="form-group">
                        <label class="required">Check-out</label>
                        <input type="date" id="end_date" value="${this.bookingData.end_date}">
                    </div>
                    <div class="form-group">
                        <label>Turno</label>
                        <select id="time_slot">
                            <option value="full-day" ${this.bookingData.time_slot === 'full-day' ? 'selected' : ''}>Día Completo (Desde Tarde)</option>
                            <option value="morning" ${this.bookingData.time_slot === 'morning' ? 'selected' : ''}>Mañana</option>
                            <option value="afternoon" ${this.bookingData.time_slot === 'afternoon' ? 'selected' : ''}>Tarde</option>
                        </select>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group" style="display: flex; align-items: center; gap: 10px;">
                        <input type="checkbox" id="early_checkin" style="width: auto;" ${this.bookingData.early_checkin ? 'checked' : ''}>
                        <label for="early_checkin" style="margin-bottom: 0;">Early Check-in (Ocupa mañana de ingreso)</label>
                    </div>
                    <div class="form-group" style="display: flex; align-items: center; gap: 10px;">
                        <input type="checkbox" id="late_checkout" style="width: auto;" ${this.bookingData.late_checkout ? 'checked' : ''}>
                        <label for="late_checkout" style="margin-bottom: 0;">Late Check-out (Ocupa tarde de salida)</label>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Adultos</label>
                        <input type="number" id="adults" min="1" value="${this.bookingData.adults}">
                    </div>
                    <div class="form-group">
                        <label>Niños</label>
                        <input type="number" id="children" min="0" value="${this.bookingData.children}">
                    </div>
                    <div class="form-group">
                        <label>Bebés</label>
                        <input type="number" id="babies" min="0" value="${this.bookingData.babies}">
                    </div>
                </div>
                <div id="babyAlert" class="alert-box" style="display: ${this.bookingData.babies > 0 ? 'block' : 'none'};">
                    Coordinar cuna con Housekeeping
                </div>
                <div id="childrenAgesContainer" style="margin-bottom: 15px;"></div>
                <div id="babyAlert" class="alert-box" style="display: ${this.bookingData.babies > 0 ? 'block' : 'none'};">
                    Coordinar cuna con Housekeeping
                </div>
                <div class="form-group">
                    <label>Configuración de Camas</label>
                    <select id="bed_configuration">
                        <option value="Matrimonial" ${this.bookingData.bed_configuration === 'Matrimonial' ? 'selected' : ''}>Matrimonial</option>
                        <option value="Singles" ${this.bookingData.bed_configuration === 'Singles' ? 'selected' : ''}>Singles</option>
                    </select>
                </div>
            `;

            const renderChildrenAges = () => {
                const count = parseInt(body.querySelector('#children').value) || 0;
                const container = body.querySelector('#childrenAgesContainer');
                container.innerHTML = '';
                if (count > 0) {
                    let html = '<label>Edades de los Niños</label><div style="display: flex; gap: 10px; flex-wrap: wrap;">';
                    for (let i = 0; i < count; i++) {
                        const ageVal = (this.bookingData.children_ages && this.bookingData.children_ages[i] !== undefined) ? this.bookingData.children_ages[i] : '';
                        html += `<input type="number" class="child-age-input" placeholder="Edad niño ${i+1}" value="${ageVal}" style="width: 100px;" min="0" max="17">`;
                    }
                    html += '</div>';
                    container.innerHTML = html;
                }
            };

            renderChildrenAges();

            body.querySelector('#children').addEventListener('input', () => {
                renderChildrenAges();
            });

            body.querySelector('#babies').addEventListener('input', (e) => {
                const val = parseInt(e.target.value) || 0;
                body.querySelector('#babyAlert').style.display = val > 0 ? 'block' : 'none';
            });
        } else if (this.step === 2) {
            body.innerHTML = `
                <div class="form-row">
                    <div class="form-group">
                        <label class="required">Nombre y Apellido</label>
                        <input type="text" id="client_name" value="${this.bookingData.client_name}">
                    </div>
                    <div class="form-group">
                        <label class="required">DNI / Pasaporte</label>
                        <input type="text" id="document_number" value="${this.bookingData.document_number}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Nacionalidad</label>
                        <input type="text" id="nationality" value="${this.bookingData.nationality}">
                    </div>
                    <div class="form-group">
                        <label>WhatsApp / Teléfono</label>
                        <input type="text" id="phone" value="${this.bookingData.phone}">
                    </div>
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="email" value="${this.bookingData.email}">
                </div>
                <hr style="margin: 20px 0; border: 0; border-top: 1px solid #e2e8f0;">
                <label style="display: flex; justify-content: space-between; align-items: center;">
                    <span>Acompañantes</span>
                    <button type="button" class="btn btn-secondary" id="addCompanionBtn" style="padding: 4px 8px; font-size: 0.8rem;">+ Agregar acompañante</button>
                </label>
                <div id="companionsContainer" style="margin-top: 10px;">
                    ${this.bookingData.companions.map(c => `
                        <div class="companion-row">
                            <input type="text" class="comp-name" placeholder="Nombre y Apellido" value="${c.name}">
                            <input type="text" class="comp-doc" placeholder="DNI" value="${c.document}">
                            <button type="button" class="btn btn-danger remove-comp" style="padding: 6px 10px;">&times;</button>
                        </div>
                    `).join('')}
                </div>
            `;

            body.querySelector('#addCompanionBtn').addEventListener('click', () => {
                const container = body.querySelector('#companionsContainer');
                const row = document.createElement('div');
                row.className = 'companion-row';
                row.innerHTML = `
                    <input type="text" class="comp-name" placeholder="Nombre y Apellido">
                    <input type="text" class="comp-doc" placeholder="DNI">
                    <button type="button" class="btn btn-danger remove-comp" style="padding: 6px 10px;">&times;</button>
                `;
                row.querySelector('.remove-comp').addEventListener('click', () => row.remove());
                container.appendChild(row);
            });

            body.querySelectorAll('.remove-comp').forEach(btn => {
                btn.addEventListener('click', (e) => e.target.closest('.companion-row').remove());
            });
        } else if (this.step === 3) {
            body.innerHTML = `
                <div class="form-group">
                    <label>Hora Estimada de Arribo (ETA)</label>
                    <input type="time" id="eta" value="${this.bookingData.eta}">
                </div>
                <div class="form-group" style="display: flex; align-items: center; gap: 10px;">
                    <input type="checkbox" id="has_parking" style="width: auto;" ${this.bookingData.has_parking ? 'checked' : ''}>
                    <label for="has_parking" style="margin-bottom: 0;">Requiere Cochera</label>
                </div>
                <div class="form-group" id="plateGroup" style="display: ${this.bookingData.has_parking ? 'block' : 'none'};">
                    <label>Patente del Vehículo</label>
                    <input type="text" id="license_plate" value="${this.bookingData.license_plate}">
                </div>
                <div class="form-group" style="display: flex; align-items: center; gap: 10px; margin-top: 15px;">
                    <input type="checkbox" id="has_pets" style="width: auto;" ${this.bookingData.has_pets ? 'checked' : ''}>
                    <label for="has_pets" style="margin-bottom: 0;">Mascotas</label>
                </div>
                <div id="petAlert" class="alert-box" style="display: ${this.bookingData.has_pets ? 'block' : 'none'};">
                    Enviar reglamento Pet Friendly
                </div>
                <div class="form-group" style="margin-top: 15px;">
                    <label>Solicitudes Especiales / Dietarias</label>
                    <textarea id="special_requests" rows="3">${this.bookingData.special_requests}</textarea>
                </div>
            `;

            body.querySelector('#has_parking').addEventListener('change', (e) => {
                body.querySelector('#plateGroup').style.display = e.target.checked ? 'block' : 'none';
            });
            body.querySelector('#has_pets').addEventListener('change', (e) => {
                body.querySelector('#petAlert').style.display = e.target.checked ? 'block' : 'none';
            });
        } else if (this.step === 4) {
            body.innerHTML = `
                <div class="form-row">
                    <div class="form-group">
                        <label>Tipo de Factura</label>
                        <select id="invoice_type">
                            <option value="B" ${this.bookingData.invoice_type === 'B' ? 'selected' : ''}>Factura B</option>
                            <option value="A" ${this.bookingData.invoice_type === 'A' ? 'selected' : ''}>Factura A</option>
                            <option value="T" ${this.bookingData.invoice_type === 'T' ? 'selected' : ''}>Factura T</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>CUIT / CUIL</label>
                        <input type="text" id="cuit" value="${this.bookingData.cuit}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Razón Social</label>
                        <input type="text" id="business_name" value="${this.bookingData.business_name}">
                    </div>
                    <div class="form-group">
                        <label>Domicilio</label>
                        <input type="text" id="address" value="${this.bookingData.address}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Forma de Pago</label>
                        <select id="payment_method">
                            <option value="Efectivo" ${this.bookingData.payment_method === 'Efectivo' ? 'selected' : ''}>Efectivo</option>
                            <option value="Tarjeta" ${this.bookingData.payment_method === 'Tarjeta' ? 'selected' : ''}>Tarjeta</option>
                            <option value="Transferencia" ${this.bookingData.payment_method === 'Transferencia' ? 'selected' : ''}>Transferencia</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Monto Total</label>
                        <input type="number" id="total_amount" value="${this.bookingData.total_amount}">
                    </div>
                    <div class="form-group">
                        <label>Seña Abonada</label>
                        <input type="number" id="deposit_amount" value="${this.bookingData.deposit_amount}">
                    </div>
                </div>
                <div class="summary-card">
                    <p><strong>Saldo Restante:</strong> $<span id="remainingBalance">${(this.bookingData.total_amount - this.bookingData.deposit_amount).toFixed(2)}</span></p>
                </div>
            `;

            const updateTotal = () => {
                const total = parseFloat(body.querySelector('#total_amount').value) || 0;
                const deposit = parseFloat(body.querySelector('#deposit_amount').value) || 0;
                body.querySelector('#remainingBalance').textContent = (total - deposit).toFixed(2);
            };
            body.querySelector('#total_amount').addEventListener('input', updateTotal);
            body.querySelector('#deposit_amount').addEventListener('input', updateTotal);
        } else if (this.step === 5) {
            const bookingId = this.savedBookingResult ? this.savedBookingResult.id : 'N/A';
            const roomObj = this.rooms.find(r => r.id == this.bookingData.room_id);
            const roomName = roomObj ? roomObj.name : '';
            const remaining = this.bookingData.total_amount - this.bookingData.deposit_amount;

            const waMessage = encodeURIComponent(`Hola ${this.bookingData.client_name}, le confirmamos su reserva N° ${bookingId} en ${roomName} del ${this.bookingData.start_date} al ${this.bookingData.end_date}. Total: $${this.bookingData.total_amount}. Seña: $${this.bookingData.deposit_amount}. Saldo: $${remaining}. ¡Gracias por elegirnos!`);

            body.innerHTML = `
                <div class="summary-card">
                    <h3>Reserva N° ${bookingId} Guardada Exitosamente</h3>
                    <p><strong>Huésped:</strong> ${this.bookingData.client_name}</p>
                    <p><strong>Habitación:</strong> ${roomName}</p>
                    <p><strong>Fechas:</strong> ${this.bookingData.start_date} al ${this.bookingData.end_date}</p>
                    <p><strong>Total:</strong> $${this.bookingData.total_amount} | <strong>Seña:</strong> $${this.bookingData.deposit_amount} | <strong>Saldo:</strong> $${remaining}</p>
                </div>
                <div style="display: flex; gap: 10px; margin-top: 20px;">
                    <a href="https://wa.me/${this.bookingData.phone}?text=${waMessage}" target="_blank" class="btn btn-success" style="flex: 1; text-align: center; text-decoration: none; display: inline-block; line-height: 24px;">Enviar por WhatsApp</a>
                    <button type="button" class="btn btn-primary" id="printBtn" style="flex: 1;">Imprimir / Guardar PDF</button>
                </div>
                <div style="margin-top: 15px; text-align: center;">
                    <button type="button" class="btn btn-secondary" id="finishBtn" style="width: 100%;">Finalizar</button>
                </div>
            `;

            body.querySelector('#printBtn').addEventListener('click', () => window.print());
            body.querySelector('#finishBtn').addEventListener('click', () => this.close());
        }
    }
}
customElements.define('booking-wizard', BookingWizard);

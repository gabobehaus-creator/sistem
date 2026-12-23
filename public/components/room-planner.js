class RoomPlanner extends HTMLElement {
    constructor() {
        super();
        const shadow = this.attachShadow({ mode: 'open' });
        
        this.rooms = []; this.bookings = []; this.today = new Date();
        this.viewMode = 'week';
        this.currentViewDate = new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate());
        this.monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
        this.daysInMonth = 0; this.currentYear = 0; this.currentMonthIndex = 0; this.startDate = null;

        shadow.innerHTML = `
            <style>
            :host {
                display: block;
                width: 100%;
            }
            .planner-container { 
                overflow-x: auto; 
                overflow-y: auto;
                max-width: 100%;
                background: white; 
                box-shadow: 0 4px 12px rgba(0,0,0,0.08); 
                border-radius: 6px; 
                position: relative; 
                border: 1px solid #dcdcdc;
            }
            /* Scrollbar personalizada para sensación fluida de Excel */
            .planner-container::-webkit-scrollbar {
                height: 10px;
                width: 10px;
            }
            .planner-container::-webkit-scrollbar-track {
                background: #f1f1f1;
            }
            .planner-container::-webkit-scrollbar-thumb {
                background: #c1c1c1;
                border-radius: 5px;
            }
            .planner-container::-webkit-scrollbar-thumb:hover {
                background: #a8a8a8;
            }

            .planner-grid { 
                display: grid; 
                border-collapse: collapse; 
                width: max-content; 
                background-color: #fff;
            }
            
            /* Celdas del calendario */
            .cell { 
                border: 1px solid #e2e8f0; 
                padding: 4px 2px; 
                text-align: center; 
                cursor: pointer; 
                min-height: 28px; 
                box-sizing: border-box; 
                transition: background-color 0.15s ease; 
                white-space: nowrap; 
                overflow: hidden; 
                text-overflow: ellipsis; 
                font-size: 0.8em;
                user-select: none;
            }
            .cell:hover { background-color: #eef2f7; }
            
            /* Encabezados Superiores Sticky */
            .header-cell { 
                background-color: #0056b3; 
                color: white; 
                font-weight: bold; 
                position: sticky; 
                top: 0; 
                z-index: 10; 
            }

            /* --- COLUMNA FIJA DE HABITACIONES (Sticky Left) --- */
            .room-header { 
                background-color: #f8f9fa !important; 
                color: #2d3748; 
                text-align: left; 
                font-weight: 600; 
                position: sticky !important; 
                left: 0; 
                z-index: 20 !important; 
                padding: 8px 12px;
                box-shadow: 4px 0 8px -2px rgba(0, 0, 0, 0.12);
                border-right: 2px solid #cbd5e0;
            }

            /* Esquina Superior Izquierda (Header + Room Column overlap) */
            .header-cell.room-header {
                z-index: 30 !important;
                background-color: #004494 !important;
                color: white;
            }

            .time-slot-sub-header { 
                background-color: #0069d9; 
                color: white; 
                font-size: 0.7em; 
                padding: 3px 0; 
                border: 1px solid #0056b3; 
                position: sticky; 
                top: 29px; 
                z-index: 10; 
            }

            .weekend-cell { background-color: #f7fafc !important; color: #4a5568; }
            .weekend-header { background-color: #004494 !important; }
            .weekend-slot-header { background-color: #004494 !important; }
            
            /* Clases de estado de reserva */
            .status-reserved { background-color: #ffeb3b; color: #333; font-weight: 500; }
            .status-occupied { background-color: #4caf50; color: white; font-weight: 500; }
            .status-checked-out { background-color: #9e9e9e; color: white; }
            .status-blocked { background-color: #f44336; color: white; }
            .status-liberated { background-color: white; }
            
            /* --- ESTILOS PARA COLUMNA DEL DÍA DE HOY --- */
            .today-column { background-color: #e3f2fd !important; }
            .today-column.weekend-cell { background-color: #bbdefb !important; }
            .today-column.header-cell { background-color: #1976d2 !important; }
            .today-column.time-slot-sub-header { background-color: #1976d2 !important; }

            /* --- ESTADO DE LIMPIEZA --- */
            .clean-status-header.clean { border-left: 6px solid #4CAF50; }
            .clean-status-header.dirty { border-left: 6px solid #F44336; }
            .clean-status-header.servicing { border-left: 6px solid #FF9800; }

            /* --- LEYENDA DE COLORES --- */
            .legend { padding: 12px 18px; background-color: #f8f9fa; border-bottom: 1px solid #e0e0e0; display: flex; gap: 20px; flex-wrap: wrap; align-items: center; }
            .legend-item { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #495057; font-weight: 500; }
            .legend-color { width: 18px; height: 18px; border: 1px solid rgba(0,0,0,0.15); border-radius: 4px; }

            .month-selector { padding: 12px 18px; background-color: #ffffff; font-weight: bold; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; }
            .month-title { font-size: 1.1em; color: #1a202c; }
            .nav-button { background: #0056b3; color: white; border: none; padding: 6px 14px; cursor: pointer; border-radius: 4px; font-weight: 600; transition: background 0.2s; }
            .nav-button:hover { background: #004494; }
            .view-selector { display: flex; gap: 6px; align-items: center; }
            .view-button { background: #e2e8f0; color: #4a5568; border: none; padding: 6px 12px; cursor: pointer; border-radius: 4px; font-weight: 600; transition: background 0.2s; }
            .view-button:hover { background: #cbd5e0; }
            .view-button.active { background: #0056b3; color: white; }
            </style>

            <div class="month-selector">
                <div style="display: flex; gap: 10px; align-items: center;">
                    <button class="nav-button" id="prevMonth">&lt; Anterior</button>
                    <button class="nav-button" id="nextMonth">Siguiente &gt;</button>
                </div>
                <span id="currentMonthDisplay" class="month-title">Mes Actual</span>
                <div class="view-selector">
                    <button class="view-button active" id="btnWeek">Semana</button>
                    <button class="view-button" id="btnMonth">Mes</button>
                </div>
            </div>

            <div class="legend">
                <div class="legend-item">
                    <div class="legend-color" style="background-color: #ffeb3b;"></div>
                    <span>Reservado</span>
                </div>
                <div class="legend-item">
                    <div class="legend-color" style="background-color: #4caf50;"></div>
                    <span>Ocupado</span>
                </div>
                <div class="legend-item">
                    <div class="legend-color" style="background-color: #9e9e9e;"></div>
                    <span>Checkout Realizado</span>
                </div>
                <div class="legend-item">
                    <div class="legend-color" style="background-color: #f44336;"></div>
                    <span>Bloqueado</span>
                </div>
                <div class="legend-item">
                    <div class="legend-color" style="background-color: #e3f2fd;"></div>
                    <span>Hoy</span>
                </div>
            </div>

            <div class="planner-container">
                <div class="planner-grid" id="plannerGrid"></div>
            </div>
        `;
    }

    async connectedCallback() {
        await this.fetchData(); 
        this.renderView();
        
        // Ensure wizard exists in DOM
        let wizard = document.querySelector('booking-wizard');
        if (!wizard) {
            wizard = document.createElement('booking-wizard');
            document.body.appendChild(wizard);
        }

        // Usamos delegación de eventos en el contenedor principal
        this.shadowRoot.getElementById('plannerGrid').addEventListener('click', (event) => this.handleGridClick(event));
        document.addEventListener('booking-saved', () => this.refreshPlanner());
        this.shadowRoot.getElementById('prevMonth').addEventListener('click', () => this.navigateMonth(-1));
        this.shadowRoot.getElementById('nextMonth').addEventListener('click', () => this.navigateMonth(1));
        this.shadowRoot.getElementById('btnWeek').addEventListener('click', () => this.switchViewMode('week'));
        this.shadowRoot.getElementById('btnMonth').addEventListener('click', () => this.switchViewMode('month'));
        // Add event listener for room header clicks
        this.shadowRoot.getElementById('plannerGrid').addEventListener('click', (event) => this.handleRoomHeaderClick(event));
    }

    switchViewMode(mode) {
        this.viewMode = mode;
        this.shadowRoot.getElementById('btnWeek').classList.toggle('active', mode === 'week');
        this.shadowRoot.getElementById('btnMonth').classList.toggle('active', mode === 'month');
        this.refreshPlanner();
    }

    _getPeriodRange() {
        if (this.viewMode === 'week') {
            const d = new Date(this.currentViewDate);
            const dayOfWeek = d.getDay();
            const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
            const monday = new Date(d);
            monday.setDate(d.getDate() + diffToMonday);
            
            const sunday = new Date(monday);
            sunday.setDate(monday.getDate() + 6);

            const formatDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
            return { startDate: formatDate(monday), endDate: formatDate(sunday), startObj: monday, endObj: sunday };
        } else {
            const year = this.currentViewDate.getFullYear();
            const month = this.currentViewDate.getMonth();
            const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
            const lastDay = new Date(year, month + 1, 0).getDate();
            const endDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
            return { startDate, endDate, startObj: new Date(year, month, 1), endObj: new Date(year, month, lastDay) };
        }
    }

    async fetchData() {
        try {
            const { startDate, endDate } = this._getPeriodRange();
            const [roomsRes, bookingsRes] = await Promise.all([
                fetch('/api/rooms'), fetch(`/api/bookings?startDate=${startDate}&endDate=${endDate}`)
            ]);
            if (roomsRes.status === 401 || bookingsRes.status === 401) { window.location.href = '/'; return; }
            const roomsData = await roomsRes.json();
            const bookingsData = await bookingsRes.json();
            this.rooms = roomsData.data || roomsData; 
            this.bookings = Array.isArray(bookingsData) ? bookingsData : (bookingsData.data || []);
        } catch (error) {
            console.error("Error en fetchData:", error);
        }
    }

    refreshPlanner() {
        this.fetchData().then(() => this.renderView());
    }

    navigateMonth(offset) {
        if (this.viewMode === 'week') {
            this.currentViewDate.setDate(this.currentViewDate.getDate() + (offset * 7));
        } else {
            this.currentViewDate.setMonth(this.currentViewDate.getMonth() + offset);
        }
        this.refreshPlanner();
    }

    renderView() {
        const { startObj, endObj } = this._getPeriodRange();
        if (this.viewMode === 'week') {
            const startStr = `${startObj.getDate()} ${this.monthNames[startObj.getMonth()].substring(0, 3)}`;
            const endStr = `${endObj.getDate()} ${this.monthNames[endObj.getMonth()].substring(0, 3)} ${endObj.getFullYear()}`;
            this.shadowRoot.getElementById('currentMonthDisplay').textContent = `${startStr} - ${endStr}`;
        } else {
            this.currentYear = this.currentViewDate.getFullYear();
            this.currentMonthIndex = this.currentViewDate.getMonth();
            this.shadowRoot.getElementById('currentMonthDisplay').textContent = `${this.monthNames[this.currentMonthIndex]} ${this.currentYear}`;
        }
        this.renderGrid();
    }

    // Helper para obtener la fecha y hora de inicio real de una reserva
    getBookingActualStartDateTime(booking) {
        const datePart = booking.start_date + 'T';
        if (booking.time_slot === 'afternoon') {
            return new Date(datePart + '12:00:00Z');
        }
        return new Date(datePart + '00:00:00Z'); // full-day or morning start at 00:00
    }

    // Helper para obtener la fecha y hora de fin real de una reserva (exclusiva)
    getBookingActualEndDateTime(booking) {
        const endDateObj = new Date(booking.end_date + 'T00:00:00Z'); // Start of the end_date
        if (booking.time_slot === 'morning') {
            return new Date(endDateObj.getTime() + (12 * 60 * 60 * 1000)); // end_date 12:00:00Z
        }
        // For 'full-day' and 'afternoon', the booking occupies until the end of the day.
        // So, the exclusive end is the start of the *next* day.
        return new Date(endDateObj.getTime() + (24 * 60 * 60 * 1000)); // (end_date + 1) 00:00:00Z
    }

    // Helper para obtener la fecha y hora de inicio de un slot
    getSlotStartDateTime(dateString, timeSlot) {
        const datePart = dateString + 'T';
        if (timeSlot === 'afternoon') {
            return new Date(datePart + '12:00:00Z');
        }
        return new Date(datePart + '00:00:00Z');
    }

    // Helper para obtener la fecha y hora de fin de un slot (exclusiva)
    getSlotEndDateTime(dateString, timeSlot) {
        const datePart = dateString + 'T';
        if (timeSlot === 'morning') {
            return new Date(datePart + '12:00:00Z');
        }
        // Afternoon slot ends at midnight of the same day (start of next day)
        return new Date(new Date(datePart + '00:00:00Z').getTime() + (24 * 60 * 60 * 1000)); 
    }

    // Encuentra una reserva para un slot específico
    findBookingForSlot(roomId, dateString, timeSlot) {
        const slotStart = this.getSlotStartDateTime(dateString, timeSlot);
        const slotEnd = this.getSlotEndDateTime(dateString, timeSlot);

        return this.bookings.find(b => {
            if (b.room_id != roomId || !b.start_date || !b.end_date) return false;

            const actualBookingStart = this.getBookingActualStartDateTime(b);
            const actualBookingEnd = this.getBookingActualEndDateTime(b);

            // Check for overlap: [actualBookingStart, actualBookingEnd) vs [slotStart, slotEnd)
            const overlaps = actualBookingStart < slotEnd && actualBookingEnd > slotStart;

            // Only consider active bookings for display
            const isActive = (b.status === 'occupied' || b.status === 'reserved' || b.status === 'checked-out' || b.status === 'paid' || b.status === 'invoiced' || b.status === 'blocked');
            
            return overlaps && isActive;
        });
    }

    // Calcula cuántos slots ocupa una reserva a partir de un slot dado, limitado al período visible
    getBookingSpanInSlots(booking, currentDayObj, initialTimeSlot) {
        const actualBookingStart = this.getBookingActualStartDateTime(booking);
        const actualBookingEnd = this.getBookingActualEndDateTime(booking);

        let span = 0;
        let curr = new Date(currentDayObj);
        let timeSlot = initialTimeSlot;

        const { endObj } = this._getPeriodRange();
        const limitDate = new Date(endObj);
        limitDate.setDate(limitDate.getDate() + 1);

        while (curr <= limitDate) {
            const dateString = `${curr.getFullYear()}-${String(curr.getMonth() + 1).padStart(2, '0')}-${String(curr.getDate()).padStart(2, '0')}`;
            const slotStart = this.getSlotStartDateTime(dateString, timeSlot);
            const slotEnd = this.getSlotEndDateTime(dateString, timeSlot);

            if (actualBookingStart < slotEnd && actualBookingEnd > slotStart) {
                span++;
                if (timeSlot === 'morning') {
                    timeSlot = 'afternoon';
                } else {
                    timeSlot = 'morning';
                    curr.setDate(curr.getDate() + 1);
                }
            } else {
                break;
            }
            if (slotStart >= actualBookingEnd) break;
        }
        return span;
    }

    renderGrid() {
        const grid = this.shadowRoot.getElementById('plannerGrid');
        grid.innerHTML = '';

        const { startObj, endObj } = this._getPeriodRange();
        const days = [];
        let curr = new Date(startObj);
        while (curr <= endObj) {
            days.push(new Date(curr));
            curr.setDate(curr.getDate() + 1);
        }

        const numDaySlots = days.length * 2;
        const columnWidth = this.viewMode === 'week' ? 'minmax(70px, 1fr)' : '40px';
        this.shadowRoot.querySelector('.planner-grid').style.gridTemplateColumns = `150px repeat(${numDaySlots}, ${columnWidth})`;
        this.shadowRoot.querySelector('.planner-grid').style.gridTemplateRows = `auto auto repeat(${this.rooms.length}, auto)`;

        // 1. Room Header
        const roomHeaderCorner = document.createElement('div');
        roomHeaderCorner.classList.add('cell', 'header-cell', 'room-header');
        roomHeaderCorner.style.gridColumn = `1`;
        roomHeaderCorner.style.gridRow = `1 / span 2`;
        roomHeaderCorner.textContent = 'Habitación';
        grid.appendChild(roomHeaderCorner);

        // 2. Day Headers and Time Slot Sub-headers
        days.forEach((dayObj, index) => {
            const dayOfWeek = dayObj.getDay();
            const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
            const isToday = dayObj.toDateString() === this.today.toDateString();
            const dayLabel = this.viewMode === 'week' ? `${['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][dayOfWeek]} ${dayObj.getDate()}` : dayObj.getDate();

            const dayHeaderCell = document.createElement('div');
            dayHeaderCell.classList.add('cell', 'header-cell');
            if (isWeekend) dayHeaderCell.classList.add('weekend-header');
            if (isToday) dayHeaderCell.classList.add('today-column');
            dayHeaderCell.style.gridColumn = `span 2`;
            dayHeaderCell.style.gridRow = `1`;
            dayHeaderCell.textContent = dayLabel;
            grid.appendChild(dayHeaderCell);

            const morningSubHeaderCell = document.createElement('div');
            morningSubHeaderCell.classList.add('cell', 'time-slot-sub-header');
            if (isWeekend) morningSubHeaderCell.classList.add('weekend-slot-header');
            if (isToday) morningSubHeaderCell.classList.add('today-column');
            morningSubHeaderCell.style.gridRow = `2`;
            morningSubHeaderCell.textContent = 'M';
            grid.appendChild(morningSubHeaderCell);

            const afternoonSubHeaderCell = document.createElement('div');
            afternoonSubHeaderCell.classList.add('cell', 'time-slot-sub-header');
            if (isWeekend) afternoonSubHeaderCell.classList.add('weekend-slot-header');
            if (isToday) afternoonSubHeaderCell.classList.add('today-column');
            afternoonSubHeaderCell.style.gridRow = `2`;
            afternoonSubHeaderCell.textContent = 'T';
            grid.appendChild(afternoonSubHeaderCell);
        });

        // 3. Room Rows and Slot Cells
        if (this.rooms && this.rooms.length > 0) {
            this.rooms.forEach((room, roomIndex) => {
                const roomGridRow = roomIndex + 3;

                const roomHeaderCell = document.createElement('div');
                roomHeaderCell.classList.add('cell', 'room-header', 'clean-status-header', room.clean_status);
                roomHeaderCell.dataset.roomId = room.id;
                roomHeaderCell.style.gridColumn = `1`;
                roomHeaderCell.style.gridRow = `${roomGridRow}`;
                roomHeaderCell.textContent = room.name;
                grid.appendChild(roomHeaderCell);

                days.forEach((dayObj) => {
                    const isWeekend = (dayObj.getDay() === 0 || dayObj.getDay() === 6);
                    const isToday = dayObj.toDateString() === this.today.toDateString();
                    const dateStr = `${dayObj.getFullYear()}-${String(dayObj.getMonth() + 1).padStart(2, '0')}-${String(dayObj.getDate()).padStart(2, '0')}`;

                    const morningCell = document.createElement('div');
                    morningCell.classList.add('cell', 'status-liberated', 'morning-slot');
                    morningCell.dataset.roomId = room.id;
                    morningCell.dataset.dateStr = dateStr;
                    morningCell.dataset.timeSlot = 'morning';
                    morningCell.style.gridRow = `${roomGridRow}`;
                    if (isWeekend) morningCell.classList.add('weekend-cell');
                    if (isToday) morningCell.classList.add('today-column');
                    grid.appendChild(morningCell);

                    const afternoonCell = document.createElement('div');
                    afternoonCell.classList.add('cell', 'status-liberated', 'afternoon-slot');
                    afternoonCell.dataset.roomId = room.id;
                    afternoonCell.dataset.dateStr = dateStr;
                    afternoonCell.dataset.timeSlot = 'afternoon';
                    afternoonCell.style.gridRow = `${roomGridRow}`;
                    if (isWeekend) afternoonCell.classList.add('weekend-cell');
                    if (isToday) afternoonCell.classList.add('today-column');
                    grid.appendChild(afternoonCell);
                });
            });
        }

        // 4. Overlay bookings
        const renderedBookings = new Set();
        this.bookings.forEach(booking => {
            const roomId = booking.room_id;
            const room = this.rooms.find(r => r.id === roomId);
            if (!room) return;

            const actualBookingStart = this.getBookingActualStartDateTime(booking);
            const actualBookingEnd = this.getBookingActualEndDateTime(booking);

            const periodStart = new Date(Date.UTC(startObj.getFullYear(), startObj.getMonth(), startObj.getDate(), 0, 0, 0));
            const periodEnd = new Date(Date.UTC(endObj.getFullYear(), endObj.getMonth(), endObj.getDate() + 1, 0, 0, 0));

            if (actualBookingStart < periodEnd && actualBookingEnd > periodStart) {
                let renderDayObj = new Date(startObj);
                let renderTimeSlot = 'morning';

                if (actualBookingStart >= periodStart) {
                    renderDayObj = new Date(Date.UTC(actualBookingStart.getUTCFullYear(), actualBookingStart.getUTCMonth(), actualBookingStart.getUTCDate()));
                    const hours = actualBookingStart.getUTCHours();
                    renderTimeSlot = hours >= 12 ? 'afternoon' : 'morning';
                }

                const dateStr = `${renderDayObj.getFullYear()}-${String(renderDayObj.getMonth() + 1).padStart(2, '0')}-${String(renderDayObj.getDate()).padStart(2, '0')}`;
                const cellSelector = `[data-room-id="${roomId}"][data-date-str="${dateStr}"][data-time-slot="${renderTimeSlot}"]`;
                const cell = grid.querySelector(cellSelector);

                if (cell && !renderedBookings.has(booking.id)) {
                    const spanInSlots = this.getBookingSpanInSlots(booking, renderDayObj, renderTimeSlot);
                    if (spanInSlots > 0) {
                        cell.classList.remove('status-liberated');
                        cell.classList.add(`status-${booking.status}`);
                        if ((renderDayObj.getDay() === 0 || renderDayObj.getDay() === 6) && booking.status !== 'liberated') {
                            cell.classList.remove('weekend-cell');
                        }
                        const guestName = booking.client_name ? (this.viewMode === 'week' ? booking.client_name : booking.client_name.split(' ')[0]) : 'Reserva';
                        const noteText = (this.viewMode === 'week' && booking.notes) ? ` - ${booking.notes}` : '';
                        cell.textContent = `${guestName}${noteText} (${booking.time_slot ? booking.time_slot.charAt(0).toUpperCase() : 'F'})`;
                        cell.dataset.bookingId = booking.id;
                        cell.style.gridColumn = `span ${spanInSlots}`;
                        cell.classList.add('booking-merged');
                        renderedBookings.add(booking.id);

                        let removeDate = new Date(renderDayObj);
                        let removeSlot = renderTimeSlot;
                        for (let s = 1; s < spanInSlots; s++) {
                            if (removeSlot === 'morning') {
                                removeSlot = 'afternoon';
                            } else {
                                removeSlot = 'morning';
                                removeDate.setDate(removeDate.getDate() + 1);
                            }
                            const removeDateStr = `${removeDate.getFullYear()}-${String(removeDate.getMonth() + 1).padStart(2, '0')}-${String(removeDate.getDate()).padStart(2, '0')}`;
                            const cellToRemove = grid.querySelector(`[data-room-id="${roomId}"][data-date-str="${removeDateStr}"][data-time-slot="${removeSlot}"]`);
                            if (cellToRemove) {
                                cellToRemove.remove();
                            }
                        }
                    }
                }
            }
        });
    }

    // Maneja todos los clics del grid a través de delegación
    handleGridClick(event) {
        let cell = event.target;
        while (cell !== this.shadowRoot.getElementById('plannerGrid') && !cell.classList.contains('cell')) {
            cell = cell.parentNode;
        }

        if (cell.classList.contains('cell') && !cell.classList.contains('header-cell')) {
            this.handleCellClickLogic(cell);
        }
    }
   
    // Lógica de click separada que abre el booking-wizard
    handleCellClickLogic(cell) {
        const dateStr = cell.dataset.dateStr;
        const timeSlot = cell.dataset.timeSlot; 
        const [y, m, d] = dateStr.split('-');
        const formattedDate = dateStr; 
        const roomId = parseInt(cell.dataset.roomId);
        const roomDetails = this.rooms.find(r => r.id === roomId);

        const existingBooking = this.findBookingForSlot(roomId, formattedDate, timeSlot);

        const eventDetail = {
            roomId: roomId,
            roomName: roomDetails ? roomDetails.name : `Habitación ${roomId}`,
            roomPrice: roomDetails ? roomDetails.price : 0,
            
            startDate: existingBooking ? existingBooking.start_date : formattedDate,
            timeSlot: existingBooking ? existingBooking.time_slot : timeSlot, 
            endDate: existingBooking ? existingBooking.end_date : '', 
            clientName: existingBooking ? existingBooking.client_name : '',
            status: existingBooking ? existingBooking.status : 'reserved',
            pricePerNight: existingBooking ? existingBooking.price_per_night : (roomDetails ? roomDetails.price : 0),

            bookingId: existingBooking ? existingBooking.id : null,
            notes: existingBooking ? existingBooking.notes : '',
            clientEmail: existingBooking ? existingBooking.email : '',
            clientId: existingBooking ? existingBooking.client_id : null,
            source: existingBooking ? existingBooking.source : 'Directo',
            adults: existingBooking ? existingBooking.adults : 1,
            children: existingBooking ? existingBooking.children : 0,
            babies: existingBooking ? existingBooking.babies : 0,
            bed_configuration: existingBooking ? existingBooking.bed_configuration : 'Matrimonial',
            document_number: existingBooking ? existingBooking.document_number : '',
            nationality: existingBooking ? existingBooking.nationality : '',
            phone: existingBooking ? existingBooking.phone : '',
            companions: existingBooking ? existingBooking.companions : [],
            eta: existingBooking ? existingBooking.eta : '',
            has_parking: existingBooking ? existingBooking.has_parking : false,
            license_plate: existingBooking ? existingBooking.license_plate : '',
            has_pets: existingBooking ? existingBooking.has_pets : false,
            invoice_type: existingBooking ? existingBooking.invoice_type : 'B',
            cuit: existingBooking ? existingBooking.cuit : '',
            business_name: existingBooking ? existingBooking.business_name : '',
            address: existingBooking ? existingBooking.address : '',
            payment_method: existingBooking ? existingBooking.payment_method : 'Efectivo',
            total_amount: existingBooking ? existingBooking.total_amount : (roomDetails ? roomDetails.price : 0),
            deposit_amount: existingBooking ? existingBooking.deposit_amount : 0
        };

        let wizard = document.querySelector('booking-wizard');
        if (!wizard) {
            wizard = document.createElement('booking-wizard');
            document.body.appendChild(wizard);
        }
        if (typeof wizard.open === 'function') {
            wizard.open(eventDetail);
        } else {
            console.error("booking-wizard open method not found");
        }
    }

    handleRoomHeaderClick(event) {
        const cell = event.target;
        if (cell.classList.contains('room-header') && cell.dataset.roomId) { // Ensure it's a room header and has an ID
            const roomId = parseInt(cell.dataset.roomId);
            const roomDetails = this.rooms.find(r => r.id === roomId);
            
            if (roomDetails) {
                document.dispatchEvent(new CustomEvent('open-room-details-modal', {
                    detail: roomDetails
                }));
            }
        }
    }
} 
customElements.define('room-planner', RoomPlanner);

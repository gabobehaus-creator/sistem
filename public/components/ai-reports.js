class AIReports extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.reportData = null;
        this.isLoading = false;

        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    display: block;
                    font-family: inherit;
                }
                .modal {
                    display: none;
                    position: fixed;
                    top: 0; left: 0; width: 100%; height: 100%;
                    background: rgba(0,0,0,0.5);
                    z-index: 1200;
                    justify-content: center;
                    align-items: center;
                }
                .modal.active { display: flex; }
                .modal-content {
                    background: white;
                    width: 900px;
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
                .close-btn {
                    background: none;
                    border: none;
                    color: white;
                    font-size: 1.5rem;
                    cursor: pointer;
                }
                .modal-body {
                    padding: 20px;
                    overflow-y: auto;
                    flex: 1;
                }
                .prompt-section {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    margin-bottom: 20px;
                }
                textarea {
                    width: 100%;
                    height: 80px;
                    padding: 10px;
                    border: 1px solid #cbd5e0;
                    border-radius: 6px;
                    font-size: 0.95rem;
                    resize: vertical;
                    box-sizing: border-box;
                }
                textarea:focus {
                    outline: none;
                    border-color: #0056b3;
                    box-shadow: 0 0 0 2px rgba(0,86,179,0.15);
                }
                .controls-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 10px;
                }
                .chips-container {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                }
                .chip {
                    background: #e2e8f0;
                    color: #2d3748;
                    border: none;
                    padding: 6px 12px;
                    border-radius: 16px;
                    font-size: 0.8rem;
                    cursor: pointer;
                    transition: background 0.2s;
                }
                .chip:hover { background: #cbd5e0; }
                .btn {
                    background: #0056b3;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 4px;
                    font-weight: 600;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    transition: background 0.2s;
                }
                .btn:hover { background: #004494; }
                .btn:disabled { background: #a0aec0; cursor: not-allowed; }
                .btn-success { background: #48bb78; }
                .btn-success:hover { background: #38a169; }
                .btn-secondary { background: #4a5568; }
                .btn-secondary:hover { background: #2d3748; }
                
                .spinner {
                    width: 16px;
                    height: 16px;
                    border: 2px solid white;
                    border-top-color: transparent;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }
                @keyframes spin { to { transform: rotate(360deg); } }

                .results-section {
                    border-top: 1px solid #e2e8f0;
                    padding-top: 20px;
                    display: none;
                }
                .results-section.active { display: block; }
                .report-title {
                    font-size: 1.1rem;
                    font-weight: bold;
                    color: #1a202c;
                    margin-bottom: 8px;
                }
                .executive-summary {
                    background: #f7fafc;
                    border-left: 4px solid #0056b3;
                    padding: 12px 16px;
                    border-radius: 0 4px 4px 0;
                    margin-bottom: 16px;
                    font-size: 0.9rem;
                    color: #4a5568;
                }
                .table-responsive {
                    overflow-x: auto;
                    margin-bottom: 16px;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 0.85rem;
                }
                th, td {
                    border: 1px solid #cbd5e0;
                    padding: 8px 12px;
                    text-align: left;
                }
                th {
                    background: #edf2f7;
                    color: #2d3748;
                }
                .no-results {
                    text-align: center;
                    color: #718096;
                    padding: 20px;
                    font-style: italic;
                }
                .export-actions {
                    display: flex;
                    gap: 10px;
                }
                .print-only { display: none; }

                @media print {
                    body * { visibility: hidden; }
                    .modal {
                        position: absolute;
                        left: 0; top: 0;
                        background: white;
                        display: block !important;
                    }
                    .modal-content, .modal-body, .results-section {
                        position: absolute;
                        left: 0; top: 0; width: 100%;
                        box-shadow: none;
                        background: white;
                    }
                    .modal-header, .prompt-section, .export-actions, .close-btn {
                        display: none !important;
                    }
                    .print-only {
                        display: block !important;
                        margin-bottom: 15px;
                        font-size: 0.8rem;
                        color: #666;
                    }
                    .results-section { display: block !important; border: none; padding: 0; }
                    table th { background: #eee !important; -webkit-print-color-adjust: exact; }
                }
            </style>

            <div class="modal" id="aiModal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>📊 Reportes Inteligentes IA</h2>
                        <button class="close-btn" id="closeModal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="prompt-section">
                            <textarea id="promptInput" placeholder="Pide cualquier reporte... ej: Ingresos por canal en diciembre o reservas con cochera esta semana"></textarea>
                            <div class="controls-row">
                                <div class="chips-container">
                                    <button class="chip" data-query="Ingresos por canal en diciembre">Ingresos por canal</button>
                                    <button class="chip" data-query="Reservas con cochera esta semana">Reservas con cochera</button>
                                    <button class="chip" data-query="Ocupación y estado de habitaciones">Estado de habitaciones</button>
                                </div>
                                <button class="btn" id="generateBtn">
                                    <span id="btnText">Generar Reporte</span>
                                </button>
                            </div>
                        </div>

                        <div class="results-section" id="resultsSection">
                            <div class="print-only">Fecha de emisión: <span id="printDate"></span></div>
                            <div class="report-title" id="reportTitle"></div>
                            <div class="executive-summary" id="executiveSummary"></div>
                            
                            <div class="table-responsive" id="tableContainer">
                                <!-- Dynamic Table -->
                            </div>

                            <div class="export-actions">
                                <button class="btn btn-success" id="exportExcelBtn">📥 Exportar Excel</button>
                                <button class="btn btn-secondary" id="exportPdfBtn">🖨️ Exportar PDF</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    connectedCallback() {
        this.shadowRoot.getElementById('closeModal').addEventListener('click', () => this.close());
        this.shadowRoot.getElementById('aiModal').addEventListener('click', (e) => {
            if (e.target === this.shadowRoot.getElementById('aiModal')) this.close();
        });
        
        this.shadowRoot.getElementById('generateBtn').addEventListener('click', () => this.generateReport());
        this.shadowRoot.getElementById('exportExcelBtn').addEventListener('click', () => this.exportExcel());
        this.shadowRoot.getElementById('exportPdfBtn').addEventListener('click', () => window.print());

        this.shadowRoot.querySelectorAll('.chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                this.shadowRoot.getElementById('promptInput').value = e.target.dataset.query;
                this.generateReport();
            });
        });
    }

    open() {
        this.shadowRoot.getElementById('aiModal').classList.add('active');
        this.shadowRoot.getElementById('promptInput').focus();
    }

    close() {
        this.shadowRoot.getElementById('aiModal').classList.remove('active');
    }

    setLoading(loading) {
        this.isLoading = loading;
        const btn = this.shadowRoot.getElementById('generateBtn');
        const btnText = this.shadowRoot.getElementById('btnText');
        if (loading) {
            btn.disabled = true;
            btnText.innerHTML = '<div class="spinner"></div> Generando...';
        } else {
            btn.disabled = false;
            btnText.textContent = 'Generar Reporte';
        }
    }

    async generateReport() {
        const prompt = this.shadowRoot.getElementById('promptInput').value.trim();
        if (!prompt) return;

        this.setLoading(true);
        try {
            const response = await fetch('/api/reports/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt })
            });

            if (response.status === 401) {
                window.location.href = '/';
                return;
            }

            const data = await response.json();
            if (response.ok) {
                this.reportData = data;
                this.renderResults(data);
            } else {
                alert(data.message || 'Error al generar el reporte.');
            }
        } catch (e) {
            console.error("Error generating report:", e);
            alert('Error de red al generar el reporte.');
        } finally {
            this.setLoading(false);
        }
    }

    renderResults(data) {
        const section = this.shadowRoot.getElementById('resultsSection');
        section.classList.add('active');

        this.shadowRoot.getElementById('reportTitle').textContent = data.title || 'Reporte Generado';
        this.shadowRoot.getElementById('executiveSummary').textContent = data.summary || 'Sin resumen ejecutivo disponible.';
        this.shadowRoot.getElementById('printDate').textContent = new Date().toLocaleDateString();

        const container = this.shadowRoot.getElementById('tableContainer');
        const columns = data.columns || [];
        const rows = data.rows || [];

        if (rows.length === 0) {
            container.innerHTML = '<div class="no-results">No se encontraron resultados para los criterios solicitados.</div>';
            return;
        }

        let html = '<table><thead><tr>';
        columns.forEach(col => {
            html += `<th>${col.title || col.key || col}</th>`;
        });
        html += '</tr></thead><tbody>';

        rows.forEach(row => {
            html += '<tr>';
            columns.forEach(col => {
                const key = col.key || col;
                html += `<td>${row[key] !== undefined && row[key] !== null ? row[key] : '-'}</td>`;
            });
            html += '</tr>';
        });

        html += '</tbody></table>';
        container.innerHTML = html;
    }

    async exportExcel() {
        if (!this.reportData) return;
        try {
            const response = await fetch('/api/reports/export-excel', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: this.reportData.title,
                    columns: this.reportData.columns,
                    rows: this.reportData.rows
                })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${(this.reportData.title || 'reporte').toLowerCase().replace(/\s+/g, '_')}.xlsx`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
            } else {
                alert('Error al exportar a Excel.');
            }
        } catch (e) {
            console.error("Error exporting excel:", e);
            alert('Error de red al exportar a Excel.');
        }
    }
}

customElements.define('ai-reports', AIReports);

// ============ CONTABILIDAD PENGUIN PRO v2.0 ============
const STORAGE_KEY = 'contabilidad_penguin_v2';
const WHATSAPP_NUMBER = '573214015578';
let data = { ventas: [], gastos: [], salidas: [], balanceEdits: {} };
let calState = { year: new Date().getFullYear(), month: new Date().getMonth() };
let globalSelectedDate = null;
let globalSearchTerm = '';
let filterConsignacion = false;
let editingId = { type: null, id: null };

// ============ CONFIG ============
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DIAS = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

// ============ CORE ENGINE ============
function load() {
    const s = localStorage.getItem(STORAGE_KEY);
    if (s) data = JSON.parse(s);
    ['ventas','gastos','salidas'].forEach(k => { if(!data[k]) data[k]=[]; });
    if(!data.balanceEdits) data.balanceEdits = {};
}
function save() { 
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); 
    wiggleMascot();
}
function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function fmt(n) { return '$' + Number(n||0).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }
function fmtDate(d) { const p = d.split('-'); return p[2]+'/'+p[1]+'/'+p[0]; }
function todayStr() { return new Date().toISOString().slice(0,10); }
function escapeHtml(str) { return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;'); }

// ============ INITIALIZATION ============
document.addEventListener('DOMContentLoaded', () => {
    load();
    globalSelectedDate = todayStr();
    updateDateInputs();
    initTabs(); 
    initPayBtns(); 
    initForms(); 
    initSearch(); 
    initMascot();
    renderAll();
});

function initSearch() {
    const searchInput = document.getElementById('global-search');
    const clearBtn = document.getElementById('btn-clear-search');
    const toggleBtn = document.getElementById('btn-toggle-search');
    const searchContainer = document.getElementById('header-search-container');
    
    if (toggleBtn && searchContainer) {
        toggleBtn.addEventListener('click', () => {
            searchContainer.classList.toggle('active');
            if (searchContainer.classList.contains('active')) {
                searchInput.focus();
            }
        });
    }

    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        clearBtn.classList.toggle('hidden', !e.target.value);
        
        searchTimeout = setTimeout(() => {
            globalSearchTerm = e.target.value.toLowerCase().trim();
            requestAnimationFrame(() => {
                renderAll('tables');
                renderAll('calendars');
            });
        }, 150); // Debounce search
    });

    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        globalSearchTerm = '';
        clearBtn.classList.add('hidden');
        searchInput.focus();
        requestAnimationFrame(() => {
            renderAll('tables');
            renderAll('calendars');
        });
    });
    
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && globalSearchTerm) {
            e.preventDefault();
            const tabs = ['ventas', 'gastos', 'salidas'];
            for (const tab of tabs) {
                const tbody = document.getElementById('tbody-' + tab);
                if (tbody && tbody.children.length > 0) {
                    document.querySelector(`[data-tab="${tab}"]`).click();
                    setTimeout(() => {
                        const firstRow = tbody.querySelector('tr');
                        if (firstRow) {
                            firstRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            firstRow.style.transition = 'background-color 0.5s';
                            firstRow.style.backgroundColor = 'var(--cp-blue)';
                            firstRow.style.color = 'white';
                            setTimeout(() => {
                                firstRow.style.backgroundColor = '';
                                firstRow.style.color = '';
                            }, 1500);
                        }
                    }, 100);
                    return;
                }
            }
            toast('No hay registros que coincidan', 'info');
        }
    });
}

let mascotClicks = 0;
function initMascot() {
    const mascot = document.getElementById('mascot');
    mascot.addEventListener('click', () => {
        mascotClicks++;
        if (mascotClicks >= 5) {
            mascotClicks = 0;
            window.open('https://wa.me/' + WHATSAPP_NUMBER, '_blank');
        } else {
            const phrases = ["¡Eres el mejor! ❄️", "¡Buen trabajo! 🐧", "¡Me encanta el balance! 📊", "¡Sigue así! 🚀"];
            toast(phrases[Math.floor(Math.random() * phrases.length)], 'info');
            wiggleMascot();
        }
    });
}

function wiggleMascot() {
    const m = document.getElementById('mascot');
    m.style.transform = 'scale(1.3) rotate(20deg)';
    setTimeout(() => { m.style.transform = 'scale(1) rotate(0deg)'; }, 300);
}

function updateDateInputs() {
    const d = globalSelectedDate || todayStr();
    ['venta-fecha', 'gasto-fecha', 'salida-fecha'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = d;
    });
}

// ============ UI NAVIGATION ============
function initTabs() {
    document.querySelectorAll('.cp-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.cp-tab').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            const panel = document.getElementById('panel-' + btn.dataset.tab);
            panel.classList.add('active');
            
            // Trigger entry animation for cards
            panel.querySelectorAll('.panel-card').forEach((card, i) => {
                card.style.animation = `slideInLeft ${0.3 + (i * 0.1)}s ease-out`;
            });
            
            renderAll();
        });
    });
}

function initPayBtns() {
    // Ventas Pay Buttons
    document.querySelectorAll('.cp-pay-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.cp-pay-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById('mixto-fields').style.display = btn.dataset.pay === 'mixto' ? 'flex' : 'none';
        });
    });
    // Gastos Type Buttons
    document.querySelectorAll('.cp-pay-btn-gasto').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.cp-pay-btn-gasto').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });
}

// ============ FORMS LOGIC ============
function initForms() {
    // Ventas
    document.getElementById('form-venta').addEventListener('submit', e => {
        e.preventDefault();
        const payBtn = document.querySelector('.cp-pay-btn.active');
        const pago = payBtn ? payBtn.dataset.pay : 'efectivo';
        const item = {
            id: genId(),
            fecha: document.getElementById('venta-fecha').value,
            cantidad: parseInt(document.getElementById('venta-cantidad').value) || 1,
            descripcion: document.getElementById('venta-descripcion').value.trim(),
            precio: parseFloat(document.getElementById('venta-precio').value) || 0,
            pago: pago,
            montoPix: pago === 'mixto' ? (parseFloat(document.getElementById('venta-monto-pix').value) || 0) : 0,
            montoEfectivo: pago === 'mixto' ? (parseFloat(document.getElementById('venta-monto-efectivo').value) || 0) : 0,
        };
        if (!item.descripcion || !item.precio) return toast('⚠️ Completa todos los campos', 'error');
        if (editingId.type === 'ventas' && editingId.id) {
            const idx = data.ventas.findIndex(x => x.id === editingId.id);
            if (idx !== -1) { item.id = editingId.id; data.ventas[idx] = item; }
            editingId = { type: null, id: null };
        } else {
            data.ventas.unshift(item);
        }
        save(); renderAll('calendars'); renderAll('tables'); renderAll('summaries');
        e.target.reset();
        updateDateInputs();
        document.getElementById('venta-cantidad').value = 1;
        document.getElementById('venta-descripcion').focus();
        toast('¡Venta agregada! 🛒✨', 'success');
    });

    // Gastos
    document.getElementById('form-gasto').addEventListener('submit', e => {
        e.preventDefault();
        const tipoBtn = document.querySelector('.cp-pay-btn-gasto.active');
        const item = {
            id: genId(),
            fecha: document.getElementById('gasto-fecha').value,
            cantidad: parseInt(document.getElementById('gasto-cantidad').value) || 1,
            descripcion: document.getElementById('gasto-descripcion').value.trim(),
            precio: parseFloat(document.getElementById('gasto-precio').value) || 0,
            pago: 'efectivo',
            tipo: tipoBtn ? tipoBtn.dataset.tipo : 'comun'
        };
        if (!item.descripcion || !item.precio) return toast('⚠️ Completa todos los campos', 'error');
        if (editingId.type === 'gastos' && editingId.id) {
            const idx = data.gastos.findIndex(x => x.id === editingId.id);
            if (idx !== -1) { item.id = editingId.id; data.gastos[idx] = item; }
            editingId = { type: null, id: null };
        } else {
            data.gastos.unshift(item);
        }
        save(); renderAll('calendars'); renderAll('tables'); renderAll('summaries');
        e.target.reset();
        updateDateInputs();
        document.getElementById('gasto-cantidad').value = 1;
        document.getElementById('gasto-descripcion').focus();
        toast('¡Gasto registrado! 💸', 'success');
    });

    // Salidas
    document.getElementById('form-salida').addEventListener('submit', e => {
        e.preventDefault();
        const item = {
            id: genId(),
            fecha: document.getElementById('salida-fecha').value,
            monto: parseFloat(document.getElementById('salida-monto').value) || 0,
            descripcion: document.getElementById('salida-descripcion').value.trim(),
        };
        if (!item.monto) return toast('⚠️ Ingresa un monto', 'error');
        if (editingId.type === 'salidas' && editingId.id) {
            const idx = data.salidas.findIndex(x => x.id === editingId.id);
            if (idx !== -1) { item.id = editingId.id; data.salidas[idx] = item; }
            editingId = { type: null, id: null };
        } else {
            data.salidas.unshift(item);
        }
        save(); renderAll('calendars'); renderAll('tables'); renderAll('summaries');
        e.target.reset();
        updateDateInputs();
        document.getElementById('salida-descripcion').focus();
        toast('¡Ahorro registrado! 🏧', 'success');
    });



    // Next-field Enter shortcuts
    const setupEnterFlow = (ids) => {
        for(let i=0; i<ids.length-1; i++) {
            document.getElementById(ids[i]).addEventListener('keydown', e => {
                if (e.key === 'Enter') { e.preventDefault(); document.getElementById(ids[i+1]).focus(); }
            });
        }
    };
    setupEnterFlow(['venta-fecha', 'venta-cantidad', 'venta-descripcion', 'venta-precio']);
    setupEnterFlow(['gasto-fecha', 'gasto-cantidad', 'gasto-descripcion', 'gasto-precio']);
    setupEnterFlow(['salida-fecha', 'salida-monto', 'salida-descripcion']);

    // Submit form Enter shortcuts
    ['venta-precio','gasto-precio','salida-descripcion'].forEach(id => {
        document.getElementById(id).addEventListener('keydown', e => {
            if (e.key === 'Enter') { 
                e.preventDefault(); 
                if (id === 'venta-precio') {
                    const payBtn = document.querySelector('.cp-pay-btn.active');
                    if (payBtn && payBtn.dataset.pay === 'mixto') {
                        document.getElementById('venta-monto-pix').focus();
                        return;
                    }
                }
                e.target.closest('form').requestSubmit(); 
                save();
            }
        });
    });

    // Mixto fields Enter flow
    setupEnterFlow(['venta-monto-pix', 'venta-monto-efectivo']);
    document.getElementById('venta-monto-efectivo').addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); e.target.closest('form').requestSubmit(); }
    });

    document.getElementById('btn-exportar-excel').addEventListener('click', exportExcel);

    // JSON Backup
    document.getElementById('btn-exportar-json').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `Contabilidad_Backup_${todayStr()}.json`;
        a.click();
        toast('¡Backup JSON exportado! 📦', 'success');
    });

    document.getElementById('btn-importar-json').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        showModal('🚨 ¿Importar este archivo? Esto REEMPLAZARÁ todos tus datos actuales.', () => {
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const imported = JSON.parse(ev.target.result);
                    if (!imported.ventas || !imported.gastos || !imported.salidas) throw new Error('Formato inválido');
                    data = imported;
                    if (!data.balanceEdits) data.balanceEdits = {};
                    save(); renderAll();
                    toast('¡Datos restaurados con éxito! 📂', 'success');
                } catch(err) {
                    toast('❌ Error: archivo JSON inválido', 'error');
                }
            };
            reader.readAsText(file);
        });
        e.target.value = '';
    });
    
    document.getElementById('btn-borrar-dia').addEventListener('click', () => {
        const fecha = globalSelectedDate || todayStr();
        if (!fecha) return;
        showModal(`🚨 ¿Estás seguro de borrar TODOS los registros del día ${fmtDate(fecha)}? Esta acción no se puede deshacer.`, () => {
            data.ventas = data.ventas.filter(x => x.fecha !== fecha);
            data.gastos = data.gastos.filter(x => x.fecha !== fecha);
            data.salidas = data.salidas.filter(x => x.fecha !== fecha);
            delete data.balanceEdits[fecha];
            save(); renderAll(); 
            toast('Día borrado por completo 🗑️', 'info');
        });
    });

    document.getElementById('btn-borrar-mes').addEventListener('click', () => {
        const ym = `${calState.year}-${String(calState.month+1).padStart(2,'0')}`;
        showModal(`🚨 ¿Estás MÚY seguro de borrar TODOS los registros del MES de ${MESES[calState.month]} ${calState.year}? Se eliminará todo el historial de este mes.`, () => {
            data.ventas = data.ventas.filter(x => !x.fecha.startsWith(ym));
            data.gastos = data.gastos.filter(x => !x.fecha.startsWith(ym));
            data.salidas = data.salidas.filter(x => !x.fecha.startsWith(ym));
            Object.keys(data.balanceEdits).forEach(k => {
                if (k.startsWith(ym)) delete data.balanceEdits[k];
            });
            save(); renderAll(); 
            toast('Mes borrado por completo 🗑️', 'info');
        });
    });
}

// ============ RENDERING PIPELINE ============
let renderRafId = null;
function renderAll(scope) {
    if (renderRafId) cancelAnimationFrame(renderRafId);
    
    renderRafId = requestAnimationFrame(() => {
        if (!scope || scope === 'calendars' || scope === 'all') {
            const activeTab = document.querySelector('.cp-tab.active')?.dataset.tab;
            if (!scope || activeTab === 'ventas') renderCalendar('ventas');
            if (!scope || activeTab === 'gastos') renderCalendar('gastos');
            if (!scope || activeTab === 'salidas') renderCalendar('salidas');
            if (!scope || activeTab === 'balance') renderCalendar('balance');
        }
        if (!scope || scope === 'tables' || scope === 'all') {
            const activeTab = document.querySelector('.cp-tab.active')?.dataset.tab;
            if (!scope || activeTab === 'ventas') renderTable('ventas');
            if (!scope || activeTab === 'gastos') renderTable('gastos');
            if (!scope || activeTab === 'salidas') renderTable('salidas');
        }
        if (!scope || scope === 'summaries' || scope === 'all') {
            renderVentasSummary(); renderBalancePanels();
        }
        if (!scope || scope === 'chart' || scope === 'all') {
            renderMonthlyChart();
        }
    });
}

function itemMatchesSearch(item) {
    if (!globalSearchTerm) return true;
    const text = (item.descripcion || item.nota || '').toLowerCase();
    return text.includes(globalSearchTerm);
}

function dayHasMatch(dateStr) {
    if (!globalSearchTerm) return false;
    const vMatch = data.ventas.some(v => v.fecha === dateStr && itemMatchesSearch(v));
    if (vMatch) return true;
    const gMatch = data.gastos.some(g => g.fecha === dateStr && itemMatchesSearch(g));
    if (gMatch) return true;
    const sMatch = data.salidas.some(s => s.fecha === dateStr && itemMatchesSearch(s));
    if (sMatch) return true;
    const bMatch = data.balanceEdits[dateStr] && itemMatchesSearch(data.balanceEdits[dateStr]);
    return !!bMatch;
}

// ============ CALENDAR RENDERING ============
function renderCalendar(type) {
    const container = document.getElementById('calendar-' + type);
    const st = calState;
    const year = st.year, month = st.month;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = todayStr();

    const dayAmounts = {};
    if (type === 'ventas') {
        data.ventas.forEach(v => { dayAmounts[v.fecha] = (dayAmounts[v.fecha]||0) + v.precio * v.cantidad; });
    } else if (type === 'gastos') {
        data.gastos.forEach(g => { dayAmounts[g.fecha] = (dayAmounts[g.fecha]||0) + g.precio * g.cantidad; });
    } else if (type === 'salidas') {
        data.salidas.forEach(s => { dayAmounts[s.fecha] = (dayAmounts[s.fecha]||0) + s.monto; });
    } else {
        // Balance view (Efectivo)
        data.ventas.forEach(v => {
            const ef = v.pago === 'efectivo' ? (v.precio * v.cantidad) : (v.pago === 'mixto' ? v.montoEfectivo : 0);
            dayAmounts[v.fecha] = (dayAmounts[v.fecha]||0) + ef;
        });
        data.gastos.forEach(g => { dayAmounts[g.fecha] = (dayAmounts[g.fecha]||0) - g.precio * g.cantidad; });
        data.salidas.forEach(s => { dayAmounts[s.fecha] = (dayAmounts[s.fecha]||0) - s.monto; });
        Object.keys(data.balanceEdits).forEach(k => {
            const e = data.balanceEdits[k];
            dayAmounts[k] = (dayAmounts[k]||0) + (e.base||0);
        });
    }

    let html = `<div class="cal-header">
        <button class="cal-nav" onclick="calNav(-1)">‹</button>
        <h3>${MESES[month]} ${year}</h3>
        <button class="cal-nav" onclick="calNav(1)">›</button>
    </div><div class="cal-grid">`;
    DIAS.forEach(d => { html += `<div class="cal-day-label">${d}</div>`; });
    for (let i = 0; i < firstDay; i++) html += `<div class="cal-day empty"></div>`;
    for (let d = 1; d <= daysInMonth; d++) {
        const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        const isToday = ds === today;
        const isSel = globalSelectedDate === ds;
        const isMatch = dayHasMatch(ds);
        const amt = dayAmounts[ds];
        let cls = 'cal-day'; 
        if (isToday) cls += ' today'; 
        if (isSel) cls += ' selected';
        if (isMatch) cls += ' match';
        
        let amtHtml = '';
        if (amt !== undefined && amt !== 0) {
            const neg = (type === 'gastos' || type === 'salidas' || (type === 'balance' && amt < 0));
            amtHtml = `<span class="cal-amount ${neg?'negative':''}">${fmt(Math.abs(amt))}</span>`;
        }
        html += `<div class="${cls}" onclick="selectDay('${ds}')">${d}${amtHtml}</div>`;
    }
    html += '</div>';
    if (globalSelectedDate) {
        html += `<div class="cal-filter-info">📅 ${fmtDate(globalSelectedDate)} <a onclick="clearFilter()" style="color:var(--cp-red); text-decoration:none; font-weight:800;">[X]</a></div>`;
    }
    container.innerHTML = html;
}

function calNav(dir) {
    calState.month += dir;
    if (calState.month > 11) { calState.month = 0; calState.year++; }
    if (calState.month < 0) { calState.month = 11; calState.year--; }
    // Destroy chart so it gets recreated with animation for new month
    if (window.monthlyChartInstance) {
        window.monthlyChartInstance.destroy();
        window.monthlyChartInstance = null;
    }
    renderAll();
}

function selectDay(ds) {
    globalSelectedDate = globalSelectedDate === ds ? null : ds;
    updateDateInputs();
    renderAll('calendars'); renderAll('tables'); renderAll('summaries');
}

function clearFilter() { 
    globalSelectedDate = null; 
    updateDateInputs(); 
    renderAll('calendars'); renderAll('tables'); renderAll('summaries');
}

// ============ TABLE RENDERING ============
function renderTable(type) {
    const tbody = document.getElementById('tbody-' + type);
    const filterBtn = document.getElementById('btn-limpiar-filtro-' + type);
    const sel = globalSelectedDate;

    if (type === 'gastos') {
        filterBtn.style.display = 'inline-flex';
        filterBtn.textContent = filterConsignacion ? '🏢 Mostrar Todo' : '🏦 Ver Consignaciones';
        filterBtn.onclick = () => { filterConsignacion = !filterConsignacion; renderAll('tables'); };
    } else {
        filterBtn.style.display = sel ? '' : 'none';
        filterBtn.onclick = clearFilter;
    }

    let items = data[type].filter(item => {
        const matchesDay = !sel || item.fecha === sel || globalSearchTerm !== '';
        const matchesSearch = itemMatchesSearch(item);
        const matchesTipo = type !== 'gastos' || !filterConsignacion || item.tipo === 'consignacion';
        return matchesDay && matchesSearch && matchesTipo;
    });

    tbody.innerHTML = items.map(item => {
        if (type === 'ventas') return renderVentaRow(item);
        if (type === 'gastos') return renderGastoRow(item);
        return renderSalidaRow(item);
    }).join('');
}

function renderVentaRow(v) {
    return `<tr class="new-item-row">
        <td data-label="Fecha">${fmtDate(v.fecha)}</td>
        <td data-label="Cant.">${v.cantidad}</td>
        <td data-label="Producto">${escapeHtml(v.descripcion)}</td>
        <td data-label="Precio" style="color:var(--cp-green); font-weight:800;">${fmt(v.precio * v.cantidad)}</td>
        <td data-label="Pago"><span class="badge-${v.pago}">${v.pago.toUpperCase()}</span></td>
        <td data-label="Acción" class="td-actions">
            <button class="cp-btn-edit-sm" onclick="editRecord('ventas','${v.id}')">✏️</button>
            <button class="cp-btn-danger-sm" onclick="deleteRecord('ventas','${v.id}')">🗑️</button>
        </td>
    </tr>`;
}

function renderGastoRow(g) {
    return `<tr class="new-item-row">
        <td data-label="Fecha">${fmtDate(g.fecha)}</td>
        <td data-label="Cant.">${g.cantidad}</td>
        <td data-label="Descripción">${escapeHtml(g.descripcion)}</td>
        <td data-label="Monto" style="color:var(--cp-red); font-weight:800;">${fmt(g.precio * g.cantidad)}</td>
        <td data-label="Tipo"><span class="badge-${g.tipo === 'consignacion' ? 'mixto' : 'efectivo'}">${g.tipo === 'consignacion' ? '🏦 CONSIG.' : '🏢 COMÚN'}</span></td>
        <td data-label="Acción" class="td-actions">
            <button class="cp-btn-edit-sm" onclick="editRecord('gastos','${g.id}')">✏️</button>
            <button class="cp-btn-danger-sm" onclick="deleteRecord('gastos','${g.id}')">🗑️</button>
        </td>
    </tr>`;
}

function renderSalidaRow(s) {
    return `<tr class="new-item-row">
        <td data-label="Fecha">${fmtDate(s.fecha)}</td>
        <td data-label="Monto" style="color:var(--cp-red); font-weight:800;">${fmt(s.monto)}</td>
        <td data-label="Nota">${escapeHtml(s.descripcion)||'—'}</td>
        <td data-label="Acción" class="td-actions">
            <button class="cp-btn-edit-sm" onclick="editRecord('salidas','${s.id}')">✏️</button>
            <button class="cp-btn-danger-sm" onclick="deleteRecord('salidas','${s.id}')">🗑️</button>
        </td>
    </tr>`;
}

// ============ SUMMARIES & CHARTS ============
function renderVentasSummary() {
    const sel = globalSelectedDate || todayStr();
    let vTot=0, vPix=0, vEf=0, gTot=0;
    
    data.ventas.filter(v=>v.fecha === sel).forEach(v => {
        const t = v.precio * v.cantidad;
        vTot += t;
        if(v.pago==='pix') vPix += t;
        else if(v.pago==='efectivo') vEf += t;
        else { vPix += (v.montoPix||0); vEf += (v.montoEfectivo||0); }
    });
    data.gastos.filter(g=>g.fecha === sel).forEach(g => gTot += g.precio*g.cantidad);

    document.getElementById('ventas-summary').innerHTML = `
        <div class="summary-box sum-green"><h4>🛒 Ventas Día</h4><div class="amount">${fmt(vTot)}</div></div>
        <div class="summary-box sum-red"><h4>💸 Gastos Día</h4><div class="amount">${fmt(gTot)}</div></div>
        <div class="summary-box sum-blue"><h4>📱 Pix Día</h4><div class="amount">${fmt(vPix)}</div></div>
        <div class="summary-box sum-purple"><h4>💵 Efectivo Día</h4><div class="amount">${fmt(vEf)}</div></div>
    `;
}

function renderBalancePanels() {
    const ym = `${calState.year}-${String(calState.month+1).padStart(2,'0')}`;
    const sel = globalSelectedDate || todayStr();

    const getDayValues = (date) => {
        let b=0, v=0, p=0, g=0, s=0;
        
        data.ventas.filter(x=>x.fecha===date).forEach(x=>{ v+=x.precio*x.cantidad; if(x.pago==='pix') p+=x.precio*x.cantidad; if(x.pago==='mixto') p+=x.montoPix; });
        data.gastos.filter(x=>x.fecha===date).forEach(x=>g+=x.precio*x.cantidad);
        data.salidas.filter(x=>x.fecha===date).forEach(x=>s+=x.monto);
        
        const ed = data.balanceEdits[date];
        if (ed) { b = ed.base || 0; }
        
        return { b, v, p, g, s, total: b+v-p-g-s };
    };

    const d = getDayValues(sel);
    document.getElementById('balance-diario-title').textContent = '📅 Caja del Día: ' + fmtDate(sel);
    document.getElementById('balance-diario-grid').innerHTML = `
        <div class="summary-box sum-purple">
            <h4>💰 Base</h4>
            <input type="number" class="cp-input" value="${d.b || ''}" placeholder="0.00" onchange="updateInlineBase(this.value)" style="width:100%; text-align:center; font-size:1.5rem; font-weight:800; background:rgba(255,255,255,0.2); color:white; border:none; padding:5px; border-radius:8px; margin-top:5px;">
        </div>
        <div class="summary-box sum-blue"><h4>🛒 Ventas</h4><div class="amount">${fmt(d.v)}</div></div>
        <div class="summary-box sum-red"><h4>📱 Pix (-)</h4><div class="amount">${fmt(d.p)}</div></div>
        <div class="summary-box sum-red"><h4>💸 Gastos (-)</h4><div class="amount">${fmt(d.g)}</div></div>
        <div class="summary-box sum-green"><h4>🏧 Ahorros (-)</h4><div class="amount">${fmt(d.s)}</div></div>
        <div class="summary-box ${d.total>=0?'sum-green':'sum-red'}"><h4>📊 CAJA FINAL</h4><div class="amount">${fmt(d.total)}</div></div>
    `;

    // Monthly
    let mv=0, mp=0, mg=0, ms=0;
    let baseInicial = null;
    const daysInMonth = new Date(calState.year, calState.month + 1, 0).getDate();
    for(let i=1; i<=daysInMonth; i++) {
        const date = `${ym}-${String(i).padStart(2,'0')}`;
        const dv = getDayValues(date);
        
        if (baseInicial === null && (dv.b !== 0 || dv.v !== 0 || dv.g !== 0 || dv.s !== 0 || data.balanceEdits[date])) {
            baseInicial = dv.b;
        }
        
        mv += dv.v; mp += dv.p; mg += dv.g; ms += dv.s;
    }
    if (baseInicial === null) baseInicial = 0;

    const mEf = mv - mp;
    const mTotal = baseInicial + mEf - mg - ms;
    document.getElementById('balance-mensual-grid').innerHTML = `
        <div class="summary-box sum-blue"><h4>🛒 Ventas Mes</h4><div class="amount">${fmt(mv)}</div></div>
        <div class="summary-box sum-blue"><h4>💵 Efectivo</h4><div class="amount">${fmt(mEf)}</div></div>
        <div class="summary-box sum-red"><h4>📱 Pix (-)</h4><div class="amount">${fmt(mp)}</div></div>
        <div class="summary-box sum-red"><h4>💸 Gastos (-)</h4><div class="amount">${fmt(mg)}</div></div>
        <div class="summary-box sum-purple"><h4>🏧 Ahorros (-)</h4><div class="amount">${fmt(ms)}</div></div>
        <div class="summary-box ${mTotal>=0?'sum-green':'sum-red'}"><h4>📊 BALANCE</h4><div class="amount">${fmt(mTotal)}</div></div>
    `;
}

function renderMonthlyChart() {
    const canvas = document.getElementById('monthly-chart-canvas');
    if (!canvas) return;
    
    const daysInMonth = new Date(calState.year, calState.month + 1, 0).getDate();
    const ym = `${calState.year}-${String(calState.month+1).padStart(2,'0')}`;
    
    let mEf=0, mp=0, mg=0, ms=0;

    for(let i=1; i<=daysInMonth; i++) {
        const date = `${ym}-${String(i).padStart(2,'0')}`;
        
        let v=0, p=0, g=0, s=0;
        data.ventas.filter(x=>x.fecha===date).forEach(x=>{ v+=x.precio*x.cantidad; if(x.pago==='pix') p+=x.precio*x.cantidad; if(x.pago==='mixto') p+=x.montoPix; });
        data.gastos.filter(x=>x.fecha===date).forEach(x=> g+=x.precio*x.cantidad);
        data.salidas.filter(x=>x.fecha===date).forEach(x=> s+=x.monto);
        
        mEf += (v - p);
        mp += p;
        mg += g;
        ms += s;
    }
    // Prevenir gráfico roto si no hay datos
    let dataValues = [mEf, mp, mg, ms];
    if (mEf === 0 && mp === 0 && mg === 0 && ms === 0) {
        dataValues = [0.01, 0, 0, 0];
    }

    // Update existing chart instead of destroy/recreate
    if (window.monthlyChartInstance) {
        window.monthlyChartInstance.data.datasets[0].data = dataValues;
        window.monthlyChartInstance.update();
        return;
    }

    const ctx = canvas.getContext('2d');
    window.monthlyChartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: ['Ventas Efectivo', 'Pix', 'Gastos', 'Ahorros'],
            datasets: [{
                data: dataValues,
                backgroundColor: ['#4da4e8', '#e8922e', '#d94040', '#a86df0'],
                hoverBackgroundColor: ['#60b6f9', '#f5d64e', '#ff6b6b', '#c28fff'],
                hoverOffset: 30,
                borderWidth: 6,
                borderColor: '#ffffff',
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: 30
            },
            animation: {
                animateScale: true,
                animateRotate: true,
                duration: 1200,
                easing: 'easeOutBounce'
            },
            plugins: {
                legend: {
                    position: 'right',
                    labels: { 
                        font: { family: "'Nunito', sans-serif", weight: '800', size: 15 }, 
                        color: '#1a2a3a',
                        padding: 20,
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    titleColor: '#1a2a3a',
                    titleFont: { family: "'Fredoka One', cursive", size: 14 },
                    bodyColor: '#1a2a3a',
                    bodyFont: { family: "'Fredoka One', cursive", size: 18 },
                    borderColor: '#4da4e8',
                    borderWidth: 4,
                    padding: 15,
                    cornerRadius: 15,
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            let val = context.parsed;
                            if (val === 0.01) return ' Sin datos aún';
                            return ' $' + val.toLocaleString('en-US', {minimumFractionDigits: 2});
                        }
                    }
                }
            },
            onClick: (e, elements, chart) => {
                if (elements.length > 0) {
                    const randomRotation = (chart.options.rotation || 0) + 90 + Math.floor(Math.random() * 180);
                    chart.options.rotation = randomRotation;
                    chart.update();
                    
                    const index = elements[0].index;
                    const label = chart.data.labels[index];
                    const emojis = ['💵', '📱', '💸', '🏦'];
                    toast(`¡${label}! ${emojis[index]}`, 'info');
                    wiggleMascot();
                }
            }
        }
    });
}

// ============ UTILS ============
window.updateInlineBase = function(val) {
    const fecha = globalSelectedDate || todayStr();
    if (!data.balanceEdits) data.balanceEdits = {};
    if (!data.balanceEdits[fecha]) data.balanceEdits[fecha] = {};
    data.balanceEdits[fecha].base = parseFloat(val) || 0;
    save(); 
    renderAll('calendars'); renderAll('summaries');
    toast('¡Base actualizada! 💰', 'success');
};

function deleteRecord(type, id) {
    showModal('¿Quieres eliminar este registro? 🗑️', () => {
        data[type] = data[type].filter(x => x.id !== id);
        save(); renderAll(); toast('Eliminado con éxito', 'info');
    });
}

function editRecord(type, id) {
    const item = data[type].find(x => x.id === id);
    if (!item) return;
    
    editingId = { type, id };
    
    if (type === 'ventas') {
        document.getElementById('venta-fecha').value = item.fecha;
        document.getElementById('venta-cantidad').value = item.cantidad;
        document.getElementById('venta-descripcion').value = item.descripcion;
        document.getElementById('venta-precio').value = item.precio;
        document.querySelectorAll('.cp-pay-btn').forEach(b => b.classList.toggle('active', b.dataset.pay === item.pago));
        document.getElementById('mixto-fields').style.display = item.pago === 'mixto' ? 'flex' : 'none';
        if(item.pago==='mixto') { document.getElementById('venta-monto-pix').value=item.montoPix; document.getElementById('venta-monto-efectivo').value=item.montoEfectivo; }
        document.querySelector('[data-tab="ventas"]').click();
    } else if (type === 'gastos') {
        document.getElementById('gasto-fecha').value = item.fecha;
        document.getElementById('gasto-cantidad').value = item.cantidad;
        document.getElementById('gasto-descripcion').value = item.descripcion;
        document.getElementById('gasto-precio').value = item.precio;
        document.querySelectorAll('.cp-pay-btn-gasto').forEach(b => b.classList.toggle('active', b.dataset.tipo === (item.tipo || 'comun')));
        document.querySelector('[data-tab="gastos"]').click();
    } else {
        document.getElementById('salida-fecha').value = item.fecha;
        document.getElementById('salida-monto').value = item.monto;
        document.getElementById('salida-descripcion').value = item.descripcion;
        document.querySelector('[data-tab="salidas"]').click();
    }
    
    toast('✏️ Editando... realiza los cambios y guarda', 'info');
}

function exportExcel() {
    const st = calState;
    const ym = `${st.year}-${String(st.month+1).padStart(2,'0')}`;
    const days = new Date(st.year, st.month+1, 0).getDate();
    
    const rows = [];
    rows.push(['Fecha', 'Base', 'Ventas', 'Pix', 'Gastos', 'Ahorros', 'Caja Final', 'Nota']);
    
    for (let d = 1; d <= days; d++) {
        const ds = `${ym}-${String(d).padStart(2,'0')}`;
        let b=0, v=0, p=0, g=0, s=0, n='';
        
        data.ventas.filter(x=>x.fecha===ds).forEach(x=> { v+=x.precio*x.cantidad; if(x.pago==='pix') p+=x.precio*x.cantidad; if(x.pago==='mixto') p+=x.montoPix; });
        data.gastos.filter(x=>x.fecha===ds).forEach(x=> g+=x.precio*x.cantidad);
        data.salidas.filter(x=>x.fecha===ds).forEach(x=> s+=x.monto);
        
        const ed = data.balanceEdits[ds];
        if (ed) { b=ed.base||0; n=ed.nota||''; }
        
        const final = b+v-p-g-s;
        
        rows.push([fmtDate(ds), b, v, p, g, s, final, n]);
    }
    
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "Balance");
    
    XLSX.writeFile(wb, `Balance_Contabilidad_${MESES[st.month]}_${st.year}.xlsx`);
    toast('¡Excel Exportado con éxito! 📥', 'success');
}

// ============ FEEDBACK SYSTEM ============
function toast(msg, type) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = `toast ${type||'info'} show`;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.className = 'toast hidden'; }, 3000);
}

function showModal(msg, onConfirm) {
    const overlay = document.getElementById('modal-overlay');
    document.getElementById('modal-message').textContent = msg;
    overlay.classList.remove('hidden');
    document.getElementById('modal-confirm').onclick = () => { overlay.classList.add('hidden'); onConfirm(); };
    document.getElementById('modal-cancel').onclick = () => { overlay.classList.add('hidden'); };
}

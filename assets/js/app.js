'use strict';

/* =====================================================
   ALMACENAMIENTO LOCAL
   ===================================================== */
const CLAVE_STORAGE = 'calculadora_financiera_v1';

function cargarDesdeStorage() {
  const datos = localStorage.getItem(CLAVE_STORAGE);
  return datos ? JSON.parse(datos) : [];
}

function guardarEnStorage() {
  localStorage.setItem(CLAVE_STORAGE, JSON.stringify(transacciones));
}

/* =====================================================
   ESTADO
   ===================================================== */
let transacciones = cargarDesdeStorage();

/* =====================================================
   REFERENCIAS DOM
   ===================================================== */
const formulario       = document.getElementById('form-transaccion');
const campoTipo        = document.getElementById('tipo');
const campoDescripcion = document.getElementById('descripcion');
const campoImporte     = document.getElementById('importe');
const errorTipo        = document.getElementById('error-tipo');
const errorDescripcion = document.getElementById('error-descripcion');
const errorImporte     = document.getElementById('error-importe');
const listaEl          = document.getElementById('lista-transacciones'); // <tbody>
const tablaWrapper     = document.getElementById('tabla-wrapper');
const mensajeVacioEl   = document.getElementById('mensaje-vacio');
const totalIngresosEl  = document.getElementById('total-ingresos');
const totalGastosEl    = document.getElementById('total-gastos');
const balanceEl        = document.getElementById('balance');
const ahorroMensualEl  = document.getElementById('ahorro-mensual');
const ahorroNotaEl     = document.getElementById('ahorro-nota');
const btnReset         = document.getElementById('btn-reset');
const modalOverlay     = document.getElementById('modal-overlay');
const btnCancelar      = document.getElementById('btn-cancelar-reset');
const btnConfirmar     = document.getElementById('btn-confirmar-reset');

/* =====================================================
   INICIALIZACIÓN
   ===================================================== */
renderizarTabla();
actualizarResumen();

/* =====================================================
   EVENTOS
   ===================================================== */
formulario.addEventListener('submit', manejarEnvioFormulario);
btnReset.addEventListener('click', abrirModal);
btnCancelar.addEventListener('click', cerrarModal);
btnConfirmar.addEventListener('click', ejecutarReset);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) {
    cerrarModal();
  }
});

/* =====================================================
   FORMULARIO
   ===================================================== */
function manejarEnvioFormulario(e) {
  e.preventDefault();

  if (!validarFormulario()) {
    return;
  }

  const ahora = new Date();
  const transaccion = {
    id:          ahora.getTime(),
    tipo:        campoTipo.value,
    descripcion: campoDescripcion.value.trim(),
    importe:     parseFloat(parseFloat(campoImporte.value).toFixed(2)),
    fecha:       ahora.toLocaleDateString('es-ES'),
    fechaISO:    ahora.toISOString()
  };

  transacciones.push(transaccion);
  guardarEnStorage();
  renderizarTabla();
  actualizarResumen();
  formulario.reset();
  limpiarErrores();
}

function validarFormulario() {
  limpiarErrores();
  let valido = true;

  if (!campoTipo.value) {
    marcarError(campoTipo, errorTipo, 'Selecciona un tipo de transacción.');
    valido = false;
  }

  const desc = campoDescripcion.value.trim();
  if (!desc) {
    marcarError(campoDescripcion, errorDescripcion, 'La descripción es obligatoria.');
    valido = false;
  } else if (desc.length < 2) {
    marcarError(campoDescripcion, errorDescripcion, 'La descripción debe tener al menos 2 caracteres.');
    valido = false;
  }

  const importe = parseFloat(campoImporte.value);
  if (!campoImporte.value || isNaN(importe) || importe <= 0) {
    marcarError(campoImporte, errorImporte, 'Introduce un importe válido mayor que 0.');
    valido = false;
  }

  return valido;
}

function marcarError(campoEl, errorEl, mensaje) {
  campoEl.classList.add('formulario__campo--error');
  errorEl.textContent = mensaje;
}

function limpiarErrores() {
  [campoTipo, campoDescripcion, campoImporte].forEach((el) => {
    el.classList.remove('formulario__campo--error');
  });
  [errorTipo, errorDescripcion, errorImporte].forEach((el) => {
    el.textContent = '';
  });
}

/* =====================================================
   GESTIÓN DE TRANSACCIONES
   ===================================================== */
function eliminarTransaccion(id) {
  transacciones = transacciones.filter((t) => t.id !== id);
  guardarEnStorage();
  renderizarTabla();
  actualizarResumen();
}

function ejecutarReset() {
  transacciones = [];
  guardarEnStorage();
  renderizarTabla();
  actualizarResumen();
  cerrarModal();
}

/* =====================================================
   MODAL
   ===================================================== */
function abrirModal() {
  modalOverlay.hidden = false;
  btnConfirmar.focus();
}

function cerrarModal() {
  modalOverlay.hidden = true;
  btnReset.focus();
}

/* =====================================================
   RENDERIZADO DE TABLA
   ===================================================== */
function renderizarTabla() {
  while (listaEl.firstChild) {
    listaEl.removeChild(listaEl.firstChild);
  }

  if (transacciones.length === 0) {
    tablaWrapper.hidden = true;
    mensajeVacioEl.hidden = false;
    return;
  }

  tablaWrapper.hidden = false;
  mensajeVacioEl.hidden = true;

  const ordenadas = transacciones.slice().reverse();
  ordenadas.forEach((t) => {
    listaEl.appendChild(crearFilaTabla(t));
  });
}

function crearFilaTabla(t) {
  const tr = document.createElement('tr');
  tr.classList.add('tabla__fila');

  // Columna: Tipo
  const tdTipo = document.createElement('td');
  tdTipo.classList.add('tabla__td');
  const badge = document.createElement('span');
  badge.classList.add('tabla__badge', 'tabla__badge--' + t.tipo);
  badge.textContent = t.tipo === 'ingreso' ? 'Ingreso' : 'Gasto';
  tdTipo.appendChild(badge);
  tr.appendChild(tdTipo);

  // Columna: Descripción
  const tdDesc = document.createElement('td');
  tdDesc.classList.add('tabla__td', 'tabla__td--descripcion');
  tdDesc.textContent = t.descripcion;
  tdDesc.title = t.descripcion;
  tr.appendChild(tdDesc);

  // Columna: Fecha
  const tdFecha = document.createElement('td');
  tdFecha.classList.add('tabla__td', 'tabla__td--fecha');
  tdFecha.textContent = t.fecha;
  tr.appendChild(tdFecha);

  // Columna: Importe
  const tdImporte = document.createElement('td');
  tdImporte.classList.add('tabla__td', 'tabla__td--importe', 'tabla__td--importe-' + t.tipo);
  const signo = t.tipo === 'ingreso' ? '+' : '-';
  tdImporte.textContent = signo + formatearMoneda(t.importe);
  tr.appendChild(tdImporte);

  // Columna: Acción
  const tdAccion = document.createElement('td');
  tdAccion.classList.add('tabla__td', 'tabla__td--accion');
  const btnEliminar = document.createElement('button');
  btnEliminar.classList.add('tabla__btn-eliminar');
  btnEliminar.type = 'button';
  btnEliminar.setAttribute('aria-label', 'Eliminar: ' + t.descripcion);
  btnEliminar.textContent = '×';
  btnEliminar.addEventListener('click', () => {
    eliminarTransaccion(t.id);
  });
  tdAccion.appendChild(btnEliminar);
  tr.appendChild(tdAccion);

  return tr;
}

/* =====================================================
   CÁLCULOS Y RESUMEN
   ===================================================== */
function actualizarResumen() {
  const totalIngresos = sumarPorTipo('ingreso');
  const totalGastos   = sumarPorTipo('gasto');
  const balance       = totalIngresos - totalGastos;
  const ahorro        = calcularAhorroMensual();

  totalIngresosEl.textContent = formatearMoneda(totalIngresos);
  totalGastosEl.textContent   = formatearMoneda(totalGastos);

  mostrarImporteConSigno(balanceEl, balance);
  mostrarImporteConSigno(ahorroMensualEl, ahorro);

  const nombreMes = new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  ahorroNotaEl.textContent = nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1);
}

function mostrarImporteConSigno(el, valor) {
  el.className = 'resumen__importe';

  if (valor > 0) {
    el.textContent = '+' + formatearMoneda(valor);
    el.classList.add('resumen__importe--positivo');
  } else if (valor < 0) {
    el.textContent = '-' + formatearMoneda(Math.abs(valor));
    el.classList.add('resumen__importe--negativo');
  } else {
    el.textContent = formatearMoneda(0);
  }
}

function sumarPorTipo(tipo) {
  return transacciones
    .filter((t) => t.tipo === tipo)
    .reduce((acum, t) => acum + t.importe, 0);
}

function calcularAhorroMensual() {
  const ahora = new Date();
  const mes   = ahora.getMonth();
  const anio  = ahora.getFullYear();

  const delMes = transacciones.filter((t) => {
    const fecha = new Date(t.fechaISO);
    return fecha.getMonth() === mes && fecha.getFullYear() === anio;
  });

  const ingresos = delMes
    .filter((t) => t.tipo === 'ingreso')
    .reduce((acum, t) => acum + t.importe, 0);

  const gastos = delMes
    .filter((t) => t.tipo === 'gasto')
    .reduce((acum, t) => acum + t.importe, 0);

  return ingresos - gastos;
}

/* =====================================================
   UTILIDADES
   ===================================================== */
function formatearMoneda(cantidad) {
  return cantidad.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + ' €';
}

/* ============================================================
   COTIZADOR VIDA GRUPO SEGUROS SURA
   app.js - Lógica de aplicación (14 secciones)
   ============================================================ */

/* ============================================================
   SECCIÓN 1: CONFIGURACIÓN Y CATÁLOGOS
   ============================================================ */

const CONFIG = {
    VERSION: '1.0.0',
    VERSIONES: [1, 3, 5, 10, 20],
    OCUPACIONES: ['Ejecutivo', 'Administrativo', 'Operario', 'Independiente', 'Docente', 'Médico'],
    GENERO: ['Masculino', 'Femenino'],
    TIPO_DOCUMENTO: ['Cédula', 'Pasaporte', 'Cédula Extranjería', 'NIT'],
    TIPO_ASEGURADO: ['Afiliado principal', 'Conyugue', 'Hijos', 'Hijastros', 'Hermanos', 'Sobrinos', 'Nietos', 'Padres', 'Padrastos'],
    EDAD_MAXIMA_ASEGURADO: 70,
    GRUPOS_ASIGNACION: ['Grupo 1', 'Grupo 2', 'Grupo 3', 'Grupo 4', 'Grupo 5'],
    COBERTURAS_EXCLUIDAS_POR_PARENTESCO: {
        // Cónyuge y descendientes no pueden contratar estos amparos.
        Conyugue: ['IPP', 'WE6', 'WE9'],
        Hijos: ['IPP', 'WE6', 'WE9'],
        Hijastros: ['IPP', 'WE6', 'WE9'],
        Hermanos: ['IPP', 'WE6', 'WE9'],
        Sobrinos: ['IPP', 'WE6', 'WE9'],
        Nietos: ['IPP', 'WE6', 'WE9']
    },
    COBERTURAS_HABILITADAS_POR_PARENTESCO: {
        // Los códigos deben corresponder a los amparos operativos del catálogo.
        Padres: ['WET', 'WEZ', 'WEN'],
        Padrastos: ['WET', 'WEZ', 'WEN']
    },
    CANAL_COMERCIAL: ['SUCURSALES', 'PROMOTORAS', 'CORREDORES'],
    FACTORES_FRACCIONAMIENTO: {
        Mensual: { factor: 0.091, periodos: 12 },
        Trimestral: { factor: 0.267, periodos: 4 },
        Semestral: { factor: 0.522, periodos: 2 },
        Anual: { factor: 1, periodos: 1 }
    },
    FACTORES_EDAD: {
        '18-25': 0.95,
        '26-35': 1.0,
        '36-45': 1.1,
        '46-55': 1.25,
        '56-65': 1.5,
        '65+': 1.8
    },
    FACTORES_OCUPACION: {
        'Ejecutivo': 0.9,
        'Administrativo': 1.0,
        'Operario': 1.2,
        'Independiente': 1.15,
        'Docente': 0.95,
        'Médico': 0.95
    },
    REGLAS_COMPLEJIDAD: {
        maxSubgrupos: 8,
        maxPlanesPorSubgrupo: 6,
        maxPlanes: 20,
        minAsegurados: 4,
        tolerancia: 0.1 // 10%
    }
};

const TASA_BASE_SISTEMA = 0.1;
const VALOR_ASEGURADO_MAXIMO_VOLUNTARIA = 300_000_000;
const COBERTURA_RENTA_INCAPACIDAD = 'WFA';
const COBERTURA_RENTA_HOSPITALIZACION = 'WE7';
const COBERTURA_RENTA_HOSPITALIZACION_UCI = 'WE8';
const COBERTURAS_ENFERMEDADES_GRAVES = ['WEU', 'WEV'];
const FACTORES_ENFERMEDADES_GRAVES = [0.40, 0.50, 0.60];
const FACTOR_ENFERMEDADES_GRAVES_POR_DEFECTO = 0.60;
// Constante Z6 de credibilidad. Se centraliza aquí porque el negocio puede
// modificar estos valores (especialmente el de Rentas).
const Z6_CREDIBILIDAD = { GENERAL: 1900, RENTAS: 950 };
const FACTOR_REFERENCIA_CANCER_IN_SITU = 0.50;
// La tasa fuente se expresa por mil; se convierte a tasa decimal antes de calcular el recargo.
const TASA_CANCER_IN_SITU = 0.678 / 1000;
const RECARGO_CANCER_IN_SITU = 0.10;
const DEDUCIBLES_RENTA_INCAPACIDAD = ['7-30', '3-30', '15-60', '14-90'];
const DEDUCIBLE_RENTA_INCAPACIDAD_POR_DEFECTO = '7-30';
const API_TASAS_COBERTURAS = 'https://2fa36fac371d4dcf8ae6279f09e7bc.87.environment.api.powerplatform.com:443/powerautomate/automations/direct/workflows/3bdc2f33585c485f9d394c1d73122c37/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=cOMyHLPKcYp9-mpp7gV4VLy7b2TwQAwjN6t-rfVZ73M';
const API_ACTIVIDADES_ECONOMICAS = 'https://2fa36fac371d4dcf8ae6279f09e7bc.87.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/28/workflows/a8b0296c9f99415d97cdcf35b7c687a6/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=yrpT0ViTVfP0CyV-rvuzActJpjpMjKBnXmyY4CG7-ZI';
const API_ASESORES = 'https://2fa36fac371d4dcf8ae6279f09e7bc.87.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/11/workflows/10e4ac573ce149bd97fc24395250e74d/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=e2rhuYqdrphOVntoVnBjtrNqFTXYrIhAhEaNyfk_onc';
const API_GUARDAR_COTIZACION = 'https://2fa36fac371d4dcf8ae6279f09e7bc.87.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/19/workflows/dccbecc12dae4476a7c4effd82315fb1/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=jnWYN4UWkOdiy9_cj74__FewMOiqG_zNcW2bJ7VAE58';
const API_COTIZACIONES_USUARIO = 'https://2fa36fac371d4dcf8ae6279f09e7bc.87.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/16/workflows/d054d6fb5aed442da6ddaa2b4466e90e/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=Qbg8iqGzE7SnJDx6ji_GeoiV5k4H5OLhnYIUnobjhjM';
const API_CONSULTAR_COTIZACION = 'https://2fa36fac371d4dcf8ae6279f09e7bc.87.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/27/workflows/3df3c9e9184b4cb5b61ef82292f6d832/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=Vyt2WxJswUmi_gqd3X86SU0W0dMjzqhb9Ny4uv55yaM';
const coberturaVidaPredeterminada = {
    codigo: 'WET',
    codigoAmparo: 63717,
    nombre: 'VIDA',
    tasaBase: TASA_BASE_SISTEMA,
    obligatoria: true
};
let coberturasDisponibles = [coberturaVidaPredeterminada];
let catalogoCoberturasCompleto = [...coberturasDisponibles];
let actividadesEconomicas = [];
let ultimoCodigoAsesorConsultado = '';
let consultaAsesorEnCurso = 0;
const CAMPOS_ACTIVIDAD_POR_COBERTURA = { WET: 'field_3', WEZ: 'field_4', WE1: 'field_5', WEY: 'field_6' };

// La API entrega el nombre funcional en Amparo_Resumido_Definitivo.
// Los valores anteriores se mantienen como alias para cotizaciones ya guardadas.
const NOMBRES_AMPARO_RESUMIDO = {
    'INVALIDEZ POR ENFERMEDAD': 'Invalidez, Pérdida O Inutilización Por Enfermedad',
    'EG INDEPENDIENTE': 'Enfermedades graves Independientes',
    'EG': 'Enfermedades graves',
    'EG ANTICIPO': 'Enfermedades graves',
    'INVALIDEZ POR ACCIDENTE': 'Invalidez Por Accidente',
    'ITP': 'Invalidez o pérdida por un accidente o enfermedad',
    'BONO PARA ADECUACIONES DEL HOGAR': 'Bono para adecuaciones del hogar',
    'AUXILIO DE REPATRIACION': 'Auxilio de repatriación',
    'AUXILIO DE REPATRIACIÓN': 'Auxilio de repatriación',
    'MUERTE ACCIDENTAL': 'Muerte Accidental',
    'PÉRDIDA PARCIAL DE LA CAPACIDAD LABORAL': 'Pérdida Parcial De La Capacidad Laboral',
    'VIDA': 'Vida',
    'AUXILIO FUNERARIO': 'Bono funerario',
    'BONO PARA EDUCACIÓN': 'Bono para educación',
    'BONO CANASTA': 'Bono Canasta',
    'GASTOS DE CURACIÓN': 'Gastos de curación',
    'AUXILIO POR MATERNIDAD/PATERNIDAD': 'Auxilio Por Maternidad O Paternidad',
    'RENTA POR HOSPITALIZACIÓN BÁSICO': 'Renta por hospitalización',
    'RENTA POR HOSPITALIZACIÓN UCI': 'Renta por hospitalización en UCI',
    'RENTA POR INCAPACIDAD POR ACCIDENTE': 'Renta Por Incapacidad Por Accidente',
    'RENTA POR INCAPACIDAD': 'Renta por incapacidad por accidente y enfermedad'
};

// Esta lista define las coberturas que se ofrecen para crear planes. No depende
// de que la API responda una fila para cada una; la API solo complementa tasas.
const AMPAROS_RESUMIDOS_DEFINITIVOS = [
    { nombre: 'Enfermedades graves Independientes', codigo: 'WEV' },
    { nombre: 'Enfermedades graves', codigo: 'WEU' },
    { nombre: 'Invalidez o pérdida por un accidente o enfermedad', codigo: 'WEZ' },
    { nombre: 'Invalidez Por Accidente', codigo: 'WEY' },
    { nombre: 'Bono para adecuaciones del hogar', codigo: 'WES' },
    { nombre: 'Muerte Accidental', codigo: 'WE1' },
    { nombre: 'Pérdida Parcial De La Capacidad Laboral', codigo: 'WE6' },
    { nombre: 'Vida', codigo: 'WET' },
    { nombre: 'Bono para educación', codigo: 'WER' },
    { nombre: 'Bono funerario', codigo: 'WEN' },
    { nombre: 'Bono Canasta', codigo: 'WEQ' },
    { nombre: 'Gastos de curación', codigo: 'WEW' },
    { nombre: 'Auxilio Por Maternidad O Paternidad', codigo: 'WEO' },
    { nombre: 'Renta por hospitalización', codigo: 'WE7' },
    { nombre: 'Renta por hospitalización en UCI', codigo: 'WE8' },
    { nombre: 'Renta Por Incapacidad Por Accidente', codigo: 'WE9' },
    { nombre: 'Renta por incapacidad por accidente y enfermedad', codigo: 'WFA' },
    { nombre: 'Auxilio de repatriación', codigo: 'WEP' },
    { nombre: 'Invalidez, Pérdida O Inutilización Por Enfermedad', codigo: 'WE0' }
];

// Agrupaciones para ingresar la siniestralidad por cobertura y para calcular la
// credibilidad. `codigos` identifica las coberturas del grupo, `z6` la constante
// de credibilidad y `soloDetallado` indica que el grupo solo recibe credibilidad
// cuando la siniestralidad se conoce desglosada por grupo (escenario 1).
const AGRUPACIONES_SINIESTROS = [
    { codigo: 'VIDA', nombre: 'VIDA', codigos: ['WET'], z6: Z6_CREDIBILIDAD.GENERAL, soloDetallado: false, coberturas: ['VIDA'] },
    { codigo: 'ITP', nombre: 'ITP', codigos: ['WEZ', 'WEY', 'WE0'], z6: Z6_CREDIBILIDAD.GENERAL, soloDetallado: false, coberturas: ['Invalidez o pérdida por un accidente o enfermedad', 'Invalidez Por Accidente', 'Invalidez, Pérdida O Inutilización Por Enfermedad'] },
    { codigo: 'ENFERMEDADES_GRAVES', nombre: 'ENFERMEDADES GRAVES', codigos: ['WEU', 'WEV'], z6: Z6_CREDIBILIDAD.GENERAL, soloDetallado: false, coberturas: ['Enfermedades graves Independientes', 'Enfermedades graves'] },
    { codigo: 'RENTAS_HOSPITALIZACION', nombre: 'RENTAS POR HOSPITALIZACIÓN', codigos: ['WE7', 'WE8'], z6: Z6_CREDIBILIDAD.RENTAS, soloDetallado: true, coberturas: ['Renta por hospitalización', 'Renta por hospitalización en UCI'] },
    { codigo: 'RENTAS_INCAPACIDAD', nombre: 'RENTAS POR INCAPACIDAD', codigos: ['WE9', 'WFA'], z6: Z6_CREDIBILIDAD.RENTAS, soloDetallado: true, coberturas: ['Renta Por Incapacidad Por Accidente', 'Renta por incapacidad por accidente y enfermedad'] }
];

const GRUPOS_COBERTURAS_EXCLUYENTES = [
    ['WE9', 'WFA'],
    ['WEZ', 'WEY', 'WE0'],
    ['WEV', 'WEU']
];

const PLANES_SUGERIDOS = [
    { nombre: 'Plan 1', coberturas: ['Vida', 'Invalidez o pérdida por un accidente o enfermedad', 'Bono funerario'] },
    { nombre: 'Plan 2', coberturas: ['Vida', 'Invalidez o pérdida por un accidente o enfermedad', 'Enfermedades graves Independientes', 'Muerte Accidental', 'Bono funerario'] },
    { nombre: 'Plan 3', coberturas: ['Vida', 'Invalidez o pérdida por un accidente o enfermedad', 'Enfermedades graves Independientes', 'Muerte Accidental', 'Bono funerario', 'Pérdida Parcial De La Capacidad Laboral', 'Bono Canasta', 'Gastos de curación', 'Renta por incapacidad por accidente y enfermedad'] },
    { nombre: 'Plan 4', coberturas: ['Vida', 'Invalidez o pérdida por un accidente o enfermedad', 'Enfermedades graves Independientes', 'Muerte Accidental', 'Bono funerario', 'Pérdida Parcial De La Capacidad Laboral', 'Bono Canasta', 'Gastos de curación', 'Renta por hospitalización'] },
    { nombre: 'Plan 5', coberturas: ['Vida', 'Invalidez o pérdida por un accidente o enfermedad', 'Enfermedades graves Independientes', 'Muerte Accidental', 'Bono funerario', 'Pérdida Parcial De La Capacidad Laboral', 'Bono Canasta', 'Gastos de curación', 'Renta por hospitalización', 'Renta por incapacidad por accidente y enfermedad'] }
];
let planEditandoId = null;
let campoRangoConError = null;
let planPendienteDeducible = null;

function crearCatalogoInicial() {
    const vida = coberturasDisponibles.find(cobertura => cobertura.codigo === 'WET');
    return vida ? [{ ...vida, tasaBase: TASA_BASE_SISTEMA, obligatoria: true }] : [];
}

function sincronizarVidaObligatoria() {
    const vida = coberturasDisponibles.find(cobertura => cobertura.codigo === 'WET');
    if (!vida) return;

    estado.coberturasCatalogo = estado.coberturasCatalogo
        .filter(cobertura => cobertura.codigo !== 'VID')
        .map(cobertura => ({ ...cobertura, obligatoria: cobertura.codigo === 'WET' || cobertura.obligatoria }));

    if (!estado.coberturasCatalogo.some(cobertura => cobertura.codigo === 'WET')) {
        estado.coberturasCatalogo.unshift({ ...vida, tasaBase: TASA_BASE_SISTEMA, obligatoria: true });
    }

    estado.asegurados.forEach(asegurado => {
        const vidaAnterior = asegurado.coberturas?.find(cobertura => cobertura.codigo === 'VID');
        asegurado.coberturas = (asegurado.coberturas || []).filter(cobertura => cobertura.codigo !== 'VID');
        if (!asegurado.coberturas.some(cobertura => cobertura.codigo === 'WET')) {
            asegurado.coberturas.push({
                codigo: vida.codigo,
                codigoAmparo: vida.codigoAmparo,
                nombre: vida.nombre,
                activa: true,
                valorAsegurado: vidaAnterior?.valorAsegurado || 0,
                tasa: TASA_BASE_SISTEMA,
                prima: 0
            });
        }
    });
}

function sincronizarNombresVisiblesCoberturas() {
    const nombrePorCodigo = new Map(coberturasDisponibles.map(cobertura => [cobertura.codigo, cobertura.nombre]));
    estado.coberturasCatalogo.forEach(cobertura => {
            const amparoResumidoOriginal = nombrePorCodigo.get(cobertura.codigo) || cobertura.nombre;
            cobertura.nombre = obtenerAmparoResumidoDefinitivo(amparoResumidoOriginal);
    });
    estado.asegurados.forEach(asegurado => {
        (asegurado.coberturas || []).forEach(cobertura => {
            cobertura.nombre = nombrePorCodigo.get(cobertura.codigo) || cobertura.nombre;
        });
    });
}

/* ============================================================
   SECCIÓN 2: ESTADO GLOBAL
   ============================================================ */

let estado = {
    poliza: {
        id: generarUUID(),
        tomador: '',
        tipoIdentificacion: 'NIT',
        numeroIdentificacion: '',
        modalidadPlan: 'Patronal (No Contributiva)',
        actividad: '',
        actividadDetalle: null,
        vigenciaDesde: '',
        vigenciaHasta: '',
        oficina: '',
        formaPago: 'Anual',
        tipoPagoMensual: 'Vencida',
        condicionesEspeciales: '',
        esContinuidad: false,
        numeroPolizaAnterior: '',
        companiaAnterior: '',
        fechaCobro: '',
        numeroPoliza: '',
        segmento: '',
        direccionCorrespondencia: '',
        validezOferta: '',
        comision: 20,
        retorno: 0,
        honorarioPromotora: 10,
        aplicaCredibilidad: false,
        valorSiniestrosTotales: 0,
        anosExposicion: 0,
        siniestrosPromedio: 0,
        siniestrosInformados: false,
        detalleSiniestrosCobertura: false,
        gruposSiniestrosPoliza: [],
        siniestrosPorCobertura: [],
        codigoAsesor: '',
        asesor: '',
        regional: '',
        oficinasAsesor: [],
        oficinaAsesor: '',
        codigoOficinaAsesor: '',
        canalComercial: ''
    },
    coberturasCatalogo: crearCatalogoInicial(),
    tasasPorCoberturaEdad: {},
    tasasPorCoberturaEdadDeducible: {},
    porcentajesFactorPorCoberturaEdad: {},
    valoresMaximosPorCoberturaEdad: {},
    edadesMaximasPorCobertura: {},
    asegurados: [],
    subgrupos: [],   // estructura explícita: { id, nombre, coberturas[], asegurados[] }
    planes: [],      // estructura: { id, subgrupoId, nombre, valoresCobertura{}, asegurados[], primaTotal }
    sugerencias: [],
    historial: []
};

let pasoActual = 1;
let demoData = null;
let aseguradoEditandoId = null;
let formaPagoPendiente = null;
let accionConfirmacionCotizadorPendiente = null;

// Estado del flujo de negocio
let flujo = {
    tipo: null,        // 'nuevo' | 'renovacion'
    subtipo: null,     // 'simulacion' | 'cotizacion' (solo para 'nuevo')
    polizaSeleccionada: null  // póliza elegida en renovación
};

// Grupos salariales para simulación
let gruposSalariales = [
    { rango: '< 2 SMMLV',     porcentaje: 40, salarioRef: 1.5 },
    { rango: '2 - 5 SMMLV',   porcentaje: 35, salarioRef: 3.5 },
    { rango: '> 5 SMMLV',     porcentaje: 25, salarioRef: 8   }
];

/* ============================================================
   SECCIÓN 3: LOCAL STORAGE
   ============================================================ */

function guardarEstado() {
    try {
        localStorage.setItem('cotizadorEstado', JSON.stringify(estado));
        localStorage.setItem('pasoActual', JSON.stringify(pasoActual));
        return true;
    } catch (err) {
        mostrarToast('Error al guardar: ' + err.message, 'error');
        return false;
    }
}

function mostrarConfirmacionCotizador({ titulo, mensaje, textoConfirmar, accion, esDestructiva = true }) {
    const modal = document.getElementById('modalConfirmacionCotizador');
    const encabezado = document.getElementById('tituloConfirmacionCotizador');
    const detalle = document.getElementById('mensajeConfirmacionCotizador');
    const botonConfirmar = document.getElementById('btnAceptarConfirmacionCotizador');
    if (!modal || !encabezado || !detalle || !botonConfirmar || typeof accion !== 'function') {
        throw new Error('No fue posible abrir la confirmación de la acción.');
    }

    accionConfirmacionCotizadorPendiente = accion;
    encabezado.textContent = titulo;
    detalle.textContent = mensaje;
    botonConfirmar.textContent = textoConfirmar;
    botonConfirmar.classList.toggle('btn-danger', esDestructiva);
    botonConfirmar.classList.toggle('btn-primary', !esDestructiva);
    modal.style.display = 'flex';
    modal.querySelector('button.btn-secondary')?.focus();
}

function cancelarConfirmacionCotizador() {
    const modal = document.getElementById('modalConfirmacionCotizador');
    if (modal) modal.style.display = 'none';
    accionConfirmacionCotizadorPendiente = null;
}

function confirmarAccionCotizador() {
    const accion = accionConfirmacionCotizadorPendiente;
    cancelarConfirmacionCotizador();
    if (typeof accion !== 'function') throw new Error('No hay una acción pendiente de confirmación.');
    accion();
}

function cargarEstado() {
    try {
        const estadoGuardado = localStorage.getItem('cotizadorEstado');
        const pasoGuardado = localStorage.getItem('pasoActual');
        
        if (estadoGuardado) {
            estado = JSON.parse(estadoGuardado);
            estado.edadesMaximasPorCobertura = estado.edadesMaximasPorCobertura || {};
            estado.tasasPorCoberturaEdadDeducible = estado.tasasPorCoberturaEdadDeducible || {};
            estado.valoresMaximosPorCoberturaEdad = estado.valoresMaximosPorCoberturaEdad || {};
            estado.asegurados = (estado.asegurados || []).map(asegurado => ({
                ...asegurado,
                tipoAsegurado: asegurado.tipoAsegurado === 'Empleado'
                    ? 'Afiliado principal'
                    : asegurado.tipoAsegurado
            }));
            estado.poliza.modalidadPlan = estado.poliza.modalidadPlan || 'Voluntaria (Contributiva)';
            estado.poliza.tipoPagoMensual = estado.poliza.tipoPagoMensual
                || (estado.poliza.pagoMensualAnticipado === true ? 'Anticipada' : 'Vencida');
            estado.poliza.condicionesEspeciales = String(estado.poliza.condicionesEspeciales || '');
            estado.poliza.esContinuidad = estado.poliza.esContinuidad === true;
            estado.poliza.numeroPolizaAnterior = String(estado.poliza.numeroPolizaAnterior || '');
            estado.poliza.companiaAnterior = String(estado.poliza.companiaAnterior || '');
            delete estado.poliza.pagoMensualAnticipado;
            estado.poliza.canalComercial = normalizarCanalComercial(estado.poliza.canalComercial);
            estado.poliza.comision = Math.min(Math.max(Math.round(Number(estado.poliza.comision) || 10), 10), 30);
            estado.poliza.retorno = Math.min(Math.max(Number(estado.poliza.retorno) || 0, 0), Math.min(30, 40 - estado.poliza.comision));
            estado.poliza.honorarioPromotora = Math.min(Math.max(Number(estado.poliza.honorarioPromotora) || 0, 0), 10);
            if (!esCanalPromotora(estado.poliza.canalComercial)) estado.poliza.honorarioPromotora = 0;
            estado.poliza.aplicaCredibilidad = estado.poliza.aplicaCredibilidad === true;
            estado.poliza.valorSiniestrosTotales = Number(estado.poliza.valorSiniestrosTotales) || 0;
            estado.poliza.anosExposicion = Math.min(4, Math.max(0, Math.round(Number(estado.poliza.anosExposicion) || 0)));
            estado.poliza.siniestrosPromedio = Number(estado.poliza.siniestrosPromedio) || 0;
            estado.poliza.detalleSiniestrosCobertura = estado.poliza.detalleSiniestrosCobertura === true;
            estado.poliza.gruposSiniestrosPoliza = AGRUPACIONES_SINIESTROS
                .map(grupo => grupo.codigo)
                .filter(codigo => (Array.isArray(estado.poliza.gruposSiniestrosPoliza) ? estado.poliza.gruposSiniestrosPoliza : []).includes(codigo)
                    || (Array.isArray(estado.poliza.siniestrosPorCobertura) ? estado.poliza.siniestrosPorCobertura : []).some(item => item && item.codigo === codigo));
            estado.poliza.siniestrosPorCobertura = (Array.isArray(estado.poliza.siniestrosPorCobertura) ? estado.poliza.siniestrosPorCobertura : [])
                .filter(item => item && AGRUPACIONES_SINIESTROS.some(grupo => grupo.codigo === item.codigo))
                .map(item => ({
                    codigo: String(item.codigo),
                    nombre: AGRUPACIONES_SINIESTROS.find(grupo => grupo.codigo === item.codigo).nombre,
                    valor: item.valor === null || item.valor === undefined || item.valor === '' ? null : Number(item.valor) || 0
                }));
            estado.poliza.siniestrosInformados = estado.poliza.aplicaCredibilidad
                && (estado.poliza.siniestrosInformados === true || estado.poliza.valorSiniestrosTotales > 0);
        }
        
        if (pasoGuardado) {
            pasoActual = Math.min(Math.max(Number(JSON.parse(pasoGuardado)) || 1, 1), 5);
        }
        
        return true;
    } catch (err) {
        console.error('Error al cargar estado:', err);
        return false;
    }
}

function limpiarCamposAdicionalesCotizacion() {
    ['numeroPoliza', 'segmento', 'direccionCorrespondencia', 'validezOferta'].forEach(id => {
        const campo = document.getElementById(id);
        if (campo) campo.value = '';
    });
    const hoy = obtenerFechaActualISO();
    const inputValidezOferta = document.getElementById('validezOferta');
    const validezOfertaPorDefecto = sumarDiasISO(hoy, 30);
    if (inputValidezOferta) {
        inputValidezOferta.min = hoy;
        inputValidezOferta.value = validezOfertaPorDefecto;
    }
    estado.poliza.validezOferta = validezOfertaPorDefecto;
}

function limpiarEstado() {
    mostrarConfirmacionCotizador({
        titulo: 'Limpiar datos',
        mensaje: '¿Deseas limpiar todos los datos? Esta acción no se puede deshacer.',
        textoConfirmar: 'Limpiar datos',
        accion: limpiarEstadoConfirmado
    });
}

function limpiarEstadoConfirmado() {
    localStorage.removeItem('cotizadorEstado');
    localStorage.removeItem('pasoActual');
    estado = {
        poliza: {
            id: generarUUID(),
            tomador: '',
            tipoIdentificacion: 'NIT',
            numeroIdentificacion: '',
            modalidadPlan: 'Patronal (No Contributiva)',
            actividad: '',
            actividadDetalle: null,
            vigenciaDesde: '',
            vigenciaHasta: '',
            oficina: '',
            formaPago: 'Anual',
            tipoPagoMensual: 'Vencida',
            esContinuidad: false,
            numeroPolizaAnterior: '',
            companiaAnterior: '',
            fechaCobro: '',
            numeroPoliza: '',
            segmento: '',
            direccionCorrespondencia: '',
            validezOferta: '',
            comision: 20,
            retorno: 0,
            honorarioPromotora: 10,
            aplicaCredibilidad: false,
            valorSiniestrosTotales: 0,
            anosExposicion: 0,
            siniestrosPromedio: 0,
            siniestrosInformados: false,
            detalleSiniestrosCobertura: false,
            gruposSiniestrosPoliza: [],
            siniestrosPorCobertura: [],
            codigoAsesor: '',
            asesor: '',
            regional: '',
            oficinasAsesor: [],
            oficinaAsesor: '',
            codigoOficinaAsesor: '',
            canalComercial: ''
        },
        coberturasCatalogo: crearCatalogoInicial(),
        tasasPorCoberturaEdad: {},
        tasasPorCoberturaEdadDeducible: {},
        porcentajesFactorPorCoberturaEdad: {},
        valoresMaximosPorCoberturaEdad: {},
        edadesMaximasPorCobertura: {},
        asegurados: [],
        subgrupos: [],
        planes: [],
        sugerencias: [],
        historial: []
    };
    pasoActual = 1;
    flujo = { tipo: null, subtipo: null, polizaSeleccionada: null };
    limpiarCamposAdicionalesCotizacion();
    actualizarAplicacionCredibilidad(true);
    actualizarSiniestralidad(true);
    mostrarSoloPantalla('pantalla-landing');
    mostrarToast('Datos limpiados correctamente', 'success');
}

/* ============================================================
   SECCIÓN 4: GESTIÓN DE ASEGURADOS
   ============================================================ */

function actualizarCampoAseguradoPrincipalModal() {
    const campo = document.getElementById('campoAseguradoPrincipal');
    const select = document.getElementById('aseguradoPrincipalModal');
    const tipo = document.getElementById('aseguradoTipo')?.value;
    if (!campo || !select) return;

    const mostrar = esModalidadContributiva() && tipo !== 'Afiliado principal';
    campo.hidden = !mostrar;
    select.required = mostrar;

    if (!mostrar) {
        select.value = '';
        return;
    }

    const valorSeleccionado = select.dataset.valorActual || select.value;
    const principales = estado.asegurados
        .filter(item => item.tipoAsegurado === 'Afiliado principal'
            && item.numeroDocumento
            && item.id !== aseguradoEditandoId)
        .map(item => item.numeroDocumento);

    const valorUnico = [...new Set(principales)];
    select.innerHTML = '<option value="">Selecciona el afiliado principal...</option>'
        + valorUnico.map(documento => `<option value="${escaparHTML(documento)}">${escaparHTML(documento)}</option>`).join('');

    if (valorUnico.includes(valorSeleccionado)) select.value = valorSeleccionado;
    else select.value = '';
}

function agregarAsegurado(asegurado = null) {
    const modal = document.getElementById('modalAsegurado');
    const tipo = document.getElementById('aseguradoTipo');
    const grupo = document.getElementById('aseguradoGrupo');
    const selectPrincipal = document.getElementById('aseguradoPrincipalModal');
    if (!modal || !tipo || !grupo) return;

    aseguradoEditandoId = asegurado?.id || null;
    document.getElementById('tituloModalAsegurado').textContent = asegurado ? 'Editar asegurado' : 'Agregar asegurado';
    document.getElementById('aseguradoNumeroDocumento').value = asegurado?.numeroDocumento || '';
    document.getElementById('aseguradoEdad').value = asegurado?.edad ?? '';
    tipo.innerHTML = CONFIG.TIPO_ASEGURADO.map(valor => `<option value="${valor}">${valor}</option>`).join('');
    tipo.value = asegurado?.tipoAsegurado || 'Afiliado principal';
    grupo.innerHTML = CONFIG.GRUPOS_ASIGNACION.map(valor => `<option value="${valor}">${valor}</option>`).join('');
    grupo.value = CONFIG.GRUPOS_ASIGNACION.includes(asegurado?.grupo)
        ? asegurado.grupo
        : CONFIG.GRUPOS_ASIGNACION[0];
    if (selectPrincipal) {
        selectPrincipal.dataset.valorActual = asegurado?.aseguradoPrincipal || '';
    }
    document.getElementById('aseguradoValor').value = formatearValorMonetario(asegurado ? obtenerValorAseguradoBase(asegurado) : null);
    actualizarCampoAseguradoPrincipalModal();
    actualizarValidacionEdadModal();
    actualizarValidacionValorAseguradoModal();
    modal.style.display = 'flex';
}

function cerrarModalAsegurado() {
    document.getElementById('modalAsegurado').style.display = 'none';
    aseguradoEditandoId = null;
}

function guardarAseguradoDesdeModal() {
    const campoEdad = document.getElementById('aseguradoEdad');
    const campoValor = document.getElementById('aseguradoValor');
    const numeroDocumento = document.getElementById('aseguradoNumeroDocumento').value.trim();
    const tipoAsegurado = document.getElementById('aseguradoTipo').value;
    const grupo = document.getElementById('aseguradoGrupo').value;
    const edad = Number(campoEdad.value);
    const valorIngresado = obtenerValorMonetario(campoValor.value) || 0;
    const valorAsegurado = limitarValorAseguradoParaModalidad(valorIngresado);
    const asegurado = estado.asegurados.find(item => item.id === aseguradoEditandoId);
    const fueAjustadoPorLimite = valorAsegurado !== valorIngresado;

    if (fueAjustadoPorLimite) {
        campoValor.value = formatearValorMonetario(valorAsegurado);
        mostrarToast(`Para pólizas voluntarias el valor asegurado máximo es ${formatearDinero(VALOR_ASEGURADO_MAXIMO_VOLUNTARIA)}. Se ajustó automáticamente.`, 'info');
    }

    actualizarValidacionEdadModal();
    if (valorAsegurado < 10_000_000) {
        actualizarValidacionValorAseguradoModal();
        campoValor.focus();
        mostrarToast('El valor asegurado mínimo es $ 10.000.000.', 'warning');
        return;
    }
    if (!numeroDocumento || !CONFIG.TIPO_ASEGURADO.includes(tipoAsegurado) || !CONFIG.GRUPOS_ASIGNACION.includes(grupo) || !validarEdad(campoEdad.value, tipoAsegurado).valido) {
        mostrarToast('Completa correctamente los campos obligatorios del asegurado.', 'warning');
        return;
    }

    let aseguradoPrincipal = '';
    if (esModalidadContributiva()) {
        if (tipoAsegurado === 'Afiliado principal') {
            aseguradoPrincipal = '';
        } else {
            aseguradoPrincipal = document.getElementById('aseguradoPrincipalModal')?.value.trim() || '';
            const principales = new Set(estado.asegurados
                .filter(item => item.tipoAsegurado === 'Afiliado principal' && item.id !== aseguradoEditandoId)
                .map(item => item.numeroDocumento));
            if (!aseguradoPrincipal) {
                mostrarToast('Selecciona el Afiliado principal asociado a este parentesco.', 'warning');
                document.getElementById('aseguradoPrincipalModal')?.focus();
                return;
            }
            if (!principales.has(aseguradoPrincipal)) {
                mostrarToast('El Afiliado principal seleccionado no corresponde a un documento registrado.', 'warning');
                return;
            }
        }
    }

    if (estado.asegurados.some(item => item.id !== aseguradoEditandoId && item.tipoDocumento === 'Cédula' && item.numeroDocumento === numeroDocumento)) {
        mostrarToast('Este documento ya está registrado.', 'warning');
        return;
    }

    // Un plan automático conserva el valor de Vida con el que fue creado.
    // Al editar un asegurado se debe retirar esa asignación antes de guardar,
    // para que el plan no reemplace el nuevo dato al recalcular las primas.
    const habiaAsignacionAutomatica = Boolean(asegurado?.planId)
        && estado.planes.some(plan => plan.id === asegurado.planId && plan.creadoPorAsignacionAutomatica);
    if (habiaAsignacionAutomatica) reiniciarAsignacionAutomatica(false);

    const datos = asegurado || {
        id: generarUUID(), tipoDocumento: 'Cédula', sexo: 'Masculino', ocupacion: 'Administrativo', salario: 0,
        coberturas: generarCoberturasPorDefecto(valorAsegurado), subgrupoId: null, planId: null, primaIndividual: 0, simulado: false
    };
    datos.numeroDocumento = numeroDocumento;
    datos.tipoAsegurado = tipoAsegurado;
    datos.grupo = grupo;
    datos.edad = edad;
    if (esModalidadContributiva()) datos.aseguradoPrincipal = aseguradoPrincipal;
    else delete datos.aseguradoPrincipal;
    const vida = datos.coberturas.find(cobertura => cobertura.codigo === 'WET');
    if (vida) vida.valorAsegurado = valorAsegurado;

    if (!asegurado) estado.asegurados.push(datos);
    recalcularTodo();
    cerrarModalAsegurado();
    if (fueAjustadoPorLimite) {
        mostrarResumenModificaciones({
            ajustes: [{
                nombre: datos.nombreCompleto || datos.numeroDocumento,
                documento: datos.numeroDocumento,
                valorOriginal: valorIngresado,
                valorAjustado: valorAsegurado
            }]
        });
    }
    mostrarToast(`Asegurado ${asegurado ? 'actualizado' : 'agregado'} correctamente.`, 'success');
}

function actualizarValidacionEdadModal() {
    const campoEdad = document.getElementById('aseguradoEdad');
    const ayuda = document.getElementById('ayudaEdadMinima');
    if (!campoEdad || !ayuda) return;

    const tipoAsegurado = document.getElementById('aseguradoTipo')?.value;
    const admiteEdadDesdeCero = permiteEdadDesdeCero(tipoAsegurado);
    const validacion = validarEdad(campoEdad.value, tipoAsegurado);

    campoEdad.min = admiteEdadDesdeCero ? '0' : '14';
    campoEdad.max = String(CONFIG.EDAD_MAXIMA_ASEGURADO);
    ayuda.hidden = validacion.valido && !admiteEdadDesdeCero;
    ayuda.textContent = admiteEdadDesdeCero
        ? 'Para Hijos en pólizas Voluntarias (Contributivas), se permite una edad desde 0 años.'
        : validacion.mensaje;
    campoEdad.classList.toggle('campo-invalido', campoEdad.value !== '' && !validacion.valido);
    campoEdad.setAttribute('aria-invalid', String(campoEdad.value !== '' && !validacion.valido));
}

function actualizarValidacionValorAseguradoModal() {
    const campoValor = document.getElementById('aseguradoValor');
    if (!campoValor) return;

    const valor = obtenerValorMonetario(campoValor.value) || 0;
    const esInvalido = campoValor.value.trim() !== '' && valor < 10_000_000;
    campoValor.classList.toggle('campo-invalido', esInvalido);
    campoValor.setAttribute('aria-invalid', String(esInvalido));
}

function limitarValorAseguradoEnCampo(campo) {
    const valorIngresado = obtenerValorMonetario(campo.value) || 0;
    const valorLimitado = limitarValorAseguradoParaModalidad(valorIngresado);
    if (valorLimitado !== valorIngresado) {
        campo.value = formatearValorMonetario(valorLimitado);
        mostrarToast(`Para pólizas contributivas el valor asegurado máximo es ${formatearDinero(VALOR_ASEGURADO_MAXIMO_VOLUNTARIA)}.`, 'info');
    }
    actualizarValidacionValorAseguradoModal();
}

function esModalidadContributiva() {
    return ['Voluntaria (Contributiva)', 'Mixta (Contributiva)'].includes(estado.poliza.modalidadPlan);
}

// En pólizas voluntarias o mixtas el Excel incluye la columna F (Asegurado_Principal).
function actualizarColumnasExcelSegunModalidad() {
    const contributiva = esModalidadContributiva();
    const texto = document.getElementById('textoColumnasExcel');
    const columna = document.getElementById('columnaExcelAseguradoPrincipal');
    const encabezado = document.getElementById('encabezadoAseguradoPrincipal');
    if (texto) texto.textContent = `El archivo debe contener exactamente ${contributiva ? 6 : 5} columnas:`;
    if (columna) columna.hidden = !contributiva;
    if (encabezado) encabezado.hidden = !contributiva;
}

function limitarValorAseguradoParaModalidad(valor) {
    return esModalidadContributiva()
        ? Math.min(Number(valor) || 0, VALOR_ASEGURADO_MAXIMO_VOLUNTARIA)
        : Number(valor) || 0;
}

function aplicarLimiteVoluntariaAValoresExistentes() {
    if (!esModalidadContributiva()) return [];

    const ajustes = [];
    estado.asegurados.forEach(asegurado => {
        const vida = asegurado.coberturas?.find(cobertura =>
            cobertura.codigo === 'WET' || cobertura.codigo === 'VID' || cobertura.codigo === 'VIDA'
        );
        if (vida && Number(vida.valorAsegurado) > VALOR_ASEGURADO_MAXIMO_VOLUNTARIA) {
            const valorOriginal = Number(vida.valorAsegurado);
            vida.valorAsegurado = VALOR_ASEGURADO_MAXIMO_VOLUNTARIA;
            asegurado.valorAseguradoAjustadoPorLimite = true;
            asegurado.valorAseguradoOriginal = valorOriginal;
            ajustes.push({
                nombre: asegurado.nombreCompleto || asegurado.numeroDocumento,
                documento: asegurado.numeroDocumento,
                valorOriginal,
                valorAjustado: VALOR_ASEGURADO_MAXIMO_VOLUNTARIA
            });
        }
    });
    return ajustes;
}

function escaparHTML(valor) {
    return String(valor ?? '').replace(/[&<>'"]/g, caracter => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[caracter]));
}

function mostrarResumenModificaciones({ ajustes = [], retirados = [] } = {}) {
    if (ajustes.length === 0 && retirados.length === 0) return;

    const modal = document.getElementById('modalResumenModificaciones');
    const mensaje = document.getElementById('mensajeResumenModificaciones');
    const detalle = document.getElementById('detalleResumenModificaciones');
    if (!modal || !mensaje || !detalle) return;

    registrosOmitidosResumen = [...retirados];
    const botonExportar = document.getElementById('btnExportarRegistrosOmitidos');
    if (botonExportar) botonExportar.hidden = retirados.length === 0;

    const resumen = [];
    if (ajustes.length > 0) resumen.push(`${ajustes.length} valor(es) asegurado(s) fueron limitados automáticamente.`);
    if (retirados.length > 0) resumen.push(`${retirados.length} registro(s) fueron omitidos de la base.`);
    mensaje.textContent = resumen.join(' ');

    const seccionAjustes = ajustes.length === 0 ? '' : `<section class="resumen-modificaciones-seccion"><h4>Valores asegurados ajustados</h4><ul>${ajustes.map(ajuste => `<li><strong>Asegurado con documento ${escaparHTML(ajuste.documento)}</strong>: ${formatearDinero(ajuste.valorOriginal)} → ${formatearDinero(ajuste.valorAjustado)}</li>`).join('')}</ul></section>`;
    const seccionRetirados = retirados.length === 0 ? '' : `<section class="resumen-modificaciones-seccion"><h4>Registros omitidos</h4><ul>${retirados.map(retirado => `<li>${escaparHTML(retirado.detalle)}</li>`).join('')}</ul></section>`;
    detalle.innerHTML = seccionAjustes + seccionRetirados;
    modal.style.display = 'flex';
}

function cerrarResumenModificaciones() {
    const modal = document.getElementById('modalResumenModificaciones');
    if (modal) modal.style.display = 'none';
}

let registrosOmitidosResumen = [];

async function exportarRegistrosOmitidosExcel() {
    if (registrosOmitidosResumen.length === 0) return;
    if (typeof ExcelJS === 'undefined') {
        mostrarToast('La librería Excel no está disponible. Verifica tu conexión.', 'error');
        return;
    }

    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet('Registros omitidos');
    hoja.addRow(['No.', 'Numero de documento', 'Detalle del registro omitido']);
    registrosOmitidosResumen.forEach((registro, indice) => {
        hoja.addRow([indice + 1, registro.documento, registro.detalle]);
    });
    hoja.columns = [{ width: 8 }, { width: 24 }, { width: 110 }];
    hoja.getRow(1).font = { bold: true };
    hoja.views = [{ state: 'frozen', ySplit: 1 }];

    const contenido = await libro.xlsx.writeBuffer();
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([contenido], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }));
    enlace.download = 'Registros_Omitidos_VidaGrupo.xlsx';
    enlace.click();
    URL.revokeObjectURL(enlace.href);
    mostrarToast('Registros omitidos exportados en Excel.', 'success');
}

function editarAsegurado(id) {
    const asegurado = estado.asegurados.find(a => a.id === id);
    if (asegurado) {
        agregarAsegurado(asegurado);
    }
}

function validarValoresMinimosParaCotizar() {
    const valorMinimo = 10_000_000;
    const minimoAsegurados = CONFIG.REGLAS_COMPLEJIDAD.minAsegurados;
    const esPolizaPatronal = estado.poliza.modalidadPlan === 'Patronal (No Contributiva)';
    const aseguradosNoPrincipales = esPolizaPatronal
        ? estado.asegurados.filter(asegurado => asegurado.tipoAsegurado !== 'Afiliado principal')
        : [];

    if (aseguradosNoPrincipales.length > 0) {
        const detalle = aseguradosNoPrincipales.slice(0, 5)
            .map(asegurado => `Asegurado con documento ${asegurado.numeroDocumento} (${asegurado.tipoAsegurado || 'sin tipo'}).`)
            .join(' ');
        const adicionales = aseguradosNoPrincipales.length > 5
            ? ` Hay ${aseguradosNoPrincipales.length - 5} asegurado(s) adicional(es) con esta condición.`
            : '';
        mostrarAlertaRango(
            `Las pólizas Patronales (No Contributivas) solo permiten asegurados de tipo “Afiliado principal”. Corrige los siguientes registros antes de continuar: ${detalle}${adicionales}`,
            null,
            'Tipo de asegurado no permitido para póliza patronal'
        );
        return false;
    }

    if (estado.asegurados.length < minimoAsegurados) {
        mostrarAlertaRango(
            `Actualmente tienes ${estado.asegurados.length} asegurado(s). Para continuar con la cotización debes contar con al menos ${minimoAsegurados} asegurados. Agrega los faltantes o carga una nueva base.`,
            null,
            'Cantidad mínima de asegurados'
        );
        return false;
    }
    const noElegibles = estado.asegurados.filter(asegurado => obtenerValorAseguradoBase(asegurado) < valorMinimo);
    if (noElegibles.length === 0) return true;

    const detalle = noElegibles.slice(0, 5)
        .map(asegurado => `Asegurado con documento ${asegurado.numeroDocumento}: ${formatearDinero(obtenerValorAseguradoBase(asegurado))}.`)
        .join(' ');
    const adicionales = noElegibles.length > 5 ? ` Hay ${noElegibles.length - 5} asegurado(s) adicional(es) con esta condición.` : '';
    mostrarAlertaRango(
        `No es posible continuar con la cotización mientras existan valores asegurados inferiores a ${formatearDinero(valorMinimo)}. Edita los siguientes registros: ${detalle}${adicionales}`,
        null,
        'Valor asegurado mínimo requerido'
    );
    return false;
}

function reemplazarBaseAsegurados(nuevosAsegurados) {
    estado.asegurados = nuevosAsegurados;
    estado.subgrupos = [];
    estado.planes = [];
    subgrupoActivoEnPlanes = null;
}

function duplicarAsegurado(id) {
    const asegurado = estado.asegurados.find(a => a.id === id);
    if (asegurado) {
        const copia = {
            ...JSON.parse(JSON.stringify(asegurado)),
            id: generarUUID()
        };
        estado.asegurados.push(copia);
        recalcularTodo();
        mostrarToast('Asegurado duplicado correctamente', 'success');
    }
}

function eliminarAsegurado(id) {
    mostrarConfirmacionCotizador({
        titulo: 'Eliminar asegurado',
        mensaje: '¿Deseas eliminar este asegurado?',
        textoConfirmar: 'Eliminar',
        accion: () => {
            estado.asegurados = estado.asegurados.filter(a => a.id !== id);
            recalcularTodo();
            mostrarToast('Asegurado eliminado', 'success');
        }
    });
}

function validarDocumento(tipoDoc, numeroDoc) {
    if (!numeroDoc || numeroDoc.trim().length === 0) {
        return { valido: false, mensaje: 'El documento es requerido' };
    }
    
    const existe = estado.asegurados.some(a => 
        a.numeroDocumento === numeroDoc && a.tipoDocumento === tipoDoc
    );
    
    if (existe) {
        return { valido: false, mensaje: 'Este documento ya está registrado' };
    }
    
    return { valido: true, mensaje: '' };
}

function permiteEdadDesdeCero(tipoAsegurado) {
    return esModalidadContributiva()
        && tipoAsegurado === 'Hijos';
}

function validarEdad(edad, tipoAsegurado = '') {
    const e = Number(edad);
    const edadMinima = permiteEdadDesdeCero(tipoAsegurado) ? 0 : 14;
    const edadMaxima = CONFIG.EDAD_MAXIMA_ASEGURADO;
    if (edad === '' || !Number.isInteger(e) || e < edadMinima || e > edadMaxima) {
        return {
            valido: false,
            mensaje: edadMinima === 0
                ? `Edad debe estar entre 0 y ${edadMaxima} años`
                : `Edad debe estar entre 14 y ${edadMaxima} años`
        };
    }
    return { valido: true, mensaje: '' };
}

/* ============================================================
   SECCIÓN 5: GESTIÓN DE COBERTURAS
   ============================================================ */

function editarCobertura(codigoCobertura) {
    mostrarToast('La tasa base es definida por el sistema y no se puede modificar.', 'info');
}

async function agregarCobertura() {
    const codigo = document.getElementById('coberturaDisponible')?.value;
    const cobertura = coberturasDisponibles.find(item => item.codigo === codigo);
    if (!cobertura) {
        mostrarToast('Selecciona un amparo para agregar.', 'warning');
        return;
    }
    if (estado.coberturasCatalogo.some(item => item.codigo === codigo)) {
        mostrarToast('El amparo seleccionado ya está configurado.', 'warning');
        return;
    }

    estado.coberturasCatalogo.push({ ...cobertura, tasaBase: TASA_BASE_SISTEMA, obligatoria: false });
    
    // Agregar cobertura a todos los asegurados
    estado.asegurados.forEach(a => {
        a.coberturas.push({
            codigo: codigo,
            codigoAmparo: cobertura.codigoAmparo,
            nombre: cobertura.nombre,
            activa: false,
            valorAsegurado: 0,
            tasa: TASA_BASE_SISTEMA,
            prima: 0
        });
    });
    
    recalcularTodo();
    mostrarToast('Amparo agregado. Consultando tasas por edad...', 'info');

    try {
        await consultarTasasCoberturas();
        recalcularTodo();
        mostrarToast('Amparo agregado y tasas por edad actualizadas.', 'success');
    } catch (error) {
        console.error('No fue posible consultar las tasas de coberturas:', error);
        mostrarToast('Amparo agregado, pero no fue posible consultar las tasas por edad.', 'warning');
    }
}

async function consultarTasasCoberturas() {
    const codigosAmparo = [...new Set(
        estado.coberturasCatalogo
            .map(cobertura => cobertura.codigoAmparo)
            .filter(codigo => codigo !== undefined && codigo !== null && codigo !== '')
            .map(codigo => String(codigo).replace(/\.0$/, ''))
    )].join(',');

    if (!codigosAmparo) {
        throw new Error('No hay códigos de amparo para consultar.');
    }

    const filas = await consultarTasasEnApi(codigosAmparo);
    const filasCoreGW = filas.filter(fila => String(fila.Core ?? '').trim().toUpperCase() === 'GW');
    if (filasCoreGW.length === 0) {
        throw new Error('La API no devolvió tasas para amparos del Core GW.');
    }

    actualizarDatosTasasDesdeFilas(filasCoreGW);

    guardarEstado();
    renderizarTablaCalculos();
    renderizarAsignacionPlanes();
    console.info('Tasas y edades máximas Core GW actualizadas:', estado.tasasPorCoberturaEdad, estado.edadesMaximasPorCobertura);
}

function actualizarDatosTasasDesdeFilas(filas) {
    const tasasPorCoberturaEdad = {};
    const tasasPorCoberturaEdadDeducible = {};
    const porcentajesFactorPorCoberturaEdad = {};
    const valoresMaximosPorCoberturaEdad = {};
    const edadesMaximasPorCobertura = {};

    filas.forEach(fila => {
        const codigoAmparo = String(fila.Codigo_Amparo ?? '').replace(/\.0$/, '');
        const edad = Number(fila.Edad);
        const tasa = Number(fila['Tasa -20%']);
        const deducible = String(fila.Deducible ?? '').trim();
        const porcentajeFactor = Number(fila.Porcentaje_Factor);
        const valorMaximoRaw = fila.Valor_Maximo;
        const valorMaximo = valorMaximoRaw === null
            || valorMaximoRaw === undefined
            || String(valorMaximoRaw).trim() === ''
            || String(valorMaximoRaw).trim().toUpperCase() === 'NULL'
            ? undefined
            : Number(valorMaximoRaw);
        const edadMaxima = Number(fila.Edad_Maxima ?? fila['Edad Maxima'] ?? fila['Edad Máxima']);
        if (codigoAmparo && Number.isFinite(edad) && Number.isFinite(tasa)) {
            tasasPorCoberturaEdad[`${codigoAmparo}-${edad}`] = tasa;
            if (deducible) tasasPorCoberturaEdadDeducible[`${codigoAmparo}-${edad}-${deducible}`] = tasa;
        }
        if (codigoAmparo && Number.isFinite(edad) && Number.isFinite(porcentajeFactor)) {
            porcentajesFactorPorCoberturaEdad[`${codigoAmparo}-${edad}`] = porcentajeFactor;
        }
        if (codigoAmparo && Number.isFinite(edad) && valorMaximo >= 0) {
            const llave = `${codigoAmparo}-${edad}`;
            valoresMaximosPorCoberturaEdad[llave] = Math.min(valoresMaximosPorCoberturaEdad[llave] ?? valorMaximo, valorMaximo);
        }
        if (codigoAmparo && Number.isFinite(edadMaxima)) {
            edadesMaximasPorCobertura[codigoAmparo] = Math.min(edadesMaximasPorCobertura[codigoAmparo] ?? edadMaxima, edadMaxima);
        }
    });

    estado.tasasPorCoberturaEdad = tasasPorCoberturaEdad;
    estado.tasasPorCoberturaEdadDeducible = tasasPorCoberturaEdadDeducible;
    estado.porcentajesFactorPorCoberturaEdad = porcentajesFactorPorCoberturaEdad;
    estado.valoresMaximosPorCoberturaEdad = valoresMaximosPorCoberturaEdad;
    estado.edadesMaximasPorCobertura = edadesMaximasPorCobertura;
}

async function consultarTasasEnApi(codigosAmparo) {
    const respuesta = await fetch(API_TASAS_COBERTURAS, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({ CodigosAmparo: codigosAmparo })
    });

    if (!respuesta.ok) {
        throw new Error(`La API de tasas respondió HTTP ${respuesta.status}.`);
    }

    const datos = await respuesta.json();
    const filas = Array.isArray(datos.Table1) ? datos.Table1 : [];
    if (filas.length === 0) {
        throw new Error('La API no devolvió tasas en Table1.');
    }
    return filas;
}

async function cargarActividadesEconomicas() {
    const buscador = document.getElementById('actividad');
    const ayuda = document.getElementById('ayudaActividad');
    if (!buscador) return;

    buscador.disabled = true;
    buscador.value = '';
    buscador.placeholder = 'Cargando actividades económicas...';
    if (ayuda) ayuda.hidden = false;

    try {
        const respuesta = await fetch(API_ACTIVIDADES_ECONOMICAS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ Usuario: 'CotizadorVG', Contrasena: 'Sura2025*' })
        });
        if (!respuesta.ok) throw new Error(`La API respondió HTTP ${respuesta.status}.`);

        const datos = await respuesta.json();
        actividadesEconomicas = Array.isArray(datos) ? datos : (datos.value || datos.Table1 || []);
        if (!actividadesEconomicas.length) throw new Error('La API no devolvió actividades económicas.');

        buscador.placeholder = 'Busca una actividad económica...';
        buscador.disabled = false;
    } catch (error) {
        console.error('No fue posible cargar las actividades económicas:', error);
        buscador.placeholder = 'No fue posible cargar las actividades';
        mostrarToast('No fue posible cargar las actividades económicas.', 'warning');
    } finally {
        if (ayuda) ayuda.hidden = true;
    }
}

function normalizarCanalComercial(valor) {
    const texto = String(valor || '').trim().toUpperCase();
    if (texto === 'PROMOTORA' || texto === 'PROMOTORAS') return 'PROMOTORAS';
    if (texto === 'SUCURSAL' || texto === 'SUCURSALES') return 'SUCURSALES';
    if (texto === 'CORREDOR' || texto === 'CORREDORES') return 'CORREDORES';
    return '';
}

function esCanalPromotora(valor) {
    return normalizarCanalComercial(valor) === 'PROMOTORAS';
}

function limpiarDatosAsesor(limpiarCodigo = false) {
    const campoCodigo = document.getElementById('codigoAsesor');
    const campoNombre = document.getElementById('asesor');
    const ayuda = document.getElementById('ayudaCodigoAsesor');
    if (limpiarCodigo && campoCodigo) campoCodigo.value = '';
    if (campoNombre) campoNombre.value = '';
    if (ayuda) ayuda.textContent = '';
    estado.poliza.asesor = '';
    estado.poliza.oficinasAsesor = [];
    estado.poliza.oficinaAsesor = '';
    estado.poliza.codigoOficinaAsesor = '';
    estado.poliza.regional = '';
    estado.poliza.canalComercial = '';
    renderizarOficinasAsesor();
    actualizarCamposComerciales();
}

function renderizarOficinasAsesor() {
    const select = document.getElementById('oficinaAsesor');
    if (!select) return;

    const lista = estado.poliza.oficinasAsesor || [];
    select.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Selecciona una oficina';
    select.appendChild(placeholder);
    lista.forEach((oficina, indice) => {
        const opcion = document.createElement('option');
        opcion.value = String(indice);
        opcion.textContent = oficina.nombre;
        select.appendChild(opcion);
    });

    const indiceActual = lista.findIndex(oficina =>
        oficina.codigo === estado.poliza.codigoOficinaAsesor && oficina.nombre === estado.poliza.oficinaAsesor);
    select.value = indiceActual >= 0 ? String(indiceActual) : '';
}

function seleccionarOficinaAsesor(indice) {
    const oficina = (estado.poliza.oficinasAsesor || [])[Number(indice)];
    estado.poliza.oficinaAsesor = oficina ? oficina.nombre : '';
    estado.poliza.codigoOficinaAsesor = oficina ? oficina.codigo : '';
    estado.poliza.regional = oficina ? oficina.regional : '';
    estado.poliza.canalComercial = oficina ? oficina.canal : '';

    const select = document.getElementById('oficinaAsesor');
    if (select) select.value = oficina ? String(indice) : '';
    const ayuda = document.getElementById('ayudaCodigoAsesor');
    if (ayuda) ayuda.textContent = '';
    if (oficina && !oficina.canal) {
        if (ayuda) ayuda.textContent = 'El canal comercial de la oficina no es reconocido.';
        mostrarToast(`Canal comercial no reconocido: ${oficina.canalOriginal || 'sin dato'}.`, 'warning');
    }
    actualizarCamposComerciales();
}

function extraerFilasAsesor(datos) {
    const candidatos = [datos, datos?.ResultSets?.Table1, datos?.value, datos?.Table1, datos?.data];
    const filas = candidatos.find(Array.isArray) || [];
    return filas.map(fila => Object.fromEntries(
        Object.entries(fila || {}).map(([clave, valor]) => [clave.toUpperCase(), valor])
    ));
}

async function consultarAsesorPorCodigo() {
    const campoCodigo = document.getElementById('codigoAsesor');
    const campoNombre = document.getElementById('asesor');
    const ayuda = document.getElementById('ayudaCodigoAsesor');
    if (!campoCodigo) return;

    const codigo = campoCodigo.value.trim();
    estado.poliza.codigoAsesor = codigo;
    if (!codigo) {
        ultimoCodigoAsesorConsultado = '';
        limpiarDatosAsesor();
        guardarEstado();
        return;
    }
    if (codigo === ultimoCodigoAsesorConsultado) return;

    ultimoCodigoAsesorConsultado = codigo;
    const consultaId = ++consultaAsesorEnCurso;
    limpiarDatosAsesor();
    if (ayuda) ayuda.textContent = 'Consultando asesor...';

    try {
        const respuesta = await fetch(API_ASESORES, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ Usuario: 'CotizadorVG', Contrasena: 'Sura2025*', CodigoAsesor: codigo })
        });
        if (!respuesta.ok) throw new Error(`La API respondió HTTP ${respuesta.status}.`);

        const filas = extraerFilasAsesor(await respuesta.json());
        if (consultaId !== consultaAsesorEnCurso) return;

        const filasAsesor = filas.filter(fila => fila.NOMBRE_ASESOR);
        if (!filasAsesor.length) {
            ultimoCodigoAsesorConsultado = '';
            if (ayuda) ayuda.textContent = 'No se encontró un asesor con ese código.';
            mostrarToast('No se encontró un asesor con ese código.', 'warning');
            return;
        }

        const clavesVistas = new Set();
        const oficinasAsesor = [];
        filasAsesor.forEach(fila => {
            const nombre = String(fila.SUCURSAL || '').trim();
            const codigoOficina = String(fila.CODIGO_OFICINA || '').trim();
            const clave = `${codigoOficina}|${nombre}`;
            if (!nombre || clavesVistas.has(clave)) return;
            clavesVistas.add(clave);
            oficinasAsesor.push({
                codigo: codigoOficina,
                nombre,
                regional: String(fila.REGIONAL || '').trim(),
                canal: normalizarCanalComercial(fila.CANAL_COMERCIAL),
                canalOriginal: fila.CANAL_COMERCIAL
            });
        });

        estado.poliza.asesor = String(filasAsesor[0].NOMBRE_ASESOR).trim();
        estado.poliza.oficinasAsesor = oficinasAsesor;
        if (campoNombre) campoNombre.value = estado.poliza.asesor;
        renderizarOficinasAsesor();

        if (oficinasAsesor.length === 1) {
            seleccionarOficinaAsesor(0);
        } else {
            actualizarCamposComerciales();
            if (ayuda) ayuda.textContent = oficinasAsesor.length
                ? 'El asesor tiene varias oficinas. Selecciona una.'
                : 'El asesor no tiene oficinas asociadas.';
        }
    } catch (error) {
        if (consultaId !== consultaAsesorEnCurso) return;
        console.error('No fue posible consultar el asesor:', error);
        ultimoCodigoAsesorConsultado = '';
        if (ayuda) ayuda.textContent = 'No fue posible consultar el asesor. Intenta de nuevo.';
        mostrarToast('No fue posible consultar el asesor.', 'warning');
    }
}

function renderizarActividadesEconomicas() {
    const buscador = document.getElementById('actividad');
    const lista = document.getElementById('listaActividades');
    if (!buscador || !lista || buscador.disabled) return;

    const texto = normalizarTexto(buscador.value);
    const coincidencias = actividadesEconomicas
        .map((actividad, indice) => ({ actividad, indice }))
        .filter(({ actividad }) => normalizarTexto(actividad.field_1 || actividad.Title || '').includes(texto));

    lista.innerHTML = coincidencias.length
        ? coincidencias.map(({ actividad, indice }) => `<button class="actividad-opcion" type="button" role="option" data-actividad-indice="${indice}">${actividad.field_1 || actividad.Title || 'Actividad sin nombre'}</button>`).join('')
        : '<div class="actividad-sin-resultados">No se encontraron actividades.</div>';
    lista.hidden = false;
    buscador.setAttribute('aria-expanded', 'true');
}

function ocultarListaActividades() {
    const buscador = document.getElementById('actividad');
    const lista = document.getElementById('listaActividades');
    if (lista) lista.hidden = true;
    buscador?.setAttribute('aria-expanded', 'false');
}

function esNoAsegurableActividad(valor) {
    return String(valor ?? '').trim().toUpperCase() === 'NO ASEGURABLE';
}

function actualizarActividadEconomica(indice) {
    const actividad = actividadesEconomicas[Number(indice)] || null;
    const buscador = document.getElementById('actividad');
    if (!actividad) return;
    if (buscador) buscador.value = actividad.field_1 || actividad.Title || '';
    estado.poliza.actividad = actividad?.field_1 || '';
    estado.poliza.actividadDetalle = actividad;
    actualizarCoberturasPorActividad();
    guardarEstado();

    if (actividad && esNoAsegurableActividad(actividad.field_3)) {
        mostrarAlertaRango('La actividad seleccionada no es asegurable.', document.getElementById('actividad'), 'Actividad no asegurable');
    }
    ocultarListaActividades();
}

function actualizarCoberturasPorActividad() {
    const actividad = estado.poliza.actividadDetalle;
    coberturasDisponibles = catalogoCoberturasCompleto.filter(cobertura => {
        const campo = CAMPOS_ACTIVIDAD_POR_COBERTURA[cobertura.codigo];
        return !campo || !esNoAsegurableActividad(actividad?.[campo]);
    });
    const codigosPermitidos = new Set(coberturasDisponibles.map(cobertura => cobertura.codigo));
    estado.coberturasCatalogo = estado.coberturasCatalogo.filter(cobertura => codigosPermitidos.has(cobertura.codigo));
    estado.asegurados.forEach(asegurado => {
        asegurado.coberturas = (asegurado.coberturas || []).filter(cobertura => codigosPermitidos.has(cobertura.codigo));
    });
    estado.subgrupos.forEach(subgrupo => {
        subgrupo.coberturas = (subgrupo.coberturas || []).filter(codigo => codigosPermitidos.has(codigo));
    });
    renderizarTablaCoberturas();
    renderizarAmparosDisponibles();
    recalcularTodo();
}

function validarActividadAsegurable() {
    if (!estado.poliza.actividad) {
        mostrarAlertaRango('Selecciona una actividad económica antes de continuar.', document.getElementById('actividad'), 'Actividad económica requerida');
        return false;
    }
    if (esNoAsegurableActividad(estado.poliza.actividadDetalle?.field_3)) {
        mostrarAlertaRango('La actividad seleccionada no es asegurable para Vida. Selecciona otra actividad económica para continuar con la cotización.', document.getElementById('actividad'), 'Actividad no asegurable');
        return false;
    }
    return true;
}

function validarSiniestralidadRequerida() {
    if (estado.poliza.aplicaCredibilidad !== true) return true;

    const usaDetalle = estado.poliza.detalleSiniestrosCobertura === true;
    const lista = estado.poliza.siniestrosPorCobertura || [];
    const campoTotal = document.getElementById('valorSiniestrosTotales');
    const campoAnos = document.getElementById('anosExposicion');
    const informado = estado.poliza.siniestrosInformados === true;
    const anos = Number(estado.poliza.anosExposicion) || 0;

    if (!informado) {
        let campoInvalido = campoTotal;
        let mensaje = 'Diligencia el valor de siniestros totales antes de continuar. Si no hubo siniestros, ingresa $ 0.';
        if (usaDetalle) {
            const filaVacia = Array.from(document.querySelectorAll('#listaSiniestrosCobertura input[data-codigo]:not(:disabled)'))
                .find(campo => obtenerValorMonetario(campo.value) === null);
            campoInvalido = filaVacia || document.querySelector('#listaSiniestrosCobertura input[data-codigo-check]');
            mensaje = lista.length === 0
                ? 'Marca al menos una agrupación con información siniestral y diligencia su valor antes de continuar.'
                : 'Diligencia el valor de siniestros de cada agrupación marcada. Si no hubo siniestros, ingresa $ 0.';
        }
        campoTotal?.classList.add('campo-invalido');
        mostrarAlertaRango(mensaje, campoInvalido, 'Información de siniestralidad requerida');
        return false;
    }

    campoTotal?.classList.remove('campo-invalido');
    campoAnos?.classList.toggle('campo-invalido', anos <= 0);
    if (anos > 0) return true;

    mostrarAlertaRango('Diligencia una cantidad de años de exposición mayor a 0 antes de continuar.', campoAnos, 'Información de siniestralidad requerida');
    return false;
}

function obtenerRecargoPorActividad(cobertura) {
    const codigo = String(cobertura?.codigo || '').toUpperCase();
    const campo = CAMPOS_ACTIVIDAD_POR_COBERTURA[codigo];
    const valor = campo ? estado.poliza.actividadDetalle?.[campo] : null;
    const recargo = Number(String(valor ?? '').replace('%', '').replace(',', '.').trim());
    // La API entrega factores decimales: 1 equivale a 100% y 0.5 equivale a 50%.
    return Number.isFinite(recargo) ? recargo * 100 : 0;
}

function eliminarCobertura(codigo) {
    if (codigo === 'WET') {
        mostrarToast('El amparo Vida debe permanecer configurado.', 'warning');
        return;
    }
    mostrarConfirmacionCotizador({
        titulo: 'Eliminar cobertura',
        mensaje: '¿Deseas eliminar esta cobertura? Se eliminará de todos los asegurados.',
        textoConfirmar: 'Eliminar',
        accion: () => {
            estado.coberturasCatalogo = estado.coberturasCatalogo.filter(c => c.codigo !== codigo);

            estado.asegurados.forEach(a => {
                a.coberturas = a.coberturas.filter(c => c.codigo !== codigo);
            });

            recalcularTodo();
            mostrarToast('Cobertura eliminada', 'success');
        }
    });
}

/* ============================================================
   SECCIÓN 6: CÁLCULO DE PRIMAS
   ============================================================ */

function obtenerTasaApiCobertura(cobertura, edad, deducible = null) {
    const codigoAmparo = String(cobertura.codigoAmparo ?? '').replace(/\.0$/, '');
    if (String(cobertura.codigo || '').toUpperCase() === COBERTURA_RENTA_INCAPACIDAD) {
        return deducible ? estado.tasasPorCoberturaEdadDeducible?.[`${codigoAmparo}-${Number(edad)}-${deducible}`] : undefined;
    }
    return estado.tasasPorCoberturaEdad?.[`${codigoAmparo}-${Number(edad)}`];
}

function calcularPrimaCobertura(cobertura, valorAsegurado, edad, deducible = null, plan = null) {
    const tasaPura = obtenerTasaPuraConRecargoOcupacional(cobertura, edad, deducible, plan);
    if (tasaPura === undefined) return 0;
    const tasaRecargada = aplicarRecargoATasa(tasaPura);
    const prima = valorAsegurado * tasaRecargada;
    return Math.round(prima * 100) / 100;
}

function aplicarRecargoATasa(tasaPura) {
    const factorGasto = obtenerRecargoComercial().total / 100;
    return factorGasto >= 1 ? Number(tasaPura) : Number(tasaPura) / (1 - factorGasto);
}

function obtenerRecargoComercial() {
    const canalNormalizado = normalizarCanalComercial(estado.poliza.canalComercial);
    const esPromotora = canalNormalizado === 'PROMOTORAS';
    const canal = canalNormalizado || 'SUCURSALES';
    const comision = Math.min(Math.max(Math.round(Number(estado.poliza.comision) || 10), 10), 30);
    const honorarioPromotora = esPromotora
        ? Math.min(Math.max(Number(estado.poliza.honorarioPromotora) || 0, 0), 10)
        : 0;
    const retorno = Math.min(Math.max(Number(estado.poliza.retorno) || 0, 0), 30);
    const costoContrato = 1.64;
    const gastoAdministracion = esPromotora ? 8 : 13;
    const utilidad = 1.6;
    const iva = (comision + honorarioPromotora + retorno) * 0.19;
    const total = comision + honorarioPromotora + retorno + costoContrato + iva + gastoAdministracion + utilidad;

    return { canal, esPromotora, comision, honorarioPromotora, retorno, costoContrato, iva, gastoAdministracion, utilidad, total };
}

function esCoberturaVida(cobertura) {
    return ['WET', 'VID', 'VIDA'].includes(String(cobertura?.codigo || '').toUpperCase());
}

function obtenerTasaPuraCobertura(asegurado, cobertura, deducible = null) {
    const plan = estado.planes.find(item => item.id === asegurado.planId);
    return obtenerTasaPuraConRecargoOcupacional(cobertura, asegurado.edad, deducible, plan);
}

function obtenerTasaPuraConRecargoOcupacional(cobertura, edad, deducible = null, plan = null) {
    const tasaApi = obtenerTasaApiCobertura(cobertura, edad, deducible);
    if (String(cobertura.codigo || '').toUpperCase() === COBERTURA_RENTA_INCAPACIDAD && tasaApi === undefined) return undefined;
    const tasaBase = tasaApi !== undefined
        ? Number(tasaApi)
        : Number(cobertura.tasa ?? cobertura.tasaBase ?? TASA_BASE_SISTEMA) * obtenerFactorEdad(edad) / 100;
    // Cáncer in Situ y la extraprima por ocupación se incorporan a la tasa
    // pura; el recargo comercial se aplica únicamente después de esta etapa.
    const tasaPuraConCancerInSitu = agregarRecargoCancerInSituATasaPura(tasaBase, plan, cobertura);
    return tasaPuraConCancerInSitu * (1 + (obtenerRecargoPorActividad(cobertura) / 100));
}

function esCoberturaEnfermedadesGraves(codigo) {
    return COBERTURAS_ENFERMEDADES_GRAVES.includes(String(codigo || '').toUpperCase());
}

function obtenerFactorEnfermedadesGraves(plan, codigo) {
    const factor = Number(plan?.factoresEnfermedadesGraves?.[codigo]);
    return FACTORES_ENFERMEDADES_GRAVES.includes(factor) ? factor : FACTOR_ENFERMEDADES_GRAVES_POR_DEFECTO;
}

function obtenerRecargoTasaCancerInSitu(plan, cobertura) {
    const codigo = String(cobertura?.codigo || '').toUpperCase();
    if (!esCoberturaEnfermedadesGraves(codigo) || !plan?.cancerInSituPorCobertura?.[codigo]) return 0;
    return TASA_CANCER_IN_SITU
        * (obtenerFactorEnfermedadesGraves(plan, codigo) / FACTOR_REFERENCIA_CANCER_IN_SITU)
        * RECARGO_CANCER_IN_SITU;
}

function agregarRecargoCancerInSituATasaPura(tasaPura, plan, cobertura) {
    return Number(tasaPura) + obtenerRecargoTasaCancerInSitu(plan, cobertura);
}

function obtenerTasaBaseConCancerInSitu(cobertura, edad, deducible = null, plan = null) {
    const tasaApi = obtenerTasaApiCobertura(cobertura, edad, deducible);
    const tasaBase = tasaApi ?? cobertura.tasa ?? cobertura.tasaBase ?? 0;
    return agregarRecargoCancerInSituATasaPura(tasaBase, plan, cobertura);
}

function obtenerCalculoCredibilidad() {
    if (estado.poliza.aplicaCredibilidad !== true || estado.poliza.siniestrosInformados !== true) return null;

    const anosExposicion = Number(estado.poliza.anosExposicion);
    const siniestrosTotales = Number(estado.poliza.valorSiniestrosTotales);
    if (!Number.isFinite(anosExposicion) || anosExposicion <= 0 || !Number.isFinite(siniestrosTotales) || siniestrosTotales < 0) return null;

    // Escenario 1: la siniestralidad se conoce desglosada por grupo de cobertura.
    // Escenario 2: solo se conoce el total de la cuenta.
    const usaDetalle = estado.poliza.detalleSiniestrosCobertura === true;
    const siniestrosPorGrupo = new Map((estado.poliza.siniestrosPorCobertura || [])
        .filter(item => item && item.valor !== null && item.valor !== undefined)
        .map(item => [item.codigo, Number(item.valor) || 0]));

    // Solo participan asegurados elegibles (en Mixta/Voluntaria, el Afiliado
    // principal) y coberturas que pertenezcan a un grupo con credibilidad.
    // Los familiares no entran en la siniestralidad esperada ni en los pesos.
    const coberturas = new Map();
    const codigosPorPlan = new Map();
    estado.asegurados.forEach(asegurado => {
        if (!esAseguradoElegibleCredibilidad(asegurado)) return;
        const plan = estado.planes.find(item => item.id === asegurado.planId);
        if (!plan) return;
        if (!codigosPorPlan.has(plan.id)) {
            codigosPorPlan.set(plan.id, new Set(obtenerCoberturasPlan(plan).map(cobertura => cobertura.codigo)));
        }
        const codigosPlan = codigosPorPlan.get(plan.id);
        (asegurado.coberturas || []).filter(cobertura => cobertura.activa && codigosPlan.has(cobertura.codigo)).forEach(cobertura => {
            const grupo = obtenerGrupoCredibilidad(cobertura.codigo);
            if (!grupo || (!usaDetalle && grupo.soloDetallado)) return;

            const coberturaCatalogo = estado.coberturasCatalogo.find(item => item.codigo === cobertura.codigo) || cobertura;
            const valorAsegurado = calcularValorAseguradoCobertura(coberturaCatalogo, asegurado);
            const tasaPura = obtenerTasaPuraCobertura(asegurado, cobertura, obtenerDeducibleCoberturaPlan(plan, cobertura.codigo));
            if (valorAsegurado === null || valorAsegurado <= 0 || !Number.isFinite(tasaPura)) return;

            const item = coberturas.get(cobertura.codigo) || {
                codigo: cobertura.codigo,
                nombre: coberturaCatalogo.nombre || cobertura.nombre || cobertura.codigo,
                grupo: grupo.codigo,
                nombreGrupo: grupo.nombre,
                z6: grupo.z6,
                cantidadAsegurados: 0,
                valorAsegurado: 0,
                siniestralidadEsperada: 0
            };
            item.cantidadAsegurados += 1;
            item.valorAsegurado += valorAsegurado;
            item.siniestralidadEsperada += tasaPura * valorAsegurado;
            coberturas.set(cobertura.codigo, item);
        });
    });
    if (coberturas.size === 0) return null;

    const esperadaPorGrupo = new Map();
    let esperadaTotal = 0;
    coberturas.forEach(item => {
        esperadaPorGrupo.set(item.grupo, (esperadaPorGrupo.get(item.grupo) || 0) + item.siniestralidadEsperada);
        esperadaTotal += item.siniestralidadEsperada;
    });

    let hayCredibilidad = false;
    coberturas.forEach(item => {
        const observadaBase = usaDetalle ? siniestrosPorGrupo.get(item.grupo) : siniestrosTotales;
        const esperadaBase = usaDetalle ? esperadaPorGrupo.get(item.grupo) : esperadaTotal;
        // Cobertura sin siniestralidad observada para su grupo: conserva el cálculo teórico.
        item.aplicaCredibilidad = observadaBase !== undefined && esperadaBase > 0 && item.siniestralidadEsperada > 0;
        item.tasaTeorica = item.siniestralidadEsperada / item.valorAsegurado;
        if (!item.aplicaCredibilidad) return;

        hayCredibilidad = true;
        item.peso = item.siniestralidadEsperada / esperadaBase;
        item.siniestralidadObservada = observadaBase * item.peso;
        item.tasaReal = item.siniestralidadObservada / (item.valorAsegurado * anosExposicion);
        item.factorZ = Math.min(1, Math.sqrt((item.cantidadAsegurados * anosExposicion) / item.z6));
        item.tasaPuraCredibilidad = (item.tasaReal * item.factorZ) + ((1 - item.factorZ) * item.tasaTeorica);
        item.incrementoDisminucion = (item.tasaPuraCredibilidad / item.tasaTeorica) - 1;
    });
    if (!hayCredibilidad) return null;

    return { escenario: usaDetalle ? 1 : 2, anosExposicion, siniestrosTotales, coberturas };
}

function esPolizaPatronal() {
    return estado.poliza.modalidadPlan === 'Patronal (No Contributiva)';
}

// Patronal no aplica el filtro de Afiliado principal. En Mixta y Voluntaria
// (mismo tratamiento) solo el Afiliado principal puede recibir credibilidad.
function esAseguradoElegibleCredibilidad(asegurado) {
    return esPolizaPatronal() || esAfiliadoPrincipal(asegurado);
}

function esAfiliadoPrincipal(asegurado) {
    return asegurado?.tipoAsegurado === 'Afiliado principal';
}

// En Voluntaria y Mixta la credibilidad aplica por plan solo a Afiliados
// principales; por eso un plan nunca mezcla principales con otros parentescos.
function debeSepararPrincipalesDeFamiliares() {
    return esModalidadContributiva();
}

// Plan creado exclusivamente para parentescos distintos de Afiliado principal.
function esPlanSoloFamiliares(plan) {
    return Boolean(plan?.soloFamiliares);
}

function obtenerPlanesConMezclaPrincipalFamiliares() {
    if (!debeSepararPrincipalesDeFamiliares()) return [];
    return estado.planes.filter(plan => {
        const integrantes = (plan.asegurados || [])
            .map(id => estado.asegurados.find(asegurado => asegurado.id === id))
            .filter(Boolean);
        return integrantes.some(esAfiliadoPrincipal) && integrantes.some(asegurado => !esAfiliadoPrincipal(asegurado));
    });
}

function obtenerGrupoCredibilidad(codigoCobertura) {
    const codigo = String(codigoCobertura || '').toUpperCase();
    return AGRUPACIONES_SINIESTROS.find(grupo => grupo.codigos.includes(codigo)) || null;
}

// Tasa comercial con credibilidad de la cobertura para el asegurado; undefined
// si no aplica y debe conservarse el cálculo teórico. El factor de gasto se
// aplica con la misma función que la tasa teórica.
function obtenerTasaComercialConCredibilidadCobertura(asegurado, codigoCobertura, calculo = obtenerAjustesCredibilidad()) {
    if (!calculo || !esAseguradoElegibleCredibilidad(asegurado)) return undefined;
    const item = calculo.coberturas.get(codigoCobertura);
    return item?.aplicaCredibilidad ? aplicarRecargoATasa(item.tasaPuraCredibilidad) : undefined;
}

function obtenerFactorRecargoActividadCredibilidad(planes) {
    const totalesPorCobertura = new Map();

    planes.forEach(plan => {
        obtenerCoberturasPlan(plan).forEach(cobertura => {
            const total = totalesPorCobertura.get(cobertura.codigo) || {
                cobertura,
                valorAsegurado: 0
            };
            plan.asegurados.forEach(aseguradoId => {
                const asegurado = estado.asegurados.find(item => item.id === aseguradoId);
                if (!asegurado) return;
                const valorAsegurado = calcularValorAseguradoCobertura(cobertura, asegurado);
                if (Number.isFinite(valorAsegurado) && valorAsegurado > 0) {
                    total.valorAsegurado += valorAsegurado;
                }
            });
            totalesPorCobertura.set(cobertura.codigo, total);
        });
    });

    const valorAseguradoTotal = [...totalesPorCobertura.values()]
        .reduce((total, item) => total + item.valorAsegurado, 0);
    if (valorAseguradoTotal <= 0) {
        return { factor: 1, recargoPonderado: 0, valorAseguradoTotal: 0, coberturas: [] };
    }

    const coberturas = [...totalesPorCobertura.values()].map(({ cobertura, valorAsegurado }) => {
        const participacion = valorAsegurado / valorAseguradoTotal;
        const recargo = obtenerRecargoPorActividad(cobertura) / 100;
        return {
            codigo: cobertura.codigo,
            nombre: cobertura.nombre || cobertura.codigo,
            valorAsegurado,
            participacion,
            recargo,
            contribucion: participacion * recargo
        };
    });
    const recargoPonderado = coberturas.reduce((total, cobertura) => total + cobertura.contribucion, 0);

    return {
        factor: 1 + recargoPonderado,
        recargoPonderado,
        valorAseguradoTotal,
        coberturas
    };
}

let cacheCredibilidad = null;

// Mientras dura una operación de recálculo, el resultado de la credibilidad
// se calcula una sola vez en lugar de repetirlo por cada asegurado.
function conCacheCredibilidad(funcion) {
    if (cacheCredibilidad) return funcion();
    cacheCredibilidad = { calculado: false, valor: null };
    try {
        return funcion();
    } finally {
        cacheCredibilidad = null;
    }
}

function obtenerAjustesCredibilidad() {
    if (cacheCredibilidad?.calculado) return cacheCredibilidad.valor;
    const valor = obtenerCalculoCredibilidad();
    if (cacheCredibilidad) {
        cacheCredibilidad.calculado = true;
        cacheCredibilidad.valor = valor;
    }
    return valor;
}

function calcularPrimaIndividual(asegurado) {
    let prima = 0;
    const plan = estado.planes.find(item => item.id === asegurado.planId);
    const ajustesCredibilidad = obtenerAjustesCredibilidad();
    const codigosPlan = plan ? new Set(obtenerCoberturasPlan(plan).map(cobertura => cobertura.codigo)) : null;
    asegurado.coberturas.filter(cobertura => !codigosPlan || codigosPlan.has(cobertura.codigo)).forEach(cob => {
        const coberturaCatalogo = estado.coberturasCatalogo.find(item => item.codigo === cob.codigo) || cob;
        const valorAsegurado = calcularValorAseguradoCobertura(coberturaCatalogo, asegurado);
        if (cob.activa && valorAsegurado !== null && valorAsegurado > 0) {
            const tasaCredibilidad = obtenerTasaComercialConCredibilidadCobertura(asegurado, cob.codigo, ajustesCredibilidad);
            prima += tasaCredibilidad !== undefined
                ? Math.round(valorAsegurado * tasaCredibilidad * 100) / 100
                : calcularPrimaCobertura(
                    { codigo: cob.codigo, codigoAmparo: cob.codigoAmparo, tasa: cob.tasa },
                    valorAsegurado,
                    asegurado.edad,
                    obtenerDeducibleCoberturaPlan(plan, cob.codigo),
                    plan
                );
        }
    });
    asegurado.primaIndividual = Math.round(prima * 100) / 100;
    return asegurado.primaIndividual;
}

function calcularPrimaTotal() {
    let total = 0;
    estado.asegurados.forEach(a => {
        total += calcularPrimaIndividual(a);
    });
    return Math.round(total * 100) / 100;
}

function obtenerFactorEdad(edad) {
    const e = parseInt(edad);
    if (e < 26) return CONFIG.FACTORES_EDAD['18-25'];
    if (e < 36) return CONFIG.FACTORES_EDAD['26-35'];
    if (e < 46) return CONFIG.FACTORES_EDAD['36-45'];
    if (e < 56) return CONFIG.FACTORES_EDAD['46-55'];
    if (e < 66) return CONFIG.FACTORES_EDAD['56-65'];
    return CONFIG.FACTORES_EDAD['65+'];
}

function obtenerFactorOcupacional(ocupacion) {
    return CONFIG.FACTORES_OCUPACION[ocupacion] || 1.0;
}

/* ============================================================
   SECCIÓN 7: IDENTIFICACIÓN DE SUBGRUPOS
   ============================================================ */

function identificarSubgrupos() {
    estado.subgrupos = [];
    const subgruposMap = new Map();

    estado.asegurados.forEach(asegurado => {
        // Crear clave basada en coberturas activas
        const coberturasActivas = asegurado.coberturas
            .filter(c => c.activa)
            .map(c => c.codigo)
            .sort()
            .join(',');

        if (!subgruposMap.has(coberturasActivas)) {
            subgruposMap.set(coberturasActivas, {
                id: generarUUID(),
                coberturas: coberturasActivas,
                asegurados: [],
                planes: []
            });
        }

        const subgrupo = subgruposMap.get(coberturasActivas);
        subgrupo.asegurados.push(asegurado.id);
        asegurado.subgrupoId = subgrupo.id;
    });

    estado.subgrupos = Array.from(subgruposMap.values());
    identificarPlanes();
}

/* ============================================================
   SECCIÓN 8: IDENTIFICACIÓN DE PLANES
   ============================================================ */

function identificarPlanes() {
    estado.planes = [];
    const planesMap = new Map();

    estado.asegurados.forEach(asegurado => {
        // Los valores asegurados son individuales y no generan planes nuevos.
        // Solo la combinación de coberturas define el plan dentro del subgrupo.
        const coberturas = asegurado.coberturas
            .filter(c => c.activa)
            .map(c => c.codigo)
            .sort()
            .join('|');

        const planId = `${asegurado.subgrupoId}_${coberturas}`;

        if (!planesMap.has(planId)) {
            planesMap.set(planId, {
                id: planId,
                subgrupoId: asegurado.subgrupoId,
                coberturas: coberturas,
                asegurados: [],
                primaTotal: 0
            });
        }

        const plan = planesMap.get(planId);
        plan.asegurados.push(asegurado.id);
        asegurado.planId = plan.id;
    });

    estado.planes = Array.from(planesMap.values());

    // Calcular prima total por plan
    const aseguradosPorId = new Map(estado.asegurados.map(a => [a.id, a]));
    conCacheCredibilidad(() => {
        estado.planes.forEach(plan => {
            plan.primaTotal = plan.asegurados
                .reduce((sum, id) => {
                    const asegurado = aseguradosPorId.get(id);
                    return sum + (asegurado ? calcularPrimaIndividual(asegurado) : 0);
                }, 0);
        });
    });
}

/* ============================================================
   SECCIÓN 9: ANÁLISIS DE COMPLEJIDAD
   ============================================================ */

function analizarComplejidad() {
    const nivelComplejidad = calcularNivelComplejidad();
    const reglas = evaluarReglas();

    return {
        nivel: nivelComplejidad,
        reglas: reglas,
        recomendaciones: []
    };
}

function calcularNivelComplejidad() {
    const numSubgrupos = estado.subgrupos.length;
    const numPlanes = estado.planes.length;
    const planesUnicos = estado.planes.filter(p => p.asegurados.length === 1).length;
    const numAsegurados = estado.asegurados.length;

    const puntos = {
        subgrupos: numSubgrupos > 6 ? 30 : numSubgrupos > 3 ? 15 : 5,
        planes: numPlanes > 15 ? 30 : numPlanes > 8 ? 15 : 5,
        planesUnicos: planesUnicos / numPlanes > 0.3 ? 20 : 10,
        asxplan: numAsegurados > 0 ? Math.min(Math.floor((numAsegurados / numPlanes) / 3), 20) : 5
    };

    const total = puntos.subgrupos + puntos.planes + puntos.planesUnicos + puntos.asxplan;

    if (total > 60) return 'Alto';
    if (total > 35) return 'Medio';
    return 'Bajo';
}

function evaluarReglas() {
    const reglas = [];
    const { maxSubgrupos, maxPlanesPorSubgrupo, maxPlanes } = CONFIG.REGLAS_COMPLEJIDAD;

    if (estado.subgrupos.length > maxSubgrupos) {
        reglas.push({
            tipo: 'error',
            mensaje: `Máximo ${maxSubgrupos} subgrupos: tienes ${estado.subgrupos.length}`
        });
    }

    if (estado.planes.length > maxPlanes) {
        reglas.push({
            tipo: 'error',
            mensaje: `Máximo ${maxPlanes} planes: tienes ${estado.planes.length}`
        });
    }

    // Verificar planes únicos (1 asegurado)
    const planesUnicos = estado.planes.filter(p => p.asegurados.length === 1).length;
    if (planesUnicos > estado.planes.length * 0.3) {
        reglas.push({
            tipo: 'warning',
            mensaje: `${planesUnicos} planes con 1 solo asegurado (${Math.round(planesUnicos/estado.planes.length*100)}%)`
        });
    }

    return reglas;
}

/* ============================================================
   SECCIÓN 10: GENERACIÓN DE SUGERENCIAS
   ============================================================ */

function generarSugerencias() {
    estado.sugerencias = [];

    // 1. Valores redondeados
    const sugerenciasValores = sugerirValoresRedondeados();
    if (sugerenciasValores.length > 0) {
        estado.sugerencias.push({
            tipo: 'valores',
            titulo: 'Optimizar Valores',
            sugerencias: sugerenciasValores
        });
    }

    // 2. Agrupación
    const sugerenciasAgrupacion = sugerirAgrupacion();
    if (sugerenciasAgrupacion.length > 0) {
        estado.sugerencias.push({
            tipo: 'agrupacion',
            titulo: 'Simplificar Agrupación',
            sugerencias: sugerenciasAgrupacion
        });
    }

    // 3. Planes únicos
    const sugerenciasPlanes = detectarPlanesUnicos();
    if (sugerenciasPlanes.length > 0) {
        estado.sugerencias.push({
            tipo: 'planes',
            titulo: 'Consolidar Planes',
            sugerencias: sugerenciasPlanes
        });
    }

    // 4. Coberturas frecuentes
    const sugerenciasCoberturas = detectarCoberturasPocFrecuentes();
    if (sugerenciasCoberturas.length > 0) {
        estado.sugerencias.push({
            tipo: 'coberturas',
            titulo: 'Revisar Coberturas',
            sugerencias: sugerenciasCoberturas
        });
    }

    return estado.sugerencias;
}

function sugerirValoresRedondeados() {
    const sugerencias = [];
    const tolerance = 0.05; // 5%

    estado.asegurados.forEach((asegurado, idx) => {
        asegurado.coberturas.forEach(cob => {
            if (cob.activa && cob.valorAsegurado > 0) {
                const redondeado = Math.ceil(cob.valorAsegurado / 1000000) * 1000000;
                const diferencia = Math.abs(redondeado - cob.valorAsegurado) / cob.valorAsegurado;

                if (diferencia > tolerance && diferencia < 0.15) {
                    sugerencias.push({
                        asegurado: asegurado.numeroDocumento,
                        cobertura: cob.nombre,
                        actual: formatearDinero(cob.valorAsegurado),
                        sugerido: formatearDinero(redondeado),
                        ahorro: formatearDinero(Math.abs(redondeado - cob.valorAsegurado))
                    });
                }
            }
        });
    });

    return sugerencias.slice(0, 5); // Máximo 5 sugerencias
}

function sugerirAgrupacion() {
    const sugerencias = [];

    // Buscar planes con valores muy similares
    for (let i = 0; i < estado.planes.length; i++) {
        for (let j = i + 1; j < estado.planes.length; j++) {
            const p1 = estado.planes[i];
            const p2 = estado.planes[j];

            if (p1.subgrupoId === p2.subgrupoId) {
                const diferencia = Math.abs(p1.primaTotal - p2.primaTotal) / Math.max(p1.primaTotal, p2.primaTotal);

                if (diferencia < 0.1 && diferencia > 0) { // 10% de diferencia
                    sugerencias.push({
                        plan1: p1.coberturas,
                        plan2: p2.coberturas,
                        diferencia: Math.round(diferencia * 100) + '%',
                        consolidadoPrimaTotal: Math.round((p1.primaTotal + p2.primaTotal) * 100) / 100
                    });
                }
            }
        }
    }

    return sugerencias;
}

function detectarPlanesUnicos() {
    const sugerencias = [];

    estado.planes.forEach(plan => {
        if (plan.asegurados.length === 1) {
            const asegurado = estado.asegurados.find(a => a.id === plan.asegurados[0]);
            sugerencias.push({
                asegurado: asegurado.numeroDocumento,
                plan: plan.coberturas,
                prima: formatearDinero(plan.primaTotal),
                razon: 'Plan aplicable solo a 1 asegurado - Evalúa su necesidad'
            });
        }
    });

    return sugerencias;
}

function detectarCoberturasPocFrecuentes() {
    const sugerencias = [];
    const totalAsegurados = estado.asegurados.length;

    estado.coberturasCatalogo.forEach(cobertura => {
        const conCobertura = estado.asegurados.filter(a =>
            a.coberturas.find(c => c.codigo === cobertura.codigo && c.activa)
        ).length;

        const porcentaje = (conCobertura / totalAsegurados) * 100;

        if (conCobertura > 0 && porcentaje < 20 && !cobertura.obligatoria) {
            sugerencias.push({
                cobertura: cobertura.nombre,
                asegurados: conCobertura + ' de ' + totalAsegurados,
                porcentaje: Math.round(porcentaje) + '%',
                razon: 'Cobertura poco frecuente - Considera si debe ser opcional'
            });
        }
    });

    return sugerencias;
}

/* ============================================================
   SECCIÓN 11: IMPORT/EXPORT CSV
   ============================================================ */

function importarCSV(evento) {
    const archivo = evento.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = (e) => {
        try {
            const contenido = e.target.result;
            const lineas = contenido.trim().split('\n');
            
            if (lineas.length < 2) {
                mostrarToast('Archivo vacío o inválido', 'error');
                return;
            }

            // Saltar encabezado
            const nuevosAsegurados = [];
            const documentosEnArchivo = new Set();
            for (let i = 1; i < lineas.length; i++) {
                const campos = lineas[i].split(',').map(c => c.trim());
                
                if (campos.length < 5) continue;

                const asegurado = {
                    id: generarUUID(),
                    tipoDocumento: campos[0] || 'Cédula',
                    numeroDocumento: campos[1],
                    nombreCompleto: campos[2],
                    edad: parseInt(campos[3]) || 0,
                    sexo: campos[4] || 'Masculino',
                    ocupacion: campos[5] || 'Administrativo',
                    salario: 0,
                    coberturas: generarCoberturasPorDefecto(parsearValorAsegurado(campos[6])),
                    subgrupoId: null,
                    planId: null,
                    primaIndividual: 0
                };

                // Validar
                const valEdad = validarEdad(asegurado.edad);
                const llaveDocumento = `${asegurado.tipoDocumento}|${asegurado.numeroDocumento}`;
                const documentoValido = asegurado.numeroDocumento && !documentosEnArchivo.has(llaveDocumento);

                if (documentoValido && valEdad.valido) {
                    nuevosAsegurados.push(asegurado);
                    documentosEnArchivo.add(llaveDocumento);
                }
            }

            if (nuevosAsegurados.length < CONFIG.REGLAS_COMPLEJIDAD.minAsegurados) {
                mostrarAlertaRango(
                    `La base contiene ${nuevosAsegurados.length} asegurado(s) válido(s). Para continuar, debes cargar al menos ${CONFIG.REGLAS_COMPLEJIDAD.minAsegurados} asegurados. No se agregaron registros.`,
                    null,
                    'Cantidad mínima de asegurados'
                );
                evento.target.value = '';
                return;
            }

            reemplazarBaseAsegurados(nuevosAsegurados);
            recalcularTodo();
            mostrarToast(`${nuevosAsegurados.length} asegurados importados correctamente. La base anterior fue reemplazada.`, 'success');
        } catch (err) {
            mostrarToast('Error al importar: ' + err.message, 'error');
        }
    };

    lector.readAsText(archivo);
}

function exportarAsegurados() {
    let csv = 'Tipo Doc,#Documento,Nombre,Edad,Sexo,Ocupación,Valor Asegurado (COP),Prima Individual\n';
    
    estado.asegurados.forEach(a => {
        const prima = a.primaIndividual || 0;
        csv += `${a.tipoDocumento},${a.numeroDocumento},${a.nombreCompleto},${a.edad},${a.sexo},${a.ocupacion},${obtenerValorAseguradoBase(a)},${prima}\n`;
    });

    descargarCSV(csv, 'asegurados.csv');
}

async function exportarAseguradosExcel() {
    if (typeof ExcelJS === 'undefined') {
        mostrarToast('La librería Excel no está disponible. Verifica tu conexión.', 'error');
        return;
    }

    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet('Asegurados');
    const incluirAseguradoPrincipal = esModalidadContributiva();
    hoja.addRow(['Numero_Documento', 'Tipo_Asegurado', 'Edad', 'Valor_Asegurado_COP', 'Grupo', ...(incluirAseguradoPrincipal ? ['Asegurado_Principal'] : [])]);
    estado.asegurados.forEach(asegurado => {
        hoja.addRow([
            String(asegurado.numeroDocumento || ''),
            asegurado.tipoAsegurado || '',
            Number(asegurado.edad) || '',
            obtenerValorAseguradoBase(asegurado) || '',
            asegurado.grupo || '',
            ...(incluirAseguradoPrincipal ? [String(asegurado.aseguradoPrincipal || '')] : [])
        ]);
    });

    hoja.columns = [
        { width: 22 },
        { width: 20 },
        { width: 8 },
        { width: 22 },
        { width: 12 },
        ...(incluirAseguradoPrincipal ? [{ width: 24 }] : [])
    ];
    hoja.getColumn(1).numFmt = '@';
    if (incluirAseguradoPrincipal) hoja.getColumn(6).numFmt = '@';
    hoja.getColumn(4).numFmt = '#,##0';
    hoja.getRow(1).font = { bold: true };
    hoja.getRow(1).alignment = { horizontal: 'center' };
    hoja.views = [{ state: 'frozen', ySplit: 1 }];

    const contenido = await libro.xlsx.writeBuffer();
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([contenido], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }));
    enlace.download = 'Asegurados_VidaGrupo.xlsx';
    enlace.click();
    URL.revokeObjectURL(enlace.href);
    mostrarToast('Base de asegurados exportada en Excel.', 'success');
}

async function exportarRelacionAseguradosExcel() {
    if (typeof ExcelJS === 'undefined') {
        mostrarToast('La librería Excel no está disponible. Verifica tu conexión.', 'error');
        return;
    }
    if (!estado.asegurados.length) {
        mostrarToast('No hay asegurados para exportar.', 'warning');
        return;
    }

    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet('Relacion_Asegurados');
    const coberturasPorCodigo = new Map();
    estado.planes.forEach(plan => {
        obtenerCoberturasPlan(plan).forEach(cobertura => {
            if (!coberturasPorCodigo.has(cobertura.codigo)) {
                coberturasPorCodigo.set(cobertura.codigo, cobertura);
            }
        });
    });
    estado.asegurados.forEach(asegurado => {
        (asegurado.coberturas || []).forEach(cobertura => {
            if (cobertura.activa && !coberturasPorCodigo.has(cobertura.codigo)) {
                coberturasPorCodigo.set(cobertura.codigo, cobertura);
            }
        });
    });
    const coberturasRelacion = Array.from(coberturasPorCodigo.entries());
    const encabezados = [
        'Plan',
        'Numero_Documento',
        'Tipo_Asegurado',
        'Edad',
        'Documento_Asegurado_Principal',
        'Valor_Asegurado_Vida',
        'Prima total por persona',
        ...coberturasRelacion.map(([, cobertura]) =>
            `Prima ${obtenerNombreComercialCobertura(cobertura.codigo)}`
        )
    ];
    hoja.addRow(encabezados);

    estado.asegurados.forEach(asegurado => {
        const plan = estado.planes.find(item => item.id === asegurado.planId);
        const prima = calcularPrimaIndividual(asegurado);
        const ajustesCredibilidad = obtenerAjustesCredibilidad();
        const primasCobertura = coberturasRelacion.map(([codigo, coberturaCatalogo]) => {
            const coberturaAsegurado = (asegurado.coberturas || [])
                .find(cobertura => cobertura.codigo === codigo);
            if (!coberturaAsegurado?.activa) return 0;
            if (plan) {
                const estaEnPlan = obtenerCoberturasPlan(plan).some(cobertura => cobertura.codigo === codigo);
                if (!estaEnPlan) return 0;
            }

            const valorAsegurado = calcularValorAseguradoCobertura(coberturaCatalogo, asegurado);
            if (valorAsegurado === null || valorAsegurado <= 0) return 0;

            const cobertura = estado.coberturasCatalogo
                .find(item => item.codigo === codigo) || coberturaCatalogo;
            const deducible = obtenerDeducibleCoberturaPlan(plan, codigo);
            const tasaCredibilidad = obtenerTasaComercialConCredibilidadCobertura(asegurado, codigo, ajustesCredibilidad);
            if (tasaCredibilidad !== undefined) {
                return Math.round(valorAsegurado * tasaCredibilidad * 100) / 100;
            }

            const tasaComercial = obtenerTasaPorEdad(cobertura, asegurado.edad, deducible, plan);
            if (tasaComercial === undefined) return 0;
            return calcularPrimaCobertura(
                { codigo, codigoAmparo: cobertura.codigoAmparo, tasa: cobertura.tasa },
                valorAsegurado,
                asegurado.edad,
                deducible,
                plan
            );
        });
        hoja.addRow([
            plan?.nombre || '',
            String(asegurado.numeroDocumento || ''),
            asegurado.tipoAsegurado || '',
            Number(asegurado.edad) || '',
            esModalidadContributiva() ? String(asegurado.aseguradoPrincipal || '') : '',
            obtenerValorAseguradoBase(asegurado) || 0,
            Number(prima) || 0,
            ...primasCobertura
        ]);
    });

    hoja.columns = [
        { width: 18 },
        { width: 22 },
        { width: 22 },
        { width: 8 },
        { width: 30 },
        { width: 24 },
        { width: 24 },
        ...coberturasRelacion.map(() => ({ width: 24 }))
    ];
    hoja.getColumn(2).numFmt = '@';
    hoja.getColumn(5).numFmt = '@';
    hoja.getColumn(6).numFmt = '$ #,##0';
    hoja.getColumn(7).numFmt = '$ #,##0';
    coberturasRelacion.forEach((_, indice) => {
        hoja.getColumn(8 + indice).numFmt = '$ #,##0';
    });
    hoja.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    hoja.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1F4E78' }
    };
    hoja.getRow(1).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    hoja.views = [{ state: 'frozen', ySplit: 1 }];
    hoja.autoFilter = {
        from: 'A1',
        to: `${hoja.getColumn(encabezados.length).letter}${hoja.rowCount}`
    };

    const contenido = await libro.xlsx.writeBuffer();
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([contenido], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }));
    enlace.download = 'Relacion_Asegurados_VidaGrupo.xlsx';
    enlace.click();
    URL.revokeObjectURL(enlace.href);
    mostrarToast('Relación de asegurados exportada en Excel.', 'success');
}

function exportarSubgrupos() {
    let csv = 'Subgrupo,Coberturas,Cantidad Asegurados,Planes,Prima Total\n';
    
    estado.subgrupos.forEach(sg => {
        const planes = estado.planes.filter(p => p.subgrupoId === sg.id).length;
        const primaTotal = estado.asegurados
            .filter(a => a.subgrupoId === sg.id)
            .reduce((sum, a) => sum + a.primaIndividual, 0);

        csv += `${sg.id.substring(0, 8)},${sg.coberturas},${sg.asegurados.length},${planes},${primaTotal}\n`;
    });

    descargarCSV(csv, 'subgrupos.csv');
}

function exportarPlanes() {
    let csv = 'Plan,Subgrupo,Coberturas,Cantidad Asegurados,Prima Total\n';
    
    estado.planes.forEach(p => {
        csv += `${p.id.substring(0, 8)},${p.subgrupoId.substring(0, 8)},${p.coberturas},${p.asegurados.length},${p.primaTotal}\n`;
    });

    descargarCSV(csv, 'planes.csv');
}

function generarPlantillaCSV() {
    const plantilla = `Tipo Doc,#Documento,Nombre,Edad,Sexo,Ocupación,Valor_Asegurado_COP
Cédula,1234567890,Juan García,35,Masculino,Administrativo,72000000
Cédula,0987654321,María López,28,Femenino,Ejecutivo,120000000
Cédula,1122334455,Carlos Rodríguez,42,Masculino,Operario,60000000`;

    descargarCSV(plantilla, 'plantilla_asegurados.csv');
}

function descargarCSV(contenido, nombreArchivo) {
    const elemento = document.createElement('a');
    elemento.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(contenido));
    elemento.setAttribute('download', nombreArchivo);
    elemento.style.display = 'none';
    document.body.appendChild(elemento);
    elemento.click();
    document.body.removeChild(elemento);
    mostrarToast('Descarga iniciada', 'success');
}

/* ============================================================
   SECCIÓN 12: RENDERIZACIÓN DE UI
   ============================================================ */

function renderizarTablaCoberturas() {
    const tbody = document.querySelector('.table-editable tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    estado.coberturasCatalogo.forEach(cobertura => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td>${cobertura.codigo}</td>
            <td>${cobertura.codigoAmparo}</td>
            <td>${cobertura.nombre}</td>
            <td>${cobertura.obligatoria ? 'Sí' : 'No'}</td>
            <td>
                ${cobertura.codigo === 'WET' ? 'Amparo obligatorio' : `<button class="btn btn-small btn-danger" onclick="eliminarCobertura('${cobertura.codigo}')">Eliminar</button>`}
            </td>
        `;
        tbody.appendChild(fila);
    });

    renderizarAmparosDisponibles();
    renderizarPlanesSugeridos();
}

function renderizarPlanesSugeridos() {
    const container = document.getElementById('planesSugeridos');
    if (!container) return;

    container.innerHTML = PLANES_SUGERIDOS.map((plan, indice) => {
        const coberturas = plan.coberturas.map(buscarCoberturaPorReferencia);
        const faltantes = plan.coberturas.filter((referencia, posicion) => !coberturas[posicion]);
        const detalle = plan.coberturas
            .map((referencia, posicion) => coberturas[posicion]?.nombre || referencia)
            .join(' · ');
        return `
            <article style="border:1px solid var(--color-border,#d5dce8);border-radius:8px;padding:14px;background:#fff;">
                <strong>${plan.nombre}</strong>
                <p style="margin:8px 0;font-size:12px;line-height:1.45;color:var(--color-gray);">${detalle}</p>
                ${faltantes.length > 0
                    ? '<span style="font-size:12px;color:#a35b00;">No disponible para Core GW</span>'
                    : `<button class="btn btn-secondary btn-small" onclick="aplicarPlanSugerido(${indice + 1})">Agregar plan</button>`}
            </article>`;
    }).join('') + `
        <article class="plan-sugerido-personalizado">
            <span class="plan-sugerido-personalizado-icono" aria-hidden="true">+</span>
            <strong>¿Buscas otra opción?</strong>
            <p>Crea un plan a tu medida y elige sus coberturas.</p>
            <button class="btn btn-outline btn-small" type="button" onclick="abrirModalCrearPlan()">Crear plan personalizado</button>
        </article>`;
    renderizarResumenPlanesConfigurados();
}

function renderizarResumenPlanesConfigurados() {
    const container = document.getElementById('planesConfiguradosResumen');
    if (!container) return;

    if (estado.planes.length === 0) {
        container.innerHTML = '<p style="grid-column:1/-1;margin:0;color:var(--color-gray);font-size:13px;">Aún no has agregado planes.</p>';
        return;
    }

    container.innerHTML = estado.planes.map(plan => {
        const subgrupo = estado.subgrupos.find(item => item.id === plan.subgrupoId);
        const coberturas = ordenarCoberturasPorNombre((subgrupo?.coberturas || [])
            .map(codigo => {
                const cobertura = coberturasDisponibles.find(item => item.codigo === codigo);
                const deducible = obtenerDeducibleCoberturaPlan(plan, codigo);
                return {
                    codigo,
                    nombre: cobertura?.nombre || codigo,
                    deducible
                };
            }), true)
            .map(cobertura => cobertura.deducible
                ? `${cobertura.nombre} (Deducible: ${obtenerEtiquetaDeducible(cobertura.deducible)})`
                : cobertura.nombre);
        return `
            <article style="border:1px solid var(--color-border,#d5dce8);border-radius:8px;padding:14px;background:var(--color-light);">
                <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;">
                    <strong>${plan.nombre}</strong>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
                        <button class="btn btn-secondary btn-small" type="button" onclick="abrirModalEditarPlan('${plan.id}')">Editar plan</button>
                        <button class="btn btn-danger btn-small" type="button" onclick="eliminarPlan('${plan.id}')">Eliminar</button>
                    </div>
                </div>
                <p style="margin:10px 0 0;font-size:12px;line-height:1.5;color:var(--color-gray);">${coberturas.join(' · ')}</p>
            </article>`;
    }).join('');
}

function ordenarCoberturasPorNombre(coberturas, vidaPrimero = false) {
    return [...coberturas].sort((primera, segunda) => {
        if (vidaPrimero && primera.codigo === 'WET') return -1;
        if (vidaPrimero && segunda.codigo === 'WET') return 1;
        return String(primera.nombre || primera.codigo).localeCompare(
            String(segunda.nombre || segunda.codigo),
            'es',
            { sensitivity: 'base' }
        );
    });
}

function buscarCoberturaPorReferencia(referencia) {
    const referenciaNormalizada = normalizarTexto(referencia);
    if (referenciaNormalizada === 'vida') {
        return coberturasDisponibles.find(cobertura => cobertura.codigo === 'WET');
    }
    return coberturasDisponibles.find(cobertura =>
        normalizarTexto(cobertura.amparoResumido) === referenciaNormalizada
        || (cobertura.aliasesAmparoResumido || []).some(alias => normalizarTexto(alias) === referenciaNormalizada)
        || normalizarTexto(cobertura.nombre) === referenciaNormalizada
    );
}

function aplicarPlanSugerido(sugeridoId) {
    const sugerencia = PLANES_SUGERIDOS[sugeridoId - 1];
    if (!sugerencia) return;

    const coberturas = sugerencia.coberturas.map(buscarCoberturaPorReferencia);
    if (coberturas.some(cobertura => !cobertura)) {
        mostrarToast('Una o más coberturas del plan no están disponibles en el Core GW.', 'warning');
        return;
    }

    solicitarDeducibleParaCrearPlan(sugerencia.nombre, coberturas);
}

function siguienteNombrePlan() {
    const numeroPorLetra = letras => [...letras].reduce((total, letra) => total * 26 + letra.charCodeAt(0) - 64, 0) - 1;
    const ultimoNumero = estado.planes.reduce((maximo, plan) => {
        const coincidencia = String(plan.nombre || '').match(/^Plan\s+([A-Z]+)(?:\s|$)/i);
        return coincidencia ? Math.max(maximo, numeroPorLetra(coincidencia[1].toUpperCase())) : maximo;
    }, -1);
    let numero = ultimoNumero + 1;
    let letras = '';
    do {
        letras = String.fromCharCode(65 + (numero % 26)) + letras;
        numero = Math.floor(numero / 26) - 1;
    } while (numero >= 0);
    return `Plan ${letras}`;
}

function obtenerCoberturasExcluyentesSeleccionadas(codigos) {
    const seleccionadas = new Set(codigos);
    return GRUPOS_COBERTURAS_EXCLUYENTES
        .map(grupo => grupo.filter(codigo => seleccionadas.has(codigo)))
        .filter(grupo => grupo.length > 1);
}

function actualizarOpcionesExcluyentesPlan(contenedor) {
    if (!contenedor) return;

    const coberturaHospitalizacion = contenedor.querySelector(`input[value="${COBERTURA_RENTA_HOSPITALIZACION}"]`);
    const coberturaUci = contenedor.querySelector(`input[value="${COBERTURA_RENTA_HOSPITALIZACION_UCI}"]`);
    if (coberturaUci?.checked && coberturaHospitalizacion) coberturaHospitalizacion.checked = true;

    const seleccionadas = new Set(Array.from(contenedor.querySelectorAll('input:checked')).map(input => input.value));
    contenedor.querySelectorAll('input[type="checkbox"]').forEach(input => {
        const grupo = GRUPOS_COBERTURAS_EXCLUYENTES.find(item => item.includes(input.value));
        const incompatibleSeleccionada = grupo?.some(codigo => codigo !== input.value && seleccionadas.has(codigo));
        const etiqueta = input.closest('.cobertura-check-item');

        const esBaseHospitalizacionRequerida = input.value === COBERTURA_RENTA_HOSPITALIZACION && coberturaUci?.checked;
        input.disabled = input.value === 'WET' || Boolean(incompatibleSeleccionada) || Boolean(esBaseHospitalizacionRequerida);
        input.title = esBaseHospitalizacionRequerida
            ? 'Esta cobertura es obligatoria mientras esté seleccionada Renta por hospitalización en UCI.'
            : incompatibleSeleccionada ? 'No puede seleccionarse junto con la cobertura ya elegida.' : '';
        etiqueta?.classList.toggle('selected', input.checked);
        etiqueta?.classList.toggle('cobertura-excluida', Boolean(incompatibleSeleccionada));
        etiqueta?.setAttribute('aria-disabled', incompatibleSeleccionada ? 'true' : 'false');
    });

    COBERTURAS_ENFERMEDADES_GRAVES.forEach(codigo => {
        const checkbox = contenedor.querySelector(`input[value="${codigo}"]`);
        const controles = contenedor.querySelector(`[data-configuracion-eg="${codigo}"]`);
        if (!controles) return;
        controles.hidden = !checkbox?.checked;
        controles.querySelectorAll('select, input').forEach(control => { control.disabled = !checkbox?.checked; });
    });
}

function configurarOpcionesPlan(contenedor) {
    if (!contenedor) return;
    contenedor.addEventListener('change', evento => {
        if (evento.target.matches('input[type="checkbox"]')) {
            if (COBERTURAS_ENFERMEDADES_GRAVES.includes(evento.target.value)) {
                const codigosParaReiniciar = evento.target.checked
                    ? COBERTURAS_ENFERMEDADES_GRAVES.filter(codigo => codigo !== evento.target.value)
                    : [evento.target.value];

                codigosParaReiniciar.forEach(codigo => {
                    const coberturaIncompatible = contenedor.querySelector(`input[value="${codigo}"]`);
                    const factor = contenedor.querySelector(`[data-factor-eg="${codigo}"]`);
                    const cancerInSitu = contenedor.querySelector(`[data-cancer-in-situ="${codigo}"]`);

                    if (evento.target.checked && coberturaIncompatible) coberturaIncompatible.checked = false;
                    if (factor) factor.value = String(FACTOR_ENFERMEDADES_GRAVES_POR_DEFECTO);
                    if (cancerInSitu) cancerInSitu.checked = false;
                });
            }

            const coberturaHospitalizacion = contenedor.querySelector(`input[value="${COBERTURA_RENTA_HOSPITALIZACION}"]`);
            const coberturaUci = contenedor.querySelector(`input[value="${COBERTURA_RENTA_HOSPITALIZACION_UCI}"]`);
            if (evento.target.value === COBERTURA_RENTA_HOSPITALIZACION && evento.target.checked && coberturaUci) {
                coberturaUci.checked = true;
            }
            if (evento.target.value === COBERTURA_RENTA_HOSPITALIZACION_UCI && evento.target.checked && coberturaHospitalizacion) {
                coberturaHospitalizacion.checked = true;
            }
            actualizarOpcionesExcluyentesPlan(contenedor);
            const selectorDeducible = contenedor.querySelector('.deducible-cobertura-plan');
            if (selectorDeducible) selectorDeducible.disabled = !evento.target.checked && evento.target.value === COBERTURA_RENTA_INCAPACIDAD;
        }
    });
    actualizarOpcionesExcluyentesPlan(contenedor);
}

function obtenerEtiquetaDeducible(deducible) {
    const [diasMinimos, diasMaximos] = String(deducible || '').split('-');
    return diasMinimos && diasMaximos
        ? `Deducible ${diasMinimos} días - Máx. ${diasMaximos} días`
        : 'Deducible...';
}

function opcionesDeduciblePlan(deducible = DEDUCIBLE_RENTA_INCAPACIDAD_POR_DEFECTO, seleccionada = false) {
    return `<select class="deducible-cobertura-plan" data-deducible-cobertura="${COBERTURA_RENTA_INCAPACIDAD}" ${seleccionada ? '' : 'disabled'} aria-label="Deducible para renta por incapacidad">
        ${DEDUCIBLES_RENTA_INCAPACIDAD.map(opcion => `<option value="${opcion}" ${opcion === deducible ? 'selected' : ''}>${obtenerEtiquetaDeducible(opcion)}</option>`).join('')}
    </select>`;
}

function opcionesEnfermedadesGravesPlan(codigo, factor = FACTOR_ENFERMEDADES_GRAVES_POR_DEFECTO, cancerInSitu = false) {
    return `<div class="configuracion-eg-plan" data-configuracion-eg="${codigo}" hidden>
        <span>Porcentaje del valor asegurado en vida
            <select data-factor-eg="${codigo}" aria-label="Factor para enfermedades graves">
                ${FACTORES_ENFERMEDADES_GRAVES.map(opcion => `<option value="${opcion}" ${opcion === Number(factor) ? 'selected' : ''}>${Math.round(opcion * 100)}%</option>`).join('')}
            </select>
        </span>
        <span class="opcion-cancer-in-situ"><input type="checkbox" data-cancer-in-situ="${codigo}" ${cancerInSitu ? 'checked' : ''}> Añadir Cáncer in Situ</span>
    </div>`;
}

function obtenerConfiguracionEnfermedadesGravesDesdeContenedor(contenedor) {
    const factoresEnfermedadesGraves = {};
    const cancerInSituPorCobertura = {};
    COBERTURAS_ENFERMEDADES_GRAVES.forEach(codigo => {
        const checkbox = contenedor?.querySelector(`input[value="${codigo}"]`);
        if (!checkbox?.checked) return;
        const factor = Number(contenedor.querySelector(`[data-factor-eg="${codigo}"]`)?.value);
        factoresEnfermedadesGraves[codigo] = FACTORES_ENFERMEDADES_GRAVES.includes(factor) ? factor : FACTOR_ENFERMEDADES_GRAVES_POR_DEFECTO;
        cancerInSituPorCobertura[codigo] = Boolean(contenedor.querySelector(`[data-cancer-in-situ="${codigo}"]`)?.checked);
    });
    return { factoresEnfermedadesGraves, cancerInSituPorCobertura };
}

function obtenerDeduciblesDesdeContenedor(contenedor) {
    const selector = contenedor?.querySelector(`[data-deducible-cobertura="${COBERTURA_RENTA_INCAPACIDAD}"]`);
    return selector?.disabled ? {} : { [COBERTURA_RENTA_INCAPACIDAD]: selector?.value || '' };
}

function obtenerDeducibleCoberturaPlan(plan, codigo) {
    return plan?.deduciblesCobertura?.[codigo] || null;
}

function solicitarDeducibleParaCrearPlan(nombre, coberturas, deduciblesCobertura = {}, configuracionEnfermedadesGraves = {}) {
    if (!coberturas.some(cobertura => cobertura.codigo === COBERTURA_RENTA_INCAPACIDAD)) {
        return crearPlanConCoberturas(nombre, coberturas, deduciblesCobertura, configuracionEnfermedadesGraves);
    }
    const deducible = deduciblesCobertura[COBERTURA_RENTA_INCAPACIDAD];
    if (DEDUCIBLES_RENTA_INCAPACIDAD.includes(deducible)) {
        return crearPlanConCoberturas(nombre, coberturas, deduciblesCobertura, configuracionEnfermedadesGraves);
    }
    planPendienteDeducible = { nombre, coberturas, configuracionEnfermedadesGraves };
    document.getElementById('deducibleRentaIncapacidad').value = DEDUCIBLE_RENTA_INCAPACIDAD_POR_DEFECTO;
    document.getElementById('modalDeducibleRentaIncapacidad').style.display = 'flex';
    return false;
}

function confirmarDeducibleRentaIncapacidad() {
    const deducible = document.getElementById('deducibleRentaIncapacidad').value;
    if (!planPendienteDeducible || !DEDUCIBLES_RENTA_INCAPACIDAD.includes(deducible)) {
        mostrarToast('Selecciona un deducible válido.', 'warning');
        return;
    }
    const pendiente = planPendienteDeducible;
    planPendienteDeducible = null;
    document.getElementById('modalDeducibleRentaIncapacidad').style.display = 'none';
    if (pendiente.tipo === 'subgrupo') {
        crearPlanEnSubgrupo(pendiente.subgrupoId, deducible);
        return;
    }
    crearPlanConCoberturas(pendiente.nombre, pendiente.coberturas, { [COBERTURA_RENTA_INCAPACIDAD]: deducible }, pendiente.configuracionEnfermedadesGraves);
    cerrarModalCrearPlan();
}

function cancelarDeducibleRentaIncapacidad() {
    planPendienteDeducible = null;
    document.getElementById('modalDeducibleRentaIncapacidad').style.display = 'none';
}

function crearPlanConCoberturas(nombre, coberturas, deduciblesCobertura = {}, configuracionEnfermedadesGraves = {}) {
    if (coberturas.some(cobertura => cobertura.codigo === COBERTURA_RENTA_INCAPACIDAD)
        && !DEDUCIBLES_RENTA_INCAPACIDAD.includes(deduciblesCobertura[COBERTURA_RENTA_INCAPACIDAD])) {
        return solicitarDeducibleParaCrearPlan(nombre, coberturas, deduciblesCobertura, configuracionEnfermedadesGraves);
    }
    const vida = coberturasDisponibles.find(cobertura => cobertura.codigo === 'WET');
    if (vida && !coberturas.some(cobertura => cobertura.codigo === 'WET')) {
        coberturas = [vida, ...coberturas];
    }
    const codigos = [...new Set(coberturas.map(cobertura => cobertura.codigo))].sort();
    const conflictos = obtenerCoberturasExcluyentesSeleccionadas(codigos);
    if (conflictos.length > 0) {
        mostrarToast('El plan contiene coberturas excluyentes. Retira una de las coberturas incompatibles.', 'warning');
        return false;
    }

    coberturas.forEach(cobertura => {
        if (!estado.coberturasCatalogo.some(item => item.codigo === cobertura.codigo)) {
            estado.coberturasCatalogo.push({ ...cobertura, tasaBase: TASA_BASE_SISTEMA, obligatoria: cobertura.codigo === 'WET' });
        }
    });

    const subgrupoId = generarIdSubgrupo(codigos);
    if (!estado.subgrupos.some(subgrupo => subgrupo.id === subgrupoId)) {
        estado.subgrupos.push({ id: subgrupoId, nombre: `Grupo ${estado.subgrupos.length + 1}`, coberturas: codigos, asegurados: [] });
    }

    const nombrePlan = siguienteNombrePlan();
    estado.planes.push({
        id: generarUUID(), subgrupoId, nombre: nombrePlan,
        valoresCobertura: Object.fromEntries(codigos.map(codigo => [codigo, 0])),
        deduciblesCobertura: { ...deduciblesCobertura },
        factoresEnfermedadesGraves: { ...configuracionEnfermedadesGraves.factoresEnfermedadesGraves },
        cancerInSituPorCobertura: { ...configuracionEnfermedadesGraves.cancerInSituPorCobertura },
        asegurados: [], primaTotal: 0
    });

    guardarEstado();
    renderizarTablaCoberturas();
    renderizarPlanesSubgrupoTabs();
    mostrarToast(`${nombrePlan} creado. Define valores asegurados y asigna asegurados en Planes.`, 'success');
    return true;
}

function abrirModalCrearPlan() {
    const modal = document.getElementById('modalCrearPlan');
    const nombre = document.getElementById('nombrePlanManual');
    const contenedor = document.getElementById('coberturasPlanManual');
    if (!modal || !nombre || !contenedor) return;

    planEditandoId = null;
    nombre.value = siguienteNombrePlan();
    contenedor.innerHTML = ordenarCoberturasPorNombre(coberturasDisponibles).map(cobertura => {
        const esVida = cobertura.codigo === 'WET';
        return `<label class="cobertura-check-item${esVida ? ' obligatoria-lock' : ''}">
            <input type="checkbox" value="${cobertura.codigo}" ${esVida ? 'checked disabled' : ''}>
            <span>${cobertura.nombre}</span>
            ${cobertura.codigo === COBERTURA_RENTA_INCAPACIDAD ? opcionesDeduciblePlan() : ''}
            ${esCoberturaEnfermedadesGraves(cobertura.codigo) ? opcionesEnfermedadesGravesPlan(cobertura.codigo) : ''}
        </label>`;
    }).join('');
    configurarOpcionesPlan(contenedor);
    modal.style.display = 'flex';
}

function cerrarModalCrearPlan() {
    const modal = document.getElementById('modalCrearPlan');
    if (modal) modal.style.display = 'none';
}

function crearPlanManual() {
    const nombre = (document.getElementById('nombrePlanManual')?.value || '').trim();
    const codigos = Array.from(document.querySelectorAll('#coberturasPlanManual input:checked'))
        .map(checkbox => checkbox.value);
    const coberturas = codigos.map(codigo => coberturasDisponibles.find(cobertura => cobertura.codigo === codigo)).filter(Boolean);
    const deduciblesCobertura = obtenerDeduciblesDesdeContenedor(document.getElementById('coberturasPlanManual'));
    const configuracionEnfermedadesGraves = obtenerConfiguracionEnfermedadesGravesDesdeContenedor(document.getElementById('coberturasPlanManual'));
    if (!nombre) {
        mostrarToast('Ingresa el nombre del plan.', 'warning');
        return;
    }
    if (coberturas.length === 0) {
        mostrarToast('Selecciona al menos una cobertura.', 'warning');
        return;
    }
    if (solicitarDeducibleParaCrearPlan(nombre, coberturas, deduciblesCobertura, configuracionEnfermedadesGraves)) cerrarModalCrearPlan();
}

function abrirModalEditarPlan(planId) {
    const plan = estado.planes.find(item => item.id === planId);
    const modal = document.getElementById('modalEditarPlan');
    const nombre = document.getElementById('nombrePlanEdicion');
    const contenedor = document.getElementById('coberturasPlanEdicion');
    if (!plan || !modal || !nombre || !contenedor) return;

    planEditandoId = planId;
    nombre.value = plan.nombre;
    contenedor.innerHTML = ordenarCoberturasPorNombre(coberturasDisponibles).map(cobertura => {
        const esVida = cobertura.codigo === 'WET';
        const seleccionada = esVida || estado.subgrupos
            .find(subgrupo => subgrupo.id === plan.subgrupoId)?.coberturas.includes(cobertura.codigo);
        return `<label class="cobertura-check-item${esVida ? ' obligatoria-lock' : ''}">
            <input type="checkbox" value="${cobertura.codigo}" ${seleccionada ? 'checked' : ''} ${esVida ? 'disabled' : ''}>
            <span>${cobertura.nombre}</span>
            ${cobertura.codigo === COBERTURA_RENTA_INCAPACIDAD ? opcionesDeduciblePlan(obtenerDeducibleCoberturaPlan(plan, cobertura.codigo), seleccionada) : ''}
            ${esCoberturaEnfermedadesGraves(cobertura.codigo) ? opcionesEnfermedadesGravesPlan(cobertura.codigo, obtenerFactorEnfermedadesGraves(plan, cobertura.codigo), Boolean(plan.cancerInSituPorCobertura?.[cobertura.codigo])) : ''}
        </label>`;
    }).join('');
    configurarOpcionesPlan(contenedor);
    modal.style.display = 'flex';
}

function cerrarModalEditarPlan() {
    const modal = document.getElementById('modalEditarPlan');
    if (modal) modal.style.display = 'none';
    planEditandoId = null;
}

function guardarEdicionPlan() {
    const plan = estado.planes.find(item => item.id === planEditandoId);
    const nombre = (document.getElementById('nombrePlanEdicion')?.value || '').trim();
    const codigos = Array.from(document.querySelectorAll('#coberturasPlanEdicion input:checked'))
        .map(checkbox => checkbox.value);
    const coberturas = codigos.map(codigo => coberturasDisponibles.find(cobertura => cobertura.codigo === codigo)).filter(Boolean);
    const deduciblesCobertura = obtenerDeduciblesDesdeContenedor(document.getElementById('coberturasPlanEdicion'));
    const configuracionEnfermedadesGraves = obtenerConfiguracionEnfermedadesGravesDesdeContenedor(document.getElementById('coberturasPlanEdicion'));
    if (!plan || !nombre || coberturas.length === 0) {
        mostrarToast('Indica el nombre y selecciona al menos una cobertura.', 'warning');
        return;
    }

    const nuevosCodigos = [...new Set(coberturas.map(cobertura => cobertura.codigo))].sort();
    if (nuevosCodigos.includes(COBERTURA_RENTA_INCAPACIDAD) && !DEDUCIBLES_RENTA_INCAPACIDAD.includes(deduciblesCobertura[COBERTURA_RENTA_INCAPACIDAD])) {
        mostrarToast('Selecciona el deducible para Renta por incapacidad por accidente y enfermedad.', 'warning');
        return;
    }
    if (obtenerCoberturasExcluyentesSeleccionadas(nuevosCodigos).length > 0) {
        mostrarToast('El plan contiene coberturas excluyentes. Retira una de las coberturas incompatibles.', 'warning');
        return;
    }
    const nuevoSubgrupoId = generarIdSubgrupo(nuevosCodigos);
    if (!estado.subgrupos.some(subgrupo => subgrupo.id === nuevoSubgrupoId)) {
        estado.subgrupos.push({ id: nuevoSubgrupoId, nombre: `Grupo ${estado.subgrupos.length + 1}`, coberturas: nuevosCodigos, asegurados: [] });
    }
    coberturas.forEach(cobertura => {
        if (!estado.coberturasCatalogo.some(item => item.codigo === cobertura.codigo)) {
            estado.coberturasCatalogo.push({ ...cobertura, tasaBase: TASA_BASE_SISTEMA, obligatoria: cobertura.codigo === 'WET' });
        }
    });

    const valoresActualizados = Object.fromEntries(nuevosCodigos.map(codigo => [codigo, plan.valoresCobertura?.[codigo] || 0]));
    plan.nombre = nombre;
    plan.subgrupoId = nuevoSubgrupoId;
    plan.valoresCobertura = valoresActualizados;
    plan.deduciblesCobertura = nuevosCodigos.includes(COBERTURA_RENTA_INCAPACIDAD) ? deduciblesCobertura : {};
    plan.factoresEnfermedadesGraves = configuracionEnfermedadesGraves.factoresEnfermedadesGraves;
    plan.cancerInSituPorCobertura = configuracionEnfermedadesGraves.cancerInSituPorCobertura;
    plan.asegurados.forEach(aseguradoId => {
        const asegurado = estado.asegurados.find(item => item.id === aseguradoId);
        if (!asegurado) return;
        asegurado.subgrupoId = nuevoSubgrupoId;
        asegurado.coberturas = (asegurado.coberturas || []).filter(cobertura => nuevosCodigos.includes(cobertura.codigo));
        coberturas.forEach(cobertura => {
            if (!asegurado.coberturas.some(item => item.codigo === cobertura.codigo)) {
                asegurado.coberturas.push({ codigo: cobertura.codigo, codigoAmparo: cobertura.codigoAmparo, nombre: cobertura.nombre, activa: true, valorAsegurado: 0, tasa: TASA_BASE_SISTEMA, prima: 0 });
            }
        });
    });

    recalcularPrimaPlan(plan);
    guardarEstado();
    cerrarModalEditarPlan();
    subgrupoActivoEnPlanes = nuevoSubgrupoId;
    renderizarTablaCoberturas();
    renderizarPlanesSubgrupoTabs();
    renderizarTablaCalculos();
    mostrarToast('Plan actualizado.', 'success');
}

function obtenerTasaPorEdad(cobertura, edad, deducible = null, plan = null) {
    const tasaPura = obtenerTasaPuraConRecargoOcupacional(cobertura, edad, deducible, plan);
    return tasaPura === undefined ? undefined : aplicarRecargoATasa(tasaPura);
}

function obtenerPorcentajeFactorPorEdad(cobertura, edad) {
    const codigoAmparo = String(cobertura.codigoAmparo ?? '').replace(/\.0$/, '');
    return estado.porcentajesFactorPorCoberturaEdad?.[`${codigoAmparo}-${Number(edad)}`];
}

function obtenerValorMaximoPorEdad(cobertura, edad) {
    const codigoAmparo = String(cobertura.codigoAmparo ?? '').replace(/\.0$/, '');
    return estado.valoresMaximosPorCoberturaEdad?.[`${codigoAmparo}-${Number(edad)}`];
}

function calcularValorAseguradoCobertura(cobertura, asegurado) {
    const valorAseguradoVida = obtenerValorAseguradoBase(asegurado);
    const plan = estado.planes.find(item => item.id === asegurado.planId);
    const porcentajeFactor = esCoberturaEnfermedadesGraves(cobertura.codigo)
        ? obtenerFactorEnfermedadesGraves(plan, cobertura.codigo)
        : obtenerPorcentajeFactorPorEdad(cobertura, asegurado.edad);
    if (porcentajeFactor === undefined) return null;

    const valorCalculado = valorAseguradoVida * porcentajeFactor;
    const valorMaximo = obtenerValorMaximoPorEdad(cobertura, asegurado.edad);
    return Number.isFinite(valorMaximo) && valorMaximo >= 0
        ? Math.min(valorCalculado, valorMaximo)
        : valorCalculado;
}

function formatearTasa(tasa) {
    return Number.isFinite(tasa) ? tasa.toLocaleString('es-CO', { maximumFractionDigits: 12 }) : 'Sin tasa';
}

function formatearTasaUnica(primaTotal, valorAseguradoTotal) {
    if (!Number.isFinite(primaTotal) || !Number.isFinite(valorAseguradoTotal) || valorAseguradoTotal <= 0) return '—';
    return ((primaTotal / valorAseguradoTotal) * 1000)
        .toLocaleString('es-CO', { minimumFractionDigits: 6, maximumFractionDigits: 6 });
}

function obtenerDetalleFraccionamiento(formaPago = estado.poliza.formaPago) {
    return CONFIG.FACTORES_FRACCIONAMIENTO[formaPago] || CONFIG.FACTORES_FRACCIONAMIENTO.Anual;
}

function calcularPrimaPorFormaPago(primaAnual, formaPago = estado.poliza.formaPago) {
    const { factor } = obtenerDetalleFraccionamiento(formaPago);
    return Math.round((primaAnual * factor) * 100) / 100;
}

function formatearPrimaPorAsegurado(primaAnual, cantidadAsegurados) {
    if (!Number.isFinite(primaAnual) || !Number.isFinite(cantidadAsegurados) || cantidadAsegurados <= 0) return '—';
    return formatearDinero(calcularPrimaPorFormaPago(primaAnual) / cantidadAsegurados);
}

function renderizarOpcionesFraccionamiento(primaAnual) {
    const formaSeleccionada = estado.poliza.formaPago || 'Anual';
    return `<div class="fraccionamiento-pagos" aria-label="Valores según forma de pago">
        ${Object.entries(CONFIG.FACTORES_FRACCIONAMIENTO).map(([formaPago, detalle]) => {
            const seleccionado = formaPago === formaSeleccionada;
            const valorPorPago = calcularPrimaPorFormaPago(primaAnual, formaPago);
            const selectorTipoPagoMensual = formaPago === 'Mensual' && seleccionado
                ? renderizarSelectorTipoPagoMensual()
                : '';
            return `<div class="fraccionamiento-opcion${seleccionado ? ' seleccionada' : ''}" data-forma-pago="${formaPago}" role="button" tabindex="${seleccionado ? '-1' : '0'}" aria-pressed="${seleccionado}">
                <span>${formaPago}${seleccionado ? ' · Seleccionada' : ''}</span>
                <strong>${formatearDinero(valorPorPago)}</strong>
                <small>${detalle.periodos} ${detalle.periodos === 1 ? 'pago' : 'pagos'} · Factor ${formatearPorcentaje(detalle.factor)}</small>
                ${selectorTipoPagoMensual}
            </div>`;
        }).join('')}
    </div>`;
}

function renderizarSeccionContinuidad() {
    const esContinuidad = estado.poliza.esContinuidad === true;
    return `<section class="fraccionamiento-resumen continuidad-resumen" aria-labelledby="tituloContinuidad">
        <header><strong id="tituloContinuidad">Continuidad</strong><span>Indica si esta cotización da continuidad a una póliza anterior</span></header>
        <div class="continuidad-opciones" role="radiogroup" aria-labelledby="preguntaContinuidad">
            <span id="preguntaContinuidad">¿Es una continuidad?</span>
            <label class="continuidad-opcion"><input type="radio" name="esContinuidad" value="no"${esContinuidad ? '' : ' checked'}><span>No</span></label>
            <label class="continuidad-opcion"><input type="radio" name="esContinuidad" value="si"${esContinuidad ? ' checked' : ''}><span>Sí</span></label>
        </div>
        <div class="continuidad-campos" id="camposContinuidad" ${esContinuidad ? '' : 'hidden'}>
            <div class="form-group">
                <label for="numeroPolizaAnterior">Número de póliza anterior</label>
                <input type="text" id="numeroPolizaAnterior" maxlength="30" autocomplete="off" value="${escaparHTML(estado.poliza.numeroPolizaAnterior)}"${esContinuidad ? ' required' : ''}>
            </div>
            <div class="form-group">
                <label for="companiaAnterior">Nombre de la compañía anterior</label>
                <input type="text" id="companiaAnterior" maxlength="120" autocomplete="organization" value="${escaparHTML(estado.poliza.companiaAnterior)}"${esContinuidad ? ' required' : ''}>
            </div>
        </div>
    </section>`;
}

function renderizarCampoCondicionesEspeciales() {
    return `<section class="fraccionamiento-resumen condiciones-especiales-resumen" aria-labelledby="tituloCondicionesEspeciales">
        <header><strong id="tituloCondicionesEspeciales">Condiciones Especiales</strong><span>Registra las condiciones particulares de esta cotización</span></header>
        <div class="form-group">
            <textarea id="condicionesEspeciales" aria-label="Condiciones Especiales" rows="4" placeholder="Escribe aquí las condiciones especiales">${escaparHTML(estado.poliza.condicionesEspeciales)}</textarea>
        </div>
    </section>`;
}

function actualizarVisibilidadCamposContinuidad() {
    const visible = estado.poliza.esContinuidad === true;
    const campos = document.getElementById('camposContinuidad');
    if (!campos) return;
    campos.hidden = !visible;
    campos.querySelectorAll('input').forEach(campo => {
        campo.required = visible;
        campo.classList.remove('campo-invalido');
        campo.setCustomValidity('');
    });
}

function validarDatosContinuidad(mostrarMensaje = false) {
    if (estado.poliza.esContinuidad !== true) return true;
    const campos = [
        { id: 'numeroPolizaAnterior', nombre: 'el número de póliza anterior' },
        { id: 'companiaAnterior', nombre: 'el nombre de la compañía anterior' }
    ];
    const campoIncompleto = campos.find(({ id }) =>
        !String(estado.poliza[id] || '').trim()
    );
    if (!campoIncompleto) return true;
    const campo = document.getElementById(campoIncompleto.id);
    campo?.classList.add('campo-invalido');
    if (mostrarMensaje) {
        campo?.focus();
        mostrarToast(`Completa ${campoIncompleto.nombre} para indicar la continuidad.`, 'warning');
    }
    return false;
}

function solicitarCambioFormaPago(formaPago) {
    const formaPagoActual = estado.poliza.formaPago || 'Anual';
    if (!formaPago || formaPago === formaPagoActual) return;

    formaPagoPendiente = formaPago;
    document.getElementById('mensajeConfirmarFormaPago').innerHTML = `¿Estás seguro de cambiar la forma de pago de <strong>${formaPagoActual}</strong> a <strong>${formaPago}</strong>? El valor por pago se recalculará.`;
    document.getElementById('modalConfirmarFormaPago').style.display = 'flex';
    document.getElementById('btnConfirmarFormaPago')?.focus();
}

function confirmarCambioFormaPago() {
    if (!formaPagoPendiente) return;

    estado.poliza.formaPago = formaPagoPendiente;
    const selectorFormaPago = document.getElementById('formaPago');
    if (selectorFormaPago) selectorFormaPago.value = formaPagoPendiente;
    actualizarCampoPagoMensual();

    formaPagoPendiente = null;
    document.getElementById('modalConfirmarFormaPago').style.display = 'none';
    guardarEstado();
    renderizarTablaCalculos();
    renderizarDashboard();
    mostrarToast('Forma de pago actualizada.', 'success');
}

function cancelarCambioFormaPago() {
    formaPagoPendiente = null;
    document.getElementById('modalConfirmarFormaPago').style.display = 'none';
}

function actualizarCampoPagoMensual() {
    const esPagoMensual = estado.poliza.formaPago === 'Mensual';
    const grupo = document.getElementById('grupoTipoPagoMensual');
    const campo = document.getElementById('tipoPagoMensual');

    if (grupo) grupo.hidden = !esPagoMensual;
    if (campo) campo.value = estado.poliza.tipoPagoMensual || 'Vencida';
}

function obtenerDescripcionFormaPago() {
    if (estado.poliza.formaPago !== 'Mensual') return estado.poliza.formaPago || 'Anual';
    return `Mensual (${estado.poliza.tipoPagoMensual || 'Vencida'})`;
}

function renderizarSelectorTipoPagoMensual() {
    if (estado.poliza.formaPago !== 'Mensual') return '';

    const tipoSeleccionado = estado.poliza.tipoPagoMensual || 'Vencida';
    return `<div class="fraccionamiento-tipo-mensual">
        <label for="tipoPagoMensualResumen">Pago</label>
        <select id="tipoPagoMensualResumen" data-tipo-pago-mensual>
            <option value="Anticipada"${tipoSeleccionado === 'Anticipada' ? ' selected' : ''}>Anticipada</option>
            <option value="Vencida"${tipoSeleccionado === 'Vencida' ? ' selected' : ''}>Vencida</option>
        </select>
    </div>`;
}

function actualizarTipoPagoMensual(tipoPagoMensual) {
    if (!['Anticipada', 'Vencida'].includes(tipoPagoMensual)) return;

    estado.poliza.tipoPagoMensual = tipoPagoMensual;
    const selectorInicial = document.getElementById('tipoPagoMensual');
    if (selectorInicial) selectorInicial.value = tipoPagoMensual;
    guardarEstado();
    renderizarTablaCalculos();
    renderizarDashboard();
}

function formatearPorcentaje(valor) {
    return Number.isFinite(valor)
        ? valor.toLocaleString('es-CO', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : '—';
}

function renderizarResumenCredibilidad() {
    if (estado.poliza.aplicaCredibilidad !== true) return '';

    const calculo = obtenerAjustesCredibilidad();
    if (!calculo) {
        return '<p class="info-box">La credibilidad se aplicará por cobertura cuando se cuente con siniestros, años de exposición, valores asegurados y tasas puras válidas.</p>';
    }

    // En Patronal solo se muestra la tasa única; el cálculo por cobertura es interno.
    const mostrarTasas = !esPolizaPatronal();
    const encabezadoTasas = mostrarTasas
        ? '<th>Tasa teórica (‰)</th><th>Tasa real (‰)</th><th>Tasa pura con credibilidad (‰)</th><th>Tasa comercial con credibilidad (‰)</th><th>Incremento / disminución</th>'
        : '';
    const celdasTasas = item => {
        if (!mostrarTasas) return '';
        return item.aplicaCredibilidad
            ? `<td>${formatearTasa(item.tasaTeorica * 1000)}</td><td>${formatearTasa(item.tasaReal * 1000)}</td><td><strong>${formatearTasa(item.tasaPuraCredibilidad * 1000)}</strong></td><td>${formatearTasa(aplicarRecargoATasa(item.tasaPuraCredibilidad) * 1000)}</td><td>${formatearPorcentaje(item.incrementoDisminucion)}</td>`
            : `<td>${formatearTasa(item.tasaTeorica * 1000)}</td><td>—</td><td>—</td><td>—</td><td>—</td>`;
    };
    const filas = [...calculo.coberturas.values()].map(item => item.aplicaCredibilidad
        ? `<tr><td>${escaparHTML(item.nombre)} (${escaparHTML(item.codigo)})</td><td>${escaparHTML(item.nombreGrupo)}</td><td>${item.cantidadAsegurados.toLocaleString('es-CO')}</td><td>${formatearDinero(item.valorAsegurado)}</td><td>${formatearDinero(item.siniestralidadEsperada)}</td><td>${formatearPorcentaje(item.peso)}</td><td>${formatearDinero(item.siniestralidadObservada)}</td><td>${item.z6.toLocaleString('es-CO')}</td><td>${formatearTasa(item.factorZ)}</td>${celdasTasas(item)}</tr>`
        : `<tr><td>${escaparHTML(item.nombre)} (${escaparHTML(item.codigo)})</td><td>${escaparHTML(item.nombreGrupo)}</td><td>${item.cantidadAsegurados.toLocaleString('es-CO')}</td><td>${formatearDinero(item.valorAsegurado)}</td><td>${formatearDinero(item.siniestralidadEsperada)}</td><td>—</td><td>—</td><td>${item.z6.toLocaleString('es-CO')}</td><td>—</td>${celdasTasas(item)}</tr>`
    ).join('');
    const descripcionEscenario = calculo.escenario === 1
        ? 'Siniestralidad detallada por cobertura: cada grupo se distribuye entre sus coberturas según su siniestralidad esperada.'
        : 'Solo siniestralidad total: se distribuye entre Vida, ITP y Enfermedades graves según su siniestralidad esperada; las Rentas conservan el cálculo teórico.';
    const nota = mostrarTasas
        ? 'Las tasas con credibilidad incluyen el ajuste comercial correspondiente. Las coberturas sin credibilidad conservan su tasa teórica.'
        : 'Los cálculos por cobertura se realizan internamente; en pólizas Patronales solo se presenta la tasa única.';

    return `<section class="calculos-plan-card">
        <header class="calculos-plan-header"><div><strong>Cálculo de credibilidad por cobertura</strong><span>${descripcionEscenario} Años de exposición: ${calculo.anosExposicion.toLocaleString('es-CO')} · Siniestros totales: ${formatearDinero(calculo.siniestrosTotales)}. ${nota}</span></div></header>
        <div style="overflow-x:auto;"><table class="table-editable tabla-calculos"><thead><tr><th>Cobertura</th><th>Grupo</th><th>Asegurados</th><th>Valor asegurado</th><th>Siniestralidad esperada</th><th>Peso</th><th>Siniestralidad observada asignada</th><th>Z6</th><th>Factor Z</th>${encabezadoTasas}</tr></thead><tbody>
            ${filas}
        </tbody></table></div>
    </section>`;
}

let registrosPorPaginaCalculos = 10;
const paginasCalculos = new Map();
const filasCalculosPorPlan = new Map();
const filtrosCalculosDocumentos = new Map();
// Último cálculo de la pantalla de cálculos con credibilidad; lo usa el PDF.
let resumenCotizacion = null;
const REGISTROS_POR_PAGINA_CALCULOS_MIN = 10;

function normalizarRegistrosPorPaginaCalculos(valor) {
    const numero = Math.round(Number(valor));
    if (!Number.isFinite(numero)) return REGISTROS_POR_PAGINA_CALCULOS_MIN;
    return Math.min(REGISTROS_POR_PAGINA_MAX, Math.max(REGISTROS_POR_PAGINA_CALCULOS_MIN, numero));
}

function renderizarPaginaCalculosPlan(llave) {
    const tbody = document.querySelector(`tbody[data-calculos-plan="${llave}"]`);
    if (!tbody) return;

    const todasLasFilas = filasCalculosPorPlan.get(llave) || [];
    const textoFiltro = filtrosCalculosDocumentos.get(llave) || '';
    const documentosFiltro = String(textoFiltro)
        .split(/[,;\n]+/)
        .map(documento => normalizarTexto(documento.trim()))
        .filter(Boolean);
    const tieneVariosDocumentos = documentosFiltro.length > 1;
    const filtro = normalizarTexto(textoFiltro.trim());
    const filas = tieneVariosDocumentos
        ? todasLasFilas.filter(fila => {
            const documento = normalizarTexto(typeof fila === 'string' ? '' : String(fila.documento));
            return documentosFiltro.includes(documento);
        })
        : filtro
        ? todasLasFilas.filter(fila => normalizarTexto(typeof fila === 'string'
            ? ''
            : String(fila.documento)).includes(filtro))
        : todasLasFilas;
    const totalPaginas = Math.max(1, Math.ceil(filas.length / registrosPorPaginaCalculos));
    const pagina = Math.min(Math.max(1, paginasCalculos.get(llave) || 1), totalPaginas);
    paginasCalculos.set(llave, pagina);
    const inicio = (pagina - 1) * registrosPorPaginaCalculos;
    const visibles = filas.slice(inicio, inicio + registrosPorPaginaCalculos);
    tbody.innerHTML = visibles.map(fila => typeof fila === 'string' ? fila : fila.html).join('');

    const barra = document.querySelector(`[data-paginacion-calculos="${llave}"]`);
    if (!barra) return;
    barra.hidden = tbody.hidden || filas.length <= registrosPorPaginaCalculos;
    barra.querySelector('.paginacion-info').textContent = `Mostrando ${filas.length ? inicio + 1 : 0}-${inicio + visibles.length} de ${filas.length}`;
    barra.querySelector('.paginacion-pagina').textContent = `P\u00e1gina ${pagina} de ${totalPaginas}`;
    const campo = barra.querySelector('input[data-accion-calculos="registros"]');
    if (campo && document.activeElement !== campo) campo.value = registrosPorPaginaCalculos;
    const enPrimera = pagina <= 1;
    const enUltima = pagina >= totalPaginas;
    barra.querySelector('[data-accion-calculos="primera"]')?.toggleAttribute('disabled', enPrimera);
    barra.querySelector('[data-accion-calculos="anterior"]')?.toggleAttribute('disabled', enPrimera);
    barra.querySelector('[data-accion-calculos="siguiente"]')?.toggleAttribute('disabled', enUltima);
    barra.querySelector('[data-accion-calculos="ultima"]')?.toggleAttribute('disabled', enUltima);
}

function renderizarBarraPaginacionCalculos(llave) {
    return `<div class="paginacion-asegurados" data-paginacion-calculos="${llave}" hidden>
        <div class="paginacion-info" aria-live="polite"></div>
        <div class="paginacion-opciones">
            <label>Registros por página (10-100)
                <input type="number" min="10" max="100" step="1" value="${registrosPorPaginaCalculos}" data-accion-calculos="registros">
            </label>
        </div>
        <div class="paginacion-controles">
            <button class="btn btn-secondary btn-small" type="button" data-accion-calculos="primera" aria-label="Primera página">&laquo;</button>
            <button class="btn btn-secondary btn-small" type="button" data-accion-calculos="anterior">&lsaquo; Anterior</button>
            <span class="paginacion-pagina"></span>
            <button class="btn btn-secondary btn-small" type="button" data-accion-calculos="siguiente">Siguiente &rsaquo;</button>
            <button class="btn btn-secondary btn-small" type="button" data-accion-calculos="ultima" aria-label="Última página">&raquo;</button>
        </div>
    </div>`;
}

function configurarPaginacionCalculos() {
    const contenedor = document.querySelector('.calculos-container');
    contenedor?.addEventListener('input', evento => {
        if (!evento.target.matches('input[data-filtro-documento-calculos]')) return;
        const llave = evento.target.dataset.filtroDocumentoCalculos;
        filtrosCalculosDocumentos.set(llave, evento.target.value);
        paginasCalculos.set(llave, 1);
        renderizarPaginaCalculosPlan(llave);
    });
    contenedor?.addEventListener('click', evento => {
        const botonListado = evento.target.closest('button[data-accion-calculos="toggle-asegurados"]');
        if (botonListado) {
            const listado = document.getElementById(botonListado.getAttribute('aria-controls'));
            if (!listado) return;
            const expandido = listado.hidden;
            listado.hidden = !expandido;
            const llave = listado.dataset.calculosPlan;
            const detalleToolbar = document.getElementById(`toolbar-detalle-asegurados-${llave}`);
            if (detalleToolbar) detalleToolbar.hidden = !expandido;
            renderizarPaginaCalculosPlan(listado.dataset.calculosPlan);
            botonListado.setAttribute('aria-expanded', String(expandido));
            botonListado.textContent = expandido
                ? 'Ocultar detalle por asegurado'
                : `Ver detalle por asegurado (${botonListado.dataset.cantidadAsegurados})`;
            return;
        }

        const boton = evento.target.closest('button[data-accion-calculos]');
        const llave = boton?.closest('[data-paginacion-calculos]')?.dataset.paginacionCalculos;
        if (!boton || !llave) return;

        const actual = paginasCalculos.get(llave) || 1;
        const accion = boton.dataset.accionCalculos;
        paginasCalculos.set(llave, accion === 'primera' ? 1
            : accion === 'anterior' ? actual - 1
            : accion === 'siguiente' ? actual + 1
            : Number.MAX_SAFE_INTEGER);
        renderizarPaginaCalculosPlan(llave);
    });
    contenedor?.addEventListener('change', evento => {
        if (!evento.target.matches('input[data-accion-calculos="registros"]')) return;
        registrosPorPaginaCalculos = normalizarRegistrosPorPaginaCalculos(evento.target.value);
        evento.target.value = registrosPorPaginaCalculos;
        paginasCalculos.clear();
        filasCalculosPorPlan.forEach((_, llave) => renderizarPaginaCalculosPlan(llave));
    });
}

function renderizarFilasTasaPorCobertura(totalesPorCobertura) {
    return [...totalesPorCobertura.entries()].map(([codigo, total]) => {
        return `
        <tr>
            <td>${total.nombre} (${codigo})</td>
            <td>${formatearDinero(total.valorAsegurado)}</td>
            <td><strong>${formatearTasaUnica(total.prima, total.valorAsegurado)}</strong></td>
            <td>${formatearDinero(total.prima)}</td>
        </tr>`;
    }).join('');
}

function renderizarTablaTasaPorCobertura(filas, alcance, titulo, descripcion, clase) {
    return `<section class="calculos-plan-card tabla-tasa-card ${clase}"><header class="calculos-plan-header"><div>${alcance ? `<span class="tabla-tasa-alcance">${alcance}</span>` : ''}<strong>${titulo}</strong>${descripcion ? `<span>${descripcion}</span>` : ''}</div></header><div style="overflow-x:auto;"><table class="table-editable tabla-calculos"><thead><tr><th>Cobertura</th><th>Valor asegurado total</th><th>Tasa por cobertura</th><th>Prima total</th></tr></thead><tbody>${filas}</tbody></table></div></section>`;
}

const NOMBRES_COMERCIALES_COBERTURA = {
    WEP: 'Aux. repatriación',
    WEO: 'Aux. matern./patern.',
    WEQ: 'Bono canasta',
    WEN: 'Bono funerario',
    WES: 'Bono adec. hogar',
    WER: 'Bono educación',
    WEU: 'Enferm. graves',
    WEV: 'Enferm. graves indep.',
    WEW: 'Gastos curación',
    WEZ: 'Inval. acc./enferm.',
    WEY: 'Inval. accidente',
    WE0: 'Inval. enfermedad',
    WE1: 'Muerte accidental',
    WE6: 'Pérdida parc. capacidad',
    WE7: 'Renta hospitalización',
    WE8: 'Renta hosp. UCI',
    WE9: 'Renta incap. accidente',
    WFA: 'Renta incap. acc./enferm.',
    WET: 'Vida'
};

// Solo para mostrar en la pantalla de cálculos; no altera la lógica ni los datos.
function obtenerNombreComercialCobertura(codigo) {
    return NOMBRES_COMERCIALES_COBERTURA[String(codigo || '').toUpperCase()] || codigo;
}

function renderizarTablaCalculos(mostrarSinCredibilidad = false) {
    const contenedor = document.querySelector('.calculos-container');
    if (!contenedor) return;
    const esComparativaSinCredibilidad = estado.poliza.aplicaCredibilidad === true && mostrarSinCredibilidad;
    const planesPorId = new Map(estado.planes.map(plan => [plan.id, plan]));

    if (estado.asegurados.length === 0) {
        contenedor.innerHTML = '<p class="calculos-vacio">No hay asegurados cargados.</p>';
        return;
    }

    const aseguradosPorPlan = new Map();
    estado.asegurados.forEach(asegurado => {
        const plan = planesPorId.get(asegurado.planId) || null;
        const llave = plan?.id || 'sin-plan';
        if (!aseguradosPorPlan.has(llave)) aseguradosPorPlan.set(llave, { plan, asegurados: [] });
        aseguradosPorPlan.get(llave).asegurados.push(asegurado);
    });

    let primaTotalPoliza = 0;
    const resumenPlanes = [];
    filasCalculosPorPlan.clear();
    const totalesPolizaPorCobertura = new Map();
    const ajustesCredibilidad = esComparativaSinCredibilidad ? null : obtenerAjustesCredibilidad();
    // Patronal: no muestra los resúmenes de tasas por cobertura.
    // Voluntaria/Mixta: mantiene esos resúmenes fuera del listado de asegurados.
    const mostrarTasasCobertura = !esPolizaPatronal();
    const gruposPlanes = [...aseguradosPorPlan.values()].sort((grupoA, grupoB) => {
        if (!grupoA.plan) return grupoB.plan ? 1 : 0;
        if (!grupoB.plan) return -1;
        const obtenerOrdenAlfabetico = plan => {
            const letras = String(plan.nombre || '').match(/^Plan\s+([A-Z]+)(?:\s|$)/i)?.[1];
            return letras
                ? [...letras.toUpperCase()].reduce((orden, letra) => orden * 26 + letra.charCodeAt(0) - 64, 0)
                : null;
        };
        const ordenA = obtenerOrdenAlfabetico(grupoA.plan);
        const ordenB = obtenerOrdenAlfabetico(grupoB.plan);
        if (ordenA !== null && ordenB !== null && ordenA !== ordenB) return ordenA - ordenB;
        return String(grupoA.plan.nombre || '').localeCompare(String(grupoB.plan.nombre || ''), 'es', {
            numeric: true,
            sensitivity: 'base'
        });
    });
    const cantidadPlanesConAsegurados = gruposPlanes.filter(grupo => grupo.plan).length;
    let numeroPlan = 0;
    const tarjetasPlanes = gruposPlanes.map(({ plan, asegurados }) => {
        const coberturas = plan ? obtenerCoberturasPlan(plan) : [];
        const secuenciaPlan = plan ? `PLAN ${++numeroPlan} DE ${cantidadPlanesConAsegurados}` : 'SIN PLAN ASIGNADO';
        const columnas = 4 + coberturas.length * 2;
        let primaTotalPlan = 0;
        const totalesPlanPorCobertura = new Map(coberturas.map(cobertura => [cobertura.codigo, {
            nombre: cobertura.nombre || cobertura.codigo,
            valorAsegurado: 0,
            prima: 0
        }]));
        const filas = asegurados.map(asegurado => {
            let primaIndividual = 0;
            const tipoFamiliar = asegurado.tipoAsegurado === 'Afiliado principal' || asegurado.tipoAsegurado === 'Empleado'
                ? 'Asegurado principal'
                : (asegurado.tipoAsegurado || (!plan?.generadoPorParentesco ? 'Asegurado principal' : '—'));
            const celdas = coberturas.map(cobertura => {
                const deducible = obtenerDeducibleCoberturaPlan(plan, cobertura.codigo);
                const tasaComercial = obtenerTasaPorEdad(cobertura, asegurado.edad, deducible, plan);
                const tasaCredibilidad = obtenerTasaComercialConCredibilidadCobertura(asegurado, cobertura.codigo, ajustesCredibilidad);
                const tasa = tasaCredibilidad ?? tasaComercial;
                const valorAsegurado = calcularValorAseguradoCobertura(cobertura, asegurado);
                const prima = tasa === undefined || valorAsegurado === null
                    ? null
                    : tasaCredibilidad !== undefined
                        ? Math.round(valorAsegurado * tasa * 100) / 100
                        : calcularPrimaCobertura(cobertura, valorAsegurado, asegurado.edad, deducible, plan);
                if (prima !== null) {
                    primaTotalPlan += prima;
                    primaIndividual += prima;
                }
                const totalPlan = totalesPlanPorCobertura.get(cobertura.codigo);
                if (valorAsegurado !== null) totalPlan.valorAsegurado += valorAsegurado;
                if (prima !== null) totalPlan.prima += prima;
                return `<td>${valorAsegurado === null ? '—' : formatearDinero(valorAsegurado)}</td><td>${prima === null ? '—' : formatearDinero(prima)}</td>`;
            }).join('');
            return {
                documento: String(asegurado.numeroDocumento || '—'),
                html: `<tr><td>${asegurado.numeroDocumento || '—'}</td><td>${asegurado.edad ?? '—'}</td><td>${tipoFamiliar}</td><td>${formatearDinero(primaIndividual)}</td>${celdas}</tr>`
            };
        });
        if (plan) filasCalculosPorPlan.set(plan.id, filas);

        if (plan) {
            if (!esComparativaSinCredibilidad) plan.primaTotal = Math.round(primaTotalPlan * 100) / 100;
            primaTotalPoliza += primaTotalPlan;
            resumenPlanes.push({ plan, cantidadAsegurados: asegurados.length, primaTotal: primaTotalPlan, totales: totalesPlanPorCobertura });
            coberturas.forEach(cobertura => {
                const totalPlan = totalesPlanPorCobertura.get(cobertura.codigo);
                const totalPoliza = totalesPolizaPorCobertura.get(cobertura.codigo) || {
                    nombre: cobertura.nombre || cobertura.codigo,
                    valorAsegurado: 0,
                    prima: 0
                };
                totalPoliza.valorAsegurado += totalPlan.valorAsegurado;
                totalPoliza.prima += totalPlan.prima;
                totalesPolizaPorCobertura.set(cobertura.codigo, totalPoliza);
            });
        }
        const filaTotalesCobertura = `<tr class="tasa-unica-row"><td colspan="4"><strong>Totales por cobertura ${plan?.nombre || ''}</strong></td>${coberturas.map(cobertura => {
            const total = totalesPlanPorCobertura.get(cobertura.codigo);
            return `<td><strong>${formatearDinero(total.valorAsegurado)}</strong></td><td><strong>${formatearDinero(total.prima)}</strong></td>`;
        }).join('')}</tr>`;
        return `<section class="calculos-plan-card calculos-plan-bloque">
            <header class="calculos-plan-header">
                <div><span class="calculos-plan-secuencia">${secuenciaPlan}</span><strong>${plan?.nombre || 'Sin plan asignado'}</strong><span>${plan ? `${asegurados.length} asegurado(s) · ${coberturas.map(cobertura => obtenerNombreComercialCobertura(cobertura.codigo)).join(', ')}` : 'Asigna estos asegurados a un plan para calcular sus coberturas.'}</span>${plan ? `<button class="btn btn-primary btn-small calculos-toggle-asegurados" type="button" data-accion-calculos="toggle-asegurados" data-cantidad-asegurados="${asegurados.length}" aria-expanded="false" aria-controls="listado-asegurados-${plan.id}">Ver detalle por asegurado (${asegurados.length})</button>` : ''}</div>
                <div class="calculos-plan-total">
                    <div><span>Prima total del plan</span><strong>${plan ? formatearDinero(primaTotalPlan) : '—'}</strong></div>
                    <div><span>Prima ${estado.poliza.formaPago || 'Anual'} por asegurado</span><strong>${plan ? formatearPrimaPorAsegurado(primaTotalPlan, asegurados.length) : '—'}</strong></div>
                </div>
            </header>
            ${plan ? `<div class="detalle-asegurados-toolbar" id="toolbar-detalle-asegurados-${plan.id}" hidden>
                <label for="filtro-documento-calculos-${plan.id}">Documentos</label>
                <input id="filtro-documento-calculos-${plan.id}" class="filtro-documento-calculos" type="search" placeholder="Ej.: 1012345680, 1012345681" value="${escaparHTML(filtrosCalculosDocumentos.get(plan.id) || '')}" data-filtro-documento-calculos="${escaparHTML(plan.id)}" aria-label="Filtrar uno o varios documentos separados por coma, punto y coma o salto de línea" title="Separa varios documentos con coma (,), punto y coma (;) o salto de línea">
            </div>
            <div style="overflow-x:auto;"><table class="table-editable tabla-calculos"><thead><tr><th>Documento</th><th>Edad</th><th>Tipo de asegurado</th><th>Prima total por persona</th>${coberturas.map(cobertura => `<th>Valor aseg. ${obtenerNombreComercialCobertura(cobertura.codigo)}</th><th>Prima ${obtenerNombreComercialCobertura(cobertura.codigo)}</th>`).join('')}</tr></thead><tbody id="listado-asegurados-${plan.id}" data-calculos-plan="${plan.id}" hidden></tbody><tfoot>${filaTotalesCobertura}<tr><td colspan="${columnas - 1}"><strong>Prima total ${plan.nombre}</strong></td><td><strong>${formatearDinero(primaTotalPlan)}</strong></td></tr></tfoot></table></div>${renderizarBarraPaginacionCalculos(plan.id)}` : ''}
            ${plan && mostrarTasasCobertura ? renderizarTablaTasaPorCobertura(
                renderizarFilasTasaPorCobertura(totalesPlanPorCobertura),
                '',
                `Tasas por cobertura · ${plan.nombre}`,
                '',
                'tabla-tasa-plan'
            ) : ''}
        </section>`;
    }).join('');

    const resumenTasaUnicaPoliza = renderizarFilasTasaPorCobertura(totalesPolizaPorCobertura);

    const totalVidaPoliza = totalesPolizaPorCobertura.get('WET')?.valorAsegurado || 0;
    const tasaUnicaPoliza = formatearTasaUnica(primaTotalPoliza, totalVidaPoliza);
    const cantidadAseguradosPoliza = resumenPlanes.reduce((total, item) => total + item.cantidadAsegurados, 0);
    const detalleFraccionamiento = obtenerDetalleFraccionamiento();
    const primaSegunFormaPago = calcularPrimaPorFormaPago(primaTotalPoliza);
    if (!esComparativaSinCredibilidad) {
        resumenCotizacion = {
            planes: resumenPlanes,
            totalesPoliza: totalesPolizaPorCobertura,
            primaTotalPoliza,
            tasaUnicaPoliza,
            sinPlan: gruposPlanes.some(grupo => !grupo.plan)
        };
    }

    const avisoComparativa = esComparativaSinCredibilidad
        ? `<section class="comparativa-credibilidad" role="status"><strong>Comparativa sin credibilidad</strong><span>Estos resultados se calculan sin usar la información de siniestros. Los datos de la póliza no se modifican.</span></section>`
        : '';

    contenedor.innerHTML = `${avisoComparativa}${tarjetasPlanes}
        ${mostrarTasasCobertura && resumenTasaUnicaPoliza ? renderizarTablaTasaPorCobertura(
            resumenTasaUnicaPoliza,
            'TODOS LOS PLANES',
            'Tasas por cobertura · toda la póliza',
            '',
            'tabla-tasa-poliza'
        ) : ''}
        <section class="calculos-total-poliza">
            <div class="calculos-total-metrica"><span>Tasa única total de la póliza</span><strong>${tasaUnicaPoliza}</strong></div>
            <div class="calculos-total-metrica"><span>Prima anual de la póliza</span><strong>${formatearDinero(primaTotalPoliza)}</strong></div>
            <div class="calculos-total-metrica"><span>Prima ${estado.poliza.formaPago || 'Anual'} por asegurado</span><strong>${formatearPrimaPorAsegurado(primaTotalPoliza, cantidadAseguradosPoliza)}</strong></div>
        </section>`;
    filasCalculosPorPlan.forEach((_, llave) => renderizarPaginaCalculosPlan(llave));
    contenedor.insertAdjacentHTML('beforeend', `<section class="fraccionamiento-resumen">
        <header><strong>Valor según forma de pago</strong><span>Selecciona la forma de pago que prefieras</span></header>
        ${renderizarOpcionesFraccionamiento(primaTotalPoliza)}
        <p class="fraccionamiento-resultado">${obtenerDescripcionFormaPago()}: <strong>${formatearDinero(primaSegunFormaPago)}</strong>.</p>
    </section>`);
    contenedor.insertAdjacentHTML('beforeend', renderizarCampoCondicionesEspeciales());
    contenedor.insertAdjacentHTML('beforeend', renderizarSeccionContinuidad());
    if (estado.poliza.aplicaCredibilidad === true) {
        contenedor.insertAdjacentHTML('beforeend', `<section class="comparativa-credibilidad-acciones">
            <div><strong>${esComparativaSinCredibilidad ? '¿Deseas volver al cálculo con credibilidad?' : '¿Deseas revisar el cálculo sin credibilidad?'}</strong><span>${esComparativaSinCredibilidad ? 'Se volverán a mostrar los resultados que utilizan la información de siniestros.' : 'Podrás comparar los resultados sin usar la información de siniestros, sin alterar la cotización actual.'}</span></div>
            <button class="btn btn-outline" type="button" onclick="renderizarTablaCalculos(${esComparativaSinCredibilidad ? 'false' : 'true'})">${esComparativaSinCredibilidad ? '← Volver a cálculo con credibilidad' : 'Ver comparativa sin credibilidad'}</button>
        </section>`);
    }
}

function renderizarAmparosDisponibles() {
    const selector = document.getElementById('coberturaDisponible');
    if (!selector) return;

    const codigosConfigurados = new Set(estado.coberturasCatalogo.map(cobertura => cobertura.codigo));
    const busqueda = normalizarTexto(document.getElementById('buscadorCoberturas')?.value || '');
    const disponibles = coberturasDisponibles.filter(cobertura => {
        const textoAmparo = `${cobertura.codigo} ${cobertura.codigoAmparo} ${cobertura.nombre}`;
        return !codigosConfigurados.has(cobertura.codigo) && normalizarTexto(textoAmparo).includes(busqueda);
    });
    selector.innerHTML = '<option value="">Selecciona un amparo...</option>' + disponibles
        .map(cobertura => `<option value="${cobertura.codigo}">${cobertura.nombre}</option>`)
        .join('');
    selector.disabled = disponibles.length === 0;
}

function normalizarTexto(valor) {
    return String(valor).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function obtenerAmparoResumidoDefinitivo(nombre) {
    const nombreNormalizado = normalizarTexto(nombre);
    const equivalencia = Object.entries(NOMBRES_AMPARO_RESUMIDO)
        .find(([nombreAnterior]) => normalizarTexto(nombreAnterior) === nombreNormalizado);
    return equivalencia?.[1] || nombre;
}

const REGISTROS_POR_PAGINA_MIN = 20;
const REGISTROS_POR_PAGINA_MAX = 100;
let paginaAsegurados = 1;
let registrosPorPaginaAsegurados = REGISTROS_POR_PAGINA_MIN;
let filtroAsegurados = '';

function normalizarRegistrosPorPagina(valor) {
    const numero = Math.round(Number(valor));
    if (!Number.isFinite(numero)) return REGISTROS_POR_PAGINA_MIN;
    return Math.min(REGISTROS_POR_PAGINA_MAX, Math.max(REGISTROS_POR_PAGINA_MIN, numero));
}

function obtenerAseguradosFiltrados() {
    const texto = normalizarTexto(filtroAsegurados);
    if (!texto) return estado.asegurados;
    return estado.asegurados.filter(asegurado => {
        const valorAsegurado = obtenerValorAseguradoBase(asegurado);
        const contenido = [
            asegurado.numeroDocumento,
            asegurado.tipoAsegurado,
            asegurado.aseguradoPrincipal,
            asegurado.edad,
            asegurado.grupo,
            valorAsegurado > 0 ? formatearDinero(valorAsegurado) : ''
        ].join(' ');
        return normalizarTexto(contenido).includes(texto);
    });
}

function renderizarTablaAsegurados() {
    const tbody = document.querySelector('.table-asegurados tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    const contributiva = esModalidadContributiva();
    const encabezado = document.getElementById('encabezadoAseguradoPrincipal');
    if (encabezado) encabezado.hidden = !contributiva;

    const filtrados = obtenerAseguradosFiltrados();
    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / registrosPorPaginaAsegurados));
    paginaAsegurados = Math.min(Math.max(1, paginaAsegurados), totalPaginas);
    const inicio = (paginaAsegurados - 1) * registrosPorPaginaAsegurados;
    const visibles = filtrados.slice(inicio, inicio + registrosPorPaginaAsegurados);

    visibles.forEach(asegurado => {
        const valorAsegurado = obtenerValorAseguradoBase(asegurado);
        const valorAseguradoTexto = valorAsegurado > 0 ? formatearDinero(valorAsegurado) : '—';
        const documentoPrincipal = asegurado.tipoAsegurado === 'Afiliado principal'
            ? '—'
            : (asegurado.aseguradoPrincipal || '—');

        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td>${escaparHTML(asegurado.numeroDocumento)}</td>
            <td>${escaparHTML(asegurado.tipoAsegurado || '—')}</td>
            ${contributiva ? `<td>${escaparHTML(documentoPrincipal)}</td>` : ''}
            <td>${escaparHTML(asegurado.edad)}</td>
            <td>${escaparHTML(asegurado.grupo || '—')}</td>
            <td>${valorAseguradoTexto}</td>
            <td>
                <button class="btn btn-small btn-secondary" onclick="editarAsegurado('${asegurado.id}')">Editar</button>
                <button class="btn btn-small btn-danger" onclick="eliminarAsegurado('${asegurado.id}')">Eliminar</button>
            </td>
        `;

        tbody.appendChild(fila);
    });

    if (visibles.length === 0) {
        const fila = document.createElement('tr');
        const totalColumnas = contributiva ? 7 : 6;
        fila.innerHTML = `<td colspan="${totalColumnas}" class="text-center text-muted">${estado.asegurados.length === 0
            ? 'No hay asegurados registrados'
            : 'No se encontraron asegurados con ese criterio'}</td>`;
        tbody.appendChild(fila);
    }

    actualizarPaginacionAsegurados(filtrados.length, inicio, visibles.length, totalPaginas);
}

function actualizarPaginacionAsegurados(totalFiltrados, inicio, cantidadVisible, totalPaginas) {
    const contenedor = document.getElementById('paginacionAsegurados');
    if (!contenedor) return;

    contenedor.hidden = estado.asegurados.length === 0;
    const info = document.getElementById('infoPaginacionAsegurados');
    if (info) {
        info.textContent = totalFiltrados === 0
            ? 'Sin registros'
            : `Mostrando ${inicio + 1}-${inicio + cantidadVisible} de ${totalFiltrados}${totalFiltrados !== estado.asegurados.length ? ` (filtrados de ${estado.asegurados.length})` : ''}`;
    }
    const pagina = document.getElementById('paginaActualAsegurados');
    if (pagina) pagina.textContent = `P\u00e1gina ${paginaAsegurados} de ${totalPaginas}`;
    const campo = document.getElementById('registrosPorPaginaAsegurados');
    if (campo && document.activeElement !== campo) campo.value = registrosPorPaginaAsegurados;

    const enPrimera = paginaAsegurados <= 1;
    const enUltima = paginaAsegurados >= totalPaginas;
    document.getElementById('btnPrimeraPaginaAsegurados')?.toggleAttribute('disabled', enPrimera);
    document.getElementById('btnAnteriorPaginaAsegurados')?.toggleAttribute('disabled', enPrimera);
    document.getElementById('btnSiguientePaginaAsegurados')?.toggleAttribute('disabled', enUltima);
    document.getElementById('btnUltimaPaginaAsegurados')?.toggleAttribute('disabled', enUltima);
}

function irAPaginaAsegurados(pagina) {
    paginaAsegurados = pagina;
    renderizarTablaAsegurados();
}

function configurarPaginacionAsegurados() {
    document.getElementById('btnPrimeraPaginaAsegurados')?.addEventListener('click', () => irAPaginaAsegurados(1));
    document.getElementById('btnAnteriorPaginaAsegurados')?.addEventListener('click', () => irAPaginaAsegurados(paginaAsegurados - 1));
    document.getElementById('btnSiguientePaginaAsegurados')?.addEventListener('click', () => irAPaginaAsegurados(paginaAsegurados + 1));
    document.getElementById('btnUltimaPaginaAsegurados')?.addEventListener('click', () => irAPaginaAsegurados(Number.MAX_SAFE_INTEGER));
    const campo = document.getElementById('registrosPorPaginaAsegurados');
    campo?.addEventListener('change', () => {
        registrosPorPaginaAsegurados = normalizarRegistrosPorPagina(campo.value);
        campo.value = registrosPorPaginaAsegurados;
        irAPaginaAsegurados(1);
    });
}

function renderizarTablaSubgrupos() {
    const tbody = document.querySelector('.table-subgrupos tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    estado.subgrupos.forEach(sg => {
        const planes = estado.planes.filter(p => p.subgrupoId === sg.id).length;
        const primaTotal = estado.asegurados
            .filter(a => a.subgrupoId === sg.id)
            .reduce((sum, a) => sum + a.primaIndividual, 0);

        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td>${sg.id.substring(0, 8)}</td>
            <td>${sg.coberturas}</td>
            <td>${sg.asegurados.length}</td>
            <td>${planes}</td>
            <td>${formatearDinero(primaTotal)}</td>
        `;
        tbody.appendChild(fila);
    });

    if (estado.subgrupos.length === 0) {
        const fila = document.createElement('tr');
        fila.innerHTML = '<td colspan="5" class="text-center text-muted">No hay subgrupos</td>';
        tbody.appendChild(fila);
    }
}

function renderizarTablaPlanes() {
    const tbody = document.querySelector('.table-planes tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    estado.planes.forEach(plan => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td>${plan.id.substring(0, 8)}</td>
            <td>${plan.subgrupoId.substring(0, 8)}</td>
            <td>${plan.coberturas}</td>
            <td>${plan.asegurados.length}</td>
            <td>${formatearDinero(plan.primaTotal)}</td>
        `;
        tbody.appendChild(fila);
    });

    if (estado.planes.length === 0) {
        const fila = document.createElement('tr');
        fila.innerHTML = '<td colspan="5" class="text-center text-muted">No hay planes</td>';
        tbody.appendChild(fila);
    }
}

function renderizarDashboard() {
    const totalAsegurados = estado.asegurados.length;
    const totalSubgrupos = estado.subgrupos.length;
    const totalPlanes = estado.planes.length;

    // La prima de los planes corresponde al valor anual; el fraccionamiento solo aplica al total de la póliza.
    const primaAnual = estado.planes.reduce((s, p) => s + (p.primaTotal || 0), 0);
    const detalleFraccionamiento = obtenerDetalleFraccionamiento();
    const primaSegunFormaPago = calcularPrimaPorFormaPago(primaAnual);

    // Complejidad
    const sinSubgrupo = estado.asegurados.filter(a => !a.subgrupoId).length;
    const sinPlan = estado.asegurados.filter(a => !a.planId).length;
    let complejidad = 'Bajo';
    if (totalSubgrupos > 4 || totalPlanes > 10) complejidad = 'Alto';
    else if (totalSubgrupos > 2 || totalPlanes > 5) complejidad = 'Medio';

    const asignarTexto = (id, texto) => {
        const elemento = document.getElementById(id);
        if (elemento) elemento.textContent = texto;
    };
    asignarTexto('totalAsegurados', totalAsegurados);
    asignarTexto('totalSubgrupos', totalSubgrupos);
    asignarTexto('totalPlanes', totalPlanes);
    asignarTexto('nivelComplejidad', complejidad);
    asignarTexto('primaAnual', formatearDinero(primaAnual));
    asignarTexto('primaFormaPago', formatearDinero(primaSegunFormaPago));
    asignarTexto('etiquetaPrimaFormaPago', `${obtenerDescripcionFormaPago()} · ${detalleFraccionamiento.periodos} ${detalleFraccionamiento.periodos === 1 ? 'pago' : 'pagos'}`);

    // Métricas y póliza en el resumen
    const infoPoliza = document.getElementById('infoPolizaResumen');
    if (infoPoliza) {
        const p = estado.poliza;
        infoPoliza.innerHTML = `
            <p><strong>Tomador:</strong> ${p.tomador || '—'}</p>
            <p><strong>Identificación:</strong> ${p.tipoIdentificacion} ${p.numeroIdentificacion || '—'}</p>
            <p><strong>Modalidad del plan:</strong> ${p.modalidadPlan || '—'}</p>
            <p><strong>Vigencia:</strong> ${p.vigenciaDesde || '—'} → ${p.vigenciaHasta || '—'}</p>
            <p><strong>Asesor:</strong> ${p.asesor || '—'}</p>
            <p><strong>Canal:</strong> ${p.canalComercial || '—'}</p>
            <p><strong>Forma de pago:</strong> ${obtenerDescripcionFormaPago()} (${detalleFraccionamiento.periodos} ${detalleFraccionamiento.periodos === 1 ? 'pago' : 'pagos'} · Factor ${formatearPorcentaje(detalleFraccionamiento.factor)})</p>
            <p><strong>Comisión:</strong> ${p.comision || 0}%${esCanalPromotora(p.canalComercial) ? ` | Honorario Promotora: ${p.honorarioPromotora || 0}%` : ''}</p>
            <p><strong>Siniestralidad:</strong> ${formatearDinero(p.valorSiniestrosTotales || 0)} en ${p.anosExposicion || 0} año(s) de exposición | Promedio: ${formatearDinero(p.siniestrosPromedio || 0)}</p>
            ${p.aplicaCredibilidad && p.detalleSiniestrosCobertura && (p.siniestrosPorCobertura || []).length
                ? `<p><strong>Siniestros por cobertura:</strong> ${p.siniestrosPorCobertura.map(item => `${escaparHTML(item.nombre)}: ${formatearDinero(item.valor || 0)}`).join(' | ')}</p>`
                : ''}
        `;
    }

    const metrics = document.getElementById('metricsResumen');
    if (metrics) {
        const sinAsig = sinSubgrupo > 0 ? `<p style="color:var(--color-danger);">&#9888; ${sinSubgrupo} asegurado(s) sin subgrupo</p>` : '';
        const sinPlanTxt = sinPlan > 0 ? `<p style="color:var(--color-warning);">&#9888; ${sinPlan} asegurado(s) sin plan</p>` : '';
        metrics.innerHTML = `
            <p><strong>Subgrupos:</strong> ${totalSubgrupos}</p>
            <p><strong>Planes:</strong> ${totalPlanes}</p>
            <p><strong>Prima anual:</strong> ${formatearDinero(primaAnual)}</p>
            <p><strong>Valor por pago (${obtenerDescripcionFormaPago()}):</strong> ${formatearDinero(primaSegunFormaPago)}</p>
            <p><strong>Complejidad:</strong> ${complejidad}</p>
            ${sinAsig}${sinPlanTxt}
        `;
    }
}

function renderizarSugerencias() {
    const panel = document.getElementById('sugerenciasPanel');
    if (!panel) return;

    generarSugerencias();

    if (estado.sugerencias.length === 0) {
        panel.innerHTML = '<p class="text-center text-muted">No hay sugerencias en este momento</p>';
        return;
    }

    let html = '';
    estado.sugerencias.forEach(grupo => {
        html += `<div class="sugerencia-item">
            <div class="sugerencia-titulo">${grupo.titulo}</div>`;

        if (grupo.sugerencias && grupo.sugerencias.length > 0) {
            html += '<ul style="padding-left: 20px;">';
            grupo.sugerencias.forEach(sug => {
                if (typeof sug === 'string') {
                    html += `<li>${sug}</li>`;
                } else {
                    html += `<li>${JSON.stringify(sug).substring(0, 80)}...</li>`;
                }
            });
            html += '</ul>';
        }

        html += '</div>';
    });

    panel.innerHTML = html;
}

/* ============================================================
   SECCIÓN 13: EVENT LISTENERS
   ============================================================ */

function actualizarCamposComerciales() {
    const canal = document.getElementById('canalComercial');
    const contenedorComisiones = document.querySelector('.comisiones-grid');
    const grupoPromotora = document.getElementById('grupoHonorarioPromotora');
    const honorarioPromotora = document.getElementById('honorarioPromotora');
    const canalActual = normalizarCanalComercial(estado.poliza.canalComercial);
    const esPromotora = canalActual === 'PROMOTORAS';

    if (canal) canal.value = canalActual;
    const campoRegional = document.getElementById('regional');
    if (campoRegional) campoRegional.value = estado.poliza.regional || '';
    document.querySelectorAll('.dato-asesor').forEach(el => { el.hidden = !estado.poliza.asesor; });
    document.querySelectorAll('.dato-oficina-asesor').forEach(el => {
        el.hidden = !(estado.poliza.oficinaAsesor || canalActual);
    });

    if (grupoPromotora) grupoPromotora.hidden = !esPromotora;
    contenedorComisiones?.classList.toggle('solo-comision', !esPromotora);
    if (honorarioPromotora) {
        honorarioPromotora.disabled = !esPromotora;
        if (!esPromotora) honorarioPromotora.value = '0';
    }

    estado.poliza.canalComercial = canalActual;
    if (!esPromotora) estado.poliza.honorarioPromotora = 0;
    actualizarFactorGasto();
    guardarEstado();
}

function obtenerRetornoMaximo() {
    const comision = Number(document.getElementById('comision')?.value);
    const disponible = Number.isFinite(comision) ? 40 - comision : 30;
    return Math.max(0, Math.min(30, Math.round(disponible * 10) / 10));
}

function ajustarRetornoAlLimite() {
    const campoRetorno = document.getElementById('retorno');
    if (!campoRetorno) return;
    const maximo = obtenerRetornoMaximo();
    campoRetorno.max = String(maximo);
    if (campoRetorno.value === '') return;
    const retorno = Number(campoRetorno.value);
    if (Number.isFinite(retorno) && retorno > maximo) {
        campoRetorno.value = String(maximo);
        estado.poliza.retorno = maximo;
        mostrarToast(`El retorno se ajustó a ${maximo}% para que comisión + retorno no supere 40% ni el retorno supere 30%.`, 'info');
    }
}

function validarComisionRetorno(mostrarMensaje = false) {
    const campoComision = document.getElementById('comision');
    const campoRetorno = document.getElementById('retorno');
    if (!campoComision || !campoRetorno) return true;

    const comision = Number(campoComision.value);
    const retorno = Number(campoRetorno.value);
    let mensaje = '';
    if (campoRetorno.value === '' || !Number.isFinite(retorno) || retorno < 0 || retorno > 30) {
        mensaje = 'El retorno debe ser un valor entre 0% y 30%.';
    } else if (Number.isFinite(comision) && comision + retorno > 40) {
        mensaje = 'La suma de comisión y retorno no puede superar 40%.';
    } else if (campoRetorno.validity.stepMismatch) {
        mensaje = 'El retorno debe ingresarse en incrementos de 0,1%.';
    }

    campoRetorno.setCustomValidity(mensaje);
    campoRetorno.classList.toggle('campo-invalido', Boolean(mensaje));
    campoRetorno.setAttribute('aria-invalid', String(Boolean(mensaje)));
    if (mostrarMensaje && mensaje) {
        campoRetorno.focus();
        mostrarToast(mensaje, 'warning');
        return false;
    }
    return !mensaje;
}

function actualizarFactorGasto() {
    const detalle = obtenerRecargoComercial();
    estado.poliza.factorGasto = detalle.total;
    renderizarTablaCalculos();
}

function setupEventListeners() {
    // Navegación de pasos
    document.querySelectorAll('.step').forEach((step, index) => {
        step.addEventListener('click', () => irAlPaso(index + 1));
    });

    // Botones de acción generales
    document.getElementById('btnVolverLanding')?.addEventListener('click', volverAlLanding);
    document.getElementById('btnLimpiar')?.addEventListener('click', () => {
        limpiarDatosGeneralesPoliza();
        mostrarToast('Se limpiaron los datos de esta sección. El resto de la cotización se conservó.', 'success');
    });

    // Navegación por botones de siguiente en cada paso
    for (let i = 1; i <= 6; i++) {
        document.getElementById(`btnSiguiente${i}`)?.addEventListener('click', () => {
            if (i === 2 && !validarValoresMinimosParaCotizar()) return;
            if (i === 1) {
                if (!validarActividadAsegurable()) return;
                if (!validarSiniestralidadRequerida()) return;
            }
            irAlPaso(i + 1);
        });
    }
    for (let i = 1; i <= 6; i++) {
        document.getElementById(`btnAtras${i}`)?.addEventListener('click', () => irAlPaso(i));
    }

    // Paso 1: Póliza - campos actualizados
    const camposPoliza = [
        'tomador', 'tipoIdentificacion', 'numeroIdentificacion', 'modalidadPlan',
        'vigenciaDesde', 'vigenciaHasta',
        'formaPago', 'fechaCobro',
        'numeroPoliza', 'segmento', 'direccionCorrespondencia', 'validezOferta'
    ];
    camposPoliza.forEach(campo => {
        document.getElementById(campo)?.addEventListener('change', (e) => {
            estado.poliza[campo] = e.target.value;
            if (campo === 'modalidadPlan') {
                const ajustes = aplicarLimiteVoluntariaAValoresExistentes();
                actualizarValidacionEdadModal();
                actualizarColumnasExcelSegunModalidad();
                actualizarCampoAseguradoPrincipalModal();
                renderizarTablaAsegurados();
                if (ajustes.length > 0) {
                    recalcularTodo();
                    mostrarResumenModificaciones({ ajustes });
                    mostrarToast(`${ajustes.length} valor(es) asegurado(s) fueron ajustados al máximo de ${formatearDinero(VALOR_ASEGURADO_MAXIMO_VOLUNTARIA)} para póliza contributiva.`, 'info');
                }
            }
            guardarEstado();
            if (campo === 'formaPago') {
                actualizarCampoPagoMensual();
                renderizarTablaCalculos();
                renderizarDashboard();
            }
        });
    });
    document.getElementById('tipoPagoMensual')?.addEventListener('change', evento => {
        actualizarTipoPagoMensual(evento.target.value);
    });
    document.getElementById('vigenciaDesde')?.addEventListener('change', evento => sincronizarVigencia('vigenciaDesde', evento.target.value));
    document.getElementById('vigenciaHasta')?.addEventListener('change', evento => sincronizarVigencia('vigenciaHasta', evento.target.value));
    document.getElementById('fechaCobro')?.addEventListener('change', evento => sincronizarFechaCobro(evento.target.value));
    document.addEventListener('click', evento => {
        const opcionFormaPago = evento.target.closest('[data-forma-pago]');
        if (opcionFormaPago && !evento.target.closest('[data-tipo-pago-mensual]')) {
            solicitarCambioFormaPago(opcionFormaPago.dataset.formaPago);
        }
    });
    document.addEventListener('keydown', evento => {
        const opcionFormaPago = evento.target.closest('[data-forma-pago]');
        if (opcionFormaPago && (evento.key === 'Enter' || evento.key === ' ')) {
            evento.preventDefault();
            solicitarCambioFormaPago(opcionFormaPago.dataset.formaPago);
        }
    });
    document.addEventListener('change', evento => {
        if (evento.target.matches('[data-tipo-pago-mensual]')) {
            actualizarTipoPagoMensual(evento.target.value);
            return;
        }
        if (evento.target.matches('input[name="esContinuidad"]')) {
            estado.poliza.esContinuidad = evento.target.value === 'si';
            actualizarVisibilidadCamposContinuidad();
            guardarEstado();
            return;
        }
        if (evento.target.matches('#numeroPolizaAnterior, #companiaAnterior')) {
            const campo = evento.target.id;
            estado.poliza[campo] = evento.target.value;
            evento.target.classList.remove('campo-invalido');
            guardarEstado();
        }
    });
    document.addEventListener('input', evento => {
        if (evento.target.matches('#condicionesEspeciales')) {
            estado.poliza.condicionesEspeciales = evento.target.value;
            guardarEstado();
            return;
        }
        if (!evento.target.matches('#numeroPolizaAnterior, #companiaAnterior')) return;
        estado.poliza[evento.target.id] = evento.target.value;
        evento.target.classList.remove('campo-invalido');
        guardarEstado();
    });
    document.getElementById('btnConfirmarFormaPago')?.addEventListener('click', confirmarCambioFormaPago);
    document.getElementById('btnCancelarCambioFormaPago')?.addEventListener('click', cancelarCambioFormaPago);
    document.getElementById('btnCerrarConfirmarFormaPago')?.addEventListener('click', cancelarCambioFormaPago);
    document.getElementById('modalConfirmarFormaPago')?.addEventListener('click', evento => {
        if (evento.target.id === 'modalConfirmarFormaPago') cancelarCambioFormaPago();
    });
    document.addEventListener('click', evento => {
        const botonRestriccion = evento.target.closest('[data-plan-restriccion]');
        if (botonRestriccion) abrirModalRestriccionPlan(botonRestriccion.dataset.planRestriccion);
    });
    document.getElementById('modalRestriccionPlan')?.addEventListener('click', evento => {
        if (evento.target.id === 'modalRestriccionPlan') cerrarModalRestriccionPlan();
    });
    document.getElementById('modalConfirmacionCotizador')?.addEventListener('click', evento => {
        if (evento.target.id === 'modalConfirmacionCotizador') cancelarConfirmacionCotizador();
    });
    document.addEventListener('keydown', evento => {
        const modalConfirmacion = document.getElementById('modalConfirmacionCotizador');
        if (evento.key === 'Escape' && modalConfirmacion?.style.display === 'flex') {
            cancelarConfirmacionCotizador();
        }
    });
    const campoCodigoAsesor = document.getElementById('codigoAsesor');
    campoCodigoAsesor?.addEventListener('input', () => {
        ultimoCodigoAsesorConsultado = '';
        limpiarDatosAsesor();
        estado.poliza.codigoAsesor = campoCodigoAsesor.value.trim();
        guardarEstado();
    });
    campoCodigoAsesor?.addEventListener('blur', consultarAsesorPorCodigo);
    document.getElementById('oficinaAsesor')?.addEventListener('change', evento => {
        seleccionarOficinaAsesor(evento.target.value);
    });
    campoCodigoAsesor?.addEventListener('keydown', evento => {
        if (evento.key === 'Enter') {
            evento.preventDefault();
            consultarAsesorPorCodigo();
        }
    });
    if (campoCodigoAsesor && estado.poliza.codigoAsesor) {
        campoCodigoAsesor.value = estado.poliza.codigoAsesor;
        const campoNombreAsesor = document.getElementById('asesor');
        if (campoNombreAsesor) campoNombreAsesor.value = estado.poliza.asesor || '';
        renderizarOficinasAsesor();
        if (estado.poliza.asesor) ultimoCodigoAsesorConsultado = estado.poliza.codigoAsesor;
    }
    const buscadorActividad = document.getElementById('actividad');
    buscadorActividad?.addEventListener('input', () => {
        estado.poliza.actividad = '';
        estado.poliza.actividadDetalle = null;
        renderizarActividadesEconomicas();
    });
    buscadorActividad?.addEventListener('focus', renderizarActividadesEconomicas);
    buscadorActividad?.addEventListener('keydown', evento => {
        if (evento.key === 'Escape') ocultarListaActividades();
        if (evento.key === 'Enter') {
            const primeraOpcion = document.querySelector('#listaActividades [data-actividad-indice]');
            if (primeraOpcion) {
                evento.preventDefault();
                actualizarActividadEconomica(primeraOpcion.dataset.actividadIndice);
            }
        }
    });
    document.getElementById('listaActividades')?.addEventListener('click', evento => {
        const opcion = evento.target.closest('[data-actividad-indice]');
        if (opcion) actualizarActividadEconomica(opcion.dataset.actividadIndice);
    });
    document.addEventListener('click', evento => {
        if (!evento.target.closest('.actividad-selector')) ocultarListaActividades();
    });
    ['comision', 'honorarioPromotora'].forEach(campo => {
        document.getElementById(campo)?.addEventListener('change', (e) => {
            const maximo = campo === 'comision' ? 30 : 10;
            const minimo = campo === 'comision' ? 10 : 0;
            const valorIngresado = Number(e.target.value);
            const valor = Math.min(Math.max(Math.round(valorIngresado) || minimo, minimo), maximo);
            if (valor !== valorIngresado) {
                e.target.value = valor;
                const nombre = campo === 'comision' ? 'La comisión' : 'El honorario de promotora';
                mostrarToast(`${nombre} debe ser un número entero entre ${minimo}% y ${maximo}%.`, 'warning');
            }
            estado.poliza[campo] = valor;
            if (campo === 'comision') ajustarRetornoAlLimite();
            validarComisionRetorno(false);
            actualizarFactorGasto();
            guardarEstado();
        });
    });
    document.getElementById('retorno')?.addEventListener('input', () => {
        ajustarRetornoAlLimite();
        validarComisionRetorno(false);
    });
    document.getElementById('retorno')?.addEventListener('change', evento => {
        const retornoIngresado = evento.target.value === '' ? 0 : Number(evento.target.value);
        const retorno = Number.isFinite(retornoIngresado) ? retornoIngresado : 0;
        const maximo = obtenerRetornoMaximo();
        const valor = Math.min(Math.max(Math.round(retorno * 10) / 10, 0), maximo);
        if (valor !== retorno) {
            mostrarToast(`El retorno se ajustó a ${valor}% (máximo permitido: ${maximo}%).`, 'warning');
        }
        evento.target.value = valor;
        estado.poliza.retorno = valor;
        validarComisionRetorno(false);
        actualizarFactorGasto();
        guardarEstado();
    });
    actualizarCamposComerciales();
    document.getElementById('aplicaCredibilidad')?.addEventListener('change', () => actualizarAplicacionCredibilidad());
    document.getElementById('valorSiniestrosTotales')?.addEventListener('input', () => actualizarSiniestralidad());
    document.getElementById('detalleSiniestrosCobertura')?.addEventListener('change', cambiarDetalleSiniestros);
    const listaSiniestrosCobertura = document.getElementById('listaSiniestrosCobertura');
    listaSiniestrosCobertura?.addEventListener('input', evento => {
        if (evento.target.matches('input[data-codigo]')) actualizarValorSiniestroCobertura(evento.target);
    });
    listaSiniestrosCobertura?.addEventListener('change', evento => {
        if (evento.target.matches('input[data-codigo-check]')) {
            alternarAgrupacionSiniestro(evento.target.dataset.codigoCheck, evento.target.checked);
        }
    });
    document.getElementById('anosExposicion')?.addEventListener('change', evento => {
        const valorIngresado = Number(evento.target.value);
        if (evento.target.value !== '' && Number.isFinite(valorIngresado)) {
            evento.target.value = Math.min(4, Math.max(0, Math.round(valorIngresado)));
        }
        actualizarSiniestralidad();
    });

    // Paso 3: Coberturas
    document.getElementById('btnAgregarCobertura')?.addEventListener('click', agregarCobertura);
    document.getElementById('buscadorCoberturas')?.addEventListener('input', renderizarAmparosDisponibles);
    document.getElementById('btnDescargarCSV')?.addEventListener('click', generarPlantillaCSV);

    // Paso 2: Asegurados
    document.getElementById('buscadorAsegurado')?.addEventListener('input', (e) => {
        filtroAsegurados = e.target.value;
        paginaAsegurados = 1;
        renderizarTablaAsegurados();
    });
    configurarPaginacionAsegurados();
    configurarPaginacionAsignacion();
    configurarPaginacionCalculos();

    document.getElementById('btnAgregarAsegurado')?.addEventListener('click', () => agregarAsegurado());
    document.getElementById('aseguradoEdad')?.addEventListener('input', actualizarValidacionEdadModal);
    document.getElementById('aseguradoTipo')?.addEventListener('change', () => {
        actualizarValidacionEdadModal();
        actualizarCampoAseguradoPrincipalModal();
    });
    document.getElementById('aseguradoValor')?.addEventListener('input', (evento) => {
        formatearCampoMoneda(evento.target);
        limitarValorAseguradoEnCampo(evento.target);
    });
    document.getElementById('btnExportarAseguradosAlt')?.addEventListener('click', exportarAseguradosExcel);
    document.getElementById('btnExportarRelacionAsegurados')?.addEventListener('click', exportarRelacionAseguradosExcel);
    document.getElementById('btnExportarAseguradosFinal')?.addEventListener('click', exportarAsegurados);
    document.getElementById('btnExportarCSVSubgrupos')?.addEventListener('click', exportarSubgrupos);
    document.getElementById('btnExportarCSVPlanes')?.addEventListener('click', exportarPlanes);
    document.getElementById('btnExportarJSONResumen')?.addEventListener('click', exportarResumen);
    document.getElementById('btnLimpiarTodo')?.addEventListener('click', limpiarEstado);

    // Renovación: buscar con Enter en número de documento
    document.getElementById('numDocBusqueda')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') buscarPolizasRenovacion();
    });
    document.getElementById('numPolizaBusqueda')?.addEventListener('keydown', evento => {
        if (evento.key === 'Enter') evento.preventDefault();
    });
    document.getElementById('tipoDocBusqueda')?.addEventListener('change', actualizarAyudaDocumentoBusqueda);
    actualizarAyudaDocumentoBusqueda();
    cambiarModoBusquedaRenovacion('tomador');
}

function cambiarModoBusquedaRenovacion(modo) {
    const esBusquedaPorPoliza = modo === 'poliza';
    const campoTipoDocumento = document.getElementById('campoTipoDocumentoBusqueda');
    const campoNumeroDocumento = document.getElementById('campoNumeroDocumentoBusqueda');
    const campoNumeroPoliza = document.getElementById('campoNumeroPolizaBusqueda');
    const formulario = document.querySelector('.busqueda-form');
    const botonBuscar = document.getElementById('btnBuscarPolizas');
    const botonTomador = document.getElementById('btnBuscarPorTomador');
    const botonPoliza = document.getElementById('btnBuscarPorNumeroPoliza');
    if (!campoTipoDocumento || !campoNumeroDocumento || !campoNumeroPoliza || !formulario || !botonBuscar || !botonTomador || !botonPoliza) return;

    document.getElementById('resultadosBusqueda').style.display = 'none';
    document.getElementById('errorBusqueda').style.display = 'none';
    campoTipoDocumento.hidden = esBusquedaPorPoliza;
    campoNumeroDocumento.hidden = esBusquedaPorPoliza;
    campoNumeroPoliza.hidden = !esBusquedaPorPoliza;
    formulario.classList.toggle('busqueda-form-por-poliza', esBusquedaPorPoliza);
    botonBuscar.disabled = esBusquedaPorPoliza;
    botonBuscar.textContent = esBusquedaPorPoliza ? 'Buscar Póliza' : 'Buscar pólizas';
    botonTomador.classList.toggle('btn-primary', !esBusquedaPorPoliza);
    botonTomador.classList.toggle('btn-outline', esBusquedaPorPoliza);
    botonTomador.setAttribute('aria-pressed', String(!esBusquedaPorPoliza));
    botonPoliza.classList.toggle('btn-primary', esBusquedaPorPoliza);
    botonPoliza.classList.toggle('btn-outline', !esBusquedaPorPoliza);
    botonPoliza.setAttribute('aria-pressed', String(esBusquedaPorPoliza));
    actualizarAyudaDocumentoBusqueda();
}

function actualizarAyudaDocumentoBusqueda() {
    const tipoDocumento = document.getElementById('tipoDocBusqueda')?.value;
    const campoDocumento = document.getElementById('numDocBusqueda');
    const ayudaDocumento = document.getElementById('ayudaDocumentoBusqueda');
    if (!campoDocumento || !ayudaDocumento) return;

    const esNit = tipoDocumento === 'A';
    campoDocumento.placeholder = esNit ? 'Ej: 8909037905' : 'Ej: 1020455161';
    ayudaDocumento.hidden = !esNit;
    const formulario = campoDocumento.closest('.busqueda-form');
    formulario?.classList.toggle('busqueda-form-con-ayuda-nit', esNit && !formulario.classList.contains('busqueda-form-por-poliza'));
}

/* ============================================================
   SECCIÓN 14: INICIALIZACIÓN
   ============================================================ */

/* ============================================================
   SECCIÓN 15: FLUJO DE NEGOCIO Y PANTALLAS INICIALES
   ============================================================ */

/* ---- Navegación entre pantallas ---- */

function mostrarSoloPantalla(idPantalla) {
    const pantallas = [
        'pantalla-landing',
        'pantalla-renovacion',
        'mainContainer'
    ];
    pantallas.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = id === idPantalla ? (id === 'mainContainer' ? 'block' : 'flex') : 'none';
    });
}

function seleccionarTipoNegocio(tipo) {
    flujo.tipo = tipo;
    flujo.subtipo = null;
    flujo.polizaSeleccionada = null;

    if (tipo === 'nuevo') {
        seleccionarSubtipo('cotizacion');
    } else {
        reiniciarDatosCotizacion();
        mostrarSoloPantalla('pantalla-renovacion');
        document.getElementById('tipoDocBusqueda').value = '';
        document.getElementById('numDocBusqueda').value = '';
        document.getElementById('resultadosBusqueda').style.display = 'none';
        document.getElementById('loadingBusqueda').style.display = 'none';
        document.getElementById('errorBusqueda').style.display = 'none';
    }
}

function seleccionarSubtipo(subtipo) {
    flujo.subtipo = subtipo;
    reiniciarDatosCotizacion();
    mostrarWizard();
    cargarActividadesEconomicas();
}

function limpiarDatosGeneralesPoliza() {
    const formulario = document.getElementById('formPoliza');
    if (!formulario) throw new Error('No fue posible limpiar los datos generales de la póliza.');

    consultaAsesorEnCurso++;
    ultimoCodigoAsesorConsultado = '';
    formulario.reset();
    formulario.querySelectorAll('.campo-invalido').forEach(campo => {
        campo.classList.remove('campo-invalido');
        campo.removeAttribute('aria-invalid');
        if (typeof campo.setCustomValidity === 'function') campo.setCustomValidity('');
    });

    Object.assign(estado.poliza, {
        tomador: '',
        tipoIdentificacion: 'NIT',
        numeroIdentificacion: '',
        modalidadPlan: 'Patronal (No Contributiva)',
        actividad: '',
        actividadDetalle: null,
        vigenciaDesde: '',
        vigenciaHasta: '',
        formaPago: 'Anual',
        tipoPagoMensual: 'Vencida',
        fechaCobro: '',
        numeroPoliza: '',
        segmento: '',
        direccionCorrespondencia: '',
        validezOferta: '',
        comision: 20,
        retorno: 0,
        honorarioPromotora: 10,
        aplicaCredibilidad: false,
        valorSiniestrosTotales: 0,
        anosExposicion: 0,
        siniestrosPromedio: 0,
        siniestrosInformados: false,
        detalleSiniestrosCobertura: false,
        gruposSiniestrosPoliza: [],
        siniestrosPorCobertura: [],
        codigoAsesor: '',
        asesor: '',
        regional: '',
        oficinasAsesor: [],
        oficinaAsesor: '',
        codigoOficinaAsesor: '',
        canalComercial: ''
    });

    validarComisionRetorno(false);
    limpiarCamposAdicionalesCotizacion();
    establecerFechasDefault();
    limpiarDatosAsesor(true);
    actualizarCampoPagoMensual();
    actualizarAplicacionCredibilidad(true);
    ocultarListaActividades();
    recalcularTodo();
}

function reiniciarDatosCotizacion() {
    const formulario = document.getElementById('formPoliza');
    formulario?.reset();
    formulario?.querySelectorAll('.campo-invalido').forEach(campo => campo.classList.remove('campo-invalido'));
    consultaAsesorEnCurso++;
    ultimoCodigoAsesorConsultado = '';
    pasoActual = 1;
    estado.asegurados = [];
    estado.subgrupos  = [];
    estado.planes     = [];
    coberturasDisponibles = [...catalogoCoberturasCompleto];
    estado.coberturasCatalogo = crearCatalogoInicial();
    estado.poliza = {
        id: generarUUID(),
        tomador: '', tipoIdentificacion: 'NIT', numeroIdentificacion: '',
        modalidadPlan: 'Patronal (No Contributiva)', actividad: '', vigenciaDesde: '', vigenciaHasta: '',
        actividadDetalle: null,
        oficina: '', formaPago: 'Anual', tipoPagoMensual: 'Vencida', fechaCobro: '',
        condicionesEspeciales: '',
        esContinuidad: false, numeroPolizaAnterior: '', companiaAnterior: '',
        numeroPoliza: '', segmento: '', direccionCorrespondencia: '', validezOferta: '',
        comision: 20, retorno: 0, honorarioPromotora: 10,
        aplicaCredibilidad: false,
        valorSiniestrosTotales: 0, anosExposicion: 0, siniestrosPromedio: 0,
        siniestrosInformados: false, detalleSiniestrosCobertura: false, gruposSiniestrosPoliza: [], siniestrosPorCobertura: [],
        codigoAsesor: '', asesor: '', regional: '', oficinasAsesor: [], oficinaAsesor: '', codigoOficinaAsesor: '',
        canalComercial: ''
    };
    validarComisionRetorno(false);
    limpiarCamposAdicionalesCotizacion();
    establecerFechasDefault();
    limpiarDatosAsesor(true);
    actualizarAplicacionCredibilidad(true);
    actualizarSiniestralidad(true);
    ocultarListaActividades();
    guardarEstado();
}

function volverAlLanding() {
    mostrarSoloPantalla('pantalla-landing');
    flujo.tipo = null;
    flujo.subtipo = null;
    flujo.polizaSeleccionada = null;
}

function mostrarWizard() {
    mostrarSoloPantalla('mainContainer');
    actualizarBadgeFlujo();
    actualizarCampoPagoMensual();
    actualizarColumnasExcelSegunModalidad();
    // Mostrar / ocultar paneles de modo en paso 2 (asegurados)
    // Para renovación, no se muestran paneles de carga ya que los datos vienen del sistema
    const panelSim   = document.getElementById('panelSimulacion');
    const panelExcel = document.getElementById('panelExcel');
    const esNuevo = flujo.tipo === 'nuevo';
    if (panelSim)   panelSim.style.display   = (esNuevo && flujo.subtipo === 'simulacion') ? 'block' : 'none';
    if (panelExcel) panelExcel.style.display  = (esNuevo && flujo.subtipo === 'cotizacion') ? 'block' : 'none';
    renderizarGruposSalariales();
    renderizarTablaCoberturas();
    irAlPaso(1);
}

function actualizarBadgeFlujo() {
    const badge = document.getElementById('badgeFlujo');
    if (!badge) return;
    const labels = {
        'nuevo-simulacion': 'Seguro Nuevo &mdash; Simulación',
        'nuevo-cotizacion': 'Seguro Nuevo - Plan Vida Integral',
        'renovacion':       'Modificación / Renovación'
    };
    const key = flujo.tipo === 'renovacion' ? 'renovacion' : `${flujo.tipo}-${flujo.subtipo}`;
    badge.innerHTML = `<strong>Flujo:</strong> ${labels[key] || ''}`;
    badge.style.display = key ? 'inline-flex' : 'none';
}

async function cargarCatalogoCoberturas() {
    try {
        const respuesta = await fetch('data/CoberturasVG.json');
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);

        const amparos = await respuesta.json();
        const catalogoCompleto = amparos.map(amparo => ({
            codigo: amparo.Codigo_Amparo_Op,
            codigoAmparo: amparo.Codigo_Amparo,
            nombre: amparo.Amparo_Detallado,
            tasaBase: TASA_BASE_SISTEMA,
            obligatoria: amparo.Codigo_Amparo_Op === 'WET'
        }));

        const codigosAmparo = catalogoCompleto
            .map(cobertura => String(cobertura.codigoAmparo).replace(/\.0$/, ''))
            .join(',');
        const filasApi = await consultarTasasEnApi(codigosAmparo);
        const filasCoreGW = filasApi.filter(fila => String(fila.Core ?? '').trim().toUpperCase() === 'GW');
        actualizarDatosTasasDesdeFilas(filasCoreGW);
        const resumenesCoreGW = new Map();
        filasCoreGW.forEach(fila => {
                const codigo = String(fila.Codigo_Amparo ?? '').replace(/\.0$/, '');
                if (!resumenesCoreGW.has(codigo)) {
                    resumenesCoreGW.set(codigo,
                        fila.Amparo_Resumido_Definitivo
                        ?? fila['Amparo_Resumido Definitivo']
                        ?? fila['Amparo_Resumido(Nuevo Nombre)']
                        ?? fila.Amparo_Resumido_Nuevo_Nombre
                        ?? fila.Amparo_Resumido
                        ?? ''
                    );
                }
            });
        const coberturasCoreGW = catalogoCompleto
            .filter(cobertura => resumenesCoreGW.has(String(cobertura.codigoAmparo).replace(/\.0$/, '')))
            .map(cobertura => {
                const amparoResumidoOriginal = resumenesCoreGW.get(String(cobertura.codigoAmparo).replace(/\.0$/, ''));
                const amparoResumido = obtenerAmparoResumidoDefinitivo(amparoResumidoOriginal);
                return {
                    ...cobertura,
                    amparoDetallado: cobertura.nombre,
                    nombre: amparoResumido || cobertura.nombre,
                    amparoResumido,
                    aliasesAmparoResumido: Object.entries(NOMBRES_AMPARO_RESUMIDO)
                        .filter(([, nombreNuevo]) => normalizarTexto(nombreNuevo) === normalizarTexto(amparoResumido))
                        .map(([nombreAnterior]) => nombreAnterior)
                };
            });

        // Un mismo amparo puede llegar con más de un código del Core GW. Para crear
        // planes solo se muestra una vez, usando el nuevo nombre definitivo como llave.
        const coberturaApiPorNombre = new Map(
            coberturasCoreGW.map(cobertura => [normalizarTexto(cobertura.amparoResumido || cobertura.nombre), cobertura])
        );
        const coberturaLocalPorCodigo = new Map(
            catalogoCompleto.map(cobertura => [cobertura.codigo, cobertura])
        );
        coberturasDisponibles = AMPAROS_RESUMIDOS_DEFINITIVOS.map(({ nombre, codigo }) => {
            const coberturaApi = coberturaApiPorNombre.get(normalizarTexto(nombre));
            const coberturaLocal = coberturaLocalPorCodigo.get(codigo);
            const cobertura = coberturaLocal || coberturaApi;

            if (!cobertura) return null;
            return {
                ...cobertura,
                nombre,
                amparoResumido: nombre,
                aliasesAmparoResumido: Object.entries(NOMBRES_AMPARO_RESUMIDO)
                    .filter(([, nombreDefinitivo]) => normalizarTexto(nombreDefinitivo) === normalizarTexto(nombre))
                    .map(([nombreAnterior]) => nombreAnterior)
            };
        }).filter(Boolean);

        if (coberturasDisponibles.length === 0) {
            throw new Error('La API no devolvió amparos pertenecientes al Core GW.');
        }

        catalogoCoberturasCompleto = [...coberturasDisponibles];
        actualizarCoberturasPorActividad();

        if (estado.asegurados.length === 0) {
            estado.coberturasCatalogo = crearCatalogoInicial();
        } else {
            sincronizarVidaObligatoria();
        }
        sincronizarNombresVisiblesCoberturas();
        renderizarTablaCoberturas();
        renderizarAsignacionPlanes();
        guardarEstado();
        console.info(`Catálogo Core GW cargado: ${coberturasDisponibles.length} amparos.`);
    } catch (error) {
        console.warn('No se pudo cargar data/CoberturasVG.json:', error);
        coberturasDisponibles = [];
        if (estado.asegurados.length === 0) estado.coberturasCatalogo = [];
        renderizarTablaCoberturas();
        mostrarToast('No fue posible cargar los amparos del Core GW.', 'warning');
    }
}

/* ---- Búsqueda de pólizas de renovación ---- */

const API_POLIZAS_TOMADOR = 'https://2fa36fac371d4dcf8ae6279f09e7bc.87.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/01/workflows/69988fd0736244bd95c857c2df907d58/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=Fa49HIuVHllcttrTgRX6Y4Yz-MVgKLLLn07KOuBRt98';
const CLAVE_POLIZA_RENOVACION = 'polizaRenovacionSeleccionada';
const TIPO_IDENTIFICACION_POR_PREFIJO = { C: 'CC', E: 'CE', A: 'NIT' };
let polizasRenovacionActuales = [];

function sumarUnAnioISO(fechaISO) {
    const [anio, mes, dia] = String(fechaISO || '').slice(0, 10).split('-').map(Number);
    if (!anio || !mes || !dia) return '';
    const fecha = new Date(anio + 1, mes - 1, dia);
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
}

function formatearFechaISO(fechaISO) {
    const [anio, mes, dia] = String(fechaISO || '').slice(0, 10).split('-');
    return anio && mes && dia ? `${dia}/${mes}/${anio}` : '—';
}

function normalizarPolizaRenovacion(fila) {
    const texto = valor => String(valor ?? '').trim();
    const vigenciaIni = texto(fila.FECHA_INICIO_PRIMERA_VIGENCIA).slice(0, 10);
    return {
        documento: texto(fila.DNI_TOMADOR),
        nombreTomador: texto(fila.NOMBRE_TOMADOR),
        numero: texto(fila.NUMERO_POLIZA),
        polizaId: fila.POLIZA_ID ?? null,
        grupoProducto: texto(fila.GRUPO_PRODUCTO),
        canalComercial: texto(fila.NOMBRE_CANAL_COMERCIAL),
        grupoCanalComercial: texto(fila.NOMBRE_GRUPO_CANAL_COMERCIAL),
        codigoOficina: texto(fila.CODIGO_OFICINA),
        sucursal: texto(fila.NOMBRE_SUCURSAL),
        codigoAsesor: texto(fila.CODIGO_ASESOR),
        nombreAsesor: texto(fila.NOMBRE_ASESOR),
        vigenciaIni,
        vigenciaFin: sumarUnAnioISO(vigenciaIni)
    };
}

async function buscarPolizasRenovacion() {
    const tipoDoc = document.getElementById('tipoDocBusqueda').value;
    const numDoc = (document.getElementById('numDocBusqueda').value || '').trim().toUpperCase();
    const errorDiv = document.getElementById('errorBusqueda');
    const textoError = document.getElementById('textoError');
    const loading = document.getElementById('loadingBusqueda');
    const resultados = document.getElementById('resultadosBusqueda');
    const boton = document.getElementById('btnBuscarPolizas');

    if (!tipoDoc) {
        mostrarToast('Selecciona el tipo de documento', 'warning');
        return;
    }
    if (!numDoc) {
        mostrarToast('Ingresa el número de documento', 'warning');
        return;
    }

    // La API recibe un solo campo: prefijo del tipo de documento + número
    // (C = Cédula, E = Cédula de extranjería, A = NIT).
    const documentoTomador = `${tipoDoc}${numDoc}`;

    errorDiv.style.display = 'none';
    loading.style.display = 'block';
    resultados.style.display = 'none';
    if (boton) boton.disabled = true;

    try {
        const respuesta = await fetch(API_POLIZAS_TOMADOR, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ DNI_TOMADOR: documentoTomador })
        });
        if (!respuesta.ok) throw new Error(`La API respondió HTTP ${respuesta.status}.`);

        const datos = await respuesta.json();
        const filas = Array.isArray(datos) ? datos : (datos?.value || datos?.Table1 || datos?.body || []);
        const polizas = filas.filter(fila => fila?.NUMERO_POLIZA).map(normalizarPolizaRenovacion);

        if (polizas.length === 0) {
            textoError.textContent = `No se encontraron pólizas para el documento ${documentoTomador}`;
            errorDiv.style.display = 'block';
            return;
        }

        const nombreTomador = polizas.find(poliza => poliza.nombreTomador)?.nombreTomador || documentoTomador;
        renderizarPolizasRenovacion(polizas, nombreTomador);
    } catch (error) {
        console.error('Error en búsqueda de pólizas:', error);
        textoError.textContent = `Error al consultar pólizas: ${error.message}`;
        errorDiv.style.display = 'block';
    } finally {
        loading.style.display = 'none';
        if (boton) boton.disabled = false;
    }
}

function renderizarPolizasRenovacion(polizas, nombreTomador) {
    const resultados = document.getElementById('resultadosBusqueda');
    const titulo = document.getElementById('tituloResultados');
    const lista = document.getElementById('listaPolizas');
    const valor = texto => (texto ? escaparHTML(texto) : '—');

    polizasRenovacionActuales = polizas;
    titulo.textContent = `${polizas.length} póliza(s) encontrada(s) para "${nombreTomador}"`;

    const filas = polizas.map((poliza, indice) => `
        <tr>
            <td class="col-numero">${valor(poliza.numero)}</td>
            <td>${valor(poliza.grupoProducto)}</td>
            <td>${valor(poliza.canalComercial)}</td>
            <td>${valor(poliza.nombreAsesor)}</td>
            <td>${valor(poliza.sucursal)}</td>
            <td>${formatearFechaISO(poliza.vigenciaIni)}</td>
            <td>${formatearFechaISO(poliza.vigenciaFin)}</td>
            <td class="col-accion">
                <button type="button" class="btn btn-primary btn-small" onclick="seleccionarPolizaRenovacion(${indice})">Seleccionar</button>
            </td>
        </tr>
    `).join('');

    lista.innerHTML = `
        <div class="tabla-polizas-contenedor">
            <table class="tabla-polizas-resultados">
                <thead>
                    <tr>
                        <th>Nº Póliza</th>
                        <th>Producto</th>
                        <th>Canal comercial</th>
                        <th>Asesor</th>
                        <th>Oficina</th>
                        <th>Fecha última expedición</th>
                        <th>Fecha próxima renovación</th>
                        <th>Acción</th>
                    </tr>
                </thead>
                <tbody>${filas}</tbody>
            </table>
        </div>
    `;

    resultados.style.display = 'block';
}

function seleccionarPolizaRenovacion(indice) {
    const poliza = polizasRenovacionActuales[indice];
    if (!poliza) return;

    try {
        localStorage.setItem(CLAVE_POLIZA_RENOVACION, JSON.stringify(poliza));
    } catch (error) {
        console.warn('No se pudo guardar la póliza seleccionada:', error);
    }

    flujo.polizaSeleccionada = poliza;
    flujo.subtipo = 'cotizacion'; // renovación usa cotización con datos

    const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

    // Fechas: la renovación extiende 1 año desde el fin de la póliza anterior
    const vigNuevaDesde = poliza.vigenciaFin;
    const vigNuevaHasta = sumarUnAnioISO(poliza.vigenciaFin);
    const fechaCobro = poliza.vigenciaFin ? `${poliza.vigenciaFin.slice(0, 8)}01` : '';

    limpiarDatosAsesor(true);
    estado.poliza.segmento = '';
    estado.poliza.direccionCorrespondencia = '';
    estado.poliza.validezOferta = '';
    limpiarCamposAdicionalesCotizacion();
    estado.poliza.tomador              = poliza.nombreTomador;
    estado.poliza.tipoIdentificacion   = TIPO_IDENTIFICACION_POR_PREFIJO[poliza.documento.charAt(0)] || 'CC';
    estado.poliza.numeroIdentificacion = poliza.documento.slice(1);
    estado.poliza.modalidadPlan        = 'Voluntaria (Contributiva)';
    estado.poliza.actividad            = '';
    estado.poliza.actividadDetalle     = null;
    estado.poliza.vigenciaDesde        = vigNuevaDesde;
    estado.poliza.vigenciaHasta        = vigNuevaHasta;
    estado.poliza.fechaCobro           = fechaCobro;
    estado.poliza.numeroPoliza         = String(poliza.numero || '');
    estado.poliza.comision             = 20;
    estado.poliza.honorarioPromotora   = 10;
    estado.poliza.codigoAsesor         = poliza.codigoAsesor;
    estado.poliza.canalComercial       = normalizarCanalComercial(poliza.canalComercial);

    /* ---- Generar asegurados aleatorios (cantidad igual a la póliza seleccionada) ---- */
    const cantidad = poliza.asegurados || (50 + Math.floor(Math.random() * 151));
    const smmlv = 1_300_000;
    const salariosBases = [1.5 * smmlv, 2.5 * smmlv, 4 * smmlv, 7 * smmlv, 12 * smmlv];
    const nombresM = ['Carlos', 'Juan', 'Andrés', 'Santiago', 'Luis', 'Miguel', 'David', 'Daniel', 'Jorge', 'Sergio'];
    const nombresF = ['María', 'Ana', 'Laura', 'Claudia', 'Paola', 'Sandra', 'Adriana', 'Diana', 'Patricia', 'Gloria'];
    const apellidos = ['García', 'López', 'Martínez', 'Rodríguez', 'González', 'Pérez', 'Sánchez', 'Ramírez', 'Torres', 'Vargas'];

    estado.asegurados = [];
    for (let i = 1; i <= cantidad; i++) {
        const esMasculino = Math.random() > 0.45;
        const nombre = esMasculino ? rand(nombresM) : rand(nombresF);
        const apellido = rand(apellidos) + ' ' + rand(apellidos);
        const salarioMensual = rand(salariosBases) + (Math.random() - 0.5) * smmlv;
        const edad = 25 + Math.floor(Math.random() * 31); // 25-55

        estado.asegurados.push({
            id: generarUUID(),
            tipoDocumento: 'Cédula',
            numeroDocumento: String(10_000_000 + Math.floor(Math.random() * 90_000_000)),
            nombreCompleto: `${nombre} ${apellido}`,
            edad,
            sexo: esMasculino ? 'Masculino' : 'Femenino',
            ocupacion: salarioAOcupacion(salarioMensual),
            salario: Math.round(salarioMensual),
            coberturas: generarCoberturasPorDefecto(0),
            subgrupoId: null,
            planId: null,
            primaIndividual: 0,
            simulado: true
        });
    }

    mostrarWizard();
    cargarActividadesEconomicas();
    mostrarToast(`Póliza ${poliza.numero} cargada · ${cantidad} asegurados generados`, 'success');

    // Poblar los campos del formulario DOM con los datos de la póliza seleccionada
    setTimeout(() => {
        if (flujo.tipo !== 'renovacion' || flujo.polizaSeleccionada !== poliza) return;

        const campos = {
            tomador:              estado.poliza.tomador,
            tipoIdentificacion:   estado.poliza.tipoIdentificacion,
            numeroIdentificacion: estado.poliza.numeroIdentificacion,
            modalidadPlan:        estado.poliza.modalidadPlan,
            vigenciaDesde:        estado.poliza.vigenciaDesde,
            vigenciaHasta:        estado.poliza.vigenciaHasta,
            formaPago:            estado.poliza.formaPago,
            tipoPagoMensual:      estado.poliza.tipoPagoMensual || 'Vencida',
            fechaCobro:           estado.poliza.fechaCobro,
            numeroPoliza:         estado.poliza.numeroPoliza,
            comision:             estado.poliza.comision,
            honorarioPromotora:   estado.poliza.honorarioPromotora
        };
        for (const [id, valor] of Object.entries(campos)) {
            const el = document.getElementById(id);
            if (el) el.value = valor;
        }
        actualizarCamposComerciales();

        // El asesor, su oficina y su canal se resuelven con la API de asesores
        const campoCodigo = document.getElementById('codigoAsesor');
        if (poliza.codigoAsesor && campoCodigo) {
            campoCodigo.value = poliza.codigoAsesor;
            ultimoCodigoAsesorConsultado = '';
            consultarAsesorPorCodigo();
        }
        guardarEstado();
    }, 150);
}

/* ---- Simulación de asegurados ---- */

function renderizarGruposSalariales() {
    const tbody = document.getElementById('tbody-grupos-salariales');
    if (!tbody) return;

    tbody.innerHTML = '';
    gruposSalariales.forEach((grupo, i) => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td><input type="text" value="${grupo.rango}" oninput="gruposSalariales[${i}].rango = this.value"></td>
            <td><input type="number" value="${grupo.porcentaje}" min="1" max="100" oninput="gruposSalariales[${i}].porcentaje = parseFloat(this.value)||0; validarGrupos()"></td>
            <td><input type="number" value="${grupo.salarioRef}" min="0.1" step="0.1" oninput="gruposSalariales[${i}].salarioRef = parseFloat(this.value)||0"></td>
            <td><button class="btn btn-small btn-danger" onclick="eliminarGrupoSalarial(${i})">✕</button></td>
        `;
        tbody.appendChild(fila);
    });
    validarGrupos();
}

function agregarGrupoSalarial() {
    gruposSalariales.push({ rango: 'Nuevo rango', porcentaje: 0, salarioRef: 3 });
    renderizarGruposSalariales();
}

function eliminarGrupoSalarial(index) {
    if (gruposSalariales.length <= 1) {
        mostrarToast('Debe haber al menos un grupo salarial', 'warning');
        return;
    }
    gruposSalariales.splice(index, 1);
    renderizarGruposSalariales();
}

function validarGrupos() {
    const total = gruposSalariales.reduce((s, g) => s + (parseFloat(g.porcentaje) || 0), 0);
    const div = document.getElementById('simValidacion');
    if (!div) return true;
    if (Math.abs(total - 100) < 0.01) {
        div.textContent = '✓ Total: 100%';
        div.className = 'sim-validacion ok';
        return true;
    } else {
        div.textContent = `⚠ Los porcentajes suman ${total.toFixed(1)}% (deben sumar 100%)`;
        div.className = 'sim-validacion error';
        return false;
    }
}

function generarSimulacion() {
    if (!validarGrupos()) {
        mostrarToast('Los grupos salariales deben sumar exactamente 100%', 'error');
        return;
    }

    const cantidadInput  = parseInt(document.getElementById('simCantidad')?.value) || 100;
    const edadPromedio   = parseInt(document.getElementById('simEdadPromedio')?.value) || 35;

    if (cantidadInput < 1 || cantidadInput > 5000) {
        mostrarToast('El número de asegurados debe estar entre 1 y 5000', 'error');
        return;
    }

    if (edadPromedio < 18 || edadPromedio > 70) {
        mostrarToast('La edad promedio debe estar entre 18 y 70', 'error');
        return;
    }

    // Limpiar asegurados simulados previos (los que tienen flag simulado)
    estado.asegurados = estado.asegurados.filter(a => !a.simulado);

    const nuevos = [];
    let contador = 1;

    gruposSalariales.forEach(grupo => {
        const n = Math.round((grupo.porcentaje / 100) * cantidadInput);
        const salarioMensual = grupo.salarioRef * 1_000_000;
        const ocupacion = salarioAOcupacion(salarioMensual);
        const valorVida = salarioAValorAsegurado(salarioMensual);

        for (let i = 0; i < n; i++) {
            // Distribución de edad: desviación aleatoria de ±8 años alrededor del promedio
            const desviacion = (Math.random() - 0.5) * 16; // -8 a +8
            const edad = Math.min(65, Math.max(18, Math.round(edadPromedio + desviacion)));

            const asegurado = {
                id: generarUUID(),
                tipoDocumento: 'Cédula',
                numeroDocumento: `SIM-${String(contador).padStart(5, '0')}`,
                nombreCompleto: `Asegurado Simulado ${contador}`,
                edad,
                sexo: Math.random() > 0.5 ? 'Masculino' : 'Femenino',
                ocupacion,
                salario: salarioMensual,
                coberturas: generarCoberturasPorDefecto(valorVida),
                subgrupoId: null,
                planId: null,
                primaIndividual: 0,
                simulado: true // flag para identificar registros simulados
            };

            nuevos.push(asegurado);
            contador++;
        }
    });

    // Si sobran o faltan por redondeo, ajustar con el último grupo
    const faltantes = cantidadInput - nuevos.length;
    if (faltantes > 0 && gruposSalariales.length > 0) {
        const ultimo = gruposSalariales[gruposSalariales.length - 1];
        const salarioMensual = ultimo.salarioRef * 1_000_000;
        const ocupacion = salarioAOcupacion(salarioMensual);
        const valorVida = salarioAValorAsegurado(salarioMensual);

        for (let i = 0; i < faltantes; i++) {
            const edad = Math.min(65, Math.max(18, Math.round(edadPromedio + (Math.random() - 0.5) * 16)));
            nuevos.push({
                id: generarUUID(),
                tipoDocumento: 'Cédula',
                numeroDocumento: `SIM-${String(contador).padStart(5, '0')}`,
                nombreCompleto: `Asegurado Simulado ${contador}`,
                edad,
                sexo: Math.random() > 0.5 ? 'Masculino' : 'Femenino',
                ocupacion,
                salario: salarioMensual,
                coberturas: generarCoberturasPorDefecto(valorVida),
                subgrupoId: null,
                planId: null,
                primaIndividual: 0,
                simulado: true
            });
            contador++;
        }
    }

    estado.asegurados.push(...nuevos);
    mostrarSeccionAsegurados();
    recalcularTodo();
    mostrarToast(`${nuevos.length} asegurados simulados generados`, 'success');
}

function limpiarSimulados() {
    const antes = estado.asegurados.length;
    estado.asegurados = estado.asegurados.filter(a => !a.simulado);
    recalcularTodo();
    mostrarToast(`${antes - estado.asegurados.length} asegurados simulados eliminados`, 'success');
}

/* ---- Mapeadores de salario ---- */

const SMMLV = 1_300_000; // Valor referencia 2024

function salarioAOcupacion(salarioMensual) {
    if (salarioMensual < 2 * SMMLV)   return 'Operario';
    if (salarioMensual < 5 * SMMLV)   return 'Administrativo';
    if (salarioMensual < 10 * SMMLV)  return 'Ejecutivo';
    return 'Ejecutivo';
}

function salarioAValorAsegurado(salarioMensual) {
    // Valor asegurado vida = 24 meses de salario, redondeado al millón más cercano
    const raw = salarioMensual * 24;
    return Math.round(raw / 1_000_000) * 1_000_000;
}

function clasificacionAOcupacion(clasificacion) {
    if (!clasificacion && clasificacion !== 0) return 'Administrativo';

    const texto = String(clasificacion).toLowerCase().trim();

    // Si ya es una ocupación conocida
    const match = CONFIG.OCUPACIONES.find(o => o.toLowerCase() === texto);
    if (match) return match;

    // Si contiene SMMLV
    if (texto.includes('smmlv') || texto.includes('smlv')) {
        const numMatch = texto.match(/(\d+[\.,]?\d*)/);
        if (numMatch) {
            const multiple = parseFloat(numMatch[1].replace(',', '.'));
            return salarioAOcupacion(multiple * SMMLV);
        }
    }

    // Intento numérico (salario en COP)
    const salario = parseFloat(String(clasificacion).replace(/[^0-9.]/g, ''));
    if (!isNaN(salario) && salario > 0) {
        return salarioAOcupacion(salario);
    }

    return 'Administrativo';
}

/* ---- Importación Excel (SheetJS) ---- */

function importarExcel(evento) {
    const archivo = evento.target.files[0];
    if (!archivo) return;

    const statusDiv = document.getElementById('excelStatus');
    if (statusDiv) {
        statusDiv.textContent = 'Leyendo archivo...';
        statusDiv.className = 'excel-status';
    }

    if (typeof XLSX === 'undefined') {
        mostrarToast('La librería de Excel no está disponible. Verifica tu conexión.', 'error');
        return;
    }

    const lector = new FileReader();
    lector.onload = (e) => {
        try {
            const datos = new Uint8Array(e.target.result);
            const workbook = XLSX.read(datos, { type: 'array' });
            const hojaName = workbook.SheetNames[0];
            const hoja = workbook.Sheets[hojaName];
            const filas = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: '' });

            if (filas.length < 2) {
                mostrarToast('El archivo está vacío o solo tiene encabezados', 'error');
                if (statusDiv) { statusDiv.textContent = 'Archivo vacío.'; statusDiv.className = 'excel-status error'; }
                return;
            }

            // Determinar si la primera fila es encabezado
            const primeraFila = filas[0];
            const esEncabezado = isNaN(primeraFila[1]) && isNaN(primeraFila[2]);
            const inicio = esEncabezado ? 1 : 0;
            const encabezados = esEncabezado
                ? primeraFila.map(valor => normalizarTexto(valor).replace(/[^a-z0-9]/g, ''))
                : [];
            const indiceColumna = (alternativas, predeterminado) => {
                const indice = encabezados.findIndex(encabezado => alternativas.includes(encabezado));
                return indice >= 0 ? indice : predeterminado;
            };
            const columnaDocumento = indiceColumna(['numerodocumento', 'documento', 'numerodoc'], 0);
            const columnaTipoAsegurado = indiceColumna(['tipoasegurado', 'parentesco'], 1);
            const columnaEdad = indiceColumna(['edad'], 2);
            const columnaValorAsegurado = indiceColumna(['valoraseguradocop', 'valorasegurado', 'valoraseguradovida'], 3);
            const columnaGrupo = indiceColumna(['grupo'], 4);
            const exigeAseguradoPrincipal = esModalidadContributiva();
            const columnaAseguradoPrincipal = indiceColumna(['aseguradoprincipal', 'documentoaseguradoprincipal'], 5);

            const nuevos = [];
            const errores = [];
            const ajustes = [];
            const documentosEnArchivo = new Set();
            const registrarError = (documento, detalle) => errores.push({ documento, detalle });

            for (let i = inicio; i < filas.length; i++) {
                const fila = filas[i];
                if (!fila || fila.every(c => c === '' || c === null || c === undefined)) continue;

                const documento = String(fila[columnaDocumento] ?? '').trim();
                const tipoAseguradoRaw = String(fila[columnaTipoAsegurado] ?? '').trim();
                const edadRaw = fila[columnaEdad];
                const valorAseguradoRaw = fila[columnaValorAsegurado];
                const grupoRaw = String(fila[columnaGrupo] ?? '').trim();
                const aseguradoPrincipalRaw = String(fila[columnaAseguradoPrincipal] ?? '').trim();

                if (!documento) { registrarError('', `Fila ${i + 1}: documento vacío`); continue; }

                const tipoAsegurado = CONFIG.TIPO_ASEGURADO.find(tipo =>
                    tipo.toLowerCase() === tipoAseguradoRaw.toLowerCase()
                );
                if (!tipoAsegurado) {
                    registrarError(documento, `Fila ${i + 1}: Tipo_Asegurado inválido (${tipoAseguradoRaw || 'vacío'})`); continue;
                }

                const grupo = CONFIG.GRUPOS_ASIGNACION.find(item =>
                    item.toLowerCase() === grupoRaw.toLowerCase()
                );
                if (!grupo) {
                    registrarError(documento, `Fila ${i + 1}: Grupo inválido (${grupoRaw || 'vacío'}). Selecciona Grupo 1 a Grupo 5.`); continue;
                }

                const edad = Number(edadRaw);
                if (Number.isInteger(edad) && edad > CONFIG.EDAD_MAXIMA_ASEGURADO) {
                    registrarError(documento, `Registro eliminado porque la edad (${edad}) supera el máximo permitido de ${CONFIG.EDAD_MAXIMA_ASEGURADO} años para la carga de Excel.`); continue;
                }
                const validacionEdad = validarEdad(edadRaw, tipoAsegurado);
                if (!validacionEdad.valido) {
                    registrarError(documento, `Registro eliminado por edad inválida (${edadRaw}). ${validacionEdad.mensaje}.`); continue;
                }

                const valorAsegurado = parsearValorAsegurado(valorAseguradoRaw);
                if (!Number.isFinite(valorAsegurado) || valorAsegurado <= 0) {
                    registrarError(documento, `Fila ${i + 1}: valor asegurado inválido (${valorAseguradoRaw})`); continue;
                }

                if (documentosEnArchivo.has(documento)) {
                    registrarError(documento, `Fila ${i + 1}: documento duplicado dentro del archivo`); continue;
                }
                documentosEnArchivo.add(documento);

                const valorAseguradoLimitado = limitarValorAseguradoParaModalidad(valorAsegurado);
                const fueAjustadoPorLimite = valorAseguradoLimitado !== valorAsegurado;
                if (fueAjustadoPorLimite) {
                    ajustes.push({
                        nombre: `Asegurado ${documento}`,
                        documento,
                        valorOriginal: valorAsegurado,
                        valorAjustado: valorAseguradoLimitado
                    });
                }

                nuevos.push({
                    id: generarUUID(),
                    tipoDocumento: 'Cédula',
                    numeroDocumento: documento,
                    tipoAsegurado,
                    grupo,
                    ...(exigeAseguradoPrincipal && {
                        aseguradoPrincipal: tipoAsegurado === 'Afiliado principal' ? '' : aseguradoPrincipalRaw
                    }),
                    nombreCompleto: `Asegurado ${documento}`,
                    edad,
                    sexo: 'Masculino',
                    ocupacion: 'Administrativo',
                    salario: 0,
                    coberturas: generarCoberturasPorDefecto(valorAseguradoLimitado),
                    subgrupoId: null,
                    planId: null,
                    primaIndividual: 0,
                    simulado: false,
                    ...(fueAjustadoPorLimite && {
                        valorAseguradoAjustadoPorLimite: true,
                        valorAseguradoOriginal: valorAsegurado
                    })
                });
            }

            // Pólizas voluntarias o mixtas: cada parentesco debe referenciar un Afiliado principal de la base.
            if (exigeAseguradoPrincipal) {
                const principales = new Set(nuevos.filter(item => item.tipoAsegurado === 'Afiliado principal').map(item => item.numeroDocumento));
                for (let k = nuevos.length - 1; k >= 0; k--) {
                    const item = nuevos[k];
                    if (item.tipoAsegurado === 'Afiliado principal') continue;
                    if (!item.aseguradoPrincipal) {
                        registrarError(item.numeroDocumento, `Documento ${item.numeroDocumento}: Asegurado_Principal vacío. Indica el documento del Afiliado principal.`);
                        nuevos.splice(k, 1);
                    } else if (!principales.has(item.aseguradoPrincipal)) {
                        registrarError(item.numeroDocumento, `Documento ${item.numeroDocumento}: el Asegurado_Principal (${item.aseguradoPrincipal}) no corresponde a un Afiliado principal de la base.`);
                        nuevos.splice(k, 1);
                    }
                }
            }

            if (nuevos.length < CONFIG.REGLAS_COMPLEJIDAD.minAsegurados) {
                const mensajeMinimo = `La base contiene ${nuevos.length} asegurado(s) válido(s). Para continuar, debes cargar al menos ${CONFIG.REGLAS_COMPLEJIDAD.minAsegurados} asegurados. No se agregaron registros.`;
                mostrarAlertaRango(mensajeMinimo, null, 'Cantidad mínima de asegurados');
                mostrarToast(mensajeMinimo, 'warning');
                if (statusDiv) {
                    statusDiv.textContent = mensajeMinimo;
                    statusDiv.className = 'excel-status error';
                }
                evento.target.value = '';
                return;
            }

            const habiaBaseAnterior = estado.asegurados.length > 0;
            reemplazarBaseAsegurados(nuevos);
            if (nuevos.length > 0) mostrarSeccionAsegurados();
            recalcularTodo();

            const msgOk = habiaBaseAnterior
                ? `Carga completada: se reemplazó la base anterior por el contenido del archivo Excel. Asegurados cargados: ${nuevos.length}.`
                : `Primera carga completada: se cargó la base de asegurados desde el archivo Excel. Asegurados cargados: ${nuevos.length}.`;
            const msgErr = errores.length > 0 ? ` Filas omitidas por errores: ${errores.length}.` : '';
            mostrarToast(msgOk + msgErr, nuevos.length > 0 ? 'success' : 'error');
            mostrarResumenModificaciones({ ajustes, retirados: errores });

            if (statusDiv) {
                statusDiv.textContent = msgOk + msgErr;
                statusDiv.className = `excel-status ${nuevos.length > 0 ? 'ok' : 'error'}`;
            }

            // Limpiar input para permitir recargar el mismo archivo
            evento.target.value = '';

        } catch (err) {
            mostrarToast('Error al leer el archivo Excel: ' + err.message, 'error');
            if (statusDiv) { statusDiv.textContent = 'Error: ' + err.message; statusDiv.className = 'excel-status error'; }
        } finally {
            ocultarCargando();
        }
    };
    lector.onerror = () => {
        ocultarCargando();
        mostrarToast('No fue posible leer el archivo.', 'error');
    };

    mostrarCargando('Leyendo y validando el archivo...');
    lector.readAsArrayBuffer(archivo);
}

async function descargarPlantillaExcel() {
    if (typeof ExcelJS === 'undefined') {
        mostrarToast('La librería Excel no está disponible. Verifica tu conexión.', 'error');
        return;
    }

    // Datos de la plantilla: encabezados + filas de ejemplo
    // En pólizas voluntarias o mixtas se agrega la columna F (Asegurado_Principal).
    const incluirAseguradoPrincipal = esModalidadContributiva();
    const columnaPrincipal = valor => (incluirAseguradoPrincipal ? [valor] : []);
    const datos = [
        ['Numero_Documento', 'Tipo_Asegurado', 'Edad', 'Valor_Asegurado_COP', 'Grupo', ...columnaPrincipal('Asegurado_Principal')],
        ['1012345678', 'Afiliado principal', 28, 67000000, 'Grupo 1', ...columnaPrincipal('')],
        ['1023456789', 'Conyugue', 35, 132000000, 'Grupo 2', ...columnaPrincipal('1012345678')],
        ['1034567890', 'Hijos', 42, 36000000, 'Grupo 3', ...columnaPrincipal('1012345678')],
        ['1045678901', 'Padres', 31, 216000000, 'Grupo 4', ...columnaPrincipal('1012345678')],
        ['1056789012', 'Padrastos', 25, 48000000, 'Grupo 5', ...columnaPrincipal('1012345678')]
    ];

    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet('Asegurados');
    hoja.addRows(datos);

    hoja.columns = [
        { width: 22 },
        { width: 20 },
        { width: 8 },
        { width: 22 },
        { width: 12 },
        ...(incluirAseguradoPrincipal ? [{ width: 24 }] : [])
    ];
    hoja.getColumn(1).numFmt = '@';
    if (incluirAseguradoPrincipal) hoja.getColumn(6).numFmt = '@';
    hoja.getColumn(4).numFmt = '"$" #,##0';
    hoja.getRow(1).font = { bold: true };
    hoja.getRow(1).alignment = { horizontal: 'center' };
    hoja.views = [{ state: 'frozen', ySplit: 1 }];

    const opcionesTipoAsegurado = `"${CONFIG.TIPO_ASEGURADO.join(',')}"`;
    hoja.getCell('B2').dataValidation = {
        type: 'list',
        allowBlank: false,
        formulae: [opcionesTipoAsegurado],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Tipo de asegurado inválido',
        error: 'Selecciona un valor de la lista.',
        promptTitle: 'Tipo_Asegurado',
        prompt: 'Selecciona el tipo de asegurado.'
    };
    for (let fila = 3; fila <= 1000; fila++) {
        hoja.getCell(`B${fila}`).dataValidation = { ...hoja.getCell('B2').dataValidation };
    }

    const opcionesGrupo = `"${CONFIG.GRUPOS_ASIGNACION.join(',')}"`;
    hoja.getCell('E2').dataValidation = {
        type: 'list',
        allowBlank: false,
        formulae: [opcionesGrupo],
        showErrorMessage: true,
        errorStyle: 'stop',
        errorTitle: 'Grupo inválido',
        error: 'Selecciona un grupo entre Grupo 1 y Grupo 5.',
        promptTitle: 'Grupo',
        prompt: 'Selecciona el grupo que se usará como guía para la asignación manual.'
    };
    for (let fila = 3; fila <= 1000; fila++) {
        hoja.getCell(`E${fila}`).dataValidation = { ...hoja.getCell('E2').dataValidation };
    }

    if (incluirAseguradoPrincipal) {
        // Hoja auxiliar oculta: lista, sin vacíos, los documentos marcados como "Afiliado principal" en la hoja Asegurados.
        // Columna B numera consecutivamente las filas que cumplen; columna A devuelve el documento n-ésimo.
        // Solo usa funciones clásicas de Excel (sin AGGREGATE, que exige prefijo _xlfn en el archivo).
        const listas = libro.addWorksheet('Listas');
        listas.getCell('B1').value = 0;
        for (let fila = 2; fila <= 1000; fila++) {
            listas.getCell(`B${fila}`).value = {
                formula: `IF(AND(Asegurados!$B${fila}="Afiliado principal",Asegurados!$A${fila}<>""),MAX($B$1:B${fila - 1})+1,"")`
            };
        }
        for (let n = 1; n <= 999; n++) {
            listas.getCell(`A${n}`).value = {
                formula: `IFERROR(INDEX(Asegurados!$A$2:$A$1000,MATCH(${n},$B$2:$B$1000,0)),"")`
            };
        }
        listas.state = 'hidden';
        libro.calcProperties.fullCalcOnLoad = true;

        hoja.getCell('F2').dataValidation = {
            type: 'list',
            allowBlank: true,
            formulae: ['OFFSET(Listas!$A$1,0,0,MAX(1,SUMPRODUCT(--(LEN(Listas!$A$1:$A$999)>0))),1)'],
            showErrorMessage: true,
            errorStyle: 'stop',
            errorTitle: 'Asegurado principal inválido',
            error: 'Selecciona un documento de la lista. Solo aparecen los documentos registrados como Afiliado principal.',
            promptTitle: 'Asegurado_Principal',
            prompt: 'Selecciona el documento del Afiliado principal al que pertenece este parentesco. Déjalo vacío para los Afiliados principales.'
        };
        for (let fila = 3; fila <= 1000; fila++) {
            hoja.getCell(`F${fila}`).dataValidation = { ...hoja.getCell('F2').dataValidation };
        }
    }

    const guia = libro.addWorksheet('Guía de uso');
    guia.mergeCells('A1:B1');
    guia.getCell('A1').value = 'GUÍA DE USO - PLANTILLA DE ASEGURADOS';
    guia.getCell('A1').font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 14 };
    guia.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0033A0' } };
    guia.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    guia.getRow(1).height = 30;

    guia.mergeCells('A2:B2');
    guia.getCell('A2').value = 'Diligencie la hoja "Asegurados" siguiendo estas indicaciones. La primera hoja del archivo es la que se procesa al cargarlo en el cotizador.';
    guia.getCell('A2').alignment = { wrapText: true, vertical: 'middle' };
    guia.getRow(2).height = 34;

    guia.addRow([]);
    guia.addRow(['Campo', 'Mensaje de guía']);
    const filaEncabezadosGuia = guia.getRow(4);
    filaEncabezadosGuia.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    filaEncabezadosGuia.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    filaEncabezadosGuia.alignment = { vertical: 'middle' };

    [
        ['Numero_Documento', 'Ingrese el número de documento. Se recomienda usar únicamente números, sin puntos, comas, guiones ni espacios.'],
        ['Tipo_Asegurado', `Seleccione una opción de la lista desplegable: ${CONFIG.TIPO_ASEGURADO.join(', ')}.`],
        ['Edad', `Ingrese la edad en números enteros. La edad mínima depende del tipo de asegurado y la modalidad; el máximo permitido es de ${CONFIG.EDAD_MAXIMA_ASEGURADO} años.`],
        ['Valor_Asegurado_COP', 'Ingrese únicamente el valor asegurado en pesos colombianos como un número mayor que cero. No escriba el símbolo $ ni texto.'],
        ['Grupo', `Seleccione una opción de la lista desplegable (${CONFIG.GRUPOS_ASIGNACION.join(', ')}). El grupo sirve como referencia para la preasignación de planes.`],
        ...(incluirAseguradoPrincipal ? [['Asegurado_Principal', 'Seleccione de la lista el documento del Afiliado principal al que pertenece el parentesco. La lista muestra únicamente los documentos registrados como "Afiliado principal" en la columna Numero_Documento. Para los Afiliados principales deje la celda vacía.']] : [])
    ].forEach(fila => guia.addRow(fila));

    guia.addRow([]);
    const filaNotas = guia.rowCount + 1;
    guia.mergeCells(`A${filaNotas}:B${filaNotas}`);
    guia.getCell(`A${filaNotas}`).value = 'Recomendaciones para completar y cargar el archivo';
    guia.getCell(`A${filaNotas}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    guia.getCell(`A${filaNotas}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    [
        `Use una fila por cada asegurado y diligencie las ${incluirAseguradoPrincipal ? 'seis' : 'cinco'} columnas.`,
        'No cambie los nombres ni el orden de las columnas de la hoja "Asegurados".',
        'Las filas de ejemplo se pueden reemplazar o eliminar antes de ingresar la información real.',
        'Asigne el grupo correspondiente a cada asegurado; el cotizador acepta únicamente Grupo 1 a Grupo 5.'
    ].forEach((mensaje, indice) => {
        const fila = filaNotas + indice + 1;
        guia.mergeCells(`A${fila}:B${fila}`);
        guia.getCell(`A${fila}`).value = `- ${mensaje}`;
        guia.getCell(`A${fila}`).alignment = { wrapText: true, vertical: 'middle' };
        guia.getRow(fila).height = 30;
    });

    guia.columns = [{ width: 30 }, { width: 100 }];
    for (let fila = 5; fila <= (incluirAseguradoPrincipal ? 10 : 9); fila++) {
        guia.getRow(fila).alignment = { vertical: 'middle', wrapText: true };
        guia.getRow(fila).height = 42;
        if (fila % 2 === 1) {
            guia.getRow(fila).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F6FC' } };
        }
    }
    guia.views = [{ state: 'frozen', ySplit: 4 }];

    const contenido = await libro.xlsx.writeBuffer();
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([contenido], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }));
    enlace.download = 'Plantilla_Asegurados_VidaGrupo.xlsx';
    enlace.click();
    URL.revokeObjectURL(enlace.href);
    mostrarToast('Plantilla descargada correctamente', 'success');
}

/* ---- Header: botón Menú Inicio ---- */

function irAlMenuInicio() {
    document.getElementById('modalConfirmarMenuInicio').style.display = 'flex';
}

function cerrarConfirmacionMenuInicio() {
    document.getElementById('modalConfirmarMenuInicio').style.display = 'none';
}

function confirmarMenuInicio() {
    cerrarConfirmacionMenuInicio();
    reiniciarDatosCotizacion();
    flujo = { tipo: null, subtipo: null, polizaSeleccionada: null };
    ['tipoDocBusqueda', 'numDocBusqueda', 'numPolizaBusqueda'].forEach(id => {
        const campo = document.getElementById(id);
        if (campo) campo.value = '';
    });
    ['resultadosBusqueda', 'loadingBusqueda', 'errorBusqueda'].forEach(id => {
        const contenedor = document.getElementById(id);
        if (contenedor) contenedor.style.display = 'none';
    });
    cambiarModoBusquedaRenovacion('tomador');
    mostrarSoloPantalla('pantalla-landing');
}

/* ============================================================
   FIN SECCIÓN 15
   ============================================================ */

/* ============================================================
   SECCIÓN 16: GESTIÓN DE SUBGRUPOS (explícita)
   ============================================================ */

let subgrupoActivoEnPlanes = null; // ID del subgrupo seleccionado en Step 5

/* ---- Generación de ID de subgrupo ---- */

function generarIdSubgrupo(coberturaCodes) {
    // Ordenar códigos alfabéticamente → determinístico
    return [...coberturaCodes].sort().join('-');
}

/* ---- Renderizado de la lista de subgrupos (Step 3) ---- */

function renderizarListaSubgruposConfig() {
    const lista = document.getElementById('listaSubgruposConfig');
    const contador = document.getElementById('contadorSubgrupos');
    if (!lista) return;

    if (contador) contador.textContent = `${estado.subgrupos.length} subgrupo(s) configurado(s)`;

    if (estado.subgrupos.length === 0) {
        lista.innerHTML = `
            <div class="subgrupos-vacio">
                <span class="vacio-icono">&#9783;</span>
                <p>No hay subgrupos configurados</p>
                <button class="btn btn-accent" onclick="abrirModalCrearSubgrupo()">+ Crear el primer subgrupo</button>
            </div>`;
        return;
    }

    lista.innerHTML = '';
    estado.subgrupos.forEach(sg => {
        const numAsegurados = estado.asegurados.filter(a => a.subgrupoId === sg.id).length;
        const numPlanes = estado.planes.filter(p => p.subgrupoId === sg.id).length;

        const coberturaChips = sg.coberturas.map(cod => {
            const cob = estado.coberturasCatalogo.find(c => c.codigo === cod);
            const esOblig = cob?.obligatoria ? 'chip-obligatoria' : '';
            return `<span class="cobertura-chip ${esOblig}">${cod}</span>`;
        }).join('');

        const card = document.createElement('div');
        card.className = 'subgrupo-config-card';
        card.innerHTML = `
            <div class="subgrupo-id-badge">${sg.id}</div>
            <div>
                <div class="subgrupo-info-nombre">${sg.nombre}</div>
                <div class="subgrupo-info-coberturas">${coberturaChips}</div>
                <div class="subgrupo-meta">${numAsegurados} asegurado(s) &bull; ${numPlanes} plan(es)</div>
            </div>
            <div class="subgrupo-acciones">
                <button class="btn btn-small btn-danger" onclick="eliminarSubgrupo('${sg.id}')">Eliminar</button>
            </div>
        `;
        lista.appendChild(card);
    });
}

/* ---- Modal: crear subgrupo ---- */

function abrirModalCrearSubgrupo() {
    const modal = document.getElementById('modalCrearSubgrupo');
    const grid = document.getElementById('coberturaCheckGrid');
    if (!modal || !grid) return;

    grid.innerHTML = '';
    estado.coberturasCatalogo.forEach(cob => {
        const item = document.createElement('div');
        const esOblig = cob.obligatoria;
        item.className = `cobertura-check-item${esOblig ? ' obligatoria-lock' : ''}`;
        item.innerHTML = `
            <input type="checkbox" id="chk-${cob.codigo}" value="${cob.codigo}"
                   ${esOblig ? 'checked disabled' : ''}>
            <div class="cobertura-check-body">
                <strong>${cob.codigo} ${esOblig ? '(obligatoria)' : ''}</strong>
                <span>${cob.nombre}</span>
            </div>
        `;
        if (!esOblig) {
            item.addEventListener('click', (e) => {
                if (e.target.type !== 'checkbox') {
                    const chk = item.querySelector('input[type=checkbox]');
                    chk.checked = !chk.checked;
                }
                item.classList.toggle('selected', item.querySelector('input[type=checkbox]').checked);
                actualizarPreviewSubgrupoId();
            });
        } else {
            item.classList.add('selected');
        }
        grid.appendChild(item);
    });

    actualizarPreviewSubgrupoId();
    modal.style.display = 'flex';
}

function actualizarPreviewSubgrupoId() {
    const checkboxes = document.querySelectorAll('#coberturaCheckGrid input[type=checkbox]:checked');
    const codes = Array.from(checkboxes).map(c => c.value);
    const id = codes.length > 0 ? generarIdSubgrupo(codes) : '—';
    const previewEl = document.getElementById('previewSubgrupoId');
    const existeEl = document.getElementById('previewSubgrupoExiste');

    if (previewEl) previewEl.textContent = id;

    if (existeEl) {
        const existe = estado.subgrupos.some(sg => sg.id === id);
        existeEl.textContent = existe ? '⚠ Este subgrupo ya existe' : '';
    }
}

function cerrarModalCrearSubgrupo() {
    const modal = document.getElementById('modalCrearSubgrupo');
    if (modal) modal.style.display = 'none';
}

function confirmarCrearSubgrupo() {
    const checkboxes = document.querySelectorAll('#coberturaCheckGrid input[type=checkbox]:checked');
    const codes = Array.from(checkboxes).map(c => c.value);

    if (codes.length === 0) {
        mostrarToast('Selecciona al menos una cobertura', 'warning');
        return;
    }

    const id = generarIdSubgrupo(codes);

    if (estado.subgrupos.some(sg => sg.id === id)) {
        mostrarToast(`El subgrupo ${id} ya existe`, 'warning');
        return;
    }

    const numero = estado.subgrupos.length + 1;
    const subgrupo = {
        id,
        nombre: `Subgrupo ${numero}`,
        coberturas: codes.sort(),
        asegurados: []
    };

    estado.subgrupos.push(subgrupo);
    guardarEstado();
    cerrarModalCrearSubgrupo();
    renderizarListaSubgruposConfig();
    actualizarSelectoresSubgrupos();
    mostrarToast(`Subgrupo ${id} creado`, 'success');
}

function eliminarSubgrupo(id) {
    const asignados = estado.asegurados.filter(a => a.subgrupoId === id).length;
    const planes = estado.planes.filter(p => p.subgrupoId === id).length;

    if (asignados > 0 || planes > 0) {
        mostrarConfirmacionCotizador({
            titulo: 'Eliminar subgrupo',
            mensaje: `Este subgrupo tiene ${asignados} asegurado(s) y ${planes} plan(es). ¿Eliminar de todas formas? Los asegurados quedarán sin subgrupo.`,
            textoConfirmar: 'Eliminar',
            accion: () => confirmarEliminarSubgrupo(id)
        });
        return;
    }

    confirmarEliminarSubgrupo(id);
}

function confirmarEliminarSubgrupo(id) {
    // Des-asignar asegurados
    estado.asegurados.forEach(a => {
        if (a.subgrupoId === id) { a.subgrupoId = null; a.planId = null; }
    });

    // Eliminar planes
    estado.planes = estado.planes.filter(p => p.subgrupoId !== id);

    // Eliminar subgrupo
    estado.subgrupos = estado.subgrupos.filter(sg => sg.id !== id);

    guardarEstado();
    renderizarListaSubgruposConfig();
    actualizarSelectoresSubgrupos();
    renderizarTablaAsegurados();
    renderizarPlanesSubgrupoTabs();
    mostrarToast('Subgrupo eliminado', 'success');
}

/* ---- Helpers para actualizar selectores en otras pantallas ---- */

function actualizarSelectoresSubgrupos() {
    // Selector para asignación masiva en Step 4
    const selectMasivo = document.getElementById('subgrupoMasivoSelect');
    if (selectMasivo) {
        const val = selectMasivo.value;
        selectMasivo.innerHTML = '<option value="">-- Seleccionar subgrupo --</option>';
        estado.subgrupos.forEach(sg => {
            const opt = document.createElement('option');
            opt.value = sg.id;
            opt.textContent = `${sg.nombre} (${sg.id})`;
            selectMasivo.appendChild(opt);
        });
        selectMasivo.value = val;
    }

    // Mostrar u ocultar la barra de asignación masiva
    const barra = document.getElementById('barraAsignacionMasiva');
    if (barra) barra.style.display = estado.subgrupos.length > 0 ? 'flex' : 'none';
}

/* ============================================================
   SECCIÓN 17: ASIGNACIÓN DE ASEGURADOS A SUBGRUPOS
   ============================================================ */

function asignarSubgrupoAAsegurado(aseguradoId, subgrupoId) {
    const asegurado = estado.asegurados.find(a => a.id === aseguradoId);
    if (!asegurado) return;

    // Si cambia de subgrupo, quitar del plan anterior
    if (asegurado.subgrupoId !== subgrupoId) {
        if (asegurado.planId) {
            const planAnterior = estado.planes.find(p => p.id === asegurado.planId);
            if (planAnterior) planAnterior.asegurados = planAnterior.asegurados.filter(id => id !== aseguradoId);
            asegurado.planId = null;
        }
    }

    asegurado.subgrupoId = subgrupoId || null;
    guardarEstado();
    renderizarTablaAsegurados();
}

function asignarTodosASubgrupo() {
    const selectMasivo = document.getElementById('subgrupoMasivoSelect');
    const subgrupoId = selectMasivo?.value;
    if (!subgrupoId) {
        mostrarToast('Selecciona un subgrupo primero', 'warning');
        return;
    }

    let asignados = 0;
    estado.asegurados.forEach(a => {
        if (!a.subgrupoId) {
            a.subgrupoId = subgrupoId;
            asignados++;
        }
    });

    guardarEstado();
    renderizarTablaAsegurados();
    mostrarToast(`${asignados} asegurado(s) asignado(s) al subgrupo ${subgrupoId}`, 'success');
}

function asignarPorSalario() {
    if (estado.subgrupos.length === 0) {
        mostrarToast('Crea al menos un subgrupo antes de asignar', 'warning');
        return;
    }

    const modal = document.getElementById('modalAsignacionSalario');
    const tbody = document.getElementById('tbody-asig-sal');
    if (!modal || !tbody) return;

    // Opciones de rango de valor asegurado predeterminadas
    const rangos = [
        { label: 'Hasta $50.000.000', maxValorAsegurado: 50000000 },
        { label: 'Hasta $100.000.000', maxValorAsegurado: 100000000 },
        { label: 'Hasta $200.000.000', maxValorAsegurado: 200000000 },
        { label: 'Más de $200.000.000', maxValorAsegurado: Infinity }
    ];

    const subgrupoOpts = estado.subgrupos.map(sg =>
        `<option value="${sg.id}">${sg.nombre} (${sg.id})</option>`
    ).join('');

    tbody.innerHTML = '';
    rangos.forEach((rango, i) => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td style="font-size:13px;padding:8px;">${rango.label}</td>
            <td>
                <select class="filter-select" data-max="${rango.maxValorAsegurado}" style="width:100%;">
                    <option value="">-- Sin asignar --</option>
                    ${subgrupoOpts}
                </select>
            </td>
        `;
        tbody.appendChild(fila);
    });

    modal.style.display = 'flex';
}

function ejecutarAsignacionPorSalario() {
    const filas = document.querySelectorAll('#tbody-asig-sal tr');
    const reglas = [];
    filas.forEach(fila => {
        const select = fila.querySelector('select');
        const maxValorAsegurado = parseFloat(select.dataset.max) || Infinity;
        const subgrupoId = select.value;
        if (subgrupoId) reglas.push({ maxValorAsegurado, subgrupoId });
    });

    reglas.sort((a, b) => a.maxValorAsegurado - b.maxValorAsegurado);

    let asignados = 0;
    estado.asegurados.forEach(a => {
        const valorAsegurado = obtenerValorAseguradoBase(a);
        for (const regla of reglas) {
            if (valorAsegurado <= regla.maxValorAsegurado) {
                a.subgrupoId = regla.subgrupoId;
                a.planId = null;
                asignados++;
                break;
            }
        }
    });

    guardarEstado();
    renderizarTablaAsegurados();
    document.getElementById('modalAsignacionSalario').style.display = 'none';
    mostrarToast(`${asignados} asegurado(s) asignado(s) por rango de valor asegurado`, 'success');
}

/* ============================================================
   SECCIÓN 18: GESTIÓN DE PLANES Y VALORES ASEGURADOS
   ============================================================ */

function renderizarPlanesSubgrupoTabs() {
    const container = document.getElementById('planesSubgrupoTabs');
    if (!container) return;

    container.innerHTML = '';
    if (estado.subgrupos.length === 0) {
        container.innerHTML = '<p style="color:var(--color-gray);font-size:13px;">Aún no hay agrupaciones disponibles para configurar planes.</p>';
        return;
    }

    estado.subgrupos.forEach(sg => {
        const tab = document.createElement('button');
        tab.className = `planes-tab${subgrupoActivoEnPlanes === sg.id ? ' active' : ''}`;
        tab.textContent = `${sg.nombre} (${sg.id})`;
        tab.dataset.sgid = sg.id;
        tab.onclick = () => seleccionarSubgrupoParaPlanes(sg.id);
        container.appendChild(tab);
    });

    if (!subgrupoActivoEnPlanes && estado.subgrupos.length > 0) {
        seleccionarSubgrupoParaPlanes(estado.subgrupos[0].id);
    } else if (subgrupoActivoEnPlanes) {
        renderizarPlanesWorkspace(subgrupoActivoEnPlanes);
    }
}

function seleccionarSubgrupoParaPlanes(subgrupoId) {
    subgrupoActivoEnPlanes = subgrupoId;

    document.querySelectorAll('.planes-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.sgid === subgrupoId);
    });

    const btnAg = document.getElementById('btnAgregarPlan');
    const btnPlan = document.getElementById('btnPlanPorSalario');
    if (btnAg) btnAg.style.display = 'inline-block';
    if (btnPlan) btnPlan.style.display = 'inline-block';

    renderizarPlanesWorkspace(subgrupoId);
}

function renderizarPlanesWorkspace(subgrupoId) {
    const subgrupo = estado.subgrupos.find(sg => sg.id === subgrupoId);
    const titulo = document.getElementById('planesWorkspaceTitulo');
    const sub = document.getElementById('planesWorkspaceSub');
    const container = document.getElementById('planesTablaContainer');
    if (!subgrupo || !container) return;

    if (titulo) titulo.textContent = `${subgrupo.nombre} — ${subgrupo.id}`;
    if (sub) {
        const coberturas = subgrupo.coberturas.join(', ');
        const asignados = estado.asegurados.filter(a => a.subgrupoId === subgrupoId).length;
        sub.textContent = `Coberturas: ${coberturas} | ${asignados} asegurado(s)`;
    }

    const planes = estado.planes.filter(p => p.subgrupoId === subgrupoId);

    if (planes.length === 0) {
        container.innerHTML = `
            <div style="text-align:center;padding:32px;color:var(--color-gray);">
                <p>No hay planes configurados para este subgrupo</p>
                <button class="btn btn-accent" onclick="agregarPlanAlSubgrupo()" style="margin-top:12px;">+ Agregar primer plan</button>
            </div>`;
        return;
    }

    // Construir tabla con una columna por cobertura
    const cobHeaders = subgrupo.coberturas.map(cod => {
        const deducible = obtenerDeducibleCoberturaPlan(planes[0], cod);
        return `<th>${cod}<br><small>Valor aseg.${deducible ? ` · Ded. ${deducible}` : ''}</small></th>`;
    }).join('');
    let html = `
        <div style="overflow-x:auto;">
        <table class="tabla-planes-valores">
            <thead>
                <tr>
                    <th>Plan</th>
                    ${cobHeaders}
                    <th>Asegurados</th>
                    <th>Prima Total</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
    `;

    planes.forEach(plan => {
        const valCeldas = subgrupo.coberturas.map(cod => {
            const val = plan.valoresCobertura?.[cod] || 0;
            return `<td>
                <input type="number" class="valor-aseg-input"
                    value="${val}" min="0" step="1000000"
                    onchange="actualizarValorPlan('${plan.id}','${cod}',this.value)">
            </td>`;
        }).join('');

        const numAseg = plan.asegurados?.length || 0;
        const prima = formatearDinero(plan.primaTotal || 0);

        html += `
            <tr>
                <td><input type="text" class="plan-nombre-input" value="${plan.nombre}"
                    onchange="plan_${plan.id}_nombre = this.value; actualizarNombrePlan('${plan.id}', this.value)"></td>
                ${valCeldas}
                <td style="text-align:center;">${numAseg}</td>
                <td class="plan-prima-cell">${prima}</td>
                <td>
                    <button class="btn btn-small btn-secondary" onclick="abrirModalEditarPlan('${plan.id}')">Editar</button>
                    <button class="btn btn-small btn-secondary" onclick="abrirAsignadorPlan('${plan.id}')">Asignar</button>
                    <button class="btn btn-small btn-danger" onclick="eliminarPlan('${plan.id}')">Eliminar</button>
                </td>
            </tr>
        `;
    });

    html += '</tbody></table></div>';
    container.innerHTML = html;
}

function agregarPlanAlSubgrupo() {
    if (!subgrupoActivoEnPlanes) {
        mostrarToast('Selecciona un subgrupo primero', 'warning');
        return;
    }

    const subgrupo = estado.subgrupos.find(sg => sg.id === subgrupoActivoEnPlanes);
    if (!subgrupo) return;

    if (subgrupo.coberturas.includes(COBERTURA_RENTA_INCAPACIDAD)) {
        planPendienteDeducible = { tipo: 'subgrupo', subgrupoId: subgrupo.id };
        document.getElementById('deducibleRentaIncapacidad').value = DEDUCIBLE_RENTA_INCAPACIDAD_POR_DEFECTO;
        document.getElementById('modalDeducibleRentaIncapacidad').style.display = 'flex';
        return;
    }
    crearPlanEnSubgrupo(subgrupo.id);
}

function crearPlanEnSubgrupo(subgrupoId, deducible = null) {
    const subgrupo = estado.subgrupos.find(sg => sg.id === subgrupoId);
    if (!subgrupo) return;

    // Valores por defecto (0)
    const valoresCobertura = {};
    subgrupo.coberturas.forEach(cod => { valoresCobertura[cod] = 0; });

    const plan = {
        id: generarUUID(),
        subgrupoId,
        nombre: siguienteNombrePlan(),
        valoresCobertura,
        deduciblesCobertura: deducible ? { [COBERTURA_RENTA_INCAPACIDAD]: deducible } : {},
        factoresEnfermedadesGraves: {},
        cancerInSituPorCobertura: {},
        asegurados: [],
        primaTotal: 0
    };

    estado.planes.push(plan);
    guardarEstado();
    renderizarPlanesWorkspace(subgrupoId);
    mostrarToast(`Plan ${plan.nombre} creado`, 'success');
}

function actualizarNombrePlan(planId, nombre) {
    const plan = estado.planes.find(p => p.id === planId);
    if (plan) { plan.nombre = nombre; guardarEstado(); }
}

function actualizarValorPlan(planId, coberturaCod, valor) {
    const plan = estado.planes.find(p => p.id === planId);
    if (!plan) return;

    plan.valoresCobertura[coberturaCod] = parseFloat(valor) || 0;

    // Recalcular prima del plan
    recalcularPrimaPlan(plan);
    renderizarTablaCalculos();
    renderizarPlanesWorkspace(plan.subgrupoId);
    guardarEstado();
}

function recalcularPrimaPlan(plan) {
    const subgrupo = estado.subgrupos.find(sg => sg.id === plan.subgrupoId);
    if (!subgrupo) return;

    const aseguradosPorId = new Map(estado.asegurados.map(item => [item.id, item]));
    sincronizarCoberturasPlan(plan, subgrupo, aseguradosPorId);
    conCacheCredibilidad(() => calcularPrimaPlanSincronizado(plan, aseguradosPorId));
}

function sincronizarCoberturasPlan(plan, subgrupo, aseguradosPorId) {
    plan.asegurados.forEach(asegId => {
        const asegurado = aseguradosPorId.get(asegId);
        if (!asegurado) return;

        // Actualizar coberturas del asegurado con los valores del plan
        subgrupo.coberturas.forEach(cod => {
            const cob = asegurado.coberturas.find(c => c.codigo === cod);
            const valorConfiguradoPlan = Number(plan.valoresCobertura?.[cod]);
            if (cob) {
                if (Number.isFinite(valorConfiguradoPlan) && valorConfiguradoPlan > 0) {
                    cob.valorAsegurado = valorConfiguradoPlan;
                }
                cob.activa = true;
            }
        });
    });
}

function calcularPrimaPlanSincronizado(plan, aseguradosPorId) {
    // Prima = suma de (valorAsegurado * tasa * factorEdad / 100) por cada asegurado del plan
    let primaTotal = 0;
    plan.asegurados.forEach(asegId => {
        const asegurado = aseguradosPorId.get(asegId);
        if (!asegurado) return;

        const primaInd = calcularPrimaIndividual(asegurado);
        asegurado.primaIndividual = primaInd;
        primaTotal += primaInd;
    });

    plan.primaTotal = primaTotal;
}

function eliminarPlan(planId) {
    mostrarConfirmacionCotizador({
        titulo: 'Eliminar plan',
        mensaje: '¿Eliminar este plan? Los asegurados quedarán sin plan asignado.',
        textoConfirmar: 'Eliminar',
        accion: () => {
            const plan = estado.planes.find(p => p.id === planId);
            if (plan) {
                plan.asegurados.forEach(asegId => {
                    const asegurado = estado.asegurados.find(a => a.id === asegId);
                    if (asegurado) asegurado.planId = null;
                });
            }

            estado.planes = estado.planes.filter(p => p.id !== planId);
            guardarEstado();
            renderizarPlanesWorkspace(subgrupoActivoEnPlanes);
            renderizarTablaCoberturas();
            renderizarPlanesSubgrupoTabs();
            renderizarAsignacionPlanes();
            mostrarToast('Plan eliminado', 'success');
        }
    });
}

function abrirAsignadorPlan(planId) {
    const plan = estado.planes.find(p => p.id === planId);
    if (!plan) return;

    const aseguradosDelSubgrupo = estado.asegurados.filter(a => a.subgrupoId === plan.subgrupoId);
    if (aseguradosDelSubgrupo.length === 0) {
        mostrarToast('No hay asegurados asignados a este subgrupo', 'warning');
        return;
    }

    // Asignar todos los asegurados del subgrupo sin plan a este plan
    let asignados = 0;
    aseguradosDelSubgrupo.forEach(a => {
        if (!a.planId) {
            a.planId = planId;
            if (!plan.asegurados.includes(a.id)) plan.asegurados.push(a.id);
            asignados++;
        }
    });

    recalcularPrimaPlan(plan);
    guardarEstado();
    renderizarPlanesWorkspace(plan.subgrupoId);
    mostrarToast(`${asignados} asegurado(s) asignado(s) al plan`, 'success');
}

/* ---- Plan por rango de valor asegurado ---- */

let planSalarioSubgrupoActivo = null;

function abrirModalPlanSalario() {
    if (!subgrupoActivoEnPlanes) return;
    planSalarioSubgrupoActivo = subgrupoActivoEnPlanes;

    const subgrupo = estado.subgrupos.find(sg => sg.id === subgrupoActivoEnPlanes);
    if (!subgrupo) return;

    const modal = document.getElementById('modalPlanSalario');
    const container = document.getElementById('planSalarioFilas');
    if (!modal || !container) return;

    // Cabecera de columnas de coberturas
    const cobCols = subgrupo.coberturas.map(cod => `<th style="text-align:center;">${cod}</th>`).join('');
    container.innerHTML = `
        <table class="tabla-planes-valores" id="tablaPlanSalario">
            <thead>
                <tr>
                    <th>Rango de valor asegurado (hasta COP)</th>
                    ${cobCols}
                </tr>
            </thead>
            <tbody id="tbody-plan-salario">
            </tbody>
        </table>
    `;

    // Agregar dos filas por defecto
    agregarFilaPlanSalario();
    agregarFilaPlanSalario();

    modal.style.display = 'flex';
}

function agregarFilaPlanSalario() {
    const subgrupo = estado.subgrupos.find(sg => sg.id === planSalarioSubgrupoActivo);
    if (!subgrupo) return;
    const tbody = document.getElementById('tbody-plan-salario');
    if (!tbody) return;

    const cobInputs = subgrupo.coberturas.map(cod =>
        `<td><input type="number" class="valor-aseg-input" placeholder="0" min="0" step="1000000" data-cod="${cod}"></td>`
    ).join('');

    const fila = document.createElement('tr');
    fila.innerHTML = `
        <td><input type="number" class="valor-aseg-input" placeholder="Ej: 50000000" step="1000000" data-tipo="valor-asegurado"></td>
        ${cobInputs}
        <td><button class="btn btn-small btn-danger" onclick="this.closest('tr').remove()">✕</button></td>
    `;
    tbody.appendChild(fila);
}

function ejecutarPlanPorSalario() {
    const subgrupo = estado.subgrupos.find(sg => sg.id === planSalarioSubgrupoActivo);
    if (!subgrupo) return;

    const filas = document.querySelectorAll('#tbody-plan-salario tr');
    const reglas = [];

    filas.forEach(fila => {
        const maxValorAsegurado = parseFloat(fila.querySelector('[data-tipo=valor-asegurado]')?.value) || 0;
        if (maxSal <= 0) return;

        const vals = {};
        fila.querySelectorAll('[data-cod]').forEach(inp => {
            vals[inp.dataset.cod] = parseFloat(inp.value) || 0;
        });

        reglas.push({ maxValorAsegurado, valoresCobertura: vals });
    });

    if (reglas.length === 0) {
        mostrarToast('Define al menos un rango de valor asegurado mayor a 0', 'warning');
        return;
    }

    reglas.sort((a, b) => a.maxValorAsegurado - b.maxValorAsegurado);

    // Eliminar planes existentes del subgrupo
    const planesAnteriores = estado.planes.filter(p => p.subgrupoId === planSalarioSubgrupoActivo);
    const deducibleRentaIncapacidad = subgrupo.coberturas.includes(COBERTURA_RENTA_INCAPACIDAD)
        ? obtenerDeducibleCoberturaPlan(planesAnteriores[0], COBERTURA_RENTA_INCAPACIDAD)
        : null;
    if (subgrupo.coberturas.includes(COBERTURA_RENTA_INCAPACIDAD) && !DEDUCIBLES_RENTA_INCAPACIDAD.includes(deducibleRentaIncapacidad)) {
        mostrarToast('Edita el plan y selecciona el deducible antes de crear planes por rango.', 'warning');
        return;
    }
    planesAnteriores.forEach(p => {
        p.asegurados.forEach(id => {
            const a = estado.asegurados.find(x => x.id === id);
            if (a) a.planId = null;
        });
    });
    estado.planes = estado.planes.filter(p => p.subgrupoId !== planSalarioSubgrupoActivo);

    // Crear planes por rango y asignar asegurados
    const aseguradosDelSubgrupo = estado.asegurados.filter(a => a.subgrupoId === planSalarioSubgrupoActivo);

    const planesCreados = reglas.map((regla, i) => ({
        id: generarUUID(),
        subgrupoId: planSalarioSubgrupoActivo,
        nombre: `Plan ${i + 1} (≤ ${formatearDinero(regla.maxValorAsegurado)})`,
        valoresCobertura: regla.valoresCobertura,
        deduciblesCobertura: deducibleRentaIncapacidad ? { [COBERTURA_RENTA_INCAPACIDAD]: deducibleRentaIncapacidad } : {},
        asegurados: [],
        primaTotal: 0
    }));

    // Asignar asegurados a planes según su valor asegurado de Vida
    aseguradosDelSubgrupo.forEach(a => {
        const valorAsegurado = obtenerValorAseguradoBase(a);
        let planAsignado = planesCreados[planesCreados.length - 1]; // último plan para los que superen todos los rangos
        for (const plan of planesCreados) {
            const maxValor = reglas[planesCreados.indexOf(plan)].maxValorAsegurado;
            if (valorAsegurado <= maxValor) { planAsignado = plan; break; }
        }
        a.planId = planAsignado.id;
        planAsignado.asegurados.push(a.id);
    });

    // Calcular primas
    planesCreados.forEach(p => recalcularPrimaPlan(p));

    estado.planes.push(...planesCreados);
    guardarEstado();
    renderizarPlanesWorkspace(planSalarioSubgrupoActivo);
    document.getElementById('modalPlanSalario').style.display = 'none';
    mostrarToast(`${planesCreados.length} plan(es) creado(s) por rango de valor asegurado`, 'success');
}

/* ============================================================
   FIN SECCIONES 16–18
   ============================================================ */

function inicializar() {
    cargarEstado();
    const campoRetorno = document.getElementById('retorno');
    if (campoRetorno) campoRetorno.value = String(estado.poliza.retorno ?? 0);
    ajustarRetornoAlLimite();
    validarComisionRetorno(false);
    establecerFechasDefault();
    setupEventListeners();
    actualizarAplicacionCredibilidad(true);
    actualizarSiniestralidad(true);
    renderizarTablaCoberturas();
    renderizarTablaAsegurados();
    renderizarTablaSubgrupos();
    renderizarTablaPlanes();
    renderizarDashboard();
    cargarCatalogoCoberturas();

    // Mostrar pantalla de inicio (no ir directo al wizard)
    mostrarSoloPantalla('pantalla-landing');
}

function desplazarAnioFecha(fechaISO, anios) {
    const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaISO || '');
    if (!coincidencia) return '';
    const anio = Number(coincidencia[1]) + anios;
    const mes = Number(coincidencia[2]);
    const diasDelMes = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
    const dia = Math.min(Number(coincidencia[3]), diasDelMes);
    return `${String(anio).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function obtenerFechaActualISO() {
    const ahora = new Date();
    const diferenciaZonaHoraria = ahora.getTimezoneOffset() * 60000;
    return new Date(ahora.getTime() - diferenciaZonaHoraria).toISOString().slice(0, 10);
}

function sumarDiasISO(fechaISO, dias) {
    const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaISO || '');
    if (!coincidencia) return '';
    const fecha = new Date(Date.UTC(
        Number(coincidencia[1]),
        Number(coincidencia[2]) - 1,
        Number(coincidencia[3]) + dias
    ));
    return fecha.toISOString().slice(0, 10);
}

function sincronizarVigencia(campoModificado, valor) {
    if (!valor) return;
    const esDesde = campoModificado === 'vigenciaDesde';
    const hoy = obtenerFechaActualISO();
    const fechaMinimaDesde = sumarDiasISO(hoy, -60);
    let fechaDesde = valor;
    if (!esDesde) {
        fechaDesde = desplazarAnioFecha(valor, -1);
    }
    if (fechaDesde < fechaMinimaDesde) fechaDesde = fechaMinimaDesde;
    const fechaHasta = esDesde ? desplazarAnioFecha(fechaDesde, 1) : valor;
    if (!fechaDesde || !fechaHasta) return;

    const inputDesde = document.getElementById('vigenciaDesde');
    const inputHasta = document.getElementById('vigenciaHasta');
    if (inputDesde) {
        inputDesde.min = fechaMinimaDesde;
        inputDesde.value = fechaDesde;
    }
    if (inputHasta) {
        inputHasta.value = fechaHasta;
        inputHasta.min = fechaDesde;
    }
    estado.poliza.vigenciaDesde = fechaDesde;
    estado.poliza.vigenciaHasta = fechaHasta;
    guardarEstado();
}

function sincronizarFechaCobro(valor) {
    const hoy = obtenerFechaActualISO();
    const fechaCobro = !valor || valor < hoy ? hoy : valor;
    const inputCobro = document.getElementById('fechaCobro');
    if (inputCobro) {
        inputCobro.min = hoy;
        inputCobro.value = fechaCobro;
    }
    estado.poliza.fechaCobro = fechaCobro;
    guardarEstado();
}

function establecerFechasDefault() {
    const hoje = obtenerFechaActualISO();
    const proxAnioStr = desplazarAnioFecha(hoje, 1);

    const inputDesde = document.getElementById('vigenciaDesde');
    const inputHasta = document.getElementById('vigenciaHasta');
    const inputCobro = document.getElementById('fechaCobro');
    const inputValidezOferta = document.getElementById('validezOferta');

    if (inputDesde) {
        const fechaMinimaDesde = sumarDiasISO(hoje, -60);
        inputDesde.min = fechaMinimaDesde;
        if (!estado.poliza.vigenciaDesde || estado.poliza.vigenciaDesde < fechaMinimaDesde) {
            inputDesde.value = hoje;
            estado.poliza.vigenciaDesde = hoje;
        } else {
            inputDesde.value = estado.poliza.vigenciaDesde;
        }
    }

    if (inputHasta) {
        const fechaMinHasta = inputDesde?.value || hoje;
        inputHasta.min = fechaMinHasta;
        if (!estado.poliza.vigenciaHasta || estado.poliza.vigenciaHasta < fechaMinHasta) {
            inputHasta.value = proxAnioStr;
            estado.poliza.vigenciaHasta = proxAnioStr;
        } else {
            inputHasta.value = estado.poliza.vigenciaHasta;
        }
    }

    if (inputCobro) {
        inputCobro.min = hoje;
        const fechaCobro = !estado.poliza.fechaCobro || estado.poliza.fechaCobro < hoje
            ? hoje
            : estado.poliza.fechaCobro;
        inputCobro.value = fechaCobro;
        estado.poliza.fechaCobro = fechaCobro;
    }

    if (inputValidezOferta) {
        inputValidezOferta.min = hoje;
        const validezOferta = !estado.poliza.validezOferta || estado.poliza.validezOferta < hoje
            ? sumarDiasISO(hoje, 30)
            : estado.poliza.validezOferta;
        inputValidezOferta.value = validezOferta;
        estado.poliza.validezOferta = validezOferta;
    }
}

function pasosNavegacion() {
    document.querySelectorAll('.step-section').forEach(section => {
        section.classList.remove('active');
    });

    const seccionActiva = document.getElementById(`step${pasoActual}`);
    if (seccionActiva) {
        seccionActiva.classList.add('active');
    }

    document.querySelectorAll('.step').forEach((step, index) => {
        const numero = index + 1;
        step.classList.toggle('active', numero === pasoActual);
        step.classList.toggle('completed', numero < pasoActual);
        const estado = step.querySelector('.step-estado');
        if (estado) {
            estado.textContent = numero < pasoActual ? 'Completado' : (numero === pasoActual ? 'En curso' : 'Pendiente');
        }
    });

    // Actualizar barra de progreso (entre el centro del primer y último paso)
    const progreso = (pasoActual - 1) / 4;
    const progressFill = document.querySelector('.progress-fill');
    if (progressFill) {
        progressFill.style.width = `calc((100% - 100% / 5) * ${progreso})`;
    }

    // Mostrar/ocultar botones de navegación apropiados
    for (let i = 1; i <= 6; i++) {
        const btnSiguiente = document.getElementById(`btnSiguiente${i}`);
        if (btnSiguiente) btnSiguiente.style.display = pasoActual === i ? 'inline-block' : 'none';
    }
    for (let i = 1; i <= 6; i++) {
        const btnAtras = document.getElementById(`btnAtras${i}`);
        if (btnAtras) btnAtras.style.display = pasoActual === i + 1 ? 'inline-block' : 'none';
    }
}

function ocultarSeccionAsegurados() {
    const toolbar = document.querySelector('.toolbar-asegurados');
    const container = document.querySelector('.asegurados-container');
    const barra = document.getElementById('barraAsignacionMasiva');
    if (toolbar) toolbar.style.display = 'none';
    if (container) container.style.display = 'none';
    if (barra) barra.style.display = 'none';
}

function mostrarSeccionAsegurados() {
    const toolbar = document.querySelector('.toolbar-asegurados');
    const container = document.querySelector('.asegurados-container');
    if (toolbar) toolbar.style.display = '';
    if (container) container.style.display = '';
    // barraAsignacionMasiva permanece controlada por su propia lógica (solo si hay subgrupos)
}

function actualizarOpcionesFiltroAsignacion(id, valores) {
    const filtro = document.getElementById(id);
    if (!filtro) return;

    const valorSeleccionado = filtro.value;
    const opciones = [...new Set(valores.map(valor => String(valor || '').trim()).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'es'));
    filtro.replaceChildren(new Option('Filtrar', ''));
    opciones.forEach(valor => filtro.add(new Option(valor, valor)));
    filtro.value = opciones.includes(valorSeleccionado) ? valorSeleccionado : '';
}

function agregarDetalleRestriccionPlan(plan, detalle) {
    if (!detalle.coberturasExcluidas.length && detalle.tipo !== 'parentesco') return;
    if (!Array.isArray(plan.detalleRestricciones)) plan.detalleRestricciones = [];
    const existente = plan.detalleRestricciones.find(item =>
        item.tipo === detalle.tipo && item.parentesco === detalle.parentesco
    );
    if (existente) {
        const exclusiones = new Map(existente.coberturasExcluidas.map(cobertura => [cobertura.codigo, cobertura]));
        detalle.coberturasExcluidas.forEach(cobertura => exclusiones.set(cobertura.codigo, cobertura));
        existente.coberturasExcluidas = [...exclusiones.values()];
        return;
    }
    plan.detalleRestricciones.push(detalle);
}

function renderizarInfoRestriccionesPlan(plan) {
    const detalles = obtenerDetalleRestriccionesPlan(plan);
    if (!detalles) return '';
    return `<button class="plan-restriccion-info" type="button" data-plan-restriccion="${escaparHTML(plan.id)}" aria-label="Consultar por qué se creó ${escaparHTML(obtenerNombreCortoPlan(plan))}">i</button>`;
}

function obtenerDetalleRestriccionesPlan(plan) {
    let detalleRestricciones = Array.isArray(plan.detalleRestricciones) ? plan.detalleRestricciones : [];
    if (detalleRestricciones.length === 0 && (plan.generadoPorEdad || plan.generadoPorParentesco)) {
        const planBase = estado.planes.find(item => item.id === plan.planBaseId);
        if (planBase) {
            const coberturasPlan = new Set(obtenerCoberturasPlan(plan).map(cobertura => cobertura.codigo));
            const coberturasExcluidas = obtenerCoberturasPlan(planBase)
                .filter(cobertura => !coberturasPlan.has(cobertura.codigo))
                .map(cobertura => ({
                    codigo: cobertura.codigo,
                    nombre: cobertura.nombre || cobertura.codigo,
                    edadMaxima: plan.generadoPorEdad ? obtenerEdadMaximaCobertura(cobertura) : null
                }));
            detalleRestricciones = [
                ...(plan.generadoPorEdad && coberturasExcluidas.length > 0
                    ? [{ tipo: 'edad', coberturasExcluidas }]
                    : []),
                ...(plan.generadoPorParentesco
                    ? [{
                        tipo: 'parentesco',
                        parentesco: plan.parentescoRestriccion,
                        coberturasExcluidas
                    }]
                    : [])
            ];
        }
    }
    if (detalleRestricciones.length === 0) return '';
    const asegurados = (plan.asegurados || [])
        .map(id => estado.asegurados.find(asegurado => asegurado.id === id))
        .filter(Boolean);
    const nombresParentesco = { Conyugue: 'Cónyuge', Padrastos: 'Padrastros' };
    const planOrigen = estado.planes.find(item => item.id === plan.planBaseId);
    const nombrePlanOrigen = planOrigen ? obtenerNombreCortoPlan(planOrigen) : 'el plan original';
    const detalles = detalleRestricciones.map(detalle => {
        const afectados = detalle.parentesco
            ? asegurados.filter(asegurado => asegurado.tipoAsegurado === detalle.parentesco)
            : asegurados;
        const exclusiones = detalle.coberturasExcluidas.map(cobertura =>
            `${escaparHTML(cobertura.nombre)}${Number.isFinite(cobertura.edadMaxima) ? ` (edad máxima: ${cobertura.edadMaxima} años)` : ''}`
        ).join(', ');
        const motivo = detalle.tipo === 'edad'
            ? 'Restricción por edad'
            : `Separación por parentesco: ${escaparHTML(nombresParentesco[detalle.parentesco] || detalle.parentesco)}`;
        const detalleCoberturas = detalle.tipo === 'edad'
            ? ` Coberturas excluidas: ${exclusiones}.`
            : (exclusiones
                ? ` Coberturas excluidas: ${exclusiones}.`
                : ` Este plan conserva las coberturas del ${nombrePlanOrigen} y se creó únicamente para separar a los familiares de los Afiliados principales.`);
        return `<p><strong>${motivo}.</strong>${detalleCoberturas}${afectados.length ? ` Personas afectadas: ${afectados.length}.` : ''}</p>`;
    }).join('');
    return `<strong>Motivo del nuevo plan</strong>${detalles}`;
}

function abrirModalRestriccionPlan(planId) {
    const plan = estado.planes.find(item => item.id === planId);
    const modal = document.getElementById('modalRestriccionPlan');
    const contenido = document.getElementById('detalleRestriccionPlan');
    const titulo = document.getElementById('tituloRestriccionPlan');
    if (!plan || !modal || !contenido || !titulo) return;

    titulo.textContent = `Motivo del nuevo plan: ${obtenerNombreCortoPlan(plan)}`;
    contenido.innerHTML = obtenerDetalleRestriccionesPlan(plan);
    modal.style.display = 'flex';
    document.getElementById('btnCerrarRestriccionPlan')?.focus();
}

function cerrarModalRestriccionPlan() {
    const modal = document.getElementById('modalRestriccionPlan');
    if (modal) modal.style.display = 'none';
}

function seleccionarModoAsignacionPlanes(modo) {
    const seleccionValida = modo === 'automatica' || modo === 'manual';
    if (!seleccionValida) return;

    const paneles = {
        automatica: document.getElementById('panelAsignacionAutomatica'),
        manual: document.getElementById('panelAsignacionManual')
    };
    Object.entries(paneles).forEach(([nombre, panel]) => {
        if (panel) panel.hidden = nombre !== modo;
        const boton = document.querySelector(`[data-modo-asignacion="${nombre}"]`);
        boton?.setAttribute('aria-pressed', String(nombre === modo));
    });
}

function renderizarAsignacionPlanes() {
    const cuerpoRangos = document.getElementById('tbody-rangos-planes');
    const cuerpoPlanesAsignados = document.getElementById('tbody-planes-asignados');
    const cuerpoAsignacion = document.getElementById('tbody-asignacion-planes');
    if (!cuerpoRangos || !cuerpoPlanesAsignados || !cuerpoAsignacion) return;
    estado.planes.forEach(plan => {
        if (plan.generadoPorParentesco && plan.soloFamiliares) {
            plan.nombre = String(plan.nombre || '').replace(/\s+(?:—|-).*$/, ' — Grupo familiar');
        }
    });
    actualizarEstadoBotonReiniciarAsignacion();
    actualizarOpcionesFiltroAsignacion(
        'filtroAsignacionParentesco',
        estado.planes.length > 0 ? estado.asegurados.map(asegurado => asegurado.tipoAsegurado) : []
    );
    actualizarOpcionesFiltroAsignacion(
        'filtroAsignacionGrupo',
        estado.planes.length > 0 ? estado.asegurados.map(asegurado => asegurado.grupo) : []
    );

    if (estado.planes.length === 0) {
        cuerpoRangos.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Crea al menos un plan en el paso de coberturas.</td></tr>';
        cuerpoPlanesAsignados.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Aún no hay planes asignados.</td></tr>';
        cuerpoAsignacion.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No hay planes disponibles para asignar.</td></tr>';
        document.getElementById('paginacionAsignacion')?.setAttribute('hidden', '');
        actualizarContadorSeleccionAsignacion();
        return;
    }

    const planesBase = estado.planes.filter(plan => !plan.creadoPorAsignacionAutomatica
        && !plan.generadoPorParentesco
        && !plan.generadoPorEdad
        && !plan.generadoPorValorAsegurado);
    // El resumen debe mostrar todos los planes que tengan asegurados: tanto
    // los planes base asignados directamente (por ejemplo, Plan A) como los
    // derivados por restricciones de edad o parentesco (por ejemplo, Plan B).
    const planesAsignados = estado.planes.filter(plan => (plan.asegurados || []).length > 0);

    cuerpoRangos.innerHTML = planesBase.length > 0 ? planesBase.map(plan => `
        <tr>
            <td>${plan.nombre}</td>
            <td>${formatearCoberturasPlan(plan)}</td>
            <td>${plan.generadoPorEdad ? formatearValorMonetario(plan.valorDesde) || 'Sin mínimo' : `<input type="text" inputmode="numeric" data-plan-id="${plan.id}" data-limite="desde" value="${formatearValorMonetario(plan.valorDesde)}" placeholder="$ 0" oninput="formatearCampoMoneda(this); revisarRangosEnFormulario(this)" onchange="actualizarRangoPlan('${plan.id}', 'desde', this.value, this)">`}</td>
            <td>${plan.generadoPorEdad ? formatearValorMonetario(plan.valorHasta) || 'Sin máximo' : `<input type="text" inputmode="numeric" data-plan-id="${plan.id}" data-limite="hasta" value="${formatearValorMonetario(plan.valorHasta)}" placeholder="Sin máximo" oninput="formatearCampoMoneda(this); revisarRangosEnFormulario(this)" onchange="actualizarRangoPlan('${plan.id}', 'hasta', this.value, this)">`}</td>
            <td>${formatearEdadMaximaPlan(plan)}</td>
        </tr>`).join('') : '<tr><td colspan="5" class="text-center text-muted">No hay planes base disponibles.</td></tr>';

    cuerpoPlanesAsignados.innerHTML = planesAsignados.length > 0 ? planesAsignados.map(plan => `
        <tr>
            <td>${obtenerNombreCortoPlan(plan)}${renderizarInfoRestriccionesPlan(plan)}</td>
            <td>${formatearCoberturasPlan(plan)}</td>
            <td>${obtenerTiposFamiliaresPlan(plan)}</td>
            <td>${formatearDinero(obtenerValorAseguradoVidaPlan(plan))}</td>
            <td>${(plan.asegurados || []).length}</td>
            <td>${formatearEdadMaximaPlan(plan)}</td>
        </tr>`).join('') : '<tr><td colspan="6" class="text-center text-muted">Aún no hay planes asignados.</td></tr>';

    const opcionesPlanes = estado.planes.map(plan => `<option value="${plan.id}">${obtenerNombreCortoPlan(plan)}</option>`).join('');
    const filtroPlan = document.getElementById('filtroAsignacionPlan');
    const filtroPlanSeleccionado = filtroPlan?.value || '';
    if (filtroPlan) {
        filtroPlan.innerHTML = `<option value="">Filtrar</option>${opcionesPlanes}`;
        filtroPlan.value = estado.planes.some(plan => plan.id === filtroPlanSeleccionado) ? filtroPlanSeleccionado : '';
    }
    aplicarFiltrosAsignacionPlanes(false);
}

const seleccionAsignacionIds = new Set();
let filtroEdadAsignacion = null;
let paginaAsignacion = 1;
let registrosPorPaginaAsignacion = REGISTROS_POR_PAGINA_MIN;

function obtenerAseguradosAsignacionFiltrados() {
    const filtros = {
        documento: normalizarTexto(document.getElementById('filtroAsignacionDocumento')?.value || ''),
        edad: filtroEdadAsignacion,
        parentesco: document.getElementById('filtroAsignacionParentesco')?.value || '',
        grupo: document.getElementById('filtroAsignacionGrupo')?.value || '',
        valor: String(document.getElementById('filtroAsignacionValor')?.value || '').replace(/\D/g, ''),
        planId: document.getElementById('filtroAsignacionPlan')?.value || ''
    };
    return estado.asegurados.filter(asegurado =>
        (!filtros.documento || normalizarTexto(asegurado.numeroDocumento || '').includes(filtros.documento))
        && (!filtros.edad || (Number.isFinite(Number(asegurado.edad)) && Number(asegurado.edad) >= filtros.edad.min && Number(asegurado.edad) <= filtros.edad.max))
        && (!filtros.parentesco || String(asegurado.tipoAsegurado || '').trim() === filtros.parentesco)
        && (!filtros.grupo || String(asegurado.grupo || '').trim() === filtros.grupo)
        && (!filtros.valor || String(obtenerValorAseguradoBase(asegurado)).includes(filtros.valor))
        && (!filtros.planId || (asegurado.planId || '') === filtros.planId));
}

function renderizarFilasAsignacionPlanes() {
    const cuerpo = document.getElementById('tbody-asignacion-planes');
    if (!cuerpo) return;

    const idsExistentes = new Set(estado.asegurados.map(asegurado => asegurado.id));
    seleccionAsignacionIds.forEach(id => { if (!idsExistentes.has(id)) seleccionAsignacionIds.delete(id); });

    const filtrados = obtenerAseguradosAsignacionFiltrados();
    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / registrosPorPaginaAsignacion));
    paginaAsignacion = Math.min(Math.max(1, paginaAsignacion), totalPaginas);
    const inicio = (paginaAsignacion - 1) * registrosPorPaginaAsignacion;
    const visibles = filtrados.slice(inicio, inicio + registrosPorPaginaAsignacion);

    cuerpo.innerHTML = visibles.length ? visibles.map(asegurado => {
        const opcionesPlanes = estado.planes
            .filter(plan => !(debeSepararPrincipalesDeFamiliares() && esAfiliadoPrincipal(asegurado) && esPlanSoloFamiliares(plan)))
            .map(plan =>
            `<option value="${plan.id}"${plan.id === asegurado.planId ? ' selected' : ''}>${obtenerNombreCortoPlan(plan)}</option>`).join('');
        return `
        <tr>
            <td><input class="checkbox-tabla checkbox-asignacion-plan" type="checkbox" value="${asegurado.id}"${seleccionAsignacionIds.has(asegurado.id) ? ' checked' : ''} onchange="alternarSeleccionAsignacion('${asegurado.id}', this.checked)" aria-label="Seleccionar ${asegurado.numeroDocumento || 'asegurado'}"></td>
            <td>${asegurado.numeroDocumento || '—'}</td>
            <td>${asegurado.edad ?? '—'}</td>
            <td>${asegurado.tipoAsegurado || '—'}</td>
            <td>${asegurado.grupo || '—'}</td>
            <td>${formatearDinero(obtenerValorAseguradoBase(asegurado))}</td>
            <td><select onchange="asignarPlanAAsegurado('${asegurado.id}', this.value)"><option value="">Sin asignar</option>${opcionesPlanes}</select></td>
        </tr>`;
    }).join('') : '<tr><td colspan="7" class="text-center text-muted">No se encontraron asegurados con esos filtros.</td></tr>';

    const contenedor = document.getElementById('paginacionAsignacion');
    if (contenedor) {
        contenedor.hidden = estado.asegurados.length === 0;
        const info = document.getElementById('infoPaginacionAsignacion');
        if (info) {
            info.textContent = filtrados.length === 0
                ? 'Sin registros'
                : `Mostrando ${inicio + 1}-${inicio + visibles.length} de ${filtrados.length}${filtrados.length !== estado.asegurados.length ? ` (filtrados de ${estado.asegurados.length})` : ''}`;
        }
        const pagina = document.getElementById('paginaActualAsignacion');
        if (pagina) pagina.textContent = `P\u00e1gina ${paginaAsignacion} de ${totalPaginas}`;
        const campo = document.getElementById('registrosPorPaginaAsignacion');
        if (campo && document.activeElement !== campo) campo.value = registrosPorPaginaAsignacion;
        const enPrimera = paginaAsignacion <= 1;
        const enUltima = paginaAsignacion >= totalPaginas;
        document.getElementById('btnPrimeraPaginaAsignacion')?.toggleAttribute('disabled', enPrimera);
        document.getElementById('btnAnteriorPaginaAsignacion')?.toggleAttribute('disabled', enPrimera);
        document.getElementById('btnSiguientePaginaAsignacion')?.toggleAttribute('disabled', enUltima);
        document.getElementById('btnUltimaPaginaAsignacion')?.toggleAttribute('disabled', enUltima);
    }
    actualizarContadorSeleccionAsignacion();
}

function irAPaginaAsignacion(pagina) {
    paginaAsignacion = pagina;
    renderizarFilasAsignacionPlanes();
}

function configurarPaginacionAsignacion() {
    document.getElementById('btnPrimeraPaginaAsignacion')?.addEventListener('click', () => irAPaginaAsignacion(1));
    document.getElementById('btnAnteriorPaginaAsignacion')?.addEventListener('click', () => irAPaginaAsignacion(paginaAsignacion - 1));
    document.getElementById('btnSiguientePaginaAsignacion')?.addEventListener('click', () => irAPaginaAsignacion(paginaAsignacion + 1));
    document.getElementById('btnUltimaPaginaAsignacion')?.addEventListener('click', () => irAPaginaAsignacion(Number.MAX_SAFE_INTEGER));
    const campo = document.getElementById('registrosPorPaginaAsignacion');
    campo?.addEventListener('change', () => {
        registrosPorPaginaAsignacion = normalizarRegistrosPorPagina(campo.value);
        campo.value = registrosPorPaginaAsignacion;
        irAPaginaAsignacion(1);
    });
}

function limpiarFiltrosAsignacionPlanes() {
    ['Documento', 'Edad', 'Parentesco', 'Grupo', 'Valor', 'Plan'].forEach(sufijo => {
        const filtro = document.getElementById(`filtroAsignacion${sufijo}`);
        if (filtro) filtro.value = '';
    });
    filtroEdadAsignacion = null;
    aplicarFiltrosAsignacionPlanes();
}

function abrirModalFiltroEdad() {
    const modal = document.getElementById('modalFiltroEdad');
    if (!modal) return;
    const usaRango = filtroEdadAsignacion?.modo === 'rango';
    document.getElementById('edadFiltroUsarRango').checked = usaRango;
    document.getElementById('edadFiltroExacta').value = filtroEdadAsignacion?.modo === 'exacta' ? filtroEdadAsignacion.min : '';
    document.getElementById('edadFiltroMin').value = usaRango ? filtroEdadAsignacion.min : 0;
    document.getElementById('edadFiltroMax').value = usaRango ? filtroEdadAsignacion.max : 100;
    actualizarSlidersFiltroEdad();
    alternarModoFiltroEdad();
    modal.style.display = 'flex';
    (usaRango ? document.getElementById('edadFiltroMin') : document.getElementById('edadFiltroExacta')).focus();
}

function alternarModoFiltroEdad() {
    const usaRango = document.getElementById('edadFiltroUsarRango').checked;
    document.getElementById('edadFiltroExacta').disabled = usaRango;
    document.getElementById('edadFiltroMin').disabled = !usaRango;
    document.getElementById('edadFiltroMax').disabled = !usaRango;
    document.querySelectorAll('#modalFiltroEdad .filtro-edad-slider').forEach(bloque => bloque.classList.toggle('deshabilitado', !usaRango));
}

function cerrarModalFiltroEdad() {
    const modal = document.getElementById('modalFiltroEdad');
    if (modal) modal.style.display = 'none';
}

function actualizarSlidersFiltroEdad(origen) {
    const campoMin = document.getElementById('edadFiltroMin');
    const campoMax = document.getElementById('edadFiltroMax');
    let min = Number(campoMin.value);
    let max = Number(campoMax.value);
    if (min > max) {
        if (origen === 'min') max = min;
        else min = max;
        campoMin.value = min;
        campoMax.value = max;
    }
    document.getElementById('edadFiltroMinValor').textContent = min;
    document.getElementById('edadFiltroMaxValor').textContent = max;
}

function aplicarFiltroEdad() {
    if (document.getElementById('edadFiltroUsarRango').checked) {
        filtroEdadAsignacion = {
            modo: 'rango',
            min: Number(document.getElementById('edadFiltroMin').value),
            max: Number(document.getElementById('edadFiltroMax').value)
        };
    } else {
        const texto = document.getElementById('edadFiltroExacta').value.trim();
        const edad = Number(texto);
        if (texto === '' || !Number.isFinite(edad) || edad < 0 || edad > 100) {
            mostrarToast('Ingresa una edad entre 0 y 100.', 'warning');
            return;
        }
        filtroEdadAsignacion = { modo: 'exacta', min: Math.round(edad), max: Math.round(edad) };
    }
    cerrarModalFiltroEdad();
    aplicarFiltrosAsignacionPlanes();
}

function quitarFiltroEdad() {
    filtroEdadAsignacion = null;
    cerrarModalFiltroEdad();
    aplicarFiltrosAsignacionPlanes();
}

function aplicarFiltrosAsignacionPlanes(reiniciarPagina = true) {
    const campoEdad = document.getElementById('filtroAsignacionEdad');
    if (campoEdad) {
        campoEdad.value = !filtroEdadAsignacion ? ''
            : filtroEdadAsignacion.modo === 'exacta' ? `${filtroEdadAsignacion.min} años`
            : `${filtroEdadAsignacion.min} - ${filtroEdadAsignacion.max} años`;
    }
    if (reiniciarPagina) paginaAsignacion = 1;
    renderizarFilasAsignacionPlanes();
}

function alternarSeleccionAsignacion(aseguradoId, seleccionado) {
    if (seleccionado) seleccionAsignacionIds.add(aseguradoId);
    else seleccionAsignacionIds.delete(aseguradoId);
    actualizarContadorSeleccionAsignacion();
}

function seleccionarTodosAsignacionPlanes(seleccionar) {
    obtenerAseguradosAsignacionFiltrados().forEach(asegurado => {
        if (seleccionar) seleccionAsignacionIds.add(asegurado.id);
        else seleccionAsignacionIds.delete(asegurado.id);
    });
    renderizarFilasAsignacionPlanes();
}

function actualizarContadorSeleccionAsignacion() {
    const seleccionados = seleccionAsignacionIds.size;
    const contador = document.getElementById('contadorSeleccionAsignacion');
    const boton = document.getElementById('btnReasignarSeleccionados');
    const seleccionarTodos = document.getElementById('seleccionarTodosAsignacion');
    const botonSeleccionarTodos = document.getElementById('btnSeleccionarTodosAsignacion');
    if (contador) contador.textContent = `${seleccionados} seleccionado${seleccionados === 1 ? '' : 's'}`;
    if (boton) boton.disabled = seleccionados === 0;
    if (seleccionarTodos) {
        const filtrados = obtenerAseguradosAsignacionFiltrados();
        const marcados = filtrados.filter(asegurado => seleccionAsignacionIds.has(asegurado.id)).length;
        seleccionarTodos.checked = filtrados.length > 0 && marcados === filtrados.length;
        seleccionarTodos.indeterminate = marcados > 0 && !seleccionarTodos.checked;
        if (botonSeleccionarTodos) {
            const todosMarcados = seleccionarTodos.checked;
            botonSeleccionarTodos.textContent = todosMarcados ? '☑ Deseleccionar todos' : '☑ Seleccionar todos';
            botonSeleccionarTodos.onclick = () => seleccionarTodosAsignacionPlanes(!todosMarcados);
            botonSeleccionarTodos.disabled = filtrados.length === 0;
        }
    }
}

function abrirReasignacionSeleccionados() {
    const seleccionados = [...seleccionAsignacionIds];
    const modal = document.getElementById('modalReasignarSeleccionados');
    const selector = document.getElementById('planReasignacionSeleccionados');
    const resumen = document.getElementById('resumenReasignarSeleccionados');
    if (!modal || !selector || !resumen || seleccionados.length === 0) return;

    selector.innerHTML = '<option value="">Selecciona un plan...</option>'
        + estado.planes.map(plan => `<option value="${plan.id}">${obtenerNombreCortoPlan(plan)}</option>`).join('');
    resumen.textContent = `Seleccionaste ${seleccionados.length} asegurado${seleccionados.length === 1 ? '' : 's'}. Selecciona el plan al que serán reasignados.`;
    modal.style.display = 'flex';
    selector.focus();
}

function cerrarModalReasignarSeleccionados() {
    const modal = document.getElementById('modalReasignarSeleccionados');
    if (modal) modal.style.display = 'none';
}

function confirmarReasignacionSeleccionados() {
    const planId = document.getElementById('planReasignacionSeleccionados')?.value || '';
    const aseguradosIds = [...seleccionAsignacionIds];
    if (aseguradosIds.length === 0) {
        cerrarModalReasignarSeleccionados();
        return;
    }
    if (!planId) {
        mostrarToast('Selecciona el plan de destino.', 'warning');
        return;
    }

    let reasignados = 0;
    let noElegibles = 0;
    aseguradosIds.forEach(aseguradoId => {
        if (asignarPlanAAsegurado(aseguradoId, planId, { renderizar: false, guardar: false, notificar: false })) reasignados++;
        else noElegibles++;
    });
    retirarPlanesDerivadosSinAsegurados();
    seleccionAsignacionIds.clear();
    guardarEstado();
    cerrarModalReasignarSeleccionados();
    renderizarAsignacionPlanes();
    renderizarTablaCalculos();
    const detalleNoElegibles = noElegibles > 0 ? ` ${noElegibles} no se reasignaron por superar la edad máxima del plan.` : '';
    mostrarToast(`${reasignados} asegurado(s) reasignado(s).${detalleNoElegibles}`, noElegibles > 0 ? 'warning' : 'success');
}

function obtenerNombreCortoPlan(plan) {
    return String(plan.nombre || '').match(/^Plan\s+[A-Z]+/i)?.[0] || plan.nombre;
}

function obtenerValorAseguradoVidaPlan(plan) {
    return (plan.asegurados || []).reduce((total, aseguradoId) => {
        const asegurado = estado.asegurados.find(item => item.id === aseguradoId);
        return total + (asegurado ? obtenerValorAseguradoBase(asegurado) : 0);
    }, 0);
}

function esPlanDerivadoDeAsignacion(plan) {
    return Boolean(
        plan.creadoPorAsignacionAutomatica
        || plan.generadoPorParentesco
        || plan.generadoPorEdad
        || plan.generadoPorValorAsegurado
    );
}

function retirarPlanesDerivadosSinAsegurados() {
    estado.planes = estado.planes.filter(plan =>
        !esPlanDerivadoDeAsignacion(plan) || (plan.asegurados || []).length > 0
    );
}

function obtenerValorMonetario(valor) {
    const digitos = String(valor ?? '').replace(/\D/g, '');
    return digitos === '' ? null : Number(digitos);
}

function formatearValorMonetario(valor) {
    if (valor === null || valor === undefined || valor === '') return '';
    return `$ ${Number(valor).toLocaleString('es-CO')}`;
}

function formatearCampoMoneda(campo) {
    const valor = obtenerValorMonetario(campo.value);
    campo.value = formatearValorMonetario(valor);
}

function actualizarAplicacionCredibilidad(restaurarValorGuardado = false) {
    const campoAplica = document.getElementById('aplicaCredibilidad');
    const seccionSiniestralidad = document.getElementById('seccionSiniestralidad');
    if (!campoAplica || !seccionSiniestralidad) return;

    const aplica = restaurarValorGuardado
        ? estado.poliza.aplicaCredibilidad === true
        : campoAplica.value === 'si';

    campoAplica.value = aplica ? 'si' : 'no';
    seccionSiniestralidad.hidden = !aplica;
    document.getElementById('valorSiniestrosTotales')?.toggleAttribute('required', aplica);
    document.getElementById('anosExposicion')?.toggleAttribute('required', aplica);
    estado.poliza.aplicaCredibilidad = aplica;

    if (!aplica) {
        document.getElementById('valorSiniestrosTotales').value = '';
        document.getElementById('anosExposicion').value = '';
        document.getElementById('siniestrosPromedio').value = '';
        document.getElementById('valorSiniestrosTotales').classList.remove('campo-invalido');
        document.getElementById('anosExposicion').classList.remove('campo-invalido');
        estado.poliza.valorSiniestrosTotales = 0;
        estado.poliza.anosExposicion = 0;
        estado.poliza.siniestrosPromedio = 0;
        estado.poliza.siniestrosInformados = false;
        estado.poliza.detalleSiniestrosCobertura = false;
        estado.poliza.gruposSiniestrosPoliza = [];
        estado.poliza.siniestrosPorCobertura = [];
    }

    sincronizarDetalleSiniestrosUI();
    guardarEstado();
    if (!restaurarValorGuardado) recalcularTodo();
}

function sincronizarDetalleSiniestrosUI() {
    const usaDetalle = estado.poliza.aplicaCredibilidad === true && estado.poliza.detalleSiniestrosCobertura === true;
    const selectDetalle = document.getElementById('detalleSiniestrosCobertura');
    const bloque = document.getElementById('bloqueSiniestrosCobertura');
    const campoTotal = document.getElementById('valorSiniestrosTotales');
    const notaCoberturasBasicas = document.getElementById('notaSiniestralidadCoberturasBasicas');
    if (selectDetalle) selectDetalle.value = usaDetalle ? 'si' : 'no';
    if (bloque) bloque.hidden = !usaDetalle;
    if (notaCoberturasBasicas) notaCoberturasBasicas.hidden = usaDetalle;
    if (campoTotal) {
        campoTotal.readOnly = usaDetalle;
        campoTotal.setAttribute('aria-readonly', String(usaDetalle));
    }
    if (usaDetalle) {
        renderizarListaSiniestrosCobertura();
    } else {
        const lista = document.getElementById('listaSiniestrosCobertura');
        if (lista) lista.innerHTML = '';
    }
}

function renderizarListaSiniestrosCobertura() {
    const contenedor = document.getElementById('listaSiniestrosCobertura');
    if (!contenedor) return;

    const lista = estado.poliza.siniestrosPorCobertura || [];
    const gruposPoliza = estado.poliza.gruposSiniestrosPoliza || [];
    const filas = AGRUPACIONES_SINIESTROS.filter(grupo => gruposPoliza.includes(grupo.codigo)).map(grupo => {
        const item = lista.find(elemento => elemento.codigo === grupo.codigo);
        const activa = Boolean(item);
        const vacio = !item || item.valor === null || item.valor === undefined;
        const codigo = escaparHTML(grupo.codigo);
        const nombre = escaparHTML(grupo.nombre);
        return `
            <div class="siniestro-agrupacion-fila${activa ? ' activa' : ''}">
                <div class="siniestro-agrupacion-nombre">
                    <strong>${nombre}</strong>
                    <ul>${grupo.coberturas.map(cobertura => `<li>${escaparHTML(cobertura)}</li>`).join('')}</ul>
                </div>
                <label class="siniestro-agrupacion-check">
                    <input type="checkbox" data-codigo-check="${codigo}" ${activa ? 'checked' : ''} aria-label="Hay información siniestral de ${nombre}">
                    Sí
                </label>
                <div class="siniestro-agrupacion-valor">
                    <input type="text" inputmode="numeric" autocomplete="off" placeholder="$ 0"
                        data-codigo="${codigo}" value="${vacio ? '' : escaparHTML(formatearValorMonetario(item.valor))}"
                        class="${activa && vacio ? 'campo-invalido' : ''}" ${activa ? '' : 'disabled'}
                        aria-label="Siniestros de ${nombre}">
                </div>
            </div>`;
    }).join('');
    contenedor.innerHTML = `
        <div class="siniestro-agrupacion-encabezado">
            <span>Agrupación</span>
            <span style="text-align:center">¿Tiene información siniestral?</span>
            <span>Valor de siniestros</span>
        </div>${filas}`;
}

function alternarAgrupacionSiniestro(codigo, activa) {
    const grupo = AGRUPACIONES_SINIESTROS.find(item => item.codigo === codigo);
    if (!grupo) return;
    if (!Array.isArray(estado.poliza.siniestrosPorCobertura)) estado.poliza.siniestrosPorCobertura = [];

    if (activa) {
        if (!estado.poliza.siniestrosPorCobertura.some(item => item.codigo === codigo)) {
            estado.poliza.siniestrosPorCobertura.push({ codigo, nombre: grupo.nombre, valor: null });
        }
    } else {
        estado.poliza.siniestrosPorCobertura = estado.poliza.siniestrosPorCobertura.filter(item => item.codigo !== codigo);
    }
    renderizarListaSiniestrosCobertura();
    actualizarSiniestralidad();
    if (activa) {
        Array.from(document.querySelectorAll('#listaSiniestrosCobertura input[data-codigo]'))
            .find(campo => campo.dataset.codigo === codigo)?.focus();
    }
}

function actualizarValorSiniestroCobertura(campo) {
    const item = (estado.poliza.siniestrosPorCobertura || []).find(elemento => elemento.codigo === campo.dataset.codigo);
    if (!item) return;

    const valor = obtenerValorMonetario(campo.value);
    item.valor = valor;
    campo.value = formatearValorMonetario(valor);
    campo.classList.toggle('campo-invalido', valor === null);
    actualizarSiniestralidad();
}

function cambiarDetalleSiniestros() {
    const select = document.getElementById('detalleSiniestrosCobertura');
    estado.poliza.detalleSiniestrosCobertura = select?.value === 'si';
    sincronizarDetalleSiniestrosUI();
    actualizarSiniestralidad();
    if (estado.poliza.detalleSiniestrosCobertura && !(estado.poliza.gruposSiniestrosPoliza || []).length) {
        abrirModalGruposSiniestros();
    }
}

function abrirModalGruposSiniestros() {
    const modal = document.getElementById('modalGruposSiniestros');
    const contenedor = document.getElementById('opcionesGruposSiniestros');
    if (!modal || !contenedor) return;

    const seleccionados = estado.poliza.gruposSiniestrosPoliza || [];
    contenedor.innerHTML = AGRUPACIONES_SINIESTROS.map(grupo => `
        <label class="grupo-siniestro-opcion">
            <input type="checkbox" value="${escaparHTML(grupo.codigo)}" ${seleccionados.includes(grupo.codigo) ? 'checked' : ''}>
            <span>
                <strong>${escaparHTML(grupo.nombre)}</strong>
                <small>${grupo.coberturas.map(escaparHTML).join(' · ')}</small>
            </span>
        </label>`).join('');
    modal.style.display = 'flex';
}

function cerrarModalGruposSiniestros() {
    const modal = document.getElementById('modalGruposSiniestros');
    if (modal) modal.style.display = 'none';
    if (estado.poliza.detalleSiniestrosCobertura && !(estado.poliza.gruposSiniestrosPoliza || []).length) {
        estado.poliza.detalleSiniestrosCobertura = false;
        sincronizarDetalleSiniestrosUI();
        actualizarSiniestralidad();
    }
}

function confirmarGruposSiniestros() {
    const codigos = Array.from(document.querySelectorAll('#opcionesGruposSiniestros input:checked')).map(campo => campo.value);
    if (!codigos.length) {
        mostrarToast('Selecciona al menos una agrupación que tuviera la póliza anterior.', 'warning');
        return;
    }

    const previos = estado.poliza.siniestrosPorCobertura || [];
    estado.poliza.gruposSiniestrosPoliza = AGRUPACIONES_SINIESTROS.map(grupo => grupo.codigo).filter(codigo => codigos.includes(codigo));
    estado.poliza.siniestrosPorCobertura = AGRUPACIONES_SINIESTROS
        .filter(grupo => codigos.includes(grupo.codigo))
        .map(grupo => previos.find(item => item.codigo === grupo.codigo) || { codigo: grupo.codigo, nombre: grupo.nombre, valor: null });

    document.getElementById('modalGruposSiniestros').style.display = 'none';
    renderizarListaSiniestrosCobertura();
    actualizarSiniestralidad();
    guardarEstado();
}

function actualizarSiniestralidad(restaurarValoresGuardados = false) {
    const campoTotal = document.getElementById('valorSiniestrosTotales');
    const campoAnos = document.getElementById('anosExposicion');
    const campoPromedio = document.getElementById('siniestrosPromedio');
    if (!campoTotal || !campoAnos || !campoPromedio) return;

    if (estado.poliza.aplicaCredibilidad !== true) {
        campoTotal.value = '';
        campoAnos.value = '';
        campoPromedio.value = '';
        return;
    }

    let total = 0;
    let informado = false;
    if (estado.poliza.detalleSiniestrosCobertura === true) {
        const lista = estado.poliza.siniestrosPorCobertura || [];
        total = lista.reduce((suma, item) => suma + (Number(item.valor) || 0), 0);
        informado = lista.length > 0 && lista.every(item => item.valor !== null && item.valor !== undefined);
    } else {
        const valorCampo = obtenerValorMonetario(campoTotal.value);
        if (valorCampo !== null) {
            total = valorCampo;
            informado = true;
        } else if (restaurarValoresGuardados && estado.poliza.siniestrosInformados === true) {
            total = Number(estado.poliza.valorSiniestrosTotales) || 0;
            informado = true;
        }
    }
    const anos = Math.min(4, Math.max(0, Math.round(Number(campoAnos.value)
        || (restaurarValoresGuardados ? Number(estado.poliza.anosExposicion) || 0 : 0))));
    const promedio = anos > 0 ? total / anos : 0;

    campoTotal.value = informado ? formatearValorMonetario(total) : '';
    campoAnos.value = anos || '';
    campoPromedio.value = informado ? formatearValorMonetario(promedio) : '';
    campoTotal.classList.toggle('campo-invalido', !informado);
    campoAnos.classList.toggle('campo-invalido', anos <= 0);
    estado.poliza.valorSiniestrosTotales = total;
    estado.poliza.siniestrosInformados = informado;
    estado.poliza.anosExposicion = anos;
    estado.poliza.siniestrosPromedio = promedio;
    if (restaurarValoresGuardados) {
        guardarEstado();
        recalcularTodo();
    } else {
        programarRecalculoSiniestralidad();
    }
}

let temporizadorRecalculoSiniestralidad = null;

// El recálculo completo es costoso con muchos asegurados; se agrupa mientras
// el usuario sigue escribiendo para no ejecutarlo en cada tecla.
function programarRecalculoSiniestralidad() {
    clearTimeout(temporizadorRecalculoSiniestralidad);
    temporizadorRecalculoSiniestralidad = setTimeout(() => {
        temporizadorRecalculoSiniestralidad = null;
        ejecutarConCarga('Recalculando la cotización con la siniestralidad...', () => {
            guardarEstado();
            recalcularTodo();
        });
    }, 400);
}

function revisarRangosEnFormulario(campoActivo = null) {
    const campos = Array.from(document.querySelectorAll('#tbody-rangos-planes input[data-plan-id]'));
    campos.forEach(campo => campo.classList.remove('rango-plan-error'));

    const rangos = estado.planes.map(plan => {
        const desdeCampo = campos.find(campo => campo.dataset.planId === plan.id && campo.dataset.limite === 'desde');
        const hastaCampo = campos.find(campo => campo.dataset.planId === plan.id && campo.dataset.limite === 'hasta');
        return {
            plan,
            desde: obtenerValorMonetario(desdeCampo?.value),
            hasta: obtenerValorMonetario(hastaCampo?.value),
            desdeCampo,
            hastaCampo
        };
    }).filter(rango => rango.desde !== null && rango.hasta !== null).sort((a, b) => a.desde - b.desde);

    let mensaje = '';
    for (let indice = 0; indice < rangos.length; indice++) {
        const rango = rangos[indice];
        if (rango.desde > rango.hasta) {
            rango.desdeCampo?.classList.add('rango-plan-error');
            rango.hastaCampo?.classList.add('rango-plan-error');
            mensaje = `${rango.plan.nombre}: el valor desde no puede ser mayor que el valor hasta.`;
            break;
        }
        const anterior = rangos[indice - 1];
        if (anterior && rango.desde <= anterior.hasta) {
            anterior.hastaCampo?.classList.add('rango-plan-error');
            rango.desdeCampo?.classList.add('rango-plan-error');
            mensaje = `${rango.plan.nombre}: el valor desde debe ser mayor que el valor hasta de ${anterior.plan.nombre}.`;
            break;
        }
    }
    return { valido: !mensaje, mensaje, campoError: campoActivo?.classList.contains('rango-plan-error') ? campoActivo : rangos.find(rango => rango.desdeCampo?.classList.contains('rango-plan-error'))?.desdeCampo };
}

function validarRangosPlanes() {
    const rangos = estado.planes
        // Solo los planes base definen rangos. Los planes espejo creados por
        // asignaciones previas conservan el rango de origen y no pueden
        // participar en esta validación, porque generarían falsos cruces.
        .filter(plan => !plan.creadoPorAsignacionAutomatica
            && !plan.generadoPorParentesco
            && !plan.generadoPorEdad
            && !plan.generadoPorValorAsegurado)
        .filter(plan => plan.valorDesde !== null && plan.valorDesde !== undefined && plan.valorHasta !== null && plan.valorHasta !== undefined)
        .map(plan => ({ nombre: plan.nombre, desde: plan.valorDesde, hasta: plan.valorHasta }))
        .sort((a, b) => a.desde - b.desde);

    for (let indice = 0; indice < rangos.length; indice++) {
        const rango = rangos[indice];
        if (rango.desde > rango.hasta) {
            return { valido: false, mensaje: `${rango.nombre}: el valor desde no puede ser mayor que el valor hasta.` };
        }
        const anterior = rangos[indice - 1];
        if (anterior && rango.desde <= anterior.hasta) {
            return { valido: false, mensaje: `${rango.nombre}: el valor desde debe ser mayor que $ ${anterior.hasta.toLocaleString('es-CO')} para no cruzarse con ${anterior.nombre}.` };
        }
    }
    return { valido: true };
}

function validarPlanesBaseParaAsignacionAutomatica() {
    const planesBase = estado.planes.filter(plan => !plan.creadoPorAsignacionAutomatica
        && !plan.generadoPorParentesco
        && !plan.generadoPorEdad
        && !plan.generadoPorValorAsegurado);
    const planSinRango = planesBase.find(plan =>
        plan.valorDesde === null || plan.valorDesde === undefined
        || plan.valorHasta === null || plan.valorHasta === undefined
    );
    if (planSinRango) {
        mostrarAlertaRango(
            `Diligencia los valores “desde” y “hasta” del ${planSinRango.nombre} antes de usar la asignación automática.`,
            null,
            'Rangos requeridos para la asignación automática'
        );
        return false;
    }
    return true;
}

function validarAseguradosAsignadosParaCalculos() {
    const planesMezclados = obtenerPlanesConMezclaPrincipalFamiliares();
    if (planesMezclados.length > 0) {
        mostrarAlertaRango(
            `En pólizas Voluntarias o Mixtas los Afiliados principales no pueden compartir plan con otros parentescos. Revisa: ${planesMezclados.map(obtenerNombreCortoPlan).join(', ')}. Reasigna los asegurados o vuelve a ejecutar la asignación automática.`,
            null,
            'Plan con parentescos mezclados'
        );
        return false;
    }
    const sinPlan = estado.asegurados.filter(asegurado => !asegurado.planId);
    if (sinPlan.length === 0) return true;

    const nombres = sinPlan.slice(0, 5)
        .map(asegurado => `Asegurado con documento ${asegurado.numeroDocumento}`)
        .join(', ');
    const adicionales = sinPlan.length > 5 ? ` y ${sinPlan.length - 5} más` : '';
    mostrarAlertaRango(
        `No es posible ver los cálculos mientras existan asegurados sin plan asignado: ${nombres}${adicionales}. Asigna los planes faltantes o ajusta los rangos y vuelve a ejecutar la asignación automática.`,
        null,
        'Asegurados sin plan asignado'
    );
    return false;
}

function mostrarAlertaRango(mensaje, campo, titulo = 'Revisa el rango de valor asegurado') {
    const modal = document.getElementById('modalAlertaRango');
    const texto = document.getElementById('mensajeAlertaRango');
    const encabezado = document.getElementById('tituloAlertaRango');
    if (!modal || !texto || !encabezado) return;
    campoRangoConError = campo || null;
    encabezado.textContent = titulo;
    texto.textContent = mensaje;
    modal.style.display = 'flex';
    document.getElementById('btnAceptarAlertaRango')?.focus();
}

function cerrarAlertaRango() {
    const modal = document.getElementById('modalAlertaRango');
    if (modal) modal.style.display = 'none';
    campoRangoConError?.focus();
    campoRangoConError = null;
}

function actualizarEstadoBotonReiniciarAsignacion() {
    const boton = document.getElementById('btnReiniciarAsignacion');
    const hayAsignaciones = estado.planes.some(plan =>
        esPlanDerivadoDeAsignacion(plan) || (plan.asegurados || []).length > 0
    ) || estado.asegurados.some(asegurado => asegurado.planId);
    if (boton) boton.disabled = !hayAsignaciones;
}

function reiniciarAsignacionAutomatica(mostrarConfirmacion = true) {
    const planesDerivados = estado.planes.filter(esPlanDerivadoDeAsignacion);
    const hayAsignaciones = planesDerivados.length > 0
        || estado.planes.some(plan => (plan.asegurados || []).length > 0)
        || estado.asegurados.some(asegurado => asegurado.planId);
    if (!hayAsignaciones) {
        mostrarToast('No hay planes asignados para reiniciar.', 'info');
        return;
    }

    estado.asegurados.forEach(asegurado => {
        asegurado.planId = null;
        asegurado.subgrupoId = null;
    });
    estado.planes = estado.planes
        .filter(plan => !esPlanDerivadoDeAsignacion(plan))
        .map(plan => ({
            ...plan,
            asegurados: [],
            ...(mostrarConfirmacion ? { valorDesde: null, valorHasta: null } : {})
        }));
    const subgruposConPlan = new Set(estado.planes.map(plan => plan.subgrupoId));
    estado.subgrupos = estado.subgrupos
        .filter(subgrupo => subgruposConPlan.has(subgrupo.id))
        .map(subgrupo => ({ ...subgrupo, asegurados: [] }));
    if (!estado.subgrupos.some(subgrupo => subgrupo.id === subgrupoActivoEnPlanes)) subgrupoActivoEnPlanes = null;

    guardarEstado();
    renderizarAsignacionPlanes();
    renderizarPlanesSubgrupoTabs();
    renderizarTablaCalculos();
    if (mostrarConfirmacion) {
        mostrarToast('Asignación reiniciada. Puedes configurar los planes nuevamente.', 'success');
    }
}

function actualizarRangoPlan(planId, limite, valor, campo) {
    const plan = estado.planes.find(item => item.id === planId);
    if (!plan) return;
    const propiedad = limite === 'desde' ? 'valorDesde' : 'valorHasta';
    const valorAnterior = plan[propiedad];
    plan[propiedad] = obtenerValorMonetario(valor);
    const validacion = validarRangosPlanes();
    if (!validacion.valido) {
        plan[propiedad] = valorAnterior;
        const revision = revisarRangosEnFormulario(campo);
        mostrarAlertaRango(validacion.mensaje, revision.campoError || campo);
        return;
    }
    revisarRangosEnFormulario();
    guardarEstado();
}

function asignarPlanAAsegurado(aseguradoId, planId, opciones = {}) {
    const { renderizar = true, guardar = true, notificar = true } = opciones;
    const asegurado = estado.asegurados.find(item => item.id === aseguradoId);
    if (!asegurado) return false;
    let plan = estado.planes.find(item => item.id === planId);
    if (plan && debeSepararPrincipalesDeFamiliares() && esAfiliadoPrincipal(asegurado) && esPlanSoloFamiliares(plan)) {
        // Un plan de familiares no admite Afiliados principales: se usa el plan
        // de origen del que fue derivado.
        const planSolicitado = plan;
        let planOrigen = plan;
        while (planOrigen && esPlanSoloFamiliares(planOrigen)) {
            planOrigen = estado.planes.find(item => item.id === planOrigen.planBaseId);
        }
        if (!planOrigen) {
            if (notificar) {
                mostrarAlertaRango(
                    `${obtenerNombreCortoPlan(planSolicitado)} es un plan exclusivo para otros parentescos. En pólizas Voluntarias o Mixtas los Afiliados principales no pueden compartir plan con otros parentescos.`,
                    null,
                    'Plan no permitido para Afiliado principal'
                );
            }
            return false;
        }
        if (notificar) {
            mostrarToast(`${obtenerNombreCortoPlan(planSolicitado)} es solo para otros parentescos; el Afiliado principal se asignó a ${obtenerNombreCortoPlan(planOrigen)}.`, 'info');
        }
        plan = planOrigen;
    }
    if (plan) {
        const planOriginal = plan;
        const planConParentesco = crearPlanFiltradoPorParentesco(plan, asegurado.tipoAsegurado);
        plan = planConParentesco;
        const coberturasPlan = obtenerCoberturasPlan(plan);
        const coberturasElegibles = coberturasPlan.filter(cobertura => {
            const edadMaxima = obtenerEdadMaximaCobertura(cobertura);
            return edadMaxima === null || Number(asegurado.edad) <= edadMaxima;
        });
        if (coberturasElegibles.length === 0) {
            if (notificar) {
                mostrarAlertaRango(
                    `El asegurado ${asegurado.numeroDocumento || ''} tiene ${asegurado.edad} años y no tiene coberturas habilitadas en ${plan.nombre}. No se realizó la asignación.`,
                    null,
                    'Restricción de edad para el plan'
                );
            }
            retirarPlanesDerivadosSinAsegurados();
            if (renderizar) renderizarAsignacionPlanes();
            return false;
        }
        if (coberturasElegibles.length !== coberturasPlan.length) {
            plan = crearPlanElegiblePorEdad(plan, coberturasElegibles);
            if (notificar) {
                const coberturasRetiradas = coberturasPlan
                    .filter(cobertura => !coberturasElegibles.some(elegible => elegible.codigo === cobertura.codigo))
                    .map(cobertura => cobertura.nombre || cobertura.codigo);
                mostrarToast(`${plan.nombre} fue creado sin ${coberturasRetiradas.join(', ')} por restricción de edad.`, 'info');
            }
        }
        if (notificar && planConParentesco !== planOriginal) {
            mostrarToast(`${plan.nombre} fue creado con las coberturas habilitadas para ${asegurado.tipoAsegurado}.`, 'info');
        }
    }
    estado.planes.forEach(item => { item.asegurados = (item.asegurados || []).filter(id => id !== aseguradoId); });
    asegurado.planId = plan?.id || null;
    if (plan) {
        plan.asegurados = [...new Set([...(plan.asegurados || []), aseguradoId])];
        asegurado.subgrupoId = plan.subgrupoId;
        sincronizarCoberturasAseguradoConPlan(asegurado, plan);
    }
    retirarPlanesDerivadosSinAsegurados();
    if (guardar) guardarEstado();
    if (renderizar) {
        renderizarAsignacionPlanes();
        renderizarTablaCalculos();
    }
    return true;
}

function obtenerCoberturasPlan(plan) {
    const subgrupo = estado.subgrupos.find(item => item.id === plan.subgrupoId);
    return ordenarCoberturasPorNombre((subgrupo?.coberturas || []).map(codigo =>
        coberturasDisponibles.find(cobertura => cobertura.codigo === codigo)
        || estado.coberturasCatalogo.find(cobertura => cobertura.codigo === codigo)
    ).filter(Boolean), true);
}

function obtenerCoberturasPermitidasPorParentesco(coberturas, tipoAsegurado) {
    const habilitadas = CONFIG.COBERTURAS_HABILITADAS_POR_PARENTESCO[tipoAsegurado];
    if (habilitadas) {
        return coberturas.filter(cobertura => habilitadas.includes(cobertura.codigo));
    }

    const excluidas = CONFIG.COBERTURAS_EXCLUIDAS_POR_PARENTESCO[tipoAsegurado] || [];
    return coberturas.filter(cobertura => !excluidas.includes(cobertura.codigo));
}

function crearPlanFiltradoPorParentesco(planBase, tipoAsegurado) {
    const coberturasBase = obtenerCoberturasPlan(planBase);
    const coberturasPermitidas = obtenerCoberturasPermitidasPorParentesco(coberturasBase, tipoAsegurado);
    const codigosPermitidosSet = new Set(coberturasPermitidas.map(cobertura => cobertura.codigo));
    const coberturasExcluidas = coberturasBase
        .filter(cobertura => !codigosPermitidosSet.has(cobertura.codigo))
        .map(cobertura => ({ codigo: cobertura.codigo, nombre: cobertura.nombre || cobertura.codigo }));
    const codigosBase = coberturasBase.map(cobertura => cobertura.codigo).sort().join(',');
    const codigosPermitidos = coberturasPermitidas.map(cobertura => cobertura.codigo).sort().join(',');

    // En Voluntaria/Mixta los parentescos distintos de Afiliado principal siempre
    // van a un plan propio, aunque conserven las mismas coberturas del plan base.
    const separarFamiliares = debeSepararPrincipalesDeFamiliares() && tipoAsegurado !== 'Afiliado principal';
    if (codigosPermitidos === codigosBase && (!separarFamiliares || esPlanSoloFamiliares(planBase))) return planBase;

    // El parentesco únicamente define qué coberturas puede recibir la persona;
    // no define un plan. Reutilizamos el plan derivado si ya existe otro con
    // las mismas coberturas elegibles y los mismos valores de cobertura.
    const firmaValores = coberturasPermitidas
        .map(cobertura => `${cobertura.codigo}:${Number(planBase.valoresCobertura?.[cobertura.codigo]) || 0}`)
        .sort()
        .join('|');
    const planExistente = estado.planes.find(plan =>
        plan.generadoPorParentesco
        && esPlanSoloFamiliares(plan) === separarFamiliares
        && obtenerCoberturasPlan(plan).map(cobertura => cobertura.codigo).sort().join(',') === codigosPermitidos
        && obtenerCoberturasPlan(plan)
            .map(cobertura => `${cobertura.codigo}:${Number(plan.valoresCobertura?.[cobertura.codigo]) || 0}`)
            .sort()
            .join('|') === firmaValores
    );
    if (planExistente) {
        const parentescos = new Set(planExistente.parentescosRestriccion || [planExistente.parentescoRestriccion].filter(Boolean));
        parentescos.add(tipoAsegurado);
        planExistente.parentescosRestriccion = [...parentescos];
        agregarDetalleRestriccionPlan(planExistente, {
            tipo: 'parentesco',
            parentesco: tipoAsegurado,
            coberturasExcluidas
        });
        return planExistente;
    }

    const subgrupoId = generarIdSubgrupo(coberturasPermitidas.map(cobertura => cobertura.codigo));
    if (!estado.subgrupos.some(subgrupo => subgrupo.id === subgrupoId)) {
        estado.subgrupos.push({
            id: subgrupoId,
            nombre: `Grupo ${estado.subgrupos.length + 1}`,
            coberturas: coberturasPermitidas.map(cobertura => cobertura.codigo).sort(),
            asegurados: []
        });
    }

    const plan = {
        id: generarUUID(),
        subgrupoId,
        nombre: `${siguienteNombrePlan()} — Grupo familiar`,
        planBaseId: planBase.id,
        generadoPorParentesco: true,
        soloFamiliares: separarFamiliares,
        generadoPorEdad: Boolean(planBase.generadoPorEdad),
        parentescoRestriccion: tipoAsegurado,
        parentescosRestriccion: [tipoAsegurado],
        valorDesde: planBase.valorDesde,
        valorHasta: planBase.valorHasta,
        valoresCobertura: Object.fromEntries(coberturasPermitidas.map(cobertura => [
            cobertura.codigo,
            planBase.valoresCobertura?.[cobertura.codigo] || 0
        ])),
        deduciblesCobertura: { ...planBase.deduciblesCobertura },
        factoresEnfermedadesGraves: { ...planBase.factoresEnfermedadesGraves },
        cancerInSituPorCobertura: { ...planBase.cancerInSituPorCobertura },
        detalleRestricciones: (planBase.detalleRestricciones || []).map(detalle => ({
            ...detalle,
            coberturasExcluidas: detalle.coberturasExcluidas.map(cobertura => ({ ...cobertura }))
        })),
        asegurados: [],
        primaTotal: 0
    };
    agregarDetalleRestriccionPlan(plan, {
        tipo: 'parentesco',
        parentesco: tipoAsegurado,
        coberturasExcluidas
    });
    estado.planes.push(plan);
    return plan;
}

function sincronizarCoberturasAseguradoConPlan(asegurado, plan) {
    const coberturasPlan = obtenerCoberturasPlan(plan);
    const codigosPlan = new Set(coberturasPlan.map(cobertura => cobertura.codigo));
    asegurado.coberturas = (asegurado.coberturas || []).filter(cobertura => codigosPlan.has(cobertura.codigo));
    coberturasPlan.forEach(cobertura => {
        if (!asegurado.coberturas.some(item => item.codigo === cobertura.codigo)) {
            asegurado.coberturas.push({
                codigo: cobertura.codigo,
                codigoAmparo: cobertura.codigoAmparo,
                nombre: cobertura.nombre,
                activa: true,
                valorAsegurado: 0,
                tasa: TASA_BASE_SISTEMA,
                prima: 0
            });
        }
    });
}

function obtenerTiposFamiliaresPlan(plan) {
    if (!plan?.generadoPorParentesco) {
        const tipos = new Set();
        (plan?.asegurados || []).forEach(aseguradoId => {
            const asegurado = estado.asegurados.find(item => item.id === aseguradoId);
            if (asegurado?.tipoAsegurado) {
                tipos.add(asegurado.tipoAsegurado === 'Afiliado principal' || asegurado.tipoAsegurado === 'Empleado'
                    ? 'Asegurado principal'
                    : asegurado.tipoAsegurado);
            }
        });
        if (tipos.size === 0 && (plan?.asegurados || []).length > 0) return 'Asegurado principal';
        return tipos.size > 0 ? [...tipos].join(', ') : '—';
    }
    const tipos = new Set();
    (plan.asegurados || []).forEach(aseguradoId => {
        const asegurado = estado.asegurados.find(item => item.id === aseguradoId);
        if (asegurado?.tipoAsegurado && asegurado.tipoAsegurado !== 'Afiliado principal') {
            tipos.add(asegurado.tipoAsegurado);
        }
    });
    if (tipos.size === 0) {
        (plan.parentescosRestriccion || [plan.parentescoRestriccion])
            .filter(Boolean)
            .forEach(tipo => tipos.add(tipo));
    }
    return tipos.size > 0 ? [...tipos].join(', ') : '—';
}

function formatearCoberturasPlan(plan) {
    const coberturas = obtenerCoberturasPlan(plan);
    return coberturas.length > 0
        ? coberturas.map(cobertura => cobertura.nombre || cobertura.codigo).join(', ')
        : 'Sin coberturas';
}

function obtenerEdadMaximaCobertura(cobertura) {
    const codigoAmparo = String(cobertura.codigoAmparo ?? '').replace(/\.0$/, '');
    const edadMaxima = estado.edadesMaximasPorCobertura?.[codigoAmparo];
    return Number.isFinite(edadMaxima) ? edadMaxima : null;
}

function obtenerEdadMaximaPlan(plan) {
    const edadesMaximas = obtenerCoberturasPlan(plan)
        .map(obtenerEdadMaximaCobertura)
        .filter(edad => edad !== null);
    return edadesMaximas.length > 0 ? Math.min(...edadesMaximas) : null;
}

function formatearEdadMaximaPlan(plan) {
    const edadMaxima = obtenerEdadMaximaPlan(plan);
    return edadMaxima === null ? 'Sin información' : `${edadMaxima} años`;
}

function crearPlanElegiblePorEdad(planBase, coberturasElegibles) {
    const codigos = coberturasElegibles.map(cobertura => cobertura.codigo).sort();
    const firmaCoberturas = codigos.join(',');
    const codigosElegibles = new Set(codigos);
    const coberturasExcluidas = obtenerCoberturasPlan(planBase)
        .filter(cobertura => !codigosElegibles.has(cobertura.codigo))
        .map(cobertura => ({
            codigo: cobertura.codigo,
            nombre: cobertura.nombre || cobertura.codigo,
            edadMaxima: obtenerEdadMaximaCobertura(cobertura)
        }));
    const planExistente = estado.planes.find(plan =>
        plan.generadoPorEdad
        && plan.planBaseId === planBase.id
        && obtenerCoberturasPlan(plan).map(cobertura => cobertura.codigo).sort().join(',') === firmaCoberturas
    );
    if (planExistente) {
        agregarDetalleRestriccionPlan(planExistente, { tipo: 'edad', coberturasExcluidas });
        return planExistente;
    }

    const subgrupoId = generarIdSubgrupo(codigos);
    if (!estado.subgrupos.some(subgrupo => subgrupo.id === subgrupoId)) {
        estado.subgrupos.push({ id: subgrupoId, nombre: `Grupo ${estado.subgrupos.length + 1}`, coberturas: codigos, asegurados: [] });
    }

    const plan = {
        id: generarUUID(),
        subgrupoId,
        nombre: `${siguienteNombrePlan()} — coberturas por edad`,
        planBaseId: planBase.id,
        generadoPorEdad: true,
        soloFamiliares: esPlanSoloFamiliares(planBase),
        valorDesde: planBase.valorDesde,
        valorHasta: planBase.valorHasta,
        valoresCobertura: Object.fromEntries(codigos.map(codigo => [codigo, planBase.valoresCobertura?.[codigo] || 0])),
        deduciblesCobertura: { ...planBase.deduciblesCobertura },
        factoresEnfermedadesGraves: { ...planBase.factoresEnfermedadesGraves },
        cancerInSituPorCobertura: { ...planBase.cancerInSituPorCobertura },
        detalleRestricciones: (planBase.detalleRestricciones || []).map(detalle => ({
            ...detalle,
            coberturasExcluidas: detalle.coberturasExcluidas.map(cobertura => ({ ...cobertura }))
        })),
        asegurados: [],
        primaTotal: 0
    };
    agregarDetalleRestriccionPlan(plan, { tipo: 'edad', coberturasExcluidas });
    estado.planes.push(plan);
    return plan;
}

function asignarAseguradoAPlanElegible(asegurado, plan) {
    estado.planes.forEach(item => { item.asegurados = (item.asegurados || []).filter(id => id !== asegurado.id); });
    asegurado.planId = plan.id;
    asegurado.subgrupoId = plan.subgrupoId;
    plan.asegurados.push(asegurado.id);
    sincronizarCoberturasAseguradoConPlan(asegurado, plan);
}

function asignarPlanesPorRango() {
    if (!validarPlanesBaseParaAsignacionAutomatica()) return;
    const validacion = validarRangosPlanes();
    if (!validacion.valido) {
        mostrarToast(validacion.mensaje, 'warning');
        return;
    }

    ejecutarConCarga('Asignando asegurados a los planes...', asignarPlanesPorRangoValidado);
}

function asignarPlanesPorRangoValidado() {
    // La asignación automática siempre se calcula desde los planes base. Si
    // existe una ejecución anterior, se limpia en silencio para no conservar
    // planes espejo ni asignaciones desactualizadas entre ejecuciones.
    if (estado.planes.some(plan => plan.creadoPorAsignacionAutomatica)) {
        reiniciarAsignacionAutomatica(false);
    }

    const idsPlanesAntesDeAsignar = new Set(estado.planes.map(plan => plan.id));
    let asignados = 0;
    let planesPorEdadCreados = 0;
    let sinCoberturasElegibles = 0;
    const ajustesPorEdad = [];
    const planesElegibles = new Map();
    estado.asegurados.forEach(asegurado => {
        const valor = obtenerValorAseguradoBase(asegurado);
        const plan = estado.planes.find(item => !item.generadoPorEdad && !item.generadoPorParentesco && !item.generadoPorValorAsegurado && !item.creadoPorAsignacionAutomatica
            &&
            (item.valorDesde === null || item.valorDesde === undefined || valor >= item.valorDesde)
            && (item.valorHasta === null || item.valorHasta === undefined || valor <= item.valorHasta)
        );
        if (plan) {
            const coberturasPlan = obtenerCoberturasPlan(plan);
            const coberturasElegibles = coberturasPlan.filter(cobertura => {
                const edadMaxima = obtenerEdadMaximaCobertura(cobertura);
                return edadMaxima === null || Number(asegurado.edad) <= edadMaxima;
            });
            if (coberturasElegibles.length === 0) {
                sinCoberturasElegibles++;
                ajustesPorEdad.push(`Asegurado con documento ${asegurado.numeroDocumento}: no tiene coberturas habilitadas.`);
                return;
            }

            let planAsignado = plan;
            if (coberturasElegibles.length !== coberturasPlan.length) {
                const coberturasRetiradas = coberturasPlan
                    .filter(cobertura => !coberturasElegibles.some(elegible => elegible.codigo === cobertura.codigo))
                    .map(cobertura => cobertura.nombre || cobertura.codigo);
                ajustesPorEdad.push(`Asegurado con documento ${asegurado.numeroDocumento}: se retiraron ${coberturasRetiradas.join(', ')}.`);
                const llave = `${plan.id}:${coberturasElegibles.map(cobertura => cobertura.codigo).sort().join(',')}`;
                planAsignado = planesElegibles.get(llave);
                if (!planAsignado) {
                    planAsignado = crearPlanElegiblePorEdad(plan, coberturasElegibles);
                    planesElegibles.set(llave, planAsignado);
                    planesPorEdadCreados++;
                }
            }
            planAsignado = crearPlanFiltradoPorParentesco(planAsignado, asegurado.tipoAsegurado);
            asignarAseguradoAPlanElegible(asegurado, planAsignado);
            asignados++;
        }
    });
    estado.planes.forEach(plan => {
        if (!idsPlanesAntesDeAsignar.has(plan.id)) plan.creadoPorAsignacionAutomatica = true;
    });
    // Los planes creados como paso intermedio por edad o parentesco se reemplazan
    // por su plan espejo de valor asegurado. No deben mostrarse si quedan vacíos.
    estado.planes = estado.planes.filter(plan =>
        !plan.creadoPorAsignacionAutomatica || (plan.asegurados || []).length > 0
    );
    estado.planes.forEach(recalcularPrimaPlan);
    guardarEstado();
    renderizarAsignacionPlanes();
    renderizarPlanesSubgrupoTabs();
    renderizarTablaCalculos();
    const detalleEdad = planesPorEdadCreados > 0 ? ` Se crearon ${planesPorEdadCreados} plan(es) con coberturas elegibles por edad.` : '';
    const detalleSinCobertura = sinCoberturasElegibles > 0 ? ` ${sinCoberturasElegibles} asegurado(s) no tienen coberturas habilitadas para su edad.` : '';
    mostrarToast(`${asignados} asegurado(s) asignado(s) por rango de valor asegurado.${detalleEdad}${detalleSinCobertura}`, sinCoberturasElegibles > 0 ? 'warning' : 'success');
    if (ajustesPorEdad.length > 0) {
        const detalle = ajustesPorEdad.slice(0, 5).join(' ');
        const adicionales = ajustesPorEdad.length > 5 ? ` Además, hay ${ajustesPorEdad.length - 5} caso(s) adicional(es).` : '';
        mostrarAlertaRango(
            `Se aplicaron restricciones de edad a ${ajustesPorEdad.length} asegurado(s). ${detalle}${adicionales}`,
            null,
            'Coberturas ajustadas por edad'
        );
    }
}

function irAlPaso(numero) {
    if (numero < 1 || numero > 5) return;
    if (numero > pasoActual && pasoActual === 1 && !validarComisionRetorno(true)) return;
    if (numero > pasoActual && pasoActual === 5 && !validarDatosContinuidad(true)) return;
    if (numero === 2 && pasoActual === 1 && !validarSiniestralidadRequerida()) return;
    if (numero === 3 && !validarValoresMinimosParaCotizar()) return;
    if (numero === 5 && !validarAseguradosAsignadosParaCalculos()) return;

    pasoActual = numero;
    pasosNavegacion();
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;

    // Renderizado específico por paso
    const renderizarPaso = () => {
        if (numero === 2) {
            renderizarTablaAsegurados();
            // Para póliza nueva: ocultar tabla hasta que se carguen asegurados
            if (flujo.tipo === 'nuevo' && estado.asegurados.length === 0) {
                ocultarSeccionAsegurados();
            } else {
                mostrarSeccionAsegurados();
            }
        } else if (numero === 4) {
            renderizarAsignacionPlanes();
        } else if (numero === 5) {
            renderizarTablaCalculos();
        } else if (numero === 6) {
            renderizarPlanesSubgrupoTabs();
        } else if (numero === 7) {
            renderizarDashboard();
        }

        guardarEstado();
    };

    if (numero >= 4) {
        ejecutarConCarga('Calculando, por favor espera...', renderizarPaso);
    } else {
        renderizarPaso();
    }
}

function recalcularTodo() {
    // Los valores de los planes se aplican primero a todos los asegurados para
    // que la credibilidad se calcule una sola vez con datos consistentes.
    const aseguradosPorId = new Map(estado.asegurados.map(item => [item.id, item]));
    estado.planes.forEach(plan => {
        const subgrupo = estado.subgrupos.find(sg => sg.id === plan.subgrupoId);
        if (subgrupo) sincronizarCoberturasPlan(plan, subgrupo, aseguradosPorId);
    });

    conCacheCredibilidad(() => {
        // Recalcular primas de todos los planes activos
        estado.planes.forEach(plan => {
            if (estado.subgrupos.some(sg => sg.id === plan.subgrupoId)) calcularPrimaPlanSincronizado(plan, aseguradosPorId);
        });

        // Re-renderizar vistas activas
        renderizarTablaCoberturas();
        renderizarTablaAsegurados();
        renderizarTablaCalculos();
        if (subgrupoActivoEnPlanes) renderizarPlanesWorkspace(subgrupoActivoEnPlanes);
        renderizarDashboard();
    });
    guardarEstado();
}

/* ============================================================
   FUNCIONES AUXILIARES
   ============================================================ */

function generarUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

function formatearDinero(valor) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0
    }).format(valor);
}

function parsearValorAsegurado(valor) {
    if (typeof valor === 'number') return valor;
    return Number(String(valor ?? '').replace(/[^0-9]/g, ''));
}

function obtenerValorAseguradoBase(asegurado) {
    const coberturaVida = asegurado.coberturas?.find(cobertura =>
        cobertura.codigo === 'WET' || cobertura.codigo === 'VID' || cobertura.codigo === 'VIDA'
    );
    return coberturaVida?.valorAsegurado || 0;
}

const UMBRAL_ASEGURADOS_CARGA = 200;
let cargasActivas = 0;

function mostrarCargando(mensaje = 'Calculando, por favor espera...') {
    cargasActivas++;
    const overlay = document.getElementById('cargandoOverlay');
    const texto = document.getElementById('cargandoMensaje');
    if (texto) texto.textContent = mensaje;
    if (overlay) overlay.hidden = false;
}

function ocultarCargando() {
    cargasActivas = Math.max(0, cargasActivas - 1);
    if (cargasActivas === 0) {
        const overlay = document.getElementById('cargandoOverlay');
        if (overlay) overlay.hidden = true;
    }
}

// Con pocos asegurados el cálculo es inmediato y se ejecuta sin indicador. Con
// muchos, se muestra el indicador y se cede el control al navegador para que
// lo pinte antes de iniciar el cálculo.
function ejecutarConCarga(mensaje, funcion, { forzar = false } = {}) {
    if (!forzar && estado.asegurados.length < UMBRAL_ASEGURADOS_CARGA) return funcion();

    mostrarCargando(mensaje);
    return new Promise((resolver, rechazar) => {
        requestAnimationFrame(() => setTimeout(() => {
            try {
                resolver(funcion());
            } catch (error) {
                rechazar(error);
            } finally {
                ocultarCargando();
            }
        }, 0));
    });
}

function mostrarToast(mensaje, tipo = 'info') {
    const toast = document.getElementById('toast');
    if (toast) {
        toast.textContent = mensaje;
        toast.className = `toast show ${tipo}`;
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

function generarCoberturasPorDefecto(valorVida = 0) {
    valorVida = limitarValorAseguradoParaModalidad(valorVida);
    const catalogo = estado.coberturasCatalogo.some(cobertura => cobertura.codigo === 'WET')
        ? estado.coberturasCatalogo
        : [coberturaVidaPredeterminada, ...estado.coberturasCatalogo.filter(cobertura => cobertura.codigo !== 'WET')];
    return catalogo.map(c => {
        let va = 0;
        if (valorVida > 0) {
            if (c.codigo === 'WET' || c.codigo === 'VID') va = valorVida;
            else if (c.obligatoria) va = valorVida;
            // otras coberturas: por defecto 0 (el asesor las configurará)
        }
        return {
            codigo: c.codigo,
            codigoAmparo: c.codigoAmparo,
            nombre: c.nombre,
            activa: c.obligatoria,
            valorAsegurado: va,
            tasa: c.tasaBase,
            prima: 0
        };
    });
}

function modalConfigCoberturas(idAsegurado) {
    const asegurado = estado.asegurados.find(a => a.id === idAsegurado);
    if (!asegurado) return;

    const modal = document.getElementById('modalCoberturas');
    if (!modal) return;

    let html = `<div class="form-grid">`;
    asegurado.coberturas.forEach(cob => {
        html += `
            <div class="form-group">
                <label>
                    <input type="checkbox" ${cob.activa ? 'checked' : ''} 
                           onchange="toggleCobertura('${idAsegurado}', '${cob.codigo}', this.checked)">
                    ${cob.nombre}
                </label>
                <input type="number" step="1000000" placeholder="Valor Asegurado"
                       value="${cob.valorAsegurado}" 
                       onchange="actualizarCobertura('${idAsegurado}', '${cob.codigo}', 'valor', this.value)"
                       ${!cob.activa ? 'disabled' : ''}>
                  <small class="text-muted">Tasa base del sistema: ${cob.tasa}</small>
                <small class="text-muted">Prima: ${formatearDinero(cob.prima)}</small>
            </div>
        `;
    });
    html += `</div>`;

    const modalBody = modal.querySelector('.modal-body');
    if (modalBody) {
        modalBody.innerHTML = html;
    }

    modal.style.display = 'flex';
}

function toggleCobertura(idAsegurado, codigo, activa) {
    const asegurado = estado.asegurados.find(a => a.id === idAsegurado);
    if (asegurado) {
        const cobertura = asegurado.coberturas.find(c => c.codigo === codigo);
        if (cobertura) {
            cobertura.activa = activa;
            if (!activa) cobertura.valorAsegurado = 0;
            recalcularTodo();
        }
    }
}

function actualizarCobertura(idAsegurado, codigo, campo, valor) {
    const asegurado = estado.asegurados.find(a => a.id === idAsegurado);
    if (asegurado) {
        const cobertura = asegurado.coberturas.find(c => c.codigo === codigo);
        if (cobertura) {
            if (campo === 'valor') cobertura.valorAsegurado = parseFloat(valor) || 0;
            cobertura.tasa = TASA_BASE_SISTEMA;
            cobertura.prima = calcularPrimaCobertura(cobertura, cobertura.valorAsegurado, asegurado.edad);
            recalcularTodo();
        }
    }
}

function cargarDemoData() {
    mostrarConfirmacionCotizador({
        titulo: 'Cargar datos de demostración',
        mensaje: '¿Deseas cargar 15 asegurados de demostración?',
        textoConfirmar: 'Cargar datos',
        esDestructiva: false,
        accion: cargarDemoDataConfirmado
    });
}

function cargarDemoDataConfirmado() {
    const demoAsegurados = [
        { doc: '1001', nombre: 'Juan García', edad: 35, ocupacion: 'Ejecutivo', salario: 5000000 },
        { doc: '1002', nombre: 'María López', edad: 28, ocupacion: 'Administrativo', salario: 3000000 },
        { doc: '1003', nombre: 'Carlos Rodríguez', edad: 42, ocupacion: 'Operario', salario: 2500000 },
        { doc: '1004', nombre: 'Ana Martínez', edad: 31, ocupacion: 'Ejecutivo', salario: 5500000 },
        { doc: '1005', nombre: 'Felipe Torres', edad: 38, ocupacion: 'Docente', salario: 2800000 },
        { doc: '1006', nombre: 'Laura Gómez', edad: 25, ocupacion: 'Administrativo', salario: 2200000 },
        { doc: '1007', nombre: 'Roberto Jiménez', edad: 55, ocupacion: 'Ejecutivo', salario: 6000000 },
        { doc: '1008', nombre: 'Patricia Fernández', edad: 29, ocupacion: 'Operario', salario: 2400000 },
        { doc: '1009', nombre: 'Diego Sánchez', edad: 48, ocupacion: 'Médico', salario: 7000000 },
        { doc: '1010', nombre: 'Elena Díaz', edad: 36, ocupacion: 'Ejecutivo', salario: 5200000 },
        { doc: '1011', nombre: 'Guillermo Pérez', edad: 32, ocupacion: 'Administrativo', salario: 3100000 },
        { doc: '1012', nombre: 'Sofía Ramírez', edad: 27, ocupacion: 'Independiente', salario: 3500000 },
        { doc: '1013', nombre: 'Andrés Castro', edad: 44, ocupacion: 'Operario', salario: 2600000 },
        { doc: '1014', nombre: 'Verónica López', edad: 39, ocupacion: 'Ejecutivo', salario: 5000000 },
        { doc: '1015', nombre: 'Héctor Morales', edad: 50, ocupacion: 'Docente', salario: 3000000 }
    ];

    demoAsegurados.forEach(d => {
        const asegurado = {
            id: generarUUID(),
            tipoDocumento: 'Cédula',
            numeroDocumento: d.doc,
            nombreCompleto: d.nombre,
            edad: d.edad,
            sexo: 'Masculino',
            ocupacion: d.ocupacion,
            salario: d.salario,
            coberturas: estado.coberturasCatalogo.map(c => ({
                codigo: c.codigo,
                codigoAmparo: c.codigoAmparo,
                nombre: c.nombre,
                activa: c.obligatoria || Math.random() > 0.5,
                valorAsegurado: Math.random() > 0.5 ? Math.floor(Math.random() * 5 + 10) * 1000000 : 0,
                tasa: c.tasaBase,
                prima: 0
            })),
            subgrupoId: null,
            planId: null,
            primaIndividual: 0
        };

        estado.asegurados.push(asegurado);
    });

    recalcularTodo();
    mostrarToast('Datos de demostración cargados (15 asegurados)', 'success');
}

function exportarResumen() {
    const primaAnual = calcularPrimaTotal();
    const detalleFraccionamiento = obtenerDetalleFraccionamiento();
    const resumen = {
        poliza: estado.poliza,
        coberturas: estado.coberturasCatalogo.map(cobertura => ({
            Codigo_Amparo_Op: cobertura.codigo,
            Codigo_Amparo: cobertura.codigoAmparo,
            Amparo_Detallado: cobertura.nombre,
            tasaBase: cobertura.tasaBase,
            obligatoria: cobertura.obligatoria
        })),
        estadisticas: {
            totalAsegurados: estado.asegurados.length,
            totalSubgrupos: estado.subgrupos.length,
            totalPlanes: estado.planes.length,
            primaAnual,
            formaPago: estado.poliza.formaPago || 'Anual',
            factorFraccionamiento: detalleFraccionamiento.factor,
            numeroPeriodos: detalleFraccionamiento.periodos,
            primaSegunFormaPago: calcularPrimaPorFormaPago(primaAnual),
            nivelComplejidad: calcularNivelComplejidad()
        },
        resumenPor: {
            subgrupos: estado.subgrupos.map(sg => ({
                coberturas: sg.coberturas,
                asegurados: sg.asegurados.length,
                planes: estado.planes.filter(p => p.subgrupoId === sg.id).length
            }))
        }
    };

    const datauri = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(resumen, null, 2));
    const element = document.createElement('a');
    element.setAttribute('href', datauri);
    element.setAttribute('download', 'resumen_cotizacion.json');
    element.click();
    mostrarToast('Resumen exportado como JSON', 'success');
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', inicializar);

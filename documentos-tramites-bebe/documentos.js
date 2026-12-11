// Los índices forman parte de las marcas guardadas. Añadir nuevos conceptos al final.
window.PBDocuments = (() => {
  const key = 'papelesbebe_document_checklist_v1';
  const data = {
    registro:{title:'Registro Civil / inscripción del nacimiento',badge:'PRIMER PASO',base:['Documento de identidad de los progenitores, cuando el procedimiento lo requiera.','Datos o documentación del nacimiento facilitados por el centro sanitario o el Registro Civil.','Documentación familiar o registral que corresponda a tu situación.'],extra:'La vía de inscripción y la documentación pueden variar según cómo se haya comunicado el nacimiento y la situación familiar.',guide:'/registro-civil-bebe/',guideText:'Ver guía de Registro Civil'},
    ss:{title:'Alta del bebé en la Seguridad Social',badge:'SEGURIDAD SOCIAL',base:['Identificación de los progenitores o representantes.','Datos del bebé o de su inscripción en el Registro Civil.','Datos de afiliación del progenitor que solicita el alta.'],extra:'Comprueba en la Seguridad Social si tu caso puede resolverse online y qué acreditaciones adicionales solicita.',guide:'/alta-bebe-seguridad-social/',guideText:'Ver guía de Seguridad Social'},
    sanitaria:{title:'Tarjeta sanitaria y pediatría',badge:'SALUD',base:['Datos identificativos del bebé.','Acreditación o información de cobertura sanitaria cuando corresponda.','Datos de domicilio o centro de salud de referencia si el servicio autonómico los solicita.'],extra:'La gestión depende del servicio de salud de cada comunidad autónoma; usa la guía general para llegar a la información territorial.',guide:'/tarjeta-sanitaria-bebe/',guideText:'Ver guía de tarjeta sanitaria'},
    padron:{title:'Empadronamiento del bebé',badge:'AYUNTAMIENTO',base:['Documentación identificativa de progenitores o representantes.','Documento o dato que acredite el nacimiento o filiación cuando el ayuntamiento lo requiera.','Información del domicilio donde se solicita el alta.'],extra:'Algunos ayuntamientos reciben información automáticamente y otros pueden requerir una gestión. Comprueba tu municipio antes de desplazarte.',guide:'/empadronar-bebe/',guideText:'Ver guía de empadronamiento'},
    prestacion:{title:'Prestación y permiso por nacimiento',badge:'PRESTACIÓN',base:['Identificación de la persona solicitante.','Información laboral o de cotización que el procedimiento necesite comprobar.','Datos del nacimiento o hecho causante.','Cuenta bancaria para el abono, si la solicitud la requiere.'],extra:'Según tu situación pueden pedir documentación adicional. Consulta la guía específica de documentación antes de presentar la solicitud.',guide:'/documentacion-prestacion-nacimiento/',guideText:'Ver documentación de la prestación'},
    deduccion:{title:'Deducción por maternidad',badge:'MODELO 140',base:['NIF de la persona solicitante.','Datos del bebé y fecha de nacimiento o adopción.','Cuenta de la persona solicitante para el abono anticipado, si se solicita.'],extra:'Comprueba si te corresponde y si prefieres aplicar la deducción en la declaración de la renta o pedir el abono anticipado.',guide:'/deduccion-maternidad/',guideText:'Ver requisitos y Modelo 140'},
    ayudas:{title:'Ayudas y deducciones',badge:'SEGÚN TU CASO',base:['Identificación y composición de la unidad familiar cuando sea relevante.','Datos de residencia o empadronamiento si la convocatoria los exige.','Información económica o fiscal cuando exista un requisito de renta.','Documentación específica de la situación familiar únicamente cuando la ayuda la contemple.'],extra:'No existe una lista única para todas las ayudas. Primero identifica cuáles debes revisar y después consulta la convocatoria o fuente oficial de cada una.',guide:'/herramientas/buscador-ayudas/',guideText:'Simular ayudas a revisar'}
  };

  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      if (value && typeof value === 'object' && !Array.isArray(value)) return value;
    } catch (_) {}
    return {};
  }

  function checked(id) {
    const marks = read()[id];
    return Array.isArray(marks) ? marks : [];
  }

  function items(id) {
    const list = data[id].base.map((text, index) => [String(index), text]);
    const profile = PBPlan.answers();
    if (id === 'prestacion') {
      if (profile.situacionLaboral === 'autonomo') list.push(['actividad', 'Declaración de situación de actividad, si la exige el INSS.']);
      if (profile.situacionLaboral === 'asalariado') list.push(['empresa', 'Confirmación del envío del certificado de empresa.']);
    }
    if (id === 'ayudas' && profile.nacimientoMultiple) list.push(['multiple', 'Acreditación del nacimiento de cada bebé si la convocatoria lo pide.']);
    return list;
  }

  function save(id, marks) {
    try {
      localStorage.setItem(key, JSON.stringify({...read(), [id]: marks}));
      return true;
    } catch (_) { return false; }
  }

  return {key, data, items, checked, save, hasMarks: () => Object.values(read()).some(v => Array.isArray(v) && v.length)};
})();

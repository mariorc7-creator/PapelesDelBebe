(() => {
  const root = document.getElementById('salida');
  const print = document.getElementById('imprimeSalida');
  const options = [
    ['Parte médico', 'Es la constancia médica del nacimiento. No acredita la inscripción.', 'Confirma si se ha enviado la comunicación al Registro Civil o debes hacer la gestión en persona.', '¿Habéis comunicado el nacimiento o tengo que llevar el parte al Registro Civil?'],
    ['Justificante de envío', 'Acredita el envío de la comunicación al Registro Civil.', 'La inscripción está pendiente de comprobar. Revisa si recibes el certificado literal o un aviso para corregir datos.', '¿Cómo puedo consultar el envío y dónde recibiré la respuesta del Registro Civil?'],
    ['Certificado literal', 'El certificado literal de nacimiento del Registro Civil acredita la inscripción.', 'Revisa que los datos sean correctos. Si hay errores, consulta al Registro Civil.', '¿Me falta recoger algún documento del alta hospitalaria?'],
    ['No lo sé', 'Sin identificar el documento aún no puedes confirmar la inscripción.', 'Busca el título y quién lo expide. Un informe de alta hospitalaria no acredita la inscripción.', '¿Qué documento me habéis dado y qué paso queda pendiente?']
  ];
  for (const [title, meaning, check, question] of options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => {
      root.querySelectorAll('[aria-pressed]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      root.querySelector('.respuesta').innerHTML = '<h3>' + title + '</h3><p>' + meaning +
        '</p><p><strong>Qué comprobar</strong><br>' + check + '</p><p><strong>Pregunta al hospital</strong><br>' + question + '</p>';
      print.hidden = false;
    };
    root.querySelector('.papeles').append(button);
  }
  print.onclick = () => {
    const sheet = document.createElement('section');
    sheet.id = 'hojaSalida';
    sheet.innerHTML = '<h1>Salida del hospital · Registro Civil</h1>' + root.querySelector('.respuesta').innerHTML +
      '<hr><h3>Respuesta y próximo paso</h3><p>________________________________________</p><p>________________________________________</p><p>papelesdelbebe.es/registro-civil-bebe/</p>';
    document.body.append(sheet);
    window.addEventListener('afterprint', () => sheet.remove(), {once:true});
    window.print();
  };
  root.hidden = false;
})();

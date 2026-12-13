// Bot texts. Spanish by default, English when Telegram says the user's language is English.
// Never use the words "safe" / "seguro". Hours to avoid come first; lowest-spread hours are information, not authorization.
export const langOf = (from) => (String(from?.language_code ?? '').toLowerCase().startsWith('en') ? 'en' : 'es');

export const TX = {
  es: {
    consent:
      'Nina Willay es un aviso comunitario de prevención de incendios en el Valle Sagrado (Cusco): le dice en qué horas evitar todo uso de fuego, por qué, y qué precauciones tomar si se usa fuego de todos modos (no es un permiso). ' +
      'Es un prototipo experimental: no es un permiso y no reemplaza a las autoridades.\n\n' +
      'Qué guardamos: el número de este chat de Telegram, la comunidad que elija y las horas en que se envían y confirman los avisos. ' +
      'Nada más: ni su nombre, ni su teléfono (salvo que usted lo comparta con /llamada), ni su ubicación. Todo se borra solo a los 30 días sin uso, y /stop lo borra todo al instante.\n\n' +
      'Si elige una comunidad, acepta recibir el aviso diario a las 05:00. Elija su comunidad:',
    subscribed: (n) => `Listo: recibirá el aviso diario de ${n} a las 05:00 (hora de Cusco). Escriba /hoy para verlo ahora, o /stop para borrar todo.`,
    chooseFirst: 'Primero elija su comunidad con /start.',
    willaqChoose: '¿De qué comunidad será Willaq (la persona que pasa el aviso a la comunidad)?',
    willaq: {
      primary: (n) => `Listo: usted es el Willaq de ${n}. Cada mañana recibirá el aviso; toque ✅ cuando lo reciba y 📢 cuando avise a su comunidad.`,
      backup: (n) => `Listo: usted es el Willaq suplente de ${n}. Le avisaremos si el Willaq principal no confirma el aviso.`,
      full: (n) => `${n} ya tiene Willaq y suplente. Igual recibirá el aviso diario.`,
    },
    avisoChoose: 'Aviso comunitario anónimo de uso de fuego. No pedimos nombre ni ubicación exacta. ¿En qué comunidad?',
    avisoBlock: (n) => `¿A qué hora será el uso de fuego hoy en ${n}?`,
    avisoLimit: (max) => `Ya registró ${max} avisos hoy desde este chat, que es el máximo por día. Puede volver a avisar mañana.`,
    avisoThanks: (n, b) => `Gracias. Quedó registrado un aviso anónimo para ${n}, ${b}. Recuerde: el indicador no es un permiso.`,
    stopped: 'Listo: borramos todos sus datos (chat, comunidad y avisos). Puede volver con /start cuando quiera.',
    help: 'Comandos: /start, /hoy, /calca, /pisac, /urubamba, /ollantaytambo, /chinchero, /willaq, /aviso, /llamada, /stop.',
    weatherError: 'No se pudo obtener el clima de Open-Meteo ahora. No enviamos números inventados: intente de nuevo en unos minutos.',
    received: 'Gracias, quedó registrado: recibido.',
    relayed: 'Gracias, quedó registrado: ya avisó a su comunidad.',
    already: 'Ya estaba registrado.',
    gone: 'Este aviso ya no está disponible.',
    dailyIntro: '📣 Aviso diario para el Willaq. Pase este mensaje a su comunidad (altavoz, radio o de voz) y luego toque los botones.',
    reminder: (n) => `⏰ Recordatorio: el aviso de hoy para ${n} todavía no fue confirmado. Toque ✅ cuando lo reciba.`,
    escalated: (n) => `⚠️ El Willaq principal de ${n} no confirmó el aviso de hoy. Por favor, avise usted a la comunidad. Escriba /hoy para ver el aviso.`,
    callConsent: (n) => 'Llamada de voz (prueba): cada mañana podemos llamar a su teléfono con el aviso de ' + n + ' en quechua (o en español si aún no hay grabación). Marque 1 para confirmar que lo escuchó.\n\n' +
      'Qué guardamos: su número de teléfono y su comunidad, solo en nuestro servidor. Nunca se muestra ni se comparte. Se borra solo a los 30 días y /stop lo borra al instante.\n\n' +
      'Es voluntario. Si acepta, toque el botón de abajo.',
    btnShareNumber: '📞 Compartir mi número para recibir la llamada en quechua',
    callSaved: (n) => `Listo: guardamos su número para la llamada de ${n}. En esta prueba (cuenta de prueba de Twilio) solo llegan llamadas a números verificados por el equipo, y la llamada empieza con un aviso de prueba en inglés. /stop borra su número.`,
    callOwnOnly: 'Solo puede compartir su propio número, con el botón 📞.',
    signsAsk: '👀 Willaq: ¿qué ve ahora en su comunidad? Es anónimo (solo se cuenta por comunidad) y no cambia el pronóstico.',
    signs: { pasto: '¿Cruje el pasto?', viento: '¿Viento fuerte ahora?', humo: '¿Se ve humo?' },
    yes: 'Sí',
    no: 'No',
    signThanks: 'Gracias, quedó registrado (anónimo).',
    btnReceived: '✅ Recibido',
    btnRelayed: '📢 Ya avisé a mi comunidad',
    btnDetails: '📊 Detalles',
    blocks: ['06:00–09:00', '09:00–12:00', '12:00–15:00', '15:00–18:00'],
  },
  en: {
    consent:
      'Nina Willay is a community fire-prevention alert for the Sacred Valley (Cusco): the hours to avoid any fire use, why, and which precautions to take if fire is used anyway (not a permit). ' +
      'It is an experimental prototype: it is not a permit and does not replace the authorities.\n\n' +
      'What we store: this Telegram chat number, the community you choose and the times alerts are sent and confirmed. ' +
      'Nothing else: not your name, phone (unless you share it with /llamada) or location. Everything is deleted automatically after 30 days without use, and /stop deletes it all immediately.\n\n' +
      'By choosing a community you agree to receive the daily alert at 05:00. Choose your community:',
    subscribed: (n) => `Done: you will receive the daily alert for ${n} at 05:00 (Cusco time). Type /hoy to see it now, or /stop to delete everything.`,
    chooseFirst: 'First choose your community with /start.',
    willaqChoose: 'Which community will you be the Willaq for (the person who passes the alert on)?',
    willaq: {
      primary: (n) => `Done: you are the Willaq for ${n}. Each morning you will receive the alert; tap ✅ when you get it and 📢 when you have told your community.`,
      backup: (n) => `Done: you are the backup Willaq for ${n}. We will message you if the main Willaq does not confirm.`,
      full: (n) => `${n} already has a Willaq and a backup. You will still receive the daily alert.`,
    },
    avisoChoose: 'Anonymous community notice of fire use. We do not ask for a name or exact location. Which community?',
    avisoBlock: (n) => `At what time will fire be used today in ${n}?`,
    avisoLimit: (max) => `You have already recorded ${max} notices from this chat today, the daily maximum. You can send more tomorrow.`,
    avisoThanks: (n, b) => `Thank you. An anonymous notice was recorded for ${n}, ${b}. Remember: the indicator is not a permit.`,
    stopped: 'Done: we deleted all your data (chat, community and alerts). You can come back with /start at any time.',
    help: 'Commands: /start, /hoy, /calca, /pisac, /urubamba, /ollantaytambo, /chinchero, /willaq, /aviso, /llamada, /stop.',
    weatherError: 'Could not get the weather from Open-Meteo right now. We do not send invented numbers: please try again in a few minutes.',
    received: 'Thank you, recorded: received.',
    relayed: 'Thank you, recorded: you told your community.',
    already: 'Already recorded.',
    gone: 'This alert is no longer available.',
    dailyIntro: '📣 Daily alert for the Willaq. Pass this message on to your community (loudspeaker, radio or by voice), then tap the buttons.',
    reminder: (n) => `⏰ Reminder: today's alert for ${n} has not been confirmed yet. Tap ✅ when you receive it.`,
    escalated: (n) => `⚠️ The main Willaq for ${n} did not confirm today's alert. Please tell the community yourself. Type /hoy to see the alert.`,
    callConsent: (n) => 'Voice call (test): every morning we can call your phone with the ' + n + ' alert in Quechua (or Spanish while there is no recording). Press 1 to confirm you heard it.\n\n' +
      'What we store: your phone number and your community, only on our server. It is never shown or shared. It is deleted automatically after 30 days, and /stop deletes it at once.\n\n' +
      'It is voluntary. If you agree, tap the button below.',
    btnShareNumber: '📞 Share my number to get the call in Quechua',
    callSaved: (n) => `Done: we saved your number for the ${n} call. In this test (Twilio trial account) calls only reach numbers verified by the team, and each call starts with a trial notice in English. /stop deletes your number.`,
    callOwnOnly: 'You can only share your own number, with the 📞 button.',
    signsAsk: '👀 Willaq: what do you see now in your community? It is anonymous (only counted per community) and does not change the forecast.',
    signs: { pasto: 'Grass crackles?', viento: 'Strong wind now?', humo: 'Smoke visible?' },
    yes: 'Yes',
    no: 'No',
    signThanks: 'Thanks, recorded (anonymous).',
    btnReceived: '✅ Received',
    btnRelayed: '📢 I told my community',
    btnDetails: '📊 Details',
    blocks: ['06:00–09:00', '09:00–12:00', '12:00–15:00', '15:00–18:00'],
  },
};

export const BLOCKS = [
  { start: 6, end: 9 },
  { start: 9, end: 12 },
  { start: 12, end: 15 },
  { start: 15, end: 18 },
];

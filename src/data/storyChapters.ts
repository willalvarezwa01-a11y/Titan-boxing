import { StoryChapter } from '../types/boxing';

export const STORY_CHAPTERS_DATA: StoryChapter[] = [
  {
    chapter: 1,
    act: 1,
    actTitle: 'Acto I · Sangre en el Gimnasio',
    title: 'El Último Gimnasio del Barrio',
    venue: 'Arena MGM Grand · Las Vegas',
    opponentId: 'sugar-ray-leonard',
    rounds: 3,
    difficulty: 'contendiente',
    setting: 'gym',
    headline: 'DESCONOCIDO DEL BARRIO RETA A SUGAR RAY EN LAS VEGAS',
    narrative:
      'Tu entrenador Don Héctor hipotecó su viejo gimnasio para conseguirte esta oportunidad bajo las luces de Las Vegas. Sugar Ray Leonard pondrá a prueba tus reflejos desde el primer segundo.',
    beltName: 'Cinturón Contendiente Nevada',
    trainingPointsReward: 2,
    preFightLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'dramatic',
        text: 'Escúchame bien, muchacho. Nos quedan diez días para pagar la renta del gimnasio. Esta noche en Las Vegas no solo peleas por un cinturón… peleas por nuestra casa.',
      },
      {
        speaker: 'rival',
        speakerName: 'Sugar Ray Leonard',
        role: 'Velocista Eléctrico',
        mood: 'intense',
        text: 'Admiro tus agallas, novato. Pero cuando suene la campana voy a lanzar cuatro jabs antes de que puedas parpadear.',
      },
      {
        speaker: 'player',
        speakerName: 'Tú',
        role: 'El Retador',
        mood: 'calm',
        text: 'No vine a sobrevivir tres rounds, campeón. Vine a escribir mi nombre en la lona.',
      },
    ],
    preFightChoices: [
      {
        id: 'promise_ko',
        label: 'Prometer un ataque agresivo desde el segundo uno',
        effectLabel: '+10% Poder · +20% Furia Inicial',
        powerDelta: 0.1,
        startRage: 20,
        reactionLine:
          'Don Héctor asiente con fuego en los ojos: "¡Así se habla! Presiona al frente y cierra el jab con el cross."',
      },
      {
        id: 'calm_guard',
        label: 'Prometer calma táctica y defensa cerrada',
        effectLabel: '+15% Guardia · +15% Estamina',
        defenseDelta: 0.15,
        staminaDelta: 0.15,
        reactionLine:
          'Don Héctor ajusta tus vendas con precisión: "Déjalo que baile primero. Esquiva y castiga al contragolpe."',
      },
    ],
    victoryLines: [
      {
        speaker: 'announcer',
        speakerName: 'Voz del Ring',
        role: 'Presentador Oficial',
        mood: 'triumph',
        text: '¡Y el público en Las Vegas se pone de pie! ¡Ha nacido una nueva amenaza en la división!',
      },
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'triumph',
        text: 'Salvaste el gimnasio, campeón. Pero mira hacia la primera fila… ese traje caro que nos aplaude es Víctor Vance, el promotor más peligroso del negocio.',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: 'Levántate, hijo. Sugar Ray nos dio una lección de velocidad, pero nadie nace campeón. Ajusta la guardia, esquiva sus ráfagas y vuelve al ring.',
      },
    ],
  },
  {
    chapter: 2,
    act: 1,
    actTitle: 'Acto I · Sangre en el Gimnasio',
    title: 'Honor y Fuego Azteca',
    venue: 'Palacio de los Deportes · CDMX',
    opponentId: 'julio-cesar-chavez',
    rounds: 3,
    difficulty: 'contendiente',
    setting: 'weigh_in',
    headline: 'GUERRA MEXICANA: 20,000 ALMAS RUGEN POR CHÁVEZ',
    narrative:
      'Viajas al Palacio de los Deportes ante una afición ensordecedora. Julio César Chávez no conoce la palabra retroceso, y su gancho al hígado ha quebrado a más de cien rivales.',
    beltName: 'Cinturón Guerrero Azteca',
    trainingPointsReward: 2,
    preFightLines: [
      {
        speaker: 'promoter',
        speakerName: 'Víctor Vance',
        role: 'Promotor Millonario',
        mood: 'dramatic',
        text: 'Bienvenido a las ligas mayores, chico. Si ganas hoy en México, las televisoras van a pelear por ti. Pero no te equivoques… Chávez no perdona errores.',
      },
      {
        speaker: 'rival',
        speakerName: 'Julio César Chávez',
        role: 'El Gran Campeón',
        mood: 'intense',
        text: 'Respeto a quien sube con corazón, pero esta es mi tierra y mi gente. En este ring no hay paso atrás.',
      },
    ],
    preFightChoices: [
      {
        id: 'toe_to_toe',
        label: 'Aceptar el intercambio en el centro del ring',
        effectLabel: '+12% Poder · +25% Furia Inicial',
        powerDelta: 0.12,
        startRage: 25,
        reactionLine:
          'Chávez sonríe con respeto: "Eso quería escuchar. Vamos a darle a México una noche inolvidable."',
      },
      {
        id: 'counter_box',
        label: 'Moverte lateralmente y contragolpear sus ganchos',
        effectLabel: '+15% Defensa · +12% Estamina',
        defenseDelta: 0.15,
        staminaDelta: 0.12,
        reactionLine:
          'Don Héctor susurra: "Cuando cargue la izquierda, esquiva a la derecha y suelta el uppercut."',
      },
    ],
    victoryLines: [
      {
        speaker: 'rival',
        speakerName: 'Julio César Chávez',
        role: 'El Gran Campeón',
        mood: 'triumph',
        text: 'Tienes quijada de piedra y corazón de guerrero. Hoy te ganaste el respeto de todo México.',
      },
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: 'Víctor Vance ya está preparando un contrato en el camerino… ten cuidado, nadie regala millones sin pedir el alma a cambio.',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: 'Chávez te cortó las salidas y te castigó con ese gancho izquierdo. Usa tu Jab para mantener la distancia y no bajes las manos.',
      },
    ],
  },
  {
    chapter: 3,
    act: 1,
    actTitle: 'Acto I · Sangre en el Gimnasio',
    title: 'Contrato en la Sombra',
    venue: 'Mall of Asia Arena · Manila',
    opponentId: 'manny-pacquiao',
    rounds: 4,
    difficulty: 'campeon',
    setting: 'locker',
    headline: 'SOBORNO RECHAZADO: EL RETADOR DESAFÍA AL PROMOTOR VANCE',
    narrative:
      'En Manila, Víctor Vance te exige dejarte caer en el tercer round para manipular las apuestas. Tú rompes el contrato frente a él, desatando su furia antes de enfrentar al ciclón zurdo Manny Pacquiao.',
    beltName: 'Cinturón Diamante Pacífico',
    trainingPointsReward: 3,
    preFightLines: [
      {
        speaker: 'promoter',
        speakerName: 'Víctor Vance',
        role: 'Promotor Corrupto',
        mood: 'warning',
        text: 'Escúchame bien: si caes en el tercer asalto contra Pacquiao, te aseguro medio millón en efectivo. Si me desobedeces, te destruyo la carrera.',
      },
      {
        speaker: 'player',
        speakerName: 'Tú',
        role: 'El Retador',
        mood: 'intense',
        text: 'Guárdate tu dinero sucio, Vance. Mi dignidad no está en venta.',
      },
      {
        speaker: 'rival',
        speakerName: 'Manny Pacquiao',
        role: 'Zurdo Explosivo',
        mood: 'calm',
        text: 'Me alegra enfrentar a un peleador honesto. Prepárate para la tormenta desde ángulo zurdo.',
      },
    ],
    preFightChoices: [
      {
        id: 'rage_fueled',
        label: 'Transformar la rabia contra Vance en presión total',
        effectLabel: '+14% Poder · +35% Furia Inicial',
        powerDelta: 0.14,
        startRage: 35,
        reactionLine:
          'Entras al túnel rugiendo mientras Vance observa furioso desde el palco VIP.',
      },
      {
        id: 'precision_focus',
        label: 'Aislar el ruido y estudiar la guardia zurda de PacMan',
        effectLabel: '+18% Defensa · +15% Estamina',
        defenseDelta: 0.18,
        staminaDelta: 0.15,
        reactionLine:
          'Don Héctor sonríe orgulloso: "Hoy el mundo va a ver de qué madera estás hecho."',
      },
    ],
    victoryLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'triumph',
        text: '¡Ganamos limpio! Pero Vance salió del estadio jurando venganza… nos va a echar encima al intocable Floyd Mayweather.',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: '¡No dejes que Vance tenga razón! Mantén la guardia alta ante las ráfagas zurdas de Pacquiao y remata cuando abra su guardia.',
      },
    ],
  },
  {
    chapter: 4,
    act: 2,
    actTitle: 'Acto II · La Guerra Mediática',
    title: 'El Precio del Cero',
    venue: 'T-Mobile Arena · Las Vegas',
    opponentId: 'floyd-mayweather',
    rounds: 4,
    difficulty: 'campeon',
    setting: 'press',
    headline: 'GUERRA DE MICRÓFONOS: VANCE SE ALÍA CON MAYWEATHER',
    narrative:
      'En una rueda de prensa explosiva, Víctor Vance presenta a Floyd Mayweather Jr. como el verdugo que acabará con tu invicto moral. Debes descifrar el impenetrable Philly Shell.',
    beltName: 'Cinturón Oro Puro',
    trainingPointsReward: 3,
    preFightLines: [
      {
        speaker: 'promoter',
        speakerName: 'Víctor Vance',
        role: 'Promotor Rival',
        mood: 'dramatic',
        text: 'Señoras y señores, este muchacho cree que con corazón basta. Esta noche el 50-0 le va a dar una clase magistral frente a millones.',
      },
      {
        speaker: 'rival',
        speakerName: 'Floyd Mayweather Jr.',
        role: 'Money · 50-0',
        mood: 'intense',
        text: 'Puedes lanzar cien golpes al aire y no vas a tocar ni mi sombra. El trabajo duro gana cuando el talento falla.',
      },
    ],
    preFightChoices: [
      {
        id: 'break_shell',
        label: 'Atacar con combinaciones largas para romper el Philly Shell',
        effectLabel: '+15% Poder · +10% Estamina',
        powerDelta: 0.15,
        staminaDelta: 0.1,
        reactionLine:
          'Don Héctor anota en su libreta: "Combos de 3 y 4 golpes: Jab-Cross-Gancho-Upper. ¡No le des respiro!"',
      },
      {
        id: 'counter_chess',
        label: 'Esperar su Pull Counter y responder con contragolpes',
        effectLabel: '+20% Defensa · +25% Furia Inicial',
        defenseDelta: 0.2,
        startRage: 25,
        reactionLine:
          'Miras fijamente a Floyd en el careo sin parpadear. La tensión corta el aire.',
      },
    ],
    victoryLines: [
      {
        speaker: 'announcer',
        speakerName: 'Voz del Ring',
        role: 'Presentador Oficial',
        mood: 'triumph',
        text: '¡HISTÓRICO! ¡Rompió el candado defensivo más famoso de la era moderna!',
      },
      {
        speaker: 'promoter',
        speakerName: 'Víctor Vance',
        role: 'Promotor Rival',
        mood: 'warning',
        text: 'Tuviste suerte… pero en Guadalajara te espera alguien que no corre en el ring. ¡Prepárate para Canelo!',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: 'Floyd bloqueó tus golpes sueltos. Encadena combos de tres golpes para quebrar su guardia antes de soltar el uppercut.',
      },
    ],
  },
  {
    chapter: 5,
    act: 2,
    actTitle: 'Acto II · La Guerra Mediática',
    title: 'Traición en Guadalajara',
    venue: 'Estadio Akron · Guadalajara',
    opponentId: 'canelo-alvarez',
    rounds: 5,
    difficulty: 'campeon',
    setting: 'locker',
    headline: 'ESCÁNDALO PREVIO AL COMBATE: SABOTAJE EN EL VESTIDOR',
    narrative:
      'Minutos antes de subir ante 50,000 espectadores en Guadalajara, descubres que los hombres de Vance amenazaron a Don Héctor para que tire la toalla. Canelo exige una pelea justa, de poder a poder.',
    beltName: 'Cinturón Absoluto Supermediano',
    trainingPointsReward: 3,
    preFightLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: 'Están intentando presionarme para detener la pelea si sangras, hijo… me tiembla el pulso, pero no me voy a rendir contigo.',
      },
      {
        speaker: 'rival',
        speakerName: 'Canelo Álvarez',
        role: 'Rey Libra por Libra',
        mood: 'intense',
        text: 'A mí no me interesan los juegos sucios de Vance. Cuando suene la campana seremos tú, yo y la historia. Cada error tuyo costará caro.',
      },
    ],
    preFightChoices: [
      {
        id: 'iron_will',
        label: 'Jurarle a Don Héctor que ganarás antes del límite',
        effectLabel: '+16% Poder · +30% Furia Inicial',
        powerDelta: 0.16,
        startRage: 30,
        reactionLine:
          'Aprietas los guantes con rabia contenida. Don Héctor se limpia una lágrima y te pone el protector bucal.',
      },
      {
        id: 'shield_up',
        label: 'Proteger el rostro de sus contragolpes quirúrgicos',
        effectLabel: '+20% Defensa · +15% Estamina',
        defenseDelta: 0.2,
        staminaDelta: 0.15,
        reactionLine:
          'Respiras profundo escuchando el himno de la arena: calma absoluta antes de la tormenta.',
      },
    ],
    victoryLines: [
      {
        speaker: 'rival',
        speakerName: 'Canelo Álvarez',
        role: 'Rey Libra por Libra',
        mood: 'triumph',
        text: 'Eres de verdad, hermano. Vance no merece estar en este deporte.',
      },
      {
        speaker: 'narrator',
        speakerName: 'Crónica',
        role: 'Narrador',
        mood: 'warning',
        text: 'Pero la celebración dura segundos: al bajar del ring, Don Héctor se desploma por el agotamiento y es trasladado de urgencia al hospital.',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: 'Canelo lee tus fintas y castiga con el gancho izquierdo. Esquiva cuando brille su guante y contragolpea en la ventana dorada.',
      },
    ],
  },
  {
    chapter: 6,
    act: 3,
    actTitle: 'Acto III · La Caída y el Regreso',
    title: 'La Noche Más Larga',
    venue: 'Kingdom Arena · Riad',
    opponentId: 'oleksandr-usyk',
    rounds: 5,
    difficulty: 'titan',
    setting: 'ring_walkout',
    headline: 'SIN SU ENTRENADOR EN LA ESQUINA: EL RETADOR SUBE A PESO PESADO',
    narrative:
      'Con Don Héctor convaleciente, caminas solo hacia el ring en Riad cargando su vieja toalla al hombro. Tu rival es Oleksandr Usyk, el campeón indiscutido de los pesos pesados.',
    beltName: 'Cinturón Unificado Pesado',
    trainingPointsReward: 4,
    preFightLines: [
      {
        speaker: 'narrator',
        speakerName: 'Crónica',
        role: 'Narrador',
        mood: 'dramatic',
        text: 'El vestidor está en silencio por primera vez. Colocas el teléfono sobre la banca con el mensaje de Don Héctor: "Escucha mi voz en tu cabeza. Nunca dejes de mover los pies".',
      },
      {
        speaker: 'rival',
        speakerName: 'Oleksandr Usyk',
        role: 'El Gato · Indiscutido',
        mood: 'intense',
        text: 'Subiste de categoría por honor. Te respeto, pero en los pesados cada segundo es ajedrez mortal. No te dejaré respirar.',
      },
    ],
    preFightChoices: [
      {
        id: 'tribute_fury',
        label: 'Pelear por Don Héctor con fuego imparable',
        effectLabel: '+18% Poder · +40% Furia Inicial',
        powerDelta: 0.18,
        startRage: 40,
        reactionLine:
          'Miras al cielo bajo los reflectores de Riad y golpeas tus guantes con fuerza atronadora.',
      },
      {
        id: 'endless_cardio',
        label: 'Igualar el ritmo inagotable de Usyk por cinco rounds',
        effectLabel: '+25% Estamina · +15% Defensa',
        staminaDelta: 0.25,
        defenseDelta: 0.15,
        reactionLine:
          'Adoptas la guardia alta con disciplina de acero: ni un paso en falso.',
      },
    ],
    victoryLines: [
      {
        speaker: 'announcer',
        speakerName: 'Voz del Ring',
        role: 'Presentador Oficial',
        mood: 'triumph',
        text: '¡ASOMBROSO! ¡Con la toalla de su maestro en la esquina, ha conquistado la división reina del peso pesado!',
      },
      {
        speaker: 'coach',
        speakerName: 'Don Héctor (Video)',
        role: 'Tu Entrenador',
        mood: 'triumph',
        text: 'Lo vi todo desde el hospital, campeón… ¡estoy volando a Nueva York para estar contigo en el Madison Square Garden!',
      },
    ],
    defeatLines: [
      {
        speaker: 'narrator',
        speakerName: 'Crónica',
        role: 'Narrador',
        mood: 'warning',
        text: 'El volumen de golpes de Usyk te desgastó en los asaltos finales. Administra mejor tu estamina y rompe su ritmo con uppercuts.',
      },
    ],
  },
  {
    chapter: 7,
    act: 3,
    actTitle: 'Acto III · La Caída y el Regreso',
    title: 'El Rugido del Garden',
    venue: 'Madison Square Garden · Nueva York',
    opponentId: 'muhammad-ali',
    rounds: 5,
    difficulty: 'titan',
    setting: 'ring_walkout',
    headline: 'NOCHE INMORTAL EN NUEVA YORK: DON HÉCTOR REGRESA AL RINGSIDE',
    narrative:
      'El Madison Square Garden estalla cuando Don Héctor aparece en primera fila. Frente a ti está El Más Grande de todos los tiempos: Muhammad Ali, rápido como el rayo y con quijada legendaria.',
    beltName: 'Cinturón Inmortal MSG',
    trainingPointsReward: 4,
    preFightLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'triumph',
        text: '¿Creíste que me iba a perder el Madison Square Garden? Este es el templo del boxeo, muchacho. ¡Baila con la leyenda!',
      },
      {
        speaker: 'rival',
        speakerName: 'Muhammad Ali',
        role: 'The Greatest',
        mood: 'intense',
        text: 'Eres fuerte y valiente, pero yo soy el más lindo y el más rápido de la historia. ¡No puedes golpear lo que no ves!',
      },
    ],
    preFightChoices: [
      {
        id: 'hunt_legend',
        label: 'Cortarle el ring y cazarlo con ganchos al cuerpo',
        effectLabel: '+18% Poder · +15% Defensa',
        powerDelta: 0.18,
        defenseDelta: 0.15,
        reactionLine:
          'Los flashes iluminan la lona histórica de Nueva York mientras avanzas decidido.',
      },
      {
        id: 'lightning_reflex',
        label: 'Responder velocidad con esquives y contragolpes',
        effectLabel: '+20% Estamina · +35% Furia Inicial',
        staminaDelta: 0.2,
        startRage: 35,
        reactionLine:
          'Bajas el centro de gravedad listo para esquivar el jab látigo de Ali.',
      },
    ],
    victoryLines: [
      {
        speaker: 'rival',
        speakerName: 'Muhammad Ali',
        role: 'The Greatest',
        mood: 'triumph',
        text: '¡Tú sí que sacudes el planeta, campeón! Ahora ten cuidado con la bestia que Vance soltó para el próximo combate.',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: '¡No persigas fantasmas! Espera a que Ali lance su jab látigo, esquiva hacia un lado y suelta el combo completo.',
      },
    ],
  },
  {
    chapter: 8,
    act: 3,
    actTitle: 'Acto III · La Caída y el Regreso',
    title: 'Mirada de Acero',
    venue: 'Caesars Palace · Las Vegas',
    opponentId: 'mike-tyson',
    rounds: 6,
    difficulty: 'titan',
    setting: 'weigh_in',
    headline: 'MIKE TYSON PROMETE NOCAUT EN EL PRIMER ROUND',
    narrative:
      'Víctor Vance libera su carta final en el Caesars Palace: Iron Mike Tyson en su versión más feroz. Su estilo Peek-a-Boo busca arrancarte la cabeza desde el primer segundo.',
    beltName: 'Cinturón Acero Caesars',
    trainingPointsReward: 4,
    preFightLines: [
      {
        speaker: 'promoter',
        speakerName: 'Víctor Vance',
        role: 'Promotor Rival',
        mood: 'warning',
        text: 'Se acabó tu cuento de hadas. Nadie sobrevive tres minutos frente a Iron Mike cuando huele miedo.',
      },
      {
        speaker: 'rival',
        speakerName: 'Mike Tyson',
        role: 'Iron Mike',
        mood: 'intense',
        text: 'Todos tienen un plan hasta que reciben el primer golpe en la boca. Esta noche te voy a mandar a dormir.',
      },
    ],
    preFightChoices: [
      {
        id: 'stare_down',
        label: 'Sostenerle la mirada sin retroceder un milímetro',
        effectLabel: '+20% Poder · +45% Furia Inicial',
        powerDelta: 0.2,
        startRage: 45,
        reactionLine:
          'El estadio contiene la respiración mientras ambos chocan frente con frente.',
      },
      {
        id: 'survive_storm',
        label: 'Blindar la guardia para sobrevivir la tormenta inicial',
        effectLabel: '+25% Defensa · +15% Estamina',
        defenseDelta: 0.25,
        staminaDelta: 0.15,
        reactionLine:
          'Don Héctor grita sobre el ruido: "¡Codos cerrados! ¡Esquiva su gancho y castiga el mentón!"',
      },
    ],
    victoryLines: [
      {
        speaker: 'announcer',
        speakerName: 'Voz del Ring',
        role: 'Presentador Oficial',
        mood: 'triumph',
        text: '¡INCREÍBLE! ¡Sobrevivió a Iron Mike y lo mandó a la lona! ¡El mundo exige el Torneo de Unificación Suprema!',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: 'La pegada de Tyson es letal cuando bajas la guardia. Bloquea sus ráfagas y usa el esquive para abrir tu contragolpe.',
      },
    ],
  },
  {
    chapter: 9,
    act: 4,
    actTitle: 'Acto IV · Guerras de Unificación Suprema',
    title: 'Infierno en el Azteca',
    venue: 'Estadio Azteca · 90,000 Espectadores',
    opponentId: 'julio-cesar-chavez',
    rounds: 6,
    difficulty: 'titan',
    setting: 'arena_aftermath',
    headline: 'REVANCHA ÉPICA ANTE 90,000 ALMAS EN EL COLOSO DE SANTA ÚRSULA',
    narrative:
      'Para unificar los títulos de la Leyenda, las federaciones exigen una revancha sin tregua contra Julio César Chávez al máximo nivel de dificultad ante un Estadio Azteca repleto.',
    beltName: 'Cinturón Leyenda Azteca',
    trainingPointsReward: 5,
    preFightLines: [
      {
        speaker: 'rival',
        speakerName: 'Julio César Chávez',
        role: 'El Gran Campeón',
        mood: 'intense',
        text: 'La primera vez me sorprendiste. Hoy frente a noventa mil mexicanos voy a pelear hasta el último suspiro.',
      },
      {
        speaker: 'player',
        speakerName: 'Tú',
        role: 'Campeón Mundial',
        mood: 'dramatic',
        text: 'Es un honor volver a compartir el ring contigo, maestro. ¡Que gane el mejor guerrero!',
      },
    ],
    preFightChoices: [
      {
        id: 'aztec_war',
        label: 'Desatar ráfagas de poder desde el primer campanazo',
        effectLabel: '+20% Poder · +35% Furia Inicial',
        powerDelta: 0.2,
        startRage: 35,
        reactionLine:
          'Los tambores del estadio retumban mientras avanzas al centro de la lona.',
      },
      {
        id: 'aztec_shield',
        label: 'Resistir su presión incansable con defensa perfecta',
        effectLabel: '+22% Defensa · +22% Estamina',
        defenseDelta: 0.22,
        staminaDelta: 0.22,
        reactionLine:
          'Mantienes la cabeza fría bajo los cánticos ensordecedores del Estadio Azteca.',
      },
    ],
    victoryLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'triumph',
        text: 'Noventa mil personas coreando tu nombre, campeón. Nos quedan tres batallas para ser inmortales.',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: 'Chávez vino con el orgullo herido. Aprovecha el Campamento de Entrenamiento para mejorar tu Pegada y Quijada antes de la revancha.',
      },
    ],
  },
  {
    chapter: 10,
    act: 4,
    actTitle: 'Acto IV · Guerras de Unificación Suprema',
    title: 'Relámpagos en Tokio',
    venue: 'Tokyo Dome · Japón',
    opponentId: 'manny-pacquiao',
    rounds: 6,
    difficulty: 'titan',
    setting: 'ring_walkout',
    headline: 'VELOCIDAD EXTREMA EN EL TOKYO DOME: PACQUIAO AL 100%',
    narrative:
      'Manny Pacquiao regresa más rápido y agresivo que nunca en el Tokyo Dome. Sus combinaciones de cuatro golpes no dejan margen para pestañear.',
    beltName: 'Cinturón Emperador Tokio',
    trainingPointsReward: 5,
    preFightLines: [
      {
        speaker: 'rival',
        speakerName: 'Manny Pacquiao',
        role: 'Zurdo Explosivo',
        mood: 'intense',
        text: 'Entrené diez semanas en las montañas para este desquite. Hoy verás la verdadera velocidad del ciclón.',
      },
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'dramatic',
        text: 'Cuando ataque en ráfaga, no intercambies a ciegas: bloquea, esquiva el cuarto golpe y suelta el Golpe Titán.',
      },
    ],
    preFightChoices: [
      {
        id: 'sonic_speed',
        label: 'Igualar su ritmo eléctrico con presión constante',
        effectLabel: '+20% Poder · +20% Estamina',
        powerDelta: 0.2,
        staminaDelta: 0.2,
        reactionLine:
          'Sales explosivo desde tu esquina con reflejos afilados al máximo.',
      },
      {
        id: 'counter_trap',
        label: 'Preparar trampa de esquive y contragolpe',
        effectLabel: '+25% Defensa · +40% Furia Inicial',
        defenseDelta: 0.25,
        startRage: 40,
        reactionLine:
          'Tu mirada sigue cada movimiento del hombro zurdo de Pacquiao.',
      },
    ],
    victoryLines: [
      {
        speaker: 'rival',
        speakerName: 'Manny Pacquiao',
        role: 'Zurdo Explosivo',
        mood: 'triumph',
        text: 'Eres un verdadero campeón del pueblo. Ahora ve a cerrar la boca de Vance contra Floyd.',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: 'Demasiados golpes rápidos de PacMan. Usa el botón de Guardia para frenar sus combos largos.',
      },
    ],
  },
  {
    chapter: 11,
    act: 4,
    actTitle: 'Acto IV · Guerras de Unificación Suprema',
    title: 'Jaque Mate al Millón',
    venue: 'Allegiant Stadium · Las Vegas',
    opponentId: 'floyd-mayweather',
    rounds: 8,
    difficulty: 'titan',
    setting: 'press',
    headline: 'DUELO DE $100 MILLONES: EL IMPERIO DE VANCE EN JUEGO',
    narrative:
      'La penúltima batalla. Víctor Vance apuesta todo su imperio a una pelea de 8 asaltos frente a la defensa perfecta de Floyd Mayweather Jr. Si ganas hoy, solo quedará el jefe final.',
    beltName: 'Cinturón Diamante $100M',
    trainingPointsReward: 6,
    preFightLines: [
      {
        speaker: 'promoter',
        speakerName: 'Víctor Vance',
        role: 'Promotor Desesperado',
        mood: 'warning',
        text: 'Ocho asaltos, sin excusas. Si logras vencer a Floyd otra vez, me arrodillo… pero sabes que su defensa es imposible durante ocho rounds.',
      },
      {
        speaker: 'rival',
        speakerName: 'Floyd Mayweather Jr.',
        role: 'Money',
        mood: 'intense',
        text: 'Esta vez no voy a dejar huecos. Bienvenido a la escuela de boxeo.',
      },
    ],
    preFightChoices: [
      {
        id: 'guard_breaker',
        label: 'Desgastar su guardia con ganchos y uppercuts pesados',
        effectLabel: '+24% Poder · +35% Furia Inicial',
        powerDelta: 0.24,
        startRage: 35,
        reactionLine:
          'Cada golpe va cargado para partir el escudo defensivo de Mayweather.',
      },
      {
        id: 'marathon_focus',
        label: 'Estrategia de 8 rounds: defensa y estamina ilimitada',
        effectLabel: '+25% Defensa · +28% Estamina',
        defenseDelta: 0.25,
        staminaDelta: 0.28,
        reactionLine:
          'Don Héctor sonríe seguro: "Tenemos pulmones para doce rounds si hace falta."',
      },
    ],
    victoryLines: [
      {
        speaker: 'narrator',
        speakerName: 'Crónica',
        role: 'Narrador',
        mood: 'triumph',
        text: 'El imperio corrupto de Víctor Vance se derrumba entre abucheos. Solo queda un último monstruo en tu camino hacia la inmortalidad.',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: 'No te desesperes buscando un solo golpe. Satura su guardia con 1-2 y ganchos hasta romperla.',
      },
    ],
  },
  {
    chapter: 12,
    act: 4,
    actTitle: 'Acto IV · Guerras de Unificación Suprema',
    title: 'La Corona de los Titanes (Gran Final)',
    venue: 'Wembley Stadium · Londres · Gran Final Indiscutida',
    opponentId: 'mike-tyson',
    rounds: 8,
    difficulty: 'titan',
    setting: 'arena_aftermath',
    headline: 'LA BATALLA FINAL DEL SIGLO: CORONA INDISCUTIDA CLASH OF TITANS',
    narrative:
      'El capítulo definitivo bajo la lluvia de focos en Wembley. Iron Mike Tyson en su forma más letal y peligrosa por los cuatro cinturones unificados. Conquista la gloria eterna.',
    beltName: 'Corona Suprema Clash of Titans',
    trainingPointsReward: 10,
    preFightLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'dramatic',
        text: 'Empezamos en un gimnasio con goteras sin saber si comeríamos mañana… y míranos ahora. Esta es tu última montaña. ¡Haz historia, campeón!',
      },
      {
        speaker: 'rival',
        speakerName: 'Mike Tyson',
        role: 'Titan Supremo',
        mood: 'intense',
        text: 'Todo el planeta está mirando. Sin trucos, sin promotores, solo tú y yo en el centro del ring hasta que uno caiga.',
      },
      {
        speaker: 'player',
        speakerName: 'Tú',
        role: 'Rey del Ring',
        mood: 'triumph',
        text: 'Por mi gente, por mi esquina y por el boxeo… ¡que suene la campana!',
      },
    ],
    preFightChoices: [
      {
        id: 'titan_soul',
        label: 'Desatar el Alma del Titán desde el segundo uno',
        effectLabel: '+25% Poder · +60% Furia Inicial',
        powerDelta: 0.25,
        startRage: 60,
        reactionLine:
          'Los fuegos artificiales iluminan Wembley mientras el público corea tu nombre.',
      },
      {
        id: 'immortal_wall',
        label: 'Templanza de Campeón: máxima guardia y aguante',
        effectLabel: '+30% Defensa · +30% Estamina',
        defenseDelta: 0.3,
        staminaDelta: 0.3,
        reactionLine:
          'Tus ojos no parpadean frente a Iron Mike. Estás listo para la guerra definitiva.',
      },
    ],
    victoryLines: [
      {
        speaker: 'announcer',
        speakerName: 'Voz del Ring',
        role: 'Presentador Oficial',
        mood: 'triumph',
        text: '¡Y EL NUEVO… INDISCUTIDO… REY SUPREMO DEL BOXEO MUNDIAL! ¡CLASH OF TITANS TIENE UN MONARCA ETERNO!',
      },
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'triumph',
        text: '¡Lo logramos, hijo! ¡Nadie volverá a dudar de nosotros jamás! ¡El mundo es tuyo!',
      },
    ],
    defeatLines: [
      {
        speaker: 'coach',
        speakerName: 'Don Héctor',
        role: 'Tu Entrenador',
        mood: 'warning',
        text: '¡Estuviste a centímetros de la gloria! Mejora tus atributos en el Campamento y vuelve a la Gran Final.',
      },
    ],
  },
];

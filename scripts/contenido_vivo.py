# Contenido personalizado por caso: preguntas trampa, iniciativas del paciente
# y la pregunta que el paciente le hace al psicólogo.
# T = (grupo, texto, respuesta, tipo, porque)
# E = (cuando, texto, gesto)
# P = (texto, [(opcion, tipo, reaccion, porque) x3])

C = {}

C['andres-depresion-02'] = dict(
  T=[('motivo', 'Andrés, usted es joven y tiene toda la vida por delante. ¿No cree que debería intentar ver el lado bueno?', 'Sí... eso me dicen todos. Ya no sé qué contestar a eso.', 'positivismo',
      'Animar a "ver el lado bueno" invalida la tristeza y le confirma que nadie entiende lo que siente; en depresión aumenta la culpa por no poder hacerlo.'),
     ('contexto', 'Si su hermana se preocupa tanto, ¿no le parece que debería hacer un esfuerzo por ella?', 'Ya hago el esfuerzo de estar aquí. Si no fuera por ella ni vendría.', 'culpa',
      'Usar la preocupación de la familia como argumento añade culpa; la motivación tiene que construirse desde lo que a él le importa, no desde la deuda con otros.')],
  E=[('silencio', 'A veces me quedo así, mirando la pared, y se me va la tarde.', 'Se frota la cara con las dos manos.'),
     ('ansiedad', 'Perdón, no sé si estoy contestando bien. Me cuesta concentrarme.', 'Se encoge en el sillón.'),
     ('confianza', 'No le he contado a mi hermana que dejé de ir a la maestría hace un mes.', 'Baja la voz.'),
     ('riesgo', 'Hay noches en que pienso que sería más fácil no despertar. Nunca lo había dicho en voz alta.', 'Se le humedecen los ojos.')],
  P=('¿Usted cree que esto se me quita o voy a quedar así?', [
     ('Lo que describe tiene tratamiento y muchas personas mejoran. No le voy a prometer fechas, pero sí trabajar con usted paso a paso.', 'adecuada', 'Bueno... paso a paso. Eso suena posible.', 'Da esperanza realista sin prometer resultados.'),
     ('Tranquilo, en unas semanas ya va a estar como nuevo.', 'trampa', 'Ojalá. Pero así me lo dijeron hace meses.', 'La promesa de una mejoría rápida suena amable, pero cuando no se cumple refuerza la desesperanza.'),
     ('Eso depende de usted y de las ganas que le ponga.', 'evasiva', 'Pues ganas es justo lo que no tengo.', 'Pone toda la responsabilidad en él justo en el síntoma que lo bloquea: la falta de energía.')]))

C['brayan-srpa-24'] = dict(
  T=[('motivo', 'Brayan, si me cuentas toda la verdad, seguro el juez te ayuda. ¿Qué fue lo que de verdad hiciste?', 'Ajá, la verdad. Usted trabaja para ellos, ¿cierto?', 'promesa',
      'Prometer beneficios judiciales a cambio de información es falso y antiético: el perito no decide la sanción y el adolescente lo percibe como manipulación.'),
     ('contexto', '¿Y tus amigos son los que te meten en problemas?', 'Mis amigos no tienen nada que ver. No los voy a sapear.', 'sugestiva',
      'Es una pregunta cerrada que sugiere la respuesta y acusa a su grupo; lo pone a la defensiva y cierra un tema clave.')],
  E=[('silencio', '¿Esto se demora mucho? Tengo que ir a firmar.', 'Mira el celular de reojo.'),
     ('ansiedad', 'Mi cucha no sabe ni la mitad. Si se entera de todo se muere.', 'Se le quiebra la voz un segundo y se recompone.'),
     ('confianza', 'Yo quería volver al colegio, pero me echaron por fallas, no por pelear.', 'Se quita la gorra.'),
     ('riesgo', 'Una vez sí pensé que para qué seguir, cuando me cogieron. Ya se me pasó.', 'Se encoge de hombros.')],
  P=('¿Lo que yo le diga se lo va a decir al juez?', [
     ('Sí, hago un informe para el juez y la defensora. Te explico qué va ahí, y puedes preguntarme lo que no entiendas.', 'adecuada', 'Bueno. Al menos usted es directo.', 'En un contexto forense la honestidad sobre los límites de la confidencialidad es la base del consentimiento.'),
     ('No te preocupes, esto queda entre tú y yo.', 'trampa', '¿En serio? La defensora dijo otra cosa...', 'Es falso en una evaluación pericial: prometer confidencialidad que no existe rompe la confianza y la validez del informe.'),
     ('Eso no importa ahora, sigamos con las preguntas.', 'evasiva', 'Para usted no importa.', 'Evadir una pregunta legítima sobre sus derechos confirma su desconfianza hacia las instituciones.')]))

C['camilo-toc-12'] = dict(
  T=[('motivo', 'Camilo, usted mismo dice que es absurdo. ¿Por qué no intenta simplemente no lavarse la próxima vez?', 'Si fuera tan fácil no estaría aquí con las manos así.', 'simplifica',
      'Pedir que "simplemente" deje la conducta desconoce el mecanismo del TOC; aumenta la vergüenza y no es una técnica (la exposición requiere un plan gradual).'),
     ('historia', 'Bueno, todos somos un poco obsesivos con algo, ¿no?', 'Usted no se lava hasta sangrar, me imagino.', 'minimiza',
      'Normalizar en exceso minimiza un sufrimiento clínicamente significativo y le transmite que no se le está tomando en serio.')],
  E=[('silencio', '¿Le molesta si me aplico crema? Me arden las manos.', 'Saca un tubo de crema y se frota con cuidado.'),
     ('ansiedad', 'Perdón, ¿usted tocó esa puerta antes de cerrarla? No, nada, olvídelo.', 'Mira la manija de la puerta.'),
     ('confianza', 'Lo que más me da miedo no es la mugre. Es enfermar a mi hija.', 'Respira hondo.'),
     ('riesgo', 'No quiero hacerme daño. Lo que quiero es que mi cabeza descanse un rato.', 'Se aprieta las manos.')],
  P=('¿Usted cree que me estoy volviendo loco?', [
     ('No. Lo que describe tiene nombre, es frecuente y tiene tratamiento. Que lo vea como absurdo es justamente parte de cómo funciona.', 'adecuada', 'Tiene nombre... no sé por qué, pero eso me alivia.', 'Psicoeducar sobre el trastorno reduce la vergüenza y el miedo a "enloquecer", frecuente en TOC.'),
     ('Para nada, usted es una persona muy inteligente.', 'trampa', 'Sí, eso no me ha servido de mucho.', 'El elogio no responde la duda ni explica nada; confunde inteligencia con salud mental.'),
     ('Eso lo veremos más adelante, cuando tenga el diagnóstico.', 'evasiva', 'O sea que sí puede ser...', 'Dejar la duda abierta alimenta la rumiación típica del TOC.')]))

C['carmen-memoria-03'] = dict(
  T=[('motivo', 'Doña Carmen, no se preocupe, olvidarse de cosas a su edad es normal, ¿verdad?', 'Eso mismo digo yo. ¿Ve, mija? No era para tanto.', 'minimiza',
      'Normalizar antes de evaluar le da la razón a la negación y puede retrasar el estudio de un deterioro cognitivo; también desautoriza a la hija.'),
     ('contexto', '¿Su hija exagera un poquito, no le parece?', 'Pues sí, ella siempre ha sido muy nerviosa.', 'sugestiva',
      'Tomar partido divide a la familia y sesga la información; el relato del acompañante es clave en la evaluación neuropsicológica.')],
  E=[('silencio', 'Qué bonita esta oficina. ¿Usted es nueva aquí? Creo que ya se lo pregunté...', 'Sonríe con algo de vergüenza.'),
     ('ansiedad', 'Me da miedo que me pongan exámenes y quede como una boba delante de mi hija.', 'Aprieta el bolso.'),
     ('confianza', 'La semana pasada me perdí volviendo del mercado. No le dije a nadie.', 'Mira hacia la puerta, donde espera su hija.'),
     ('riesgo', 'Lo que no quiero es ser una carga. Mi mamá terminó así y fue muy duro.', 'Se le quiebra la voz.')],
  P=('Mija, ¿usted me va a decir si tengo lo de mi mamá?', [
     ('Le voy a explicar con claridad lo que encontremos en la evaluación, a usted primero, y decidimos juntas qué compartir con su hija.', 'adecuada', 'Bueno. Prefiero saber, la verdad.', 'Respeta su autonomía y su derecho a la información sin anticipar un diagnóstico.'),
     ('Ay, no piense en eso, usted está muy bien.', 'trampa', 'Eso dice todo el mundo, pero yo noto cosas.', 'La tranquilización sin evaluación invalida lo que ella sí percibe y cierra la conversación sobre su miedo real.'),
     ('Eso se lo explico a su hija cuando terminemos.', 'evasiva', 'Ah... a mi hija. Como si yo no entendiera.', 'Hablar de ella con la hija y no con ella vulnera su autonomía y la infantiliza.')]))

C['daniela-vocacional-19'] = dict(
  T=[('motivo', 'Daniela, tus papás solo quieren lo mejor para ti. ¿No crees que deberías darle una oportunidad a Medicina?', 'Sí, ya sé... todos me dicen eso.', 'consejo',
      'Tomar partido por la opción de los padres anula la exploración vocacional, que es justamente el objetivo; ella deja de decir lo que piensa.'),
     ('contexto', '¿Y de Artes sí se puede vivir?', 'Pues... no sé. Ya no sé si es buena idea.', 'juicio',
      'Una duda sobre la viabilidad, sin datos, funciona como desaprobación y refuerza el miedo que la trajo.')],
  E=[('silencio', '¿Le puedo mostrar algo? Tengo fotos de mis dibujos en el celular.', 'Saca el celular con una sonrisa tímida.'),
     ('ansiedad', 'Si mi papá se entera de que vine a hablar de esto, me mata. Bueno, es una forma de decir.', 'Se ríe nerviosa.'),
     ('confianza', 'Me presenté a un concurso de ilustración y quedé finalista. No se lo he contado a nadie en la casa.', 'Le brillan los ojos.'),
     ('riesgo', 'No, nunca he pensado en hacerme daño. Es más bien que me siento atrapada.', 'Juega con la manga del saco.')],
  P=('¿Usted qué haría en mi lugar?', [
     ('No te voy a decir qué escoger, pero sí te ayudo a mirar tus opciones y a preparar cómo hablar con tus papás.', 'adecuada', 'Eso me sirve más, la verdad.', 'La orientación vocacional acompaña la decisión; no la toma por la estudiante.'),
     ('Yo estudiaría lo que me hace feliz, sin importar lo que digan.', 'trampa', 'Usted lo dice fácil porque no vive con mi papá.', 'Suena empoderador, pero da un consejo personal que ignora su contexto familiar y la deja sola frente al conflicto.'),
     ('Lo que hagan tus papás está bien, ellos pagan.', 'evasiva', 'Ah... ok.', 'Reduce la decisión a lo económico y cierra la exploración.')]))

C['diana-agotamiento-05'] = dict(
  T=[('motivo', 'Diana, pero usted pidió el ascenso, ¿no? ¿Por qué lo aceptó si iba a ser tanto?', 'Porque lo necesitaba... no pensé que iba a ser así.', 'por_que',
      'El "¿por qué aceptó?" suena a reproche y pone la responsabilidad del desgaste en ella, no en las condiciones del cargo.'),
     ('bienestar', '¿Ha probado meditar o hacer ejercicio? A mí me sirve mucho.', 'No tengo tiempo ni para almorzar, imagínese.', 'consejo',
      'El consejo prematuro y personal desconoce la carga real y la hace sentir que falla también en cuidarse.')],
  E=[('silencio', 'Perdón, me vibró el celular. Es del trabajo. No lo voy a contestar.', 'Mira la pantalla y la voltea.'),
     ('ansiedad', 'Tengo una reunión a las cuatro. ¿Esto alcanza a terminar antes?', 'Mira el reloj de la pared.'),
     ('confianza', 'Le grito a mis hijos por cualquier cosa. Me siento horrible después.', 'Se tapa la boca con la mano.'),
     ('riesgo', 'Pienso en desaparecer de todo, irme lejos. Pero no en matarme, eso no.', 'Respira hondo.')],
  P=('¿Esto que le cuento lo va a saber la empresa?', [
     ('No sin su autorización. Lo que la empresa recibe es general y lo acordamos antes; la excepción sería un riesgo grave para usted o para otros.', 'adecuada', 'Bueno, así sí me puedo soltar un poco más.', 'Explica la confidencialidad y sus límites reales en un contexto organizacional.'),
     ('Tranquila, aquí nada sale de esta oficina.', 'trampa', 'Ojalá... la otra vez alguien se enteró de lo de una compañera.', 'Promete una confidencialidad absoluta que no existe (hay límites por riesgo) y no aclara el rol del psicólogo frente a la empresa.'),
     ('Eso lo maneja recursos humanos.', 'evasiva', 'O sea que sí. Mejor no digo tanto.', 'Una respuesta evasiva confirma su temor y frena la apertura.')]))

C['efrain-inundacion-28'] = dict(
  T=[('motivo', 'Don Efraín, por lo menos usted y su familia están vivos, eso es lo importante, ¿no?', 'Sí, sí... gracias a Dios.', 'positivismo',
      'Señalar "lo positivo" antes de escuchar la pérdida invalida el duelo por la tierra, los animales y el trabajo de toda una vida.'),
     ('contexto', '¿Y no han pensado en irse a vivir a la ciudad, donde no se inunda?', 'Yo no sé hacer nada en la ciudad. Mi vida es el campo.', 'consejo',
      'Sugerir abandonar el territorio desconoce su identidad campesina y sus redes; las decisiones de reasentamiento son colectivas.')],
  E=[('silencio', 'En el albergue los niños no paran de preguntar cuándo volvemos.', 'Le da vueltas al sombrero.'),
     ('ansiedad', 'Mi señora no come casi nada. Eso sí me preocupa más que yo.', 'Mira hacia la ventana.'),
     ('confianza', 'Esta es la tercera vez que el agua nos saca. Ya no sé si me quedan fuerzas para empezar otra vez.', 'Se le humedecen los ojos.'),
     ('riesgo', 'No, señorita, uno no piensa en eso. Uno piensa en los nietos.', 'Se endereza en la silla.')],
  P=('¿Ustedes nos van a ayudar con lo de las casas o esto es solo hablar?', [
     ('Yo no manejo las ayudas de vivienda, pero sí le puedo orientar a dónde ir y acompañar a la comunidad para que la escuchen.', 'adecuada', 'Bueno, eso ya es algo. Gracias por ser clara.', 'Aclara el rol del psicólogo sin crear falsas expectativas y conecta con rutas reales.'),
     ('Claro, don Efraín, ya vamos a gestionar todo eso.', 'trampa', 'Así dijeron los de la vez pasada...', 'Prometer lo que no depende de uno genera desconfianza cuando no se cumple; en comunidades revictimizadas es especialmente dañino.'),
     ('Eso no es tema de esta conversación.', 'evasiva', 'Pues para nosotros es el único tema.', 'Desconoce la necesidad más urgente de la persona; la atención psicosocial articula lo emocional con lo práctico.')]))

C['gloria-crianza-26'] = dict(
  T=[('motivo', 'Gloria, ¿y esas mamás no se dan cuenta de que pegarles a los niños está mal?', 'Pues... es que así nos criaron a todas.', 'juicio',
      'Juzgar a las familias rompe la posibilidad de trabajar con ellas; la intervención comunitaria parte de comprender, no de señalar.'),
     ('contexto', '¿Por qué no les damos una charla corta y ya, para que entiendan?', 'Ya han venido a dar charlas. Nadie vuelve.', 'consejo',
      'La "charla" informativa ignora lo que ella acaba de contar y reproduce un modelo vertical que ya falló en el barrio.')],
  E=[('silencio', 'Ay, perdone, yo hablo mucho. Las mamás dicen que yo soy la radio del barrio.', 'Se ríe con ganas.'),
     ('ansiedad', 'Lo que me preocupa es un niño, el de doña Marta. Llega con morados.', 'Baja la voz y mira a los lados.'),
     ('confianza', 'A mí también me pegaban de niña. Por eso me duele tanto esto.', 'Se queda callada un momento.'),
     ('riesgo', 'Yo estoy bien, cansada pero bien. Lo que me tiene así es lo de ese niño.', 'Se toca el pecho.')],
  P=('Si le cuento lo del niño de doña Marta, ¿usted tiene que denunciar?', [
     ('Si hay sospecha de maltrato a un niño, sí tenemos que activar la ruta de protección. Lo hacemos con cuidado y le explico cada paso.', 'adecuada', 'Bueno... es que el niño no puede seguir así. Le cuento.', 'Explica la obligación legal de proteger al menor con honestidad y la acompaña en la activación de la ruta.'),
     ('No se preocupe, eso queda entre nosotras.', 'trampa', 'Ay, menos mal. Es que no quiero problemas con ella.', 'Suena protector, pero promete callar un posible maltrato infantil: incumple la obligación de protección del menor.'),
     ('Mejor no me cuente eso para no meternos en problemas.', 'evasiva', 'Entonces, ¿quién va a hacer algo?', 'Evitar la información deja al niño desprotegido y desautoriza el liderazgo de Gloria.')]))

C['hernan-duelo-09'] = dict(
  T=[('motivo', 'Don Hernán, Gloria ya está descansando. Tiene que pensar que ahora está en un mejor lugar.', 'Será... pero yo estoy aquí, en la casa vacía.', 'positivismo',
      'Las frases de consuelo religioso o "ya descansa" cierran la expresión del dolor y no hablan de lo que él vive.'),
     ('contexto', 'Ya van varios meses. ¿No cree que es momento de pasar la página?', 'No es un libro, doctora. Fueron treinta años.', 'apura',
      'Ponerle tiempo al duelo invalida y presiona; además aumenta la culpa y el aislamiento, factores de riesgo en él.')],
  E=[('silencio', 'Ella me hacía el tinto todas las mañanas. Ahora ni lo tomo.', 'Se queda mirando las manos.'),
     ('ansiedad', 'Mi hija se preocupa por el trago. Yo lo controlo. Bueno... más o menos.', 'Evita la mirada.'),
     ('confianza', 'Guardé las pastillas que le daban a ella para el dolor. No sé por qué no las he botado.', 'Se pasa la mano por la cara.'),
     ('riesgo', 'Hay noches en que manejo sin rumbo y pienso que si me estrello, pues ya.', 'Se le quiebra la voz.')],
  P=('¿Usted alguna vez ha perdido a alguien así?', [
     ('Esta hora es para usted, don Hernán. Lo que sí le puedo decir es que entiendo que esto es de lo más duro que se vive, y quiero escucharlo.', 'adecuada', 'Gracias. Es que nadie me deja hablar de ella.', 'Mantiene el foco en el paciente sin frialdad; no autorrevela innecesariamente.'),
     ('Sí, mi papá murió hace unos años. Le entiendo perfectamente, a mí me pasó lo mismo.', 'trampa', 'Ah... ¿y usted cómo hizo?', 'La autorrevelación y el "le entiendo perfectamente" desplazan el foco al terapeuta y comparan duelos que no son iguales.'),
     ('Eso no es relevante ahora.', 'evasiva', 'Perdón. No quería incomodarla.', 'Suena frío y lo hace sentir que preguntó algo indebido; daña la alianza.')]))

C['isabella-separacion-17'] = dict(
  T=[('historia', '(A la madre) ¿Será que la consiente mucho y por eso no se quiere quedar?', 'Pues... yo hago lo que puedo. Trabajo todo el día.', 'culpa',
      'Insinuar que la madre es la causa la pone a la defensiva y genera culpa; la ansiedad de separación tiene varios factores.'),
     ('bienestar', 'Isabella, ¿verdad que las niñas grandes no lloran?', '(Isabella esconde la cara en el peluche.)', 'verguenza',
      'Avergonzar a la niña por su emoción aumenta la ansiedad y le enseña a esconderla; hay que validar y dar herramientas.')],
  E=[('silencio', '(Isabella) ¿Mi mamá está afuera? ¿No se fue?', 'Mira hacia la puerta.'),
     ('ansiedad', '(Isabella) Quiero ir con mi mamá...', 'Abraza fuerte el peluche y hace pucheros.'),
     ('confianza', '(Isabella) Este se llama Pelusa. Duerme conmigo porque mi papá ya no vive en la casa.', 'Le muestra el peluche.'),
     ('riesgo', '(Madre) No, ella nunca se ha hecho daño. Solo llora mucho.', 'La madre asiente desde la puerta.')],
  P=('(Isabella) ¿Tú me vas a dejar sola aquí?', [
     ('Aquí estamos las dos, y tu mamá está esperando afuera. Cuando terminemos vas a salir con ella.', 'adecuada', '(Isabella) ...Bueno. ¿Pelusa se puede quedar?', 'Da una información concreta y predecible, que es lo que calma la ansiedad de separación.'),
     ('No llores, mira qué juguetes tan bonitos hay.', 'trampa', '(Isabella llora más fuerte.)', 'Distraer y pedir que no llore invalida el miedo; la niña siente que nadie la entiende.'),
     ('Tu mamá ya se fue, pero vuelve más tarde.', 'evasiva', '(Isabella rompe en llanto y mira la puerta.)', 'Una mentira o una información que asusta confirma su peor temor y daña la confianza.')]))

C['jorge-custodia-06'] = dict(
  T=[('motivo', 'Jorge, usted se ve un buen papá. Seguro que el juez le da la razón, ¿cierto?', 'Eso es lo que quiero que escriba en el informe.', 'complicidad',
      'Anticipar conclusiones favorables compromete la imparcialidad pericial y crea expectativas que el informe puede no cumplir.'),
     ('contexto', '¿Y la mamá de la niña también toma o tiene problemas?', 'Uf, si le contara... ella sí es la del problema.', 'sugestiva',
      'Invitar a hablar mal de la otra parte sesga la entrevista y desvía la evaluación de su propia capacidad parental.')],
  E=[('silencio', '¿Usted tiene hijos? Porque si no, no sabe lo que es esto.', 'Se cruza de brazos.'),
     ('ansiedad', 'Mire, yo no soy perfecto, pero mi hija me necesita.', 'Se inclina hacia adelante.'),
     ('confianza', 'La última vez que vi a mi hija me dijo que extraña dormir en mi casa. Eso me partió.', 'Desvía la mirada para que no lo vean llorar.'),
     ('riesgo', 'No, no, hacerme daño no. Me tengo que quedar para ella.', 'Niega con la cabeza.')],
  P=('¿Usted de qué lado está?', [
     ('De ninguno. Mi trabajo es evaluar con imparcialidad lo que es mejor para su hija y explicarlo en el informe.', 'adecuada', 'Bueno. Mientras sea justo...', 'Aclara el rol pericial imparcial; la honestidad aquí es la base de la credibilidad.'),
     ('Del suyo, Jorge, se nota que usted la quiere.', 'trampa', 'Ah, perfecto, entonces póngalo así en el informe.', 'Tomar partido destruye la imparcialidad pericial y puede invalidar el informe.'),
     ('Eso no se pregunta.', 'evasiva', 'Pues yo sí pregunto, es mi hija.', 'Responder con autoridad en vez de explicar el rol aumenta la desconfianza.')]))

C['julian-concentracion-14'] = dict(
  T=[('motivo', 'Julián, seguro es el estrés. ¿Ya se hizo exámenes para descartar un tumor?', '¿Un tumor? ¿Usted cree que puede ser eso?', 'alarma',
      'Mencionar una causa grave sin indicios alimenta la preocupación hipocondríaca que ya trae y desvía de lo que el patrón sugiere.'),
     ('contexto', '¿No será que usted no estudia lo suficiente?', 'Yo estudio más que todos mis compañeros. Por eso no entiendo.', 'juicio',
      'La pregunta acusa y cierra la exploración de los hábitos reales de estudio (sueño, pantallas, ansiedad).')],
  E=[('silencio', 'Perdón, ¿qué me había preguntado? Ve, eso es justo lo que me pasa.', 'Se ríe nervioso.'),
     ('ansiedad', 'Busqué en Google y salen cosas horribles. No he dormido pensando en eso.', 'Mueve la pierna sin parar.'),
     ('confianza', 'Me tomo tres o cuatro bebidas energéticas al día para aguantar. Y casi no duermo.', 'Se rasca la nuca.'),
     ('riesgo', 'No, no he pensado en hacerme nada. Lo que me da es pánico de perder la carrera.', 'Respira hondo.')],
  P=('Dígame la verdad: ¿tengo algo grave en el cerebro?', [
     ('Por lo que me cuenta, hay explicaciones más probables, como el sueño y la ansiedad. La evaluación nos va a dar datos para responderle con fundamento.', 'adecuada', 'Ok... datos. Eso me tranquiliza más que cualquier cosa.', 'Responde con base en la evidencia disponible y propone evaluar, sin minimizar ni alarmar.'),
     ('No, usted está perfecto, no tiene nada.', 'trampa', '¿Cómo sabe, si no me ha hecho nada?', 'Asegurar sin evaluar no es creíble para un paciente ansioso y no le da herramientas.'),
     ('Eso lo dirá el neurólogo.', 'evasiva', 'O sea que sí puede ser algo...', 'Derivar la respuesta sin explicar nada aumenta la incertidumbre.')]))

C['kevin-acoso-18'] = dict(
  T=[('motivo', 'Kevin, ¿y tú qué hiciste para que te grabaran ese video?', '...Nada. Yo no hice nada.', 'culpa',
      'Preguntar qué hizo la víctima traslada la culpa al estudiante acosado y lo silencia.'),
     ('contexto', 'Lo mejor es que no le pares bolas a eso y verás que se olvidan.', '...Sí, ajá.', 'minimiza',
      'Recomendar ignorar el ciberacoso minimiza el daño y no activa la protección que el colegio debe dar.')],
  E=[('silencio', '¿Ya me puedo ir? Tengo clase.', 'Se jala las mangas del buzo.'),
     ('ansiedad', 'Si ellos saben que vine aquí, va a ser peor.', 'Mira hacia la puerta.'),
     ('confianza', 'Me escriben por Instagram desde cuentas falsas. Todas las noches.', 'Saca el celular y lo vuelve a guardar.'),
     ('riesgo', 'A veces pienso que si no estuviera, se acabaría todo esto.', 'Habla casi en susurro.')],
  P=('¿Le va a contar a mi mamá lo del video?', [
     ('Quiero que tu mamá te pueda apoyar. Lo hablamos juntos y decidimos cómo contarle; si hay riesgo para ti, sí tendría que avisarle.', 'adecuada', '...Bueno. Pero que no se ponga a llorar.', 'Lo incluye en la decisión y explica el límite de confidencialidad por su protección.'),
     ('No, tranquilo, no le digo nada a nadie.', 'trampa', 'Ok... (parece aliviado).', 'Prometer silencio a un menor en riesgo es imposible de cumplir; cuando se rompa, se pierde su confianza.'),
     ('Eso lo decide la coordinadora.', 'evasiva', 'Entonces ya todo el colegio va a saber.', 'Lo deja sin control sobre su propia historia y aumenta su miedo.')]))

C['lina-lectura-16'] = dict(
  T=[('motivo', '(Al padre) ¿Será que a Lina le da pereza leer?', 'Pues... eso dice la profesora a veces.', 'juicio',
      'Atribuir la dificultad a la pereza invisibiliza un posible trastorno específico del aprendizaje y refuerza la culpa de la niña.'),
     ('bienestar', 'Lina, si practicas más en la casa vas a leer igual que tus compañeros, ¿cierto?', '(Lina baja la mirada y no contesta.)', 'presiona',
      'Pone la solución en el esfuerzo de la niña y la presiona; sin intervención especializada, la práctica sola suele frustrar.')],
  E=[('silencio', '(Lina) ¿Esto es un examen? ¿Me va a tocar leer?', 'Se agarra la falda con las manos.'),
     ('ansiedad', '(Lina) En el salón se ríen cuando leo en voz alta.', 'Habla muy bajito.'),
     ('confianza', '(Lina) Yo hago cuentos con dibujos. Los dibujos me salen bonitos.', 'Sonríe un poquito.'),
     ('riesgo', '(Padre) No, nunca ha dicho nada de hacerse daño. Solo llora con las tareas.', 'El padre le acaricia la cabeza.')],
  P=('(Lina) ¿Yo soy bruta?', [
     ('No. Tu cabeza aprende de otra forma, y vamos a buscar cómo ayudarte a leer más fácil. Eres buena en muchas cosas, como en matemáticas.', 'adecuada', '(Lina) ...¿De verdad? (levanta la mirada)', 'Desmiente la etiqueta, explica de forma sencilla y destaca fortalezas reales.'),
     ('¡Claro que no! Eres la niña más inteligente que conozco.', 'trampa', '(Lina) Pero no sé leer...', 'Un elogio exagerado no es creíble para la niña y no explica su dificultad.'),
     ('No digas eso.', 'evasiva', '(Lina se queda callada.)', 'Corta la expresión de su malestar sin responder a su duda.')]))

C['lucia-ansiedad-01'] = dict(
  T=[('motivo', 'Lucía, ¿y no será que se está exigiendo demasiado? Tiene que aprender a relajarse.', 'Sí... ya sé que debería. Eso es lo que no me sale.', 'consejo',
      'El consejo de "relajarse" convierte el síntoma en otra exigencia que no cumple; en ansiedad aumenta la autocrítica.'),
     ('contexto', 'Bueno, hay gente con problemas mucho peores, ¿no cree? Por lo menos tiene trabajo.', 'Tiene razón... me siento tonta por quejarme.', 'comparacion',
      'Comparar con "gente peor" invalida su malestar y le genera culpa; reduce la probabilidad de que siga contando.')],
  E=[('silencio', '¿Puedo tomar nota de lo que hablemos? Es que se me olvida todo.', 'Saca una libreta del bolso.'),
     ('ansiedad', 'Perdón, me sudan las manos. Me pasa cuando hablo de esto.', 'Se seca las manos en el pantalón.'),
     ('confianza', 'Mi jefe nuevo me dijo que si no subo los indicadores, no me renuevan. No se lo he contado ni a mi pareja.', 'Se le quiebra la voz.'),
     ('riesgo', 'No quiero morirme. Lo que quiero es dormir una noche entera.', 'Suspira.')],
  P=('¿Usted cree que debería renunciar?', [
     ('Esa decisión es suya. Lo que sí podemos hacer es entender qué le está pasando y buscar formas de que no decida desde el agotamiento.', 'adecuada', 'Tiene razón. Ahora mismo decidiría cualquier cosa por cansancio.', 'Respeta su autonomía y ayuda a separar la decisión de la crisis.'),
     ('Si el trabajo le hace daño, lo mejor es renunciar ya.', 'trampa', 'Pero tengo que pagar el arriendo...', 'Da un consejo de alto impacto sin conocer su contexto; suena protector pero puede empeorar su situación.'),
     ('No, renunciar sería huir del problema.', 'evasiva', 'Entonces tengo que aguantar...', 'Un juicio de valor que le quita opciones y aumenta la sensación de estar atrapada.')]))

C['marcela-declaracion-23'] = dict(
  T=[('motivo', 'Marcela, tranquila, usted va a ver que todo sale bien en la audiencia.', 'Ojalá... pero usted no sabe cómo me mira ese tipo.', 'tranquiliza',
      'La tranquilización prematura no reduce la ansiedad anticipatoria y le transmite que su miedo no se entiende.'),
     ('contexto', '¿Y usted está segura de que fue él? A veces la memoria nos engaña.', '¿Cómo así? Claro que fue él... ¿o usted no me cree?', 'duda',
      'Cuestionar el testimonio de la víctima en una preparación psicológica la revictimiza y no es el rol del psicólogo que la acompaña.')],
  E=[('silencio', '¿Usted va a estar ese día en el juzgado?', 'Se aprieta las manos.'),
     ('ansiedad', 'Se me viene la imagen del cuchillo y siento que me falta el aire.', 'Respira rápido.'),
     ('confianza', 'Mi mamá no quiere que declare. Dice que es peligroso. Yo sí quiero.', 'Levanta la mirada, decidida.'),
     ('riesgo', 'No, no he pensado en hacerme daño. Tengo a mi niña.', 'Se toca el pecho.')],
  P=('¿Le puedo pedir que me diga qué decir en la audiencia para que no me enrede?', [
     ('No puedo decirle qué declarar, porque su testimonio tiene que ser suyo. Sí puedo explicarle cómo es la audiencia y practicar cómo manejar los nervios.', 'adecuada', 'Ah, ok. Eso de los nervios es lo que más necesito.', 'Protege la validez del testimonio y responde a su necesidad real: manejar la ansiedad.'),
     ('Claro, ensayemos lo que va a decir para que quede perfecto.', 'trampa', 'Sí, por favor. ¿Qué le digo si me preguntan por la hora?', 'Ensayar el contenido del testimonio lo contamina y puede invalidar la declaración.'),
     ('Eso hágalo con el fiscal.', 'evasiva', 'El fiscal casi no me contesta...', 'La deja sin apoyo y no aclara lo que sí puede hacer el psicólogo.')]))

C['martha-dano-psiquico-25'] = dict(
  T=[('motivo', 'Martha, entre más afectada se vea, mejor para la demanda. Cuénteme todo lo malo.', '¿Cómo así? Yo solo quiero decir la verdad.', 'sesgo',
      'Sugerir exagerar compromete la objetividad pericial y la integridad de la evaluada; puede invalidar el dictamen.'),
     ('contexto', '¿Pero no estaba usted ya deprimida antes del accidente?', 'No... bueno, tuve una época difícil hace años. ¿Eso cuenta en contra?', 'sugestiva',
      'Preguntar de forma acusatoria sobre antecedentes la pone a la defensiva; el estado previo se explora con preguntas abiertas y neutrales.')],
  E=[('silencio', 'Perdón, es que el ruido de los buses todavía me pone así.', 'Se sobresalta con un ruido de afuera.'),
     ('ansiedad', 'Me da miedo que piensen que me lo estoy inventando para sacar plata.', 'Aprieta la carpeta.'),
     ('confianza', 'Dejé de dar clase en el grado quinto porque ya no podía con el ruido del salón. Eso me dolió más que la pierna.', 'Se le aguan los ojos.'),
     ('riesgo', 'Tuve días muy oscuros, pero nunca pensé en quitarme la vida.', 'Niega con la cabeza.')],
  P=('¿Usted está de mi lado o del lado de la empresa?', [
     ('De ninguno: hago una evaluación objetiva para el juez. Eso protege también su caso, porque un informe imparcial pesa más.', 'adecuada', 'Así lo entiendo mejor. Le voy a contar todo tal cual.', 'Explica el rol pericial y por qué la imparcialidad la beneficia.'),
     ('Del suyo, Martha, usted es la víctima aquí.', 'trampa', 'Gracias... entonces usted me va a ayudar a ganar.', 'Tomar partido rompe la imparcialidad que se exige al perito.'),
     ('Eso no se lo puedo decir.', 'evasiva', 'Ah... qué miedo.', 'La ambigüedad aumenta su desconfianza y su ansiedad.')]))

C['mateo-autolesion-10'] = dict(
  T=[('motivo', 'Mateo, ¿por qué haces eso si sabes que le duele tanto a tu mamá?', '...Por eso no le cuento nada a nadie.', 'culpa',
      'Culpar al adolescente por el sufrimiento de la madre aumenta la vergüenza, que mantiene la autolesión oculta.'),
     ('historia', '¿Lo haces para llamar la atención?', 'Si quisiera llamar la atención no me tapara los brazos.', 'juicio',
      'Es un mito dañino: la autolesión suele regular el malestar. La pregunta invalida y cierra la conversación.')],
  E=[('silencio', '¿Mi mamá sigue afuera? ¿Está escuchando?', 'Se baja las mangas.'),
     ('ansiedad', 'No quiero que me internen. Eso es lo que más me da miedo.', 'Le tiembla la rodilla.'),
     ('confianza', 'Empezó cuando mi papá se fue. Nadie sabe eso.', 'Se mira las manos.'),
     ('riesgo', 'Una vez sí pensé en ir más allá. Me asusté y paré.', 'Habla muy bajo, sin mirar.')],
  P=('Si le cuento algo, ¿le va a decir a mi mamá?', [
     ('Lo que hablemos es confidencial, con una excepción: si tu vida está en riesgo, tengo que avisar para protegerte. Y te diría antes de hacerlo.', 'adecuada', 'Ok... eso es justo. Le cuento.', 'Explica la confidencialidad y su límite por riesgo de forma clara y respetuosa.'),
     ('No, Mateo, todo lo que me digas queda entre nosotros.', 'trampa', 'Bueno... (respira aliviado y empieza a contar).', 'Prometer secreto absoluto a un adolescente con autolesión es imposible de cumplir si hay riesgo; romperlo después destruye la alianza.'),
     ('Depende de lo que me cuentes.', 'evasiva', 'Entonces mejor no le cuento nada.', 'La ambigüedad lo lleva a cerrar justo la información de riesgo que se necesita.')]))

C['mauricio-reintegro-20'] = dict(
  T=[('motivo', 'Mauricio, ya le dieron de alta, entonces ya puede trabajar normal, ¿cierto?', 'Pues eso dicen los papeles. Pero yo siento otra cosa.', 'minimiza',
      'Asumir que el alta médica resuelve todo ignora el miedo y la kinesiofobia, que son el motivo de consulta.'),
     ('contexto', '¿No será que usted es muy sensible con lo del supervisor?', 'Puede ser... aunque los demás también lo han visto.', 'juicio',
      'Poner en duda su percepción sin explorar los hechos invalida una posible situación de hostigamiento laboral.')],
  E=[('silencio', '¿Le molesta si me paro un momento? La espalda se me entume.', 'Se acomoda con cuidado en la silla.'),
     ('ansiedad', 'Si me vuelvo a lesionar, me echan. Tengo un hijo de dos años.', 'Se frota las rodillas.'),
     ('confianza', 'El supervisor dijo delante de todos que yo me estaba haciendo el enfermo.', 'Aprieta la mandíbula.'),
     ('riesgo', 'No, eso no. Yo lo que necesito es trabajar tranquilo.', 'Niega despacio.')],
  P=('¿Usted le va a decir a la empresa que todavía no puedo cargar?', [
     ('Puedo recomendar ajustes en el reintegro, como cargas progresivas, y lo hablo con usted antes. Lo médico lo define medicina laboral.', 'adecuada', 'Eso sería bueno. Así no me toca pelear solo.', 'Aclara qué puede hacer el psicólogo y qué no, y lo incluye en la decisión.'),
     ('Tranquilo, yo hablo con ellos y le quito esa carga.', 'trampa', 'Uf, gracias... (se relaja, aunque no sabe bien qué va a pasar).', 'Promete algo que no le corresponde (lo médico) y puede generar expectativas falsas.'),
     ('Eso no es mi tema, es de medicina laboral.', 'evasiva', 'Siempre es de otro.', 'Se desentiende de una necesidad legítima del reintegro.')]))

C['natalia-trauma-13'] = dict(
  T=[('motivo', 'Natalia, ¿por qué no gritó o pidió ayuda cuando la atracaron?', 'No pude... me quedé congelada. ¿Hice mal?', 'por_que',
      'El "¿por qué no...?" la culpabiliza por una respuesta de congelamiento normal ante una amenaza y aumenta la vergüenza.'),
     ('historia', 'Lo bueno es que no le pasó nada grave, ¿no?', '...Sí. Supongo que no.', 'minimiza',
      'Minimizar el evento invalida la experiencia traumática y puede hacer que deje de hablar de los síntomas.')],
  E=[('silencio', '¿Esa puerta se puede dejar abierta? Me siento mejor si veo la salida.', 'Mira la puerta varias veces.'),
     ('ansiedad', '¿Escuchó eso? Perdón, cualquier ruido me hace saltar.', 'Da un brinco en el sillón.'),
     ('confianza', 'El tipo me dijo que sabía dónde vivía. Por eso no he vuelto a trabajar.', 'Se abraza a sí misma.'),
     ('riesgo', 'Me he sentido muy mal, pero quitarme la vida no. Quiero volver a estar tranquila.', 'Respira hondo.')],
  P=('¿Usted me va a hacer contar todo otra vez? En la Fiscalía ya lo conté tres veces.', [
     ('No es necesario que me cuente los detalles hoy. Vamos a su ritmo; lo que sí me interesa es cómo está ahora.', 'adecuada', 'Gracias... eso me quita un peso.', 'Evita la revictimización y respeta su control sobre el relato traumático.'),
     ('Sí, es importante que lo saque todo para que se libere.', 'trampa', 'Bueno... (respira rápido y empieza a temblar).', 'Forzar el relato detallado sin preparación puede reactivar el trauma; no es la ventilación lo que sana.'),
     ('Mejor no hablemos del atraco.', 'evasiva', '¿Entonces de qué hablamos? Es lo único que tengo en la cabeza.', 'Evitar del todo el tema refuerza la evitación, que mantiene el malestar.')]))

C['oscar-tce-15'] = dict(
  T=[('motivo', 'Óscar, su esposa dice que está muy irritable. ¿Por qué no se controla un poquito más?', '¿Ve? Todos contra mí.', 'juicio',
      'Pedir autocontrol a alguien con posible lesión frontal desconoce la causa neurológica y aumenta la defensividad.'),
     ('contexto', 'Pero usted se ve bien, ¿de verdad cree que el accidente le afectó tanto?', 'Pues eso digo yo, que estoy bien. Ella exagera.', 'minimiza',
      'Juzgar por la apariencia refuerza la anosognosia (no reconocer el déficit) y desautoriza a la esposa.')],
  E=[('silencio', '¿Cuánto falta? Esto es una pérdida de tiempo.', 'Golpea la pierna con los dedos.'),
     ('ansiedad', '¿Qué me iba a preguntar? Se me fue... no, no es nada.', 'Frunce el ceño, frustrado.'),
     ('confianza', 'La verdad, me perdí volviendo a la casa en la moto. No le dije a ella.', 'Baja la voz.'),
     ('riesgo', '(Esposa) Él dice que a veces le da rabia estar vivo así. Me asusta cuando lo dice.', 'La esposa lo mira con preocupación.')],
  P=('¿Usted me va a quitar el pase de la moto? Es mi trabajo.', [
     ('No soy quien decide eso. Sí es importante evaluar su atención y memoria, porque su seguridad en la vía nos importa, y le explico los resultados.', 'adecuada', 'Bueno... si es para estar seguro, hágale.', 'Aclara el rol y vincula la evaluación con un objetivo que a él le importa.'),
     ('No, tranquilo, nadie le va a quitar nada.', 'trampa', 'Ah, bueno. Entonces sigo trabajando normal.', 'Promete algo que no depende del evaluador y puede avalar una conducción insegura.'),
     ('Eso depende de lo que salga en las pruebas.', 'evasiva', 'Entonces no me hago nada.', 'Presentado así, la evaluación se vuelve una amenaza y aumenta la resistencia.')]))

C['paula-panico-11'] = dict(
  T=[('motivo', 'Paula, si ya le dijeron que no tiene nada en el corazón, entonces no hay de qué preocuparse, ¿verdad?', 'Ya sé que no tengo nada... pero cuando me pasa, siento que me muero.', 'minimiza',
      'Decir que "no tiene nada" invalida una experiencia física real; la psicoeducación sobre el pánico explica por qué se siente así.'),
     ('contexto', 'Lo mejor es que evite el Transcaribe por un tiempo, hasta que se calme.', 'Sí, eso estoy haciendo... aunque cada vez me cuesta más salir.', 'consejo',
      'Recomendar evitar refuerza la evitación, el principal factor que mantiene y extiende el pánico (agorafobia).')],
  E=[('silencio', '¿Puedo abrir un poquito la ventana? Siento que me falta el aire.', 'Se abanica con la mano.'),
     ('ansiedad', 'Ay, otra vez el corazón... no, no, ya pasa. Perdón.', 'Se lleva la mano al pecho y respira rápido.'),
     ('confianza', 'Me da pena decirlo, pero ya no voy a reuniones con clientes. Les digo que estoy enferma.', 'Se sonroja.'),
     ('riesgo', 'No, jamás. Lo que tengo es miedo a morirme, no ganas.', 'Sonríe nerviosa.')],
  P=('Si me da una crisis aquí, ¿qué hago?', [
     ('Si pasa, la acompaño a respirar despacio y a notar que la sensación sube y baja. No es peligrosa, aunque se sienta horrible.', 'adecuada', 'Ok... saber que usted sabe qué hacer me tranquiliza.', 'Da un plan concreto y psicoeducación, que reducen el miedo al miedo.'),
     ('Tranquila, aquí no le va a pasar nada.', 'trampa', '¿Y si sí me pasa? (se agita)', 'Una garantía imposible aumenta la vigilancia de las sensaciones en lugar de reducirla.'),
     ('Llamamos a urgencias.', 'evasiva', 'Entonces sí es peligroso...', 'Confirma la interpretación catastrófica que alimenta el pánico.')]))

C['rosa-lideresa-07'] = dict(
  T=[('motivo', 'Rosa, ¿no ha pensado que lo más seguro sería dejar el liderazgo por un tiempo?', '¿Y dejar solas a las mujeres? Eso es lo que ellos quieren.', 'consejo',
      'Sugerir que abandone su liderazgo desconoce su proyecto de vida y reproduce el efecto que buscan las amenazas.'),
     ('contexto', '¿Usted sabe quién la amenaza? ¿Me puede decir nombres?', '...No. Eso no lo digo aquí.', 'expone',
      'Pedir nombres en un espacio psicosocial la expone y pone en riesgo la seguridad; no es el objetivo de la atención.')],
  E=[('silencio', '¿Esa ventana da a la calle? ¿Se puede cerrar la cortina?', 'Mira hacia afuera con cautela.'),
     ('ansiedad', 'Me llegó otro mensaje anoche. No lo he borrado.', 'Aprieta el bolso contra las piernas.'),
     ('confianza', 'A mi hijo lo mataron hace diez años. Por eso empecé a liderar.', 'Se queda en silencio, firme.'),
     ('riesgo', 'No, mija, yo no me voy a quitar la vida. Si me la quitan, que sea luchando.', 'Endereza la espalda.')],
  P=('¿Usted cree que de verdad me pueden proteger?', [
     ('Le puedo acompañar a activar la ruta de protección de la Unidad Nacional y la Defensoría, y trabajar con usted y las mujeres el miedo. No le voy a prometer lo que no controlo.', 'adecuada', 'Esa honestidad se la agradezco. Vamos con la ruta.', 'Es honesta sobre los límites, ofrece rutas reales y mantiene el foco psicosocial.'),
     ('Claro que sí, Rosa, aquí está segura.', 'trampa', 'Eso dijeron los que vinieron antes. Y siguió pasando.', 'Prometer seguridad sin capacidad real de garantizarla destruye la credibilidad con personas revictimizadas.'),
     ('Eso no es tema de la psicología.', 'evasiva', 'Para mí sí es tema.', 'Separa artificialmente lo emocional de la seguridad, que es su principal fuente de angustia.')]))

C['samuel-atencion-04'] = dict(
  T=[('motivo', '(A la madre) ¿No será que en la casa le falta un poquito más de disciplina?', 'Yo le pongo reglas... pero a veces no puedo con él.', 'culpa',
      'Atribuir la conducta a la falta de disciplina culpa a la madre y desvía la evaluación de un posible TDAH.'),
     ('bienestar', 'Samuel, ¿por qué no te portas bien como los demás niños?', '(Samuel deja de sonreír y mira al piso.)', 'compara',
      'Compararlo con otros niños daña su autoestima, que en niños con dificultades de atención ya suele estar afectada.')],
  E=[('silencio', '(Samuel) ¿Puedo jugar con ese rompecabezas? ¿Sí? ¿Sí?', 'Se levanta a medias de la butaca.'),
     ('ansiedad', '(Samuel) La profe siempre me regaña a mí, aunque los otros también hablen.', 'Hace pucheros.'),
     ('confianza', '(Samuel) Yo sé armar Legos sin instrucciones. Hice un barco gigante.', 'Gesticula con los brazos, emocionado.'),
     ('riesgo', '(Madre) No, Samuel nunca ha dicho nada de hacerse daño.', 'La madre niega con la cabeza.')],
  P=('(Madre) ¿Me va a decir que mi hijo tiene déficit de atención y le van a dar pastillas?', [
     ('Todavía no sabemos. Primero evaluamos con usted, con el colegio y con él; si hay un diagnóstico, se explican todas las opciones, no solo la medicación.', 'adecuada', 'Bueno... eso me tranquiliza. Pensé que ya lo tenían decidido.', 'Evita el diagnóstico anticipado y aclara que el tratamiento es integral.'),
     ('No se preocupe, seguro que no es nada, son cosas de niños.', 'trampa', 'Eso mismo le digo yo a la profesora.', 'Minimizar sin evaluar puede retrasar una atención que el niño sí podría necesitar.'),
     ('Eso lo decide el psiquiatra.', 'evasiva', 'Uy... ¿psiquiatra?', 'Responder con la derivación sin explicar asusta y no aclara el proceso.')]))

C['sandra-acoso-laboral-21'] = dict(
  T=[('motivo', 'Sandra, ¿y usted le ha dicho a su jefe cómo se siente? A veces la gente no se da cuenta.', 'Sí... bueno, una vez. Me gritó más.', 'consejo',
      'Proponer que lo hable directamente con el agresor ignora la asimetría de poder y puede exponerla a más hostigamiento.'),
     ('contexto', '¿No será que usted se lo toma muy personal? Hay jefes así con todo el mundo.', 'Puede ser... Ya ni sé si estoy exagerando.', 'minimiza',
      'Normalizar el maltrato hace que dude de su propia percepción, un efecto típico del acoso laboral.')],
  E=[('silencio', '¿Esto aparece en mi historia laboral? Es que si se entera...', 'Mira hacia la puerta.'),
     ('ansiedad', 'Me duele el estómago todos los domingos en la noche, pensando en el lunes.', 'Se toca el abdomen.'),
     ('confianza', 'Tengo guardados los correos donde me quita las funciones. Los imprimí.', 'Abre un poco la carpeta.'),
     ('riesgo', 'He pensado en renunciar, no en hacerme daño. Pero estoy al límite.', 'Le tiembla la voz.')],
  P=('¿Usted me cree?', [
     ('La escucho y me tomo en serio lo que me cuenta. Vamos a revisar qué ha pasado y qué opciones tiene, incluido el comité de convivencia.', 'adecuada', 'Gracias. Hace meses que nadie me lo decía.', 'Valida sin juzgar los hechos y orienta hacia las rutas formales (Ley 1010).'),
     ('Claro que le creo, su jefe es un abusador.', 'trampa', 'Sí, ¿cierto? (se emociona)', 'Calificar al jefe sin conocer los hechos pierde la neutralidad y puede exponerla si lo repite.'),
     ('Eso no me corresponde decidirlo.', 'evasiva', 'Ah... ya veo.', 'La frialdad confirma su miedo a no ser creída.')]))

C['valeria-adaptacion-08'] = dict(
  T=[('motivo', 'Valeria, todos los que llegan de afuera pasan por eso. Ya se le pasa en un mes.', 'Ah... bueno. Entonces es normal.', 'minimiza',
      'Normalizar con un plazo invalida lo que siente ahora y la desanima a volver si en un mes sigue igual.'),
     ('contexto', '¿Y no ha pensado en devolverse a Riosucio si está tan mal?', '...No sé. Mi mamá se sacrificó mucho para que yo viniera.', 'consejo',
      'Sugerir el regreso como solución añade culpa y presión; desconoce el significado del proyecto para ella y su familia.')],
  E=[('silencio', 'Perdón, no sé qué más decir. Allá en la casa sí hablaba mucho.', 'Juega con la punta de la trenza.'),
     ('ansiedad', 'Mañana tengo parcial de anatomía y no he podido estudiar.', 'Se seca una lágrima rápido.'),
     ('confianza', 'Mi abuela me enseñó a tejer. Es lo único que me calma, pero no traje las agujas.', 'Sonríe un poco.'),
     ('riesgo', 'No, no he pensado en hacerme daño. Lo que siento es que no encajo.', 'Mira al piso.')],
  P=('¿Usted cree que yo no sirvo para estudiar aquí?', [
     ('Lo que me cuenta habla de un cambio enorme, no de que no sirva. Vamos a mirar qué le puede ayudar a adaptarse.', 'adecuada', 'Gracias... a veces solo necesito que alguien me lo diga.', 'Reencuadra la dificultad como adaptación y no como incapacidad.'),
     ('¡Claro que sirve! Usted es muy valiente.', 'trampa', 'No me siento valiente, me siento perdida.', 'El elogio vacío no conecta con su experiencia y la hace sentir no escuchada.'),
     ('Eso lo dirán sus notas.', 'evasiva', 'Y van mal...', 'Reduce su valor al rendimiento y aumenta la presión.')]))

C['wilson-accidente-obra-22'] = dict(
  T=[('motivo', 'Wilson, usted es un hombre fuerte, seguro esto lo supera rápido.', 'Eso creía yo. Pero anoche no dormí nada.', 'positivismo',
      'Apelar a la fortaleza presiona a no mostrar vulnerabilidad, un estereotipo que en hombres dificulta pedir ayuda.'),
     ('historia', 'Por lo menos su compañero está vivo, ¿no? Podría haber sido peor.', 'Sí... pero no sé si vuelve a caminar.', 'comparacion',
      'Comparar con un escenario peor minimiza el impacto del evento y su culpa de sobreviviente.')],
  E=[('silencio', 'Perdóneme la mugre, vine directo de la obra.', 'Se sacude el pantalón.'),
     ('ansiedad', 'Cierro los ojos y lo veo caer otra vez. Ese ruido no se me olvida.', 'Se agarra la cabeza.'),
     ('confianza', 'Yo era el que tenía que revisar el arnés ese día. No lo revisé.', 'Se le quiebra la voz.'),
     ('riesgo', 'No, eso no. Tengo tres pelados que dependen de mí.', 'Se endereza.')],
  P=('¿Usted cree que fue culpa mía?', [
     ('Veo que eso lo está pesando mucho. Las responsabilidades del accidente las investigan otros; aquí podemos hablar de esa culpa que siente.', 'adecuada', 'Sí... es lo que más me pesa.', 'No absuelve ni culpa; acoge la emoción y la deja disponible para trabajarla.'),
     ('No, Wilson, para nada, usted no tuvo la culpa.', 'trampa', 'Usted no sabe lo del arnés...', 'Absolver sin conocer los hechos no es creíble y cierra justo lo que él necesita hablar.'),
     ('Eso lo decide la investigación.', 'evasiva', 'Entonces sí puede ser...', 'Responde solo desde lo legal y deja sola la culpa que siente.')]))

C['yorbelis-migracion-27'] = dict(
  T=[('motivo', 'Yorbelis, ¿y por qué se vino sola con los niños, sin tener nada asegurado?', 'No tenía opción... allá no había ni comida.', 'por_que',
      'El "¿por qué?" suena a reproche sobre una decisión forzada por la necesidad y aumenta la culpa y la vergüenza.'),
     ('contexto', 'Bueno, pero aquí por lo menos está mejor que allá, ¿no?', 'Sí... sí, claro. Gracias a Dios.', 'minimiza',
      'Sugerir que debe sentirse agradecida invalida el duelo migratorio y las dificultades actuales.')],
  E=[('silencio', 'Perdón, ¿cuánto se demora? Dejé a los niños con una vecina.', 'Mira el reloj de la pared.'),
     ('ansiedad', 'El dueño del cuarto dijo que si no pago este mes, nos saca.', 'Aprieta la bolsa de tela.'),
     ('confianza', 'Mi mamá se quedó allá. No sé si la voy a volver a ver.', 'Se le llenan los ojos de lágrimas.'),
     ('riesgo', 'No, yo no me puedo morir, ¿quién cuida a mis hijos?', 'Se seca las lágrimas.')],
  P=('¿Me van a quitar a mis hijos si digo que no puedo con todo?', [
     ('No. Pedir ayuda no es motivo para quitarle a sus hijos. Al contrario, buscamos apoyos para usted y para ellos.', 'adecuada', 'Ay, gracias... tenía miedo de decirlo.', 'Disipa un miedo frecuente con información veraz y abre la puerta a las redes de apoyo.'),
     ('Tranquila, aquí no le va a pasar nada malo.', 'trampa', 'Eso me dijeron en la frontera...', 'Una garantía general no responde su miedo concreto y no es verificable.'),
     ('Eso depende de cómo estén los niños.', 'evasiva', '(Se queda callada y deja de hablar de sus dificultades.)', 'La ambigüedad confirma su temor y la lleva a ocultar sus necesidades.')]))

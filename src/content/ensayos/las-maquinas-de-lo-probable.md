---
titulo: Las máquinas de lo probable
bajada: Una genealogía crítica de la inteligencia artificial y las prácticas creativas
autoria: Martín Maguna · Diciembre de 2026
resumen: ¿Qué ocurre con nuestra capacidad de imaginar, interpretar y producir el mundo cuando una parte creciente de esas operaciones se organiza mediante sistemas que aprenden del pasado y calculan lo probable?
orden: 4
estado: publicado
visual:
  contenedor: maquinas-probable-container
  sketch: /js/tarjetas/ensayos.js
  descripcion: Desde un punto a la izquierda salen caminos que se bifurcan una y otra vez, líneas blancas sobre negro. Los más probables son gruesos y se juntan en el centro; los improbables, finos, se abren hacia los bordes. Cada tanto un trazo de color sigue uno de los caminos raros.
referencias: []
---

¿Qué tienen en común un sistema que reconoce un rostro, otro que escribe un relato y un agente informático al que se le encomienda transformar una idea en una aplicación? Los tres pertenecen a la historia de la inteligencia artificial, pero la relación que establecen con el mundo es diferente. El primero asigna una categoría a algo que existe; el segundo produce una configuración de signos que antes no existía de esa manera; el tercero puede intervenir sobre los objetos, los archivos y las relaciones que constituyen su entorno. Entre estas operaciones se modifica también el lugar de quienes las utilizan.

Una forma de advertir esa transformación consiste en escribir la palabra «poesía» en un programa que permite explorar representaciones vectoriales del lenguaje. En lugar de recibir una definición, se obtiene un conjunto de proximidades: palabras que, en el corpus del que aprendió el sistema, mantienen determinadas relaciones estadísticas con ella. Si cambiamos de corpus, esas proximidades pueden cambiar. La poesía que emerge de una colección de textos escolares no coincide necesariamente con la poesía que se desprende de las letras de cumbia villera, de una biblioteca latinoamericana o de las conversaciones en una red social. Lo interesante de ese pequeño experimento no es determinar cuál de esas representaciones es correcta, sino descubrir que cada una contiene una historia cultural.

En algo más de una década, hemos pasado de utilizar las máquinas para explorar relaciones de esta naturaleza a pedirles que compongan poemas, elaboren imágenes, escriban programas y coordinen procesos de producción. La inteligencia artificial contemporánea puede entenderse desde ese desplazamiento: del reconocimiento de regularidades a la generación de posibilidades y, más recientemente, a la intervención sobre las condiciones que hacen posibles determinados acontecimientos.

Lo que propongo examinar aquí no es si las máquinas pueden convertirse en artistas o si alcanzarán alguna vez una inteligencia equiparable a la humana. Es un problema más próximo: ¿qué ocurre con nuestra capacidad de imaginar, interpretar y producir el mundo cuando una parte creciente de esas operaciones se organiza mediante sistemas que aprenden del pasado y calculan lo probable?

## Aprender a representar el mundo

La inteligencia artificial no comenzó con ChatGPT. Tampoco el procesamiento del lenguaje natural es un resultado reciente del *machine learning*. Desde mediados del siglo XX conviven investigaciones sobre representación del conocimiento, razonamiento simbólico, traducción automática, percepción, redes neuronales y aprendizaje. Durante buena parte de esa historia, la posibilidad de formalizar una actividad intelectual estuvo asociada a la escritura de reglas: un conjunto de instrucciones especificaba cómo debía responder una máquina frente a determinadas situaciones.

El programa ELIZA, desarrollado por Joseph Weizenbaum y presentado en 1966, permite apreciar una dificultad que permanece vigente. Mediante reglas de transformación lingüística, podía construir intercambios que sus interlocutores interpretaban como conversaciones (Weizenbaum, 1966). No necesitaba poseer una experiencia del mundo comparable a la de la persona con quien dialogaba para producir una impresión de comprensión. El fenómeno inquietó a Weizenbaum por razones que hoy resultan familiares: estamos predispuestos a atribuir interioridad a aquellos sistemas que consiguen dirigirse a nosotros mediante nuestro lenguaje.

El aprendizaje automático plantea un mecanismo diferente. En lugar de especificar de antemano todas las decisiones, configura modelos que ajustan parámetros a partir de ejemplos, buscando generalizar a situaciones nuevas. Una red neuronal profunda constituye una familia particular de esos métodos; el procesamiento del lenguaje natural y la visión computacional, por su parte, son campos de problemas en los que pueden aplicarse tanto técnicas neuronales como otras aproximaciones.

La distinción importa porque la historia de la IA no es una sucesión de inventos que se vuelven obsoletos con la aparición del siguiente. El aprendizaje por refuerzo, las redes neuronales, la recuperación de información y la programación de reglas pueden coexistir dentro de una misma aplicación.

La popularización de la retropropagación del error en 1986 permite entrenar redes con capas internas de manera más eficaz (Rumelhart et al., 1986). Arquitecturas recurrentes como las LSTM, propuestas en 1997, contribuirán a resolver dificultades vinculadas con las dependencias temporales. Un momento decisivo de esta historia tiene lugar en 2012. AlexNet demuestra el potencial de entrenar redes neuronales convolucionales profundas con grandes cantidades de imágenes y unidades de procesamiento gráfico. Su desempeño en el desafío ImageNet contribuye a transformar la investigación en visión computacional (Krizhevsky et al., 2012). La revolución no consiste únicamente en el algoritmo: la disponibilidad de datos, las infraestructuras de cómputo y nuevas prácticas de entrenamiento hacen posible una capacidad que hasta entonces encontraba importantes límites.

En 2013, Tomas Mikolov y sus colaboradores presentan Word2Vec, un conjunto de métodos para aprender representaciones vectoriales de las palabras a partir de sus contextos de aparición (Mikolov et al., 2013). El vocabulario deja de estar representado únicamente como una lista de unidades discretas. Cada palabra puede adquirir coordenadas dentro de un espacio multidimensional en el que las distancias y las direcciones codifican ciertas regularidades del corpus.

Estos *embeddings* no equivalen a definiciones ni agotan el significado de las palabras. Constituyen una manera de representar relaciones observadas entre signos. Dos palabras próximas en ese espacio pueden compartir contextos sin ser sinónimas, y la geometría aprendida puede incorporar asociaciones discriminatorias presentes en los materiales. La pregunta por el significado se encuentra así con una pregunta por las condiciones de producción de los datos.

Desde las humanidades digitales, esa tensión abre un campo de experimentación importante. Podemos construir cartografías de un repertorio poético, comparar formas de nombrar una experiencia en diferentes épocas o estudiar qué asociaciones se establecen alrededor de una categoría social. Pero para interpretar la visualización es necesario regresar a las fuentes, conocer cómo se construyó el corpus y recordar que una representación matemática es una perspectiva parcial, no un retrato exhaustivo de una cultura.

Otra línea de investigación adquiere visibilidad en 2016, cuando AlphaGo vence a Lee Sedol. El sistema combina redes neuronales profundas, técnicas de aprendizaje por refuerzo —en las que el aprendizaje se orienta mediante recompensas asociadas a las acciones— y búsqueda. El desarrollo posterior de AlphaFold 2, reconocido por su desempeño en la predicción de estructuras proteicas en 2020, confirma que la historia reciente de la IA excede la producción de textos e imágenes ([Google DeepMind, s. f.](https://deepmind.google/science/alphafold/)). La capacidad de reconocer y modelar relaciones también puede convertirse en una herramienta de investigación científica.

## La gramática de lo probable

En 2017, un equipo de investigadores publica *Attention Is All You Need*. El artículo introduce el Transformer, una arquitectura neuronal que utiliza mecanismos de atención para combinar información procedente de distintas posiciones de una secuencia, sin recurrir a las redes recurrentes como elemento central de su diseño (Vaswani et al., 2017).

La atención no nació con aquel artículo, pero el Transformer reorganizó su papel. Permitió entrenar modelos de secuencias de manera más paralelizable y ofreció una base particularmente fértil para ampliar los volúmenes de datos y de cómputo. La representación de una palabra podía construirse en relación con el contexto en que aparecía, en lugar de quedar reducida a un vector fijo. La palabra «banco», por ejemplo, adquiere asociaciones distintas cuando se encuentra junto a «río» o junto a «préstamo».

En los años siguientes se desarrollan GPT-1, BERT y GPT-2. BERT, presentado en 2018, utiliza el contexto bidireccional durante su preentrenamiento y puede adaptarse a numerosas tareas de procesamiento lingüístico (Devlin et al., 2018). La familia GPT explota, en cambio, la predicción autorregresiva: un modelo aprende a estimar el siguiente *token* a partir de los anteriores. Un token puede ser una palabra, una parte de ella o alguna otra unidad definida por el sistema de tokenización.

GPT-3, presentado en 2020, muestra que un modelo de gran escala puede responder a ciertas tareas a partir de instrucciones y ejemplos proporcionados en el contexto, sin actualizar sus parámetros para cada una de ellas ([Brown et al., 2020](https://arxiv.org/abs/2005.14165)). En 2021, un informe de la Universidad de Stanford propone la expresión *foundation models* para abordar el significado técnico y social de modelos preentrenados susceptibles de ser adaptados a múltiples aplicaciones ([Bommasani et al., 2021](https://arxiv.org/abs/2108.07258)).

El lanzamiento de ChatGPT, el 30 de noviembre de 2022, modifica sobre todo las condiciones de acceso a esa tecnología. Lo que antes exigía determinadas mediaciones técnicas adquiere la forma de una conversación cotidiana. La incorporación de instrucciones, ajustes supervisados y aprendizaje por refuerzo con retroalimentación humana contribuye a orientar las respuestas hacia las expectativas de quienes utilizan el sistema (OpenAI, 2022).

La aparente naturalidad de la interfaz puede ocultar la especificidad de la operación. Como explica Agustín Moro en las clases sobre modelos de lenguaje de la Diplomatura en Inteligencia Artificial y Prácticas Creativas, un LLM puede producir una formulación plausible sin haber verificado que el acontecimiento narrado haya ocurrido ([Moro, 2026, clase 3](https://www.youtube.com/watch?v=KSS9cRq83QA&t=803s)). Una cita bibliográfica inventada no necesariamente resulta absurda desde el punto de vista lingüístico: puede responder con gran precisión a la estructura que esperamos de una cita bibliográfica. Lo que falla es su relación con el mundo.

La fluidez no constituye una prueba de verdad; la capacidad de operar con el lenguaje tampoco demuestra por sí sola conciencia o experiencia subjetiva. Esto no significa que los sistemas sean incapaces de resolver problemas complejos, sino que el tipo de evidencia que necesitamos para evaluar una respuesta depende de aquello que le estamos pidiendo.

Hay una diferencia entre lo que puede resultar verosímil y lo que debe resultar verificable. Para una obra de ficción, la aparición de algo que nunca ocurrió puede constituir su condición de existencia. Para un documento histórico, un testimonio o una investigación, esa misma operación puede falsificar el objeto sobre el que se trabaja. No es posible juzgar el desempeño de una máquina generativa al margen de los acuerdos epistemológicos y estéticos que organizan su uso.

## De la interpretación de las imágenes a su producción

Mientras los modelos de lenguaje modificaban las formas de relacionarnos con los textos, otras arquitecturas transformaban la producción visual. En 2014, Ian Goodfellow y sus colaboradores presentan las redes generativas antagónicas (GAN). Dos redes se entrenan en un proceso competitivo: una produce ejemplos y otra intenta distinguirlos de los materiales de entrenamiento. La primera aprende a generar configuraciones que dificulten esa distinción (Goodfellow et al., 2014).

Los modelos de difusión, cuyos antecedentes preceden a 2020, ofrecen otra vía. El trabajo de Jonathan Ho y sus colaboradores, publicado ese año, contribuye a consolidar sistemas capaces de aprender a revertir procesos de introducción de ruido para obtener muestras de imágenes (Ho et al., 2020). La difusión latente traslada parte de esas operaciones a un espacio de representación comprimido, facilitando la producción de imágenes de mayor resolución y su condicionamiento mediante texto u otras entradas (Rombach et al., 2022).

En 2021, CLIP muestra otra forma de articulación entre lenguaje e imagen: aprende representaciones que permiten vincular imágenes con descripciones textuales mediante el entrenamiento sobre grandes conjuntos de pares de ambos tipos de datos ([Radford et al., 2021](https://arxiv.org/abs/2103.00020)). Ese marco resulta relevante no solo para generar imágenes, sino también para explorar archivos visuales, diseñar buscadores semánticos e investigar las convenciones mediante las cuales una cultura relaciona palabras y apariencias.

[DALL-E](https://openai.com/index/dall-e/), [Stable Diffusion](https://stability.ai/news-updates/stable-diffusion-public-release) y Midjourney popularizan progresivamente la generación visual entre 2021 y 2022. La aparición de modelos multimodales, como [GPT-4](https://openai.com/index/gpt-4-research/) en 2023 y [GPT-4o](https://openai.com/index/hello-gpt-4o/) en 2024, junto a sistemas audiovisuales como [Sora](https://openai.com/index/video-generation-models-as-world-simulators/), amplía el campo de interacción entre texto, imagen, voz y movimiento.

La posibilidad de generar una imagen a partir de unas pocas palabras puede sugerir que hemos eliminado el intervalo que separaba una intención de su realización. En el trabajo creativo, sin embargo, ese intervalo es precisamente donde suelen aparecer las decisiones importantes.

Un generador puede elaborar cientos de imágenes relacionadas con la idea de «libertad» sin que ninguna interrogue nuestras relaciones con la libertad. La sustitución sistemática de una forma por otra no garantiza que aparezca una metáfora. La metáfora exige construir una relación cuya pertinencia depende de un contexto, una historia y una operación retórica. De ahí la importancia del abordaje propuesto por Sebastián Angresano: distinguir la calidad de una imagen de su eficacia comunicativa, elaborar universos de referencias y recuperar el montaje, el dibujo y la edición como instrumentos de intervención ([Angresano, 2026, clase 10](https://www.youtube.com/watch?v=j0jwcQ4tc6c&t=3150s)).

Francesca Cantore, al abordar las tecnopoéticas, propone comprender la generación como una práctica que incluye datasets, parámetros, algoritmos, dispositivos y espacialidades, antes que como un procedimiento reducido a la introducción de un *prompt* ([Cantore, 2026, clase 12](https://www.youtube.com/watch?v=8mMBMR0WkLI&t=5518s)). La selección de imágenes que alimentan un sistema constituye ya una decisión estética. También lo son la relación de la pieza con los cuerpos, la materialidad de la proyección y los márgenes de indeterminación que el artista decide conservar.

Esto permite restituir una historia que la popularización de la IA suele eclipsar. El arte generativo no nació con las redes neuronales. La escritura combinatoria, la poesía experimental, el arte algorítmico, los sistemas de reglas y el arte electrónico habían ensayado formas de producción en las que el autor no determinaba de antemano cada detalle de la obra. Un programa que reorganiza fragmentos narrativos mediante azar puede ser generativo sin aprender de ningún corpus. La diferencia no reside en la capacidad de incorporar indeterminación, sino en el mecanismo por el que se construye el espacio dentro del cual esa indeterminación opera.

## La geología de una imagen

Imaginemos que generamos la imagen de un bosque. Sobre la pantalla aparece un territorio húmedo, los troncos cubiertos de musgo y una determinada distribución de la luz. La operación parece carecer de peso: un texto breve entra en una interfaz y unos segundos después recibimos una imagen.

Esa percepción de inmaterialidad es una de las ficciones más eficaces de la cultura digital.

Para que ese bosque pueda aparecer será necesario sostener, en alguna escala, una infraestructura material de redes, almacenamiento, procesadores, suministro energético y sistemas de refrigeración. Habrá habido también decisiones sobre qué imágenes incorporar al conjunto de entrenamiento, qué derechos reconocer sobre ellas, cómo describirlas y quiénes realizarían los trabajos asociados a esas operaciones.

Flavia Costa (2021) propone la noción de *tecnoceno* para estudiar una época en la que tecnologías de alta intensidad y complejidad producen transformaciones que comprometen múltiples escalas de la vida y dejan huellas de largo alcance. La inteligencia artificial, desde esta perspectiva, no es una entidad separada del mundo físico, sino una metatecnología que reorganiza otras operaciones técnicas, económicas y sociales. La investigación de Kate Crawford (2021) complementa esta perspectiva al examinar la IA como una economía de extracción de recursos, trabajo y datos.

Hernán Borisonik introduce en la diplomatura un desplazamiento adicional mediante las nociones de planetariedad y capitaloceno. La escala planetaria permite reconocer interdependencias que desbordan las fronteras nacionales; la crítica del capitaloceno, por su parte, obliga a diferenciar las responsabilidades históricas y las posiciones de poder dentro de esas relaciones ([Borisonik, 2026, clase 14](https://www.youtube.com/watch?v=TrN-wQK2DRI&t=562s)). No todos los sectores de la humanidad controlan por igual los recursos que se utilizan ni reciben los mismos beneficios de su explotación.

La perspectiva resulta particularmente significativa desde América Latina. La región no ocupa simplemente una posición de consumo tardío de innovaciones producidas en otros lugares. Sus recursos, lenguas, culturas y trabajos participan en redes tecnológicas globales, aunque sus instituciones, comunidades y creadores dispongan de una capacidad desigual para decidir cómo se configuran esas infraestructuras.

La cuestión no se resuelve haciendo que un generador represente con mayor precisión un paisaje latinoamericano. También significa preguntarnos qué infraestructura permite generar esa representación, a qué sistemas se incorporan los materiales de nuestra cultura y de qué manera podemos conservar la capacidad de modificarlos, protegerlos o retirarlos. La materialidad de una imagen digital incluye las relaciones de propiedad que hacen posible su existencia.

Yuk Hui (2020) denomina tecnodiversidad a una búsqueda filosófica y política que cuestiona la idea de una única trayectoria tecnológica universal. Su planteamiento permite pensar formas de apropiación de la inteligencia artificial que no consistan simplemente en adaptar nuestras prácticas a las posibilidades de un proveedor. Se trata de imaginar técnicas articuladas con otras experiencias del mundo, con necesidades situadas, con otras maneras de habitar el tiempo y el territorio.

## La delegación cognitiva

En una actividad de escritura asistida por inteligencia artificial podemos organizar el proceso de maneras muy diferentes. Es posible encomendarle a un modelo que redacte un ensayo a partir de un título. También podemos elaborar un argumento y pedirle que encuentre sus puntos débiles, señale supuestos no examinados o formule preguntas que obliguen a revisarlo. Ambos usos recurren a la generación lingüística, pero distribuyen el trabajo intelectual de forma distinta.

La distinción que propone Mariana Ferrarelli entre usos eficientistas y reflexivos de la IA resulta relevante para comprender esas diferencias. En los primeros, se tiende a abreviar o automatizar una actividad; en los segundos, el sistema puede funcionar como contraparte que complejiza el proceso de indagación ([Ferrarelli, 2026, clase 9](https://www.youtube.com/watch?v=I7Zo8KZW72E&t=1285s)). Conviene no convertir esa distinción en una condena de toda automatización: liberar tiempo mediante la ejecución automática de tareas repetitivas puede ampliar posibilidades de investigación y creación. El problema surge cuando se delega precisamente la operación intelectual que se pretendía desarrollar.

La noción de alfabetismos aumentados, desarrollada por Ferrarelli (2021), permite pensar estas prácticas desde una articulación dinámica de capacidades expresivas, informacionales, narrativas y cívicas. El aprendizaje no se agota en adquirir el dominio de nuevas interfaces. Incluye construir criterios de selección, reconocer errores, elaborar interpretaciones y participar responsablemente en la cultura digital.

Esta perspectiva encuentra un interlocutor en N. Katherine Hayles (2017), quien examina las relaciones entre procesos cognitivos conscientes y no conscientes y las articulaciones entre sujetos y sistemas técnicos. Pensar en términos de ensamblajes cognitivos permite describir la distribución del procesamiento de información y de las operaciones decisionales sin atribuir necesariamente intencionalidad humana a todos los componentes.

Hay una diferencia, por ejemplo, entre un sistema que interpreta la consulta de un visitante y otro que inventa la respuesta de una persona cuya historia se encuentra conservada en un archivo. En las clases de Seba Hacher, el caso de Eva ofrece una forma de trabajar esa frontera: según los apuntes de la cursada, el dispositivo conversacional incorpora IA para interpretar las preguntas, pero conserva respuestas y trayectorias narrativas elaboradas por personas, atendiendo a la singularidad del contexto lingüístico del yopará ([Hacher, 2026, clase 6](https://www.youtube.com/watch?v=NapQAbaZtlY&t=1630s)).

Lo que podría parecer una restricción tecnológica constituye allí una decisión autoral y ética. Un sistema que responde en nombre de alguien no necesariamente preserva su voz porque sea capaz de imitar sus regularidades lingüísticas. Una persona tiene derecho a que su experiencia no se prolongue indefinidamente mediante enunciados que nunca formuló.

La construcción de *Relatos al Margen*, una plataforma de creación cultural que incorpora producciones en español y lengua de señas uruguaya, permite trasladar este problema a otra situación. Una interfaz podría asistir la navegación de su archivo, facilitar la localización de obras o ayudar a organizar descripciones acordadas con sus autores. Otra cosa sería utilizar un sistema generativo para inventar testimonios o sustituir producciones en LSU por simulaciones no validadas por las personas sordas. La primera posibilidad expande las formas de acceso; la segunda puede apropiarse de la facultad de enunciación que el proyecto busca fortalecer.

Esa diferencia permite formular un criterio para la creación asistida: no preguntar solamente qué puede hacer la máquina, sino qué decisiones corresponde poner a su disposición y cuáles deben permanecer bajo el control de quienes producen, interpretan y comparten las obras.

## Del prompt al entorno de acción

La aparición de modelos capaces de utilizar herramientas externas modifica el alcance de esa pregunta. La posibilidad de dar instrucciones a una IA no es equivalente a concederle acceso a un archivo, un repositorio de código, una base de datos o un dispositivo.

Ya en 2020, la generación aumentada por recuperación (*Retrieval-Augmented Generation*, RAG) ofrece una manera de vincular un modelo de lenguaje con fuentes de información recuperadas en el momento de responder ([Lewis et al., 2020](https://arxiv.org/abs/2005.11401)). Un sistema puede consultar un conjunto documental, seleccionar fragmentos relevantes y generar una respuesta apoyada en ellos. Esto permite trabajar con materiales que no están incorporados en los parámetros del modelo, aunque su eficacia depende de la calidad del corpus, de la recuperación y de la verificación de las respuestas.

Conviene diferenciar ese procedimiento del ajuste fino (*fine-tuning*), que modifica parámetros mediante entrenamiento adicional, y del *prompting*, que introduce instrucciones o ejemplos en el contexto sin cambiar por sí mismo aquellos parámetros. Son formas distintas de intervenir en el comportamiento de un sistema.

En 2022, el trabajo *ReAct* experimenta con la articulación de procesos de razonamiento y acciones sobre entornos externos (Yao et al., 2022). Dos años después, en septiembre de 2024, la presentación de OpenAI o1 contribuye a difundir modelos entrenados para abordar problemas mediante un mayor esfuerzo computacional durante la inferencia. En noviembre de ese año, Anthropic propone el *Model Context Protocol* (MCP), un estándar de conexión de aplicaciones de IA con herramientas y fuentes externas de datos (Anthropic, 2024).

Durante 2025, los modelos de razonamiento como DeepSeek-R1, las herramientas de investigación asistida y los agentes de programación, entre ellos Claude Code, profundizan esa transformación. En 2026, el informe del proyecto AI100 de Stanford describe una etapa en la que el escalado del entrenamiento comienza a complementarse cada vez más con estrategias de razonamiento durante la inferencia, contexto, memoria, herramientas y sistemas de agentes (AI100, 2026). La inteligencia artificial agéntica no inaugura la autonomía computacional, pero extiende las modalidades de actuación que pueden organizarse mediante modelos generativos.

Cuando un agente construye una aplicación a partir de una instrucción, intervienen reglas, permisos, funciones, modelos, procesos de comprobación y decisiones de quienes diseñaron el entorno. Su agencia es operativa y limitada; no constituye una demostración de conciencia ni lo exime de controles. La responsabilidad se desplaza hacia la configuración del sistema: qué puede leer, qué está autorizado a modificar, bajo qué condiciones debe detenerse y quién puede revisar lo que hizo.

Para las prácticas creativas, la consecuencia excede la producción de contenidos. Un agente podría participar en una instalación que consulta datos ambientales, selecciona fragmentos de archivos, transforma variables de una composición y modifica la presentación de una obra durante su exhibición. El objeto estético ya no sería solamente la imagen resultante. También lo serían las relaciones que el artista establece entre los componentes de ese sistema, las formas de interacción y los acontecimientos que el dispositivo permite o excluye.

En ese contexto, la ingeniería del contexto (*context engineering*) puede entenderse incluso como una dimensión de la composición. Elegir las fuentes, definir los límites de la memoria, diseñar herramientas y establecer restricciones constituye una escritura de las condiciones de posibilidad de la obra. El artista no desaparece porque una parte de los resultados permanezca indeterminada. Su posición se transforma: además de producir formas, puede componer sistemas que las producen.

## Imaginar contra la predicción

Reinhart Koselleck (2004) estudió las transformaciones históricas en la relación entre experiencia y expectativa. Las formas mediante las que una sociedad concibe el futuro no existen independientemente de sus prácticas, instituciones y horizontes políticos. En las clases de Hernán Borisonik, esa genealogía se recupera para distinguir la profecía, el pronóstico y la expectativa moderna de progreso ([Borisonik, 2026, clase 14](https://www.youtube.com/watch?v=QT1hyi9SfxA&t=741s)).

Un rasgo singular de los sistemas algorítmicos contemporáneos consiste en que sus predicciones pueden intervenir sobre las condiciones que terminarán verificándolas. Si una plataforma considera probable que un usuario se interese por determinada clase de imágenes, comienza a mostrárselas. Lo que esa persona podrá ver y aquello sobre lo que podrá actuar cambia como resultado de la predicción. Sus nuevas acciones se incorporan, a su vez, al conjunto de señales con el que opera el sistema.

Antoinette Rouvroy y Thomas Berns (2013) han denominado gubernamentalidad algorítmica a una forma de problematizar estas operaciones sobre fragmentos de información, correlaciones y perfiles. No se trata únicamente de observar qué hacen los sujetos, sino de intervenir sobre los entornos de posibilidad dentro de los cuales se desenvuelven. La predicción no es neutral cuando modifica el mundo que pretende describir.

El campo cultural participa de ese fenómeno. Las máquinas aprenden regularidades de los materiales producidos por otras personas; la circulación de los contenidos que generan puede reforzar esas regularidades cuando se integra en plataformas orientadas a captar atención. La abundancia de imágenes no necesariamente amplía los imaginarios disponibles. Una proliferación de representaciones puede coexistir con el empobrecimiento de las formas en que aprendemos a percibir, narrar y reconocer las diferencias.

Borisonik utiliza la noción de *desimaginación*, presentada en la cursada como una hipótesis de investigación, para interrogar esa paradoja ([Borisonik, 2026, clase 15](https://www.youtube.com/watch?v=NJvmMMZuuNM&t=6441s)). Su interés no reside en atribuirle a toda imagen generada un efecto de homogeneización, sino en examinar un régimen donde determinadas configuraciones visuales se vuelven ubicuas y las condiciones que las producen permanecen opacas.

Desde el diseño, la escritura y el arte contemporáneo podemos introducir otras relaciones con lo probable. No necesariamente es preciso combatir la máquina desde un exterior imaginario. Podemos modificar sus datos, establecer reglas propias, producir contrastes, introducir materiales que no fueron contemplados por el sistema, conservar el error que una interfaz corregiría o negarnos a automatizar una decisión.

En *Guachín Learning & The Guachín Verse Machine*, proyecto de poesía generativa concebido para Arteria, esa posibilidad podría materializarse en la construcción de un corpus situado de poesía villera. El interés no sería reproducir mecánicamente las letras existentes ni reducir un repertorio cultural a un conjunto de marcas estilísticas. Consistiría en investigar sus relaciones con el territorio, sus formas de representación y sus procedimientos poéticos, y experimentar con nuevas combinaciones bajo condiciones de uso y atribución explícitas. La elección del corpus alcanzaría una dimensión crítica antes de que el primer verso fuera generado.

En otro registro, *Fungarium*, concebido como un proyecto de arte basado en datos, permite imaginar un ecosistema visual que responda a variables ambientales. La humedad, la temperatura o las precipitaciones podrían modificar las condiciones de aparición de organismos virtuales. No sería imprescindible utilizar un LLM ni un modelo visual entrenado: un sistema de partículas, un algoritmo procedural o una estructura matemática alimentada por datos podrían resultar más pertinentes. Una vez más, interesa la correspondencia que se establece entre dato, transformación y acontecimiento estético. Confundir una simulación artística con una predicción biológica introduciría un equívoco donde la obra puede, en cambio, conservar su potencia como interpretación.

Esos proyectos funcionan aquí como hipótesis de trabajo, no como resultados ya alcanzados. En ambos casos la tecnología deja de ser el nombre de aquello que produce la obra para convertirse en parte de aquello sobre lo que la obra piensa.

## El derecho a intervenir en lo posible

Hay un rasgo político en la composición de estas máquinas de lo probable. Quienes definen las categorías, seleccionan los materiales, establecen las condiciones de acceso y configuran las interfaces participan en la construcción de lo que podrá ser visto, dicho o realizado. La responsabilidad estética no termina en la elección de una imagen convincente; se extiende al sistema que la hace aparecer, a las voces que ese sistema incorpora y a las que puede volver irreconocibles.

La capacidad de crear mediante inteligencia artificial no depende exclusivamente del acceso a una plataforma. Depende también de poder cuestionar sus resultados, conocer el origen de los materiales, decidir qué no se desea delegar y construir alternativas. Un modelo capaz de operar con numerosas modalidades no garantiza por sí mismo una cultura más plural. La diversidad técnica necesita estar acompañada por la diversidad de quienes definen los problemas y participan en su resolución.

La historia que va de los primeros programas de procesamiento del lenguaje a los agentes contemporáneos puede leerse como una ampliación progresiva de las operaciones que les confiamos a las máquinas. Ninguna de esas operaciones elimina necesariamente nuestra capacidad de crear; algunas pueden ampliarla de maneras todavía difíciles de anticipar. Lo que no deberíamos confundir es la ampliación del repertorio técnico con la ampliación de nuestra autonomía.

El desafío consiste en construir intervenciones que no agoten el futuro en la extrapolación de lo que ya existe. Una máquina puede estimar la siguiente palabra, producir nuevas formas dentro de un espacio de posibilidades aprendido, incluso colaborar en la transformación de ese espacio. El acto creativo puede encontrarse en diseñar otros espacios, en introducir relaciones que antes no tenían lugar o en conservar abierta una pregunta que el sistema se apresuraría a resolver.

Quizás la tarea más significativa del arte frente a la inteligencia artificial no sea producir aquello que la máquina todavía no puede hacer. Esa frontera se desplaza con cada avance técnico. Sea, más bien, disputar lo que merece hacerse posible.

---

## Referencias bibliográficas

AI100. (2026). *Key takeaways: 2026 report*. Stanford University. https://ai100.stanford.edu/reports/2026-report/key-takeaways

Anthropic. (2024, 25 de noviembre). *Introducing the Model Context Protocol*. https://www.anthropic.com/news/model-context-protocol

Costa, F. (2021). *Tecnoceno: Algoritmos, biohackers y nuevas formas de vida*. Taurus.

Crawford, K. (2021). *Atlas of AI: Power, politics, and the planetary costs of artificial intelligence*. Yale University Press.

Devlin, J., Chang, M.-W., Lee, K., & Toutanova, K. (2018). *BERT: Pre-training of deep bidirectional transformers for language understanding* [Prepublicación]. arXiv. https://arxiv.org/abs/1810.04805

Ferrarelli, M. (2021). Alfabetismos aumentados: Producir, expresarse y colaborar en la cultura digital. *Austral Comunicación, 10*(2), 395–411. https://doi.org/10.26422/aucom.2021.1002.fer

Goodfellow, I. J., Pouget-Abadie, J., Mirza, M., Xu, B., Warde-Farley, D., Ozair, S., Courville, A., & Bengio, Y. (2014). Generative adversarial nets. *Advances in Neural Information Processing Systems, 27*. https://arxiv.org/abs/1406.2661

Hayles, N. K. (2017). *Unthought: The power of the cognitive nonconscious*. University of Chicago Press.

Ho, J., Jain, A., & Abbeel, P. (2020). Denoising diffusion probabilistic models. *Advances in Neural Information Processing Systems, 33*, 6840–6851. https://arxiv.org/abs/2006.11239

Hui, Y. (2020). *Fragmentar el futuro: Ensayos sobre tecnodiversidad*. Caja Negra Editora.

Koselleck, R. (2004). *Futures past: On the semantics of historical time* (K. Tribe, Trad.). Columbia University Press. (Obra original publicada en 1979).

Krizhevsky, A., Sutskever, I., & Hinton, G. E. (2012). ImageNet classification with deep convolutional neural networks. *Advances in Neural Information Processing Systems, 25*. https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html

Mikolov, T., Chen, K., Corrado, G., & Dean, J. (2013). *Efficient estimation of word representations in vector space* [Prepublicación]. arXiv. https://arxiv.org/abs/1301.3781

OpenAI. (2022, 30 de noviembre). *Introducing ChatGPT*. https://openai.com/index/chatgpt/

Rombach, R., Blattmann, A., Lorenz, D., Esser, P., & Ommer, B. (2022). High-resolution image synthesis with latent diffusion models. En *Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition* (pp. 10684–10695). https://arxiv.org/abs/2112.10752

Rouvroy, A., & Berns, T. (2013). Gouvernementalité algorithmique et perspectives d'émancipation: Le disparate comme condition d'individuation par la relation? *Réseaux, 177*, 163–196. https://doi.org/10.3917/res.177.0163

Rumelhart, D. E., Hinton, G. E., & Williams, R. J. (1986). Learning representations by back-propagating errors. *Nature, 323*, 533–536. https://doi.org/10.1038/323533a0

Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, Ł., & Polosukhin, I. (2017). Attention is all you need. *Advances in Neural Information Processing Systems, 30*. https://arxiv.org/abs/1706.03762

Weizenbaum, J. (1966). ELIZA—A computer program for the study of natural language communication between man and machine. *Communications of the ACM, 9*(1), 36–45. https://doi.org/10.1145/365153.365168

Yao, S., Zhao, J., Yu, D., Du, N., Shafran, I., Narasimhan, K., & Cao, Y. (2022). *ReAct: Synergizing reasoning and acting in language models* [Prepublicación; publicado en ICLR en 2023]. arXiv. https://arxiv.org/abs/2210.03629

### Publicaciones y fuentes técnicas complementarias (referencias abreviadas y enlaces a los originales)

- Bommasani, R., et al. (2021). *On the opportunities and risks of foundation models*. https://arxiv.org/abs/2108.07258
- Brown, T. B., et al. (2020). *Language models are few-shot learners*. https://arxiv.org/abs/2005.14165
- DeepSeek-AI. (2025). *DeepSeek-R1: Incentivizing reasoning capability in LLMs via reinforcement learning*. https://arxiv.org/abs/2501.12948
- Lewis, P., et al. (2020). *Retrieval-augmented generation for knowledge-intensive NLP tasks*. https://arxiv.org/abs/2005.11401
- Radford, A., et al. (2021). *Learning transferable visual models from natural language supervision*. https://arxiv.org/abs/2103.00020
- Anthropic. (2025). *Claude 3.7 Sonnet and Claude Code*. https://www.anthropic.com/research/claude-3-7-sonnet
- OpenAI. (2024). *Learning to reason with LLMs*. https://openai.com/index/learning-to-reason-with-llms/
- Google DeepMind. (s. f.). *AlphaFold*. https://deepmind.google/science/alphafold/
- OpenAI. (2021). *DALL-E: Creating images from text*. https://openai.com/index/dall-e/
- OpenAI. (2023). *GPT-4*. https://openai.com/index/gpt-4-research/
- OpenAI. (2024). *Video generation models as world simulators*. https://openai.com/index/video-generation-models-as-world-simulators/
- OpenAI. (2024). *Hello GPT-4o*. https://openai.com/index/hello-gpt-4o/
- Stability AI. (2022). *Stable Diffusion public release*. https://stability.ai/news-updates/stable-diffusion-public-release

### Fuente pedagógica y nota metodológica

Revista Anfibia y Universidad Nacional de San Martín. (2026). *Inteligencia Artificial y Prácticas Creativas* [Diplomatura; clases grabadas]. [Lista de reproducción](https://www.youtube.com/playlist?list=PLeSLpXZ8DUAM).

Este ensayo dialoga con los apuntes de cursada de la Diplomatura (síntesis consultada: 19 de diciembre de 2026). Las referencias a las clases remiten a los videos y pasajes identificados en esos apuntes, elaborados mediante lectura selectiva de transcripciones automáticas. No constituyen citas textuales ni una verificación integral de las grabaciones. Las publicaciones científicas y teóricas se consignan por separado de las clases, y la periodización histórica, las conexiones argumentativas y las aplicaciones a proyectos creativos constituyen una elaboración ensayística. Los proyectos se presentan como propuestas de exploración, no como evidencia de resultados comprobados.

*Nota de edición: borrador ensayístico elaborado con asistencia de inteligencia artificial a partir del itinerario de investigación y los materiales aportados por Martín Maguna, para revisión y edición autoral antes de su publicación.*

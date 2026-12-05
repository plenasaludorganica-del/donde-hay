// Textos de las páginas para buscadores. Uno propio por categoría y, para lo más buscado,
// uno propio por tratamiento. {que} es lo que se busca (en minúscula) y {lugar} la localidad.
// Nunca cantidades ni precios: cambian y no los controlamos.

type Faq = { p: string; r: string };
type Texto = { intro: string; antes?: string; faq?: Faq[] };

const CATEGORIAS: Record<string, Required<Texto>> = {
  pestanas: {
    intro:
      "Si buscás {que} en {lugar}, acá tenés los lugares más cerca, con su WhatsApp para pedir turno directo. Antes de elegir, mirá trabajos anteriores en su Instagram: en pestañas, el estilo de cada profesional se nota mucho.",
    antes:
      "Llegá sin máscara ni maquillaje en los ojos y evitá mojar las pestañas las primeras 24 horas. Si usás lentes de contacto, sacátelos antes de empezar.",
    faq: [
      {
        p: "¿Cuánto duran las extensiones de pestañas?",
        r: "Acompañan el ciclo natural de la pestaña, así que se van cayendo de a poco. Lo habitual es hacer un service cada dos o tres semanas para que se vean completas.",
      },
      {
        p: "¿El lifting de pestañas daña la pestaña natural?",
        r: "Hecho por una profesional y con buenos productos, no. Conviene dejar pasar unas semanas entre un lifting y otro, y cuidar la zona si sentís las pestañas secas.",
      },
    ],
  },
  cejas: {
    intro:
      "Acá están los lugares más cerca para hacerte {que} en {lugar}. Escribiles por WhatsApp con el mensaje ya armado y pedí turno.",
    antes:
      "Si vas a teñir, laminar o pigmentar, preguntá si hacen una prueba de alergia antes. Para micropigmentación, contá si tomás medicación o tenés alguna condición en la piel.",
    faq: [
      {
        p: "¿Qué diferencia hay entre laminado y microblading?",
        r: "El laminado peina y fija tu propio vello por unas semanas, sin pigmentar. El microblading dibuja pelitos con pigmento en la piel y dura mucho más, con retoques.",
      },
      {
        p: "¿Cada cuánto conviene hacerse el perfilado?",
        r: "Depende de qué tan rápido te crece el vello, pero en general entre tres y cinco semanas.",
      },
    ],
  },
  unas: {
    intro:
      "Estos son los lugares para hacerte {que} en {lugar}, del más cerca al más lejos. Elegí uno y escribile por WhatsApp: el mensaje ya sale con lo que buscás.",
    antes:
      "Si tenés esmaltado o uñas puestas de otro lado, avisalo al pedir turno: el retiro lleva su tiempo y no todos lo hacen.",
    faq: [
      {
        p: "¿Cuánto dura el esmaltado semipermanente?",
        r: "Entre dos y tres semanas, según cómo crece tu uña y lo que hagas con las manos.",
      },
      {
        p: "¿Qué conviene: kapping, soft gel o esculpidas?",
        r: "El kapping refuerza tu uña natural sin alargarla; el soft gel y las esculpidas suman largo. Si querés uñas largas y parejas, preguntá por esculpidas o soft gel; si querés que tu uña crezca fuerte, por kapping.",
      },
    ],
  },
  depilacion: {
    intro:
      "Encontrá dónde hacerte {que} en {lugar}: te mostramos los lugares más cerca, con WhatsApp para consultar turnos y zonas.",
    antes:
      "Para láser y luz pulsada, no tomes sol ni uses autobronceante los días anteriores y rasurá la zona el día antes. Para cera, dejá crecer el vello unos días.",
    faq: [
      {
        p: "¿Cuántas sesiones de depilación láser hacen falta?",
        r: "Varía según la zona, tu piel y tu vello. Lo habitual son varias sesiones espaciadas; en la primera consulta te arman el plan.",
      },
      {
        p: "¿Duele la depilación definitiva?",
        r: "Se siente como un pinchazo o un calor breve. Muchos equipos tienen frío integrado y la mayoría de las personas lo tolera bien.",
      },
    ],
  },
  faciales: {
    intro:
      "Si querés hacerte {que} en {lugar}, acá tenés los lugares más cerca. Muchos hacen una evaluación de la piel antes de arrancar: preguntalo cuando escribas.",
    antes:
      "Contá si usás retinoides, ácidos o tomás medicación para la piel. Después de peelings y tratamientos con aparatología, protector solar todos los días.",
    faq: [
      {
        p: "¿Cada cuánto hacerse una limpieza facial?",
        r: "Para mantener la piel, una vez por mes suele alcanzar. Si tenés acné o mucha grasitud, la cosmetóloga te puede sugerir otra frecuencia.",
      },
      {
        p: "¿Se puede hacer un tratamiento facial en verano?",
        r: "Sí, la mayoría. Los peelings más intensos y algunos tratamientos de manchas conviene hacerlos en otoño e invierno, con menos sol.",
      },
    ],
  },
  corporales: {
    intro:
      "Acá están los centros más cerca para hacerte {que} en {lugar}. Escribiles por WhatsApp para consultar cómo trabajan y qué plan te recomiendan.",
    antes:
      "Tomá agua el día del tratamiento y contá si estás embarazada, usás marcapasos o tuviste cirugías recientes: algunos aparatos no se pueden usar.",
    faq: [
      {
        p: "¿Cuántas sesiones necesito?",
        r: "Depende del tratamiento y de lo que quieras lograr. Los tratamientos corporales suelen hacerse en planes de varias sesiones; en la primera consulta te lo dicen.",
      },
      {
        p: "¿Puedo combinar tratamientos corporales?",
        r: "Sí, es muy común combinar, por ejemplo, drenaje con radiofrecuencia o cavitación. En Dónde Hay podés buscarlos juntos y ver quién hace todo.",
      },
    ],
  },
  masajes: {
    intro: "Encontrá dónde hacerte {que} en {lugar}. Te mostramos los lugares más cerca, con su WhatsApp para reservar.",
    antes: "Avisá si estás embarazada o tenés alguna lesión o zona sensible. Llegá unos minutos antes para relajarte.",
    faq: [
      {
        p: "¿Cuánto dura una sesión de masajes?",
        r: "Lo más común es entre 45 minutos y una hora. Preguntá al reservar si tienen sesiones más largas.",
      },
      {
        p: "¿Hay masajes para embarazadas?",
        r: "Sí, algunos lugares los hacen, en general a partir del segundo trimestre. Buscalos en Dónde Hay para ver quién los ofrece cerca.",
      },
    ],
  },
  peluqueria: {
    intro:
      "Estas son las peluquerías más cerca para hacerte {que} en {lugar}. Escribiles por WhatsApp y pasales una foto de lo que querés.",
    antes:
      "Para color, alisado o mechas, mandá una foto de tu pelo con luz natural: así te dicen cuánto tiempo lleva y si conviene hacerlo en una o dos sesiones.",
    faq: [
      {
        p: "¿El alisado se puede hacer sobre pelo teñido?",
        r: "En general sí, pero depende del estado del pelo y del producto. Consultalo antes: muchas peluquerías hacen un diagnóstico previo.",
      },
      {
        p: "¿Cada cuánto conviene cortarse el pelo?",
        r: "Para mantener la forma, cada seis a ocho semanas. Si lo estás dejando crecer, con un despunte cada tanto alcanza.",
      },
    ],
  },
  barberia: {
    intro: "Encontrá barberías para hacerte {que} en {lugar}, con WhatsApp para pedir turno al toque.",
    antes: "Si querés un corte o un arreglo de barba en particular, llevá una foto de referencia.",
    faq: [
      {
        p: "¿Hace falta turno en una barbería?",
        r: "Muchas trabajan con turno y algunas atienden por orden de llegada. Escribiles antes por WhatsApp y te ahorrás la espera.",
      },
      { p: "¿Cada cuánto conviene arreglarse la barba?", r: "Para mantener la forma, cada dos o tres semanas." },
    ],
  },
  maquillaje: {
    intro:
      "Acá tenés maquilladoras y estudios cerca para {que} en {lugar}. Escribiles con tiempo: las fechas de eventos se llenan rápido.",
    antes: "Para novias y fiestas de 15, preguntá si hacen prueba previa y si van al lugar del evento.",
    faq: [
      {
        p: "¿Con cuánta anticipación reservo el maquillaje para un casamiento?",
        r: "Lo ideal es varios meses antes, sobre todo en temporada alta de eventos, y hacer la prueba unas semanas antes de la fecha.",
      },
      {
        p: "¿Hacen maquillaje y peinado juntos?",
        r: "Muchos estudios sí. Buscá las dos cosas juntas en Dónde Hay y te mostramos quién hace todo.",
      },
    ],
  },
  bronceado: {
    intro: "Encontrá dónde hacerte {que} en {lugar}. Te mostramos los lugares más cerca, con WhatsApp para reservar.",
    antes:
      "Para bronceado sin sol, exfoliá la piel el día anterior y no te pongas cremas ni desodorante antes de la sesión.",
    faq: [
      { p: "¿Cuánto dura el bronceado sin sol?", r: "Entre cinco y diez días, según tu piel y cuánto la exfolies." },
      {
        p: "¿Qué ropa llevo?",
        r: "Ropa oscura y holgada: las primeras horas el producto todavía se está asentando.",
      },
    ],
  },
  "medicina-estetica": {
    intro:
      "Acá están los consultorios y centros más cerca para {que} en {lugar}. Son tratamientos médicos: preguntá siempre quién te va a atender.",
    antes:
      "Pedí una consulta previa, contá tu historia clínica y la medicación que tomás, y preguntá qué producto van a usar.",
    faq: [
      {
        p: "¿Quién puede hacer tratamientos de medicina estética?",
        r: "Los tratamientos inyectables y con láser médico los tiene que hacer un médico o una médica. Si tenés dudas, pedí la matrícula.",
      },
      {
        p: "¿Hace falta una consulta antes?",
        r: "Sí. En la consulta te evalúan, te explican qué se puede lograr y te dicen si el tratamiento es para vos.",
      },
    ],
  },
  "kinesiologia-estetica": {
    intro: "Encontrá kinesiólogas y centros para {que} en {lugar}, con WhatsApp para consultar.",
    antes:
      "Si venís de una cirugía, llevá las indicaciones de tu cirujano: el plan de sesiones se arma a partir de eso.",
    faq: [
      {
        p: "¿Cuándo empiezo los drenajes después de una cirugía?",
        r: "Lo define tu cirujano. En general se empieza pocos días después, con su autorización.",
      },
      {
        p: "¿Qué es la kinesiología dermatofuncional?",
        r: "Es la rama de la kinesiología que trata la piel y los tejidos de abajo: fibrosis, cicatrices, edemas y recuperación de cirugías.",
      },
    ],
  },
  micropigmentacion: {
    intro:
      "Acá tenés los estudios más cerca para {que} en {lugar}. Mirá sus trabajos anteriores y preguntá por los pigmentos que usan.",
    antes: "Preguntá si hacen prueba de alergia y cuántos retoques incluye. Evitá el sol en la zona las semanas anteriores.",
    faq: [
      {
        p: "¿Cuánto dura la micropigmentación?",
        r: "Entre uno y tres años, según la piel y la zona. Con el tiempo se va aclarando y se hace un retoque.",
      },
      {
        p: "¿Se puede borrar un tatuaje?",
        r: "Sí, con láser y en varias sesiones. Cuántas, depende de los colores, la profundidad y la antigüedad del tatuaje.",
      },
    ],
  },
  pies: {
    intro: "Encontrá podólogos y podólogas para {que} en {lugar}, con WhatsApp para pedir turno.",
    antes: "Si tenés diabetes o problemas de circulación, contalo al pedir turno.",
    faq: [
      {
        p: "¿Cada cuánto ir al podólogo?",
        r: "Para mantenimiento, cada uno o dos meses. Si tenés una uña encarnada u hongos, te van a indicar un seguimiento más seguido.",
      },
      {
        p: "¿El podólogo trata uñas encarnadas?",
        r: "Sí, es uno de los motivos de consulta más comunes. Si hay infección, puede que te deriven al médico.",
      },
    ],
  },
  perforaciones: {
    intro:
      "Acá están los lugares más cerca para hacerte {que} en {lugar}. Preguntá con qué método perforan y qué material usan.",
    antes: "Elegí lugares que trabajen con material descartable y joyas de titanio o acero quirúrgico.",
    faq: [
      {
        p: "¿A qué edad se pueden perforar las orejas?",
        r: "A cualquier edad. A los menores los tiene que acompañar una persona adulta responsable.",
      },
      {
        p: "¿Cómo cuido una perforación nueva?",
        r: "Limpiala con solución fisiológica, no la toques con las manos sucias y no saques el arito hasta que cicatrice.",
      },
    ],
  },

  // ---------- productos ----------
  perfumeria: {
    intro:
      "Encontrá dónde conseguir {que} en {lugar}. Te mostramos las perfumerías más cerca: escribiles por WhatsApp y preguntá si lo tienen antes de ir.",
    antes:
      "Si buscás una fragancia puntual, mandá el nombre exacto y la presentación (ml): así te confirman si la tienen y el precio.",
    faq: [
      {
        p: "¿Cómo sé si un perfume importado es original?",
        r: "Comprá en locales con trayectoria y mirá el packaging, el lote y el celofán. Ante la duda, preguntá de dónde lo traen.",
      },
      {
        p: "¿Puedo consultar si tienen un perfume antes de ir?",
        r: "Sí, para eso está el botón de WhatsApp: el mensaje sale armado con lo que buscás.",
      },
    ],
  },
  "tienda-de-maquillaje": {
    intro:
      "Acá tenés las tiendas más cerca para conseguir {que} en {lugar}. Consultá por WhatsApp si tienen tu tono antes de ir.",
    antes: "Para bases y correctores, si podés, probá el tono con luz natural antes de llevarlo.",
    faq: [
      {
        p: "¿Venden maquillaje profesional?",
        r: "Algunas tiendas sí. Buscá «maquillaje profesional» en Dónde Hay y te mostramos dónde hay cerca.",
      },
      { p: "¿Me lo pueden guardar?", r: "Muchas tiendas reservan por WhatsApp. Escribiles y preguntá." },
    ],
  },
  "cuidado-de-la-piel": {
    intro:
      "Encontrá dónde conseguir {que} en {lugar}: farmacias, perfumerías y tiendas de dermocosmética cerca tuyo.",
    antes: "Si te lo indicó una dermatóloga, mandá la foto del producto exacto para que te confirmen que lo tienen.",
    faq: [
      {
        p: "¿Qué protector solar conviene?",
        r: "Uno de amplio espectro, con factor 30 o más, que te guste usar todos los días. Si tenés la piel grasa o sensible, buscá texturas livianas.",
      },
      {
        p: "¿Dónde consigo skincare coreano?",
        r: "Cada vez más tiendas lo traen. Buscalo en Dónde Hay para ver dónde hay cerca tuyo.",
      },
    ],
  },
  "cuidado-del-cabello": {
    intro: "Acá están los locales más cerca para conseguir {que} en {lugar}, con WhatsApp para consultar si lo tienen.",
    antes: "Si buscás una línea profesional puntual, mandá el nombre exacto: muchas se venden solo en casas de peluquería.",
    faq: [
      {
        p: "¿Dónde compro productos profesionales de peluquería?",
        r: "En casas de insumos para peluquería y en algunas perfumerías. Buscalos en Dónde Hay para ver los locales más cerca.",
      },
      {
        p: "¿Venden pelucas y extensiones de pelo natural?",
        r: "Algunos locales sí. Preguntá de dónde viene el pelo y si se puede teñir.",
      },
    ],
  },
  "insumos-de-unas": {
    intro:
      "Encontrá dónde conseguir {que} en {lugar}: casas de insumos para manicuras cerca tuyo, con WhatsApp para pedir lo que te falta.",
    antes: "Mandá la lista con marcas y colores (o códigos): así te arman el pedido y pasás a retirarlo.",
    faq: [
      {
        p: "¿Venden a manicuras y al público en general?",
        r: "La mayoría vende a los dos. Si comprás para tu gabinete, preguntá si tienen precio por cantidad.",
      },
      { p: "¿Hacen envíos?", r: "Depende del local. Consultalo por WhatsApp." },
    ],
  },
  "insumos-de-pestanas-y-cejas": {
    intro: "Acá tenés las casas de insumos más cerca para conseguir {que} en {lugar}.",
    antes: "Pasá curva, grosor y largo de las pestañas que usás, o la marca del adhesivo, para que te confirmen si lo tienen.",
    faq: [
      {
        p: "¿Venden kits de lifting para principiantes?",
        r: "Muchas casas sí. Preguntá si incluyen instructivo o si dan cursos.",
      },
      {
        p: "¿El adhesivo de pestañas vence?",
        r: "Sí, y una vez abierto dura menos. Conviene comprarlo fresco y guardarlo bien cerrado.",
      },
    ],
  },
  "insumos-de-depilacion": {
    intro: "Encontrá dónde conseguir {que} en {lugar}, para tu gabinete o para usar en casa.",
    antes: "Si trabajás con un fundidor en particular, preguntá si la cera es compatible.",
    faq: [
      {
        p: "¿Qué cera conviene para usar en casa?",
        r: "Las ceras descartables o tibias son más fáciles para empezar. En el local te pueden asesorar.",
      },
      { p: "¿Venden fundidores de cera?", r: "Sí, en casas de insumos de depilación y de cosmetología." },
    ],
  },
  "insumos-de-cosmetologia": {
    intro: "Acá están los proveedores más cerca para conseguir {que} en {lugar}: todo para equipar tu gabinete.",
    antes: "Para aparatología, preguntá por la garantía, el service técnico y si el equipo está habilitado.",
    faq: [
      {
        p: "¿Venden aparatología estética usada?",
        r: "Algunos proveedores sí. Pedí ver el equipo funcionando y preguntá por la garantía.",
      },
      {
        p: "¿Tienen ambos y uniformes?",
        r: "Varias casas de insumos los venden. Buscalos en Dónde Hay para ver dónde hay.",
      },
    ],
  },
  "cuidado-masculino": {
    intro: "Encontrá dónde conseguir {que} en {lugar}: barberías, perfumerías y tiendas cerca tuyo.",
    antes: "Si usás un producto puntual para la barba, mandá el nombre y te confirman si lo tienen.",
    faq: [
      {
        p: "¿Las barberías venden productos?",
        r: "Muchas sí: aceites, bálsamos y ceras. Preguntá cuando vayas a cortarte.",
      },
      {
        p: "¿Qué es mejor para peinarse, cera o pomada?",
        r: "La cera da un acabado más mate y flexible; la pomada, más brillo. Depende del estilo que busques.",
      },
    ],
  },
};

/** Lo más buscado tiene texto propio; lo demás usa el de su categoría. */
const TRATAMIENTOS: Record<string, Texto> = {
  "depilacion-laser": {
    intro:
      "Si buscás depilación láser en {lugar}, acá tenés los centros más cerca. Preguntá qué equipo usan y si hacen una sesión de prueba: con el láser, el equipo y quien lo maneja hacen la diferencia.",
    faq: [
      {
        p: "¿Cuántas sesiones de depilación láser hacen falta?",
        r: "Varía según la zona, tu piel y tu vello. Lo habitual son varias sesiones espaciadas; en la primera consulta te arman el plan.",
      },
      {
        p: "¿Se puede hacer depilación láser en verano?",
        r: "Se puede, con cuidados: no exponer la zona al sol antes ni después. Muchas personas empiezan en otoño para llegar al verano con el tratamiento avanzado.",
      },
    ],
  },
  "depilacion-cera": {
    intro: "Encontrá dónde hacerte depilación con cera en {lugar}. Te mostramos los lugares más cerca, con WhatsApp para pedir turno.",
    faq: [
      {
        p: "¿Cuánto tiene que crecer el vello para depilarse con cera?",
        r: "Unos milímetros: más o menos dos o tres semanas después de la última depilación con cera, o una semana si te afeitabas.",
      },
      {
        p: "¿Cera descartable o de olla?",
        r: "La descartable se usa una sola vez; la de olla, bien manejada, también es segura. Preguntá cómo trabajan.",
      },
    ],
  },
  "lifting-de-pestanas": {
    intro:
      "Encontrá dónde hacerte lifting de pestañas en {lugar}. El lifting curva tus propias pestañas desde la raíz y dura varias semanas, sin extensiones.",
    faq: [
      {
        p: "¿El lifting de pestañas daña la pestaña natural?",
        r: "Hecho por una profesional y con buenos productos, no. Conviene dejar pasar unas semanas entre un lifting y otro.",
      },
      {
        p: "¿Puedo hacerme lifting y tinte juntos?",
        r: "Sí, es muy común hacerlos en la misma sesión: el lifting curva y el tinte oscurece.",
      },
    ],
  },
  "laminado-de-cejas": {
    intro:
      "Encontrá dónde hacerte laminado de cejas en {lugar}. El laminado peina y fija tu propio vello para que las cejas se vean más llenas y prolijas durante varias semanas.",
  },
  microblading: {
    intro:
      "Si querés hacerte microblading en {lugar}, acá tenés los estudios más cerca. Mirá sus trabajos anteriores en Instagram y preguntá cuántos retoques incluye.",
  },
  "esmaltado-semipermanente": {
    intro:
      "Encontrá dónde hacerte esmaltado semipermanente en {lugar}. Dura entre dos y tres semanas con brillo y se retira con removedor, sin limar tu uña.",
  },
  "kapping-gel": {
    intro:
      "Encontrá dónde hacerte kapping gel en {lugar}: una capa de gel sobre tu uña natural que la protege y la ayuda a crecer sin quebrarse.",
  },
  "unas-esculpidas": {
    intro:
      "Si buscás uñas esculpidas en {lugar}, acá tenés los lugares más cerca. Preguntá con qué material trabajan (acrílico o gel) y cada cuánto hay que hacer el service.",
  },
  "limpieza-facial": {
    intro:
      "Encontrá dónde hacerte una limpieza facial en {lugar}. Una buena limpieza saca impurezas, destapa poros y deja la piel lista para cualquier otro tratamiento.",
  },
  peeling: {
    intro:
      "Si buscás un peeling en {lugar}, acá están los centros más cerca. Hay peelings suaves y más profundos: la cosmetóloga o la médica te dice cuál va con tu piel.",
  },
  radiofrecuencia: {
    intro:
      "Encontrá dónde hacerte radiofrecuencia en {lugar}. Es un tratamiento con calor que estimula el colágeno y ayuda a mejorar la firmeza de la piel.",
  },
  cavitacion: {
    intro:
      "Encontrá dónde hacerte cavitación en {lugar}: un tratamiento con ultrasonido para la grasa localizada, que suele combinarse con drenaje.",
  },
  criolipolisis: {
    intro:
      "Si buscás criolipólisis en {lugar}, acá tenés los centros más cerca. Preguntá qué equipo usan y quién hace la evaluación previa.",
  },
  "drenaje-linfatico": {
    intro:
      "Encontrá dónde hacerte drenaje linfático en {lugar}. Es un masaje suave que ayuda a mover líquidos y se usa mucho para la retención y después de cirugías.",
  },
  "masajes-descontracturantes": {
    intro: "Encontrá dónde hacerte masajes descontracturantes en {lugar}: para soltar cuello, espalda y hombros cargados.",
  },
  alisado: {
    intro: "Encontrá dónde hacerte un alisado en {lugar}. Preguntá qué producto usan y si es libre de formol.",
  },
  "botox-capilar": {
    intro:
      "Encontrá dónde hacerte botox capilar en {lugar}: un tratamiento de nutrición profunda para el pelo seco o dañado. No lleva toxina botulínica; es solo el nombre.",
  },
  "mechas-y-balayage": {
    intro:
      "Si buscás mechas o balayage en {lugar}, acá están las peluquerías más cerca. Mandá una foto de tu pelo y otra de lo que querés lograr.",
  },
  "maquillaje-de-novias": {
    intro:
      "Encontrá maquilladoras de novias en {lugar}. Reservá con tiempo y preguntá si la prueba está incluida y si van al lugar del evento.",
  },
  "toxina-botulinica": {
    intro:
      "Si buscás aplicación de toxina botulínica en {lugar}, acá están los consultorios más cerca. Es un tratamiento médico: lo tiene que hacer un médico o una médica.",
  },
  "rellenos-con-acido-hialuronico": {
    intro:
      "Encontrá dónde hacerte rellenos con ácido hialurónico en {lugar}. Lo tiene que hacer un profesional médico: preguntá qué producto usan y pedí una consulta previa.",
  },
  "perfumes-importados": {
    intro:
      "Encontrá dónde conseguir perfumes importados en {lugar}. Escribile a la perfumería por WhatsApp con el nombre y los ml que buscás, y te confirman si lo tienen.",
  },
  "protector-solar": {
    intro: "Encontrá dónde conseguir protector solar en {lugar}: farmacias, perfumerías y tiendas cerca tuyo.",
  },
  "esmaltes-semipermanentes": {
    intro:
      "Encontrá dónde conseguir esmaltes semipermanentes en {lugar}. Mandá marca y código de color y te confirman si lo tienen.",
  },
  podologia: { intro: "Encontrá podólogos y podólogas en {lugar}, con WhatsApp para pedir turno." },
};

const GENERICO: Required<Texto> = {
  intro: "Encontrá dónde hay {que} en {lugar}: te mostramos los lugares más cerca, con WhatsApp para consultar.",
  antes: "Escribiles antes por WhatsApp para confirmar horarios y disponibilidad.",
  faq: [],
};

function rellenar(texto: string, que: string, lugar: string) {
  return texto.replaceAll("{que}", que).replaceAll("{lugar}", lugar);
}

/** Textos listos para una página: intro, consejo y preguntas frecuentes propias del tratamiento. */
export function textosDe(termino: string, categoria: string, que: string, lugar: string) {
  const cat = CATEGORIAS[categoria] ?? GENERICO;
  const propio = TRATAMIENTOS[termino];
  const base = propio ?? cat;
  return {
    intro: rellenar(base.intro, que, lugar),
    antes: rellenar(propio?.antes ?? cat.antes, que, lugar),
    faq: (propio?.faq ?? cat.faq).map((f) => ({ p: rellenar(f.p, que, lugar), r: rellenar(f.r, que, lugar) })),
  };
}

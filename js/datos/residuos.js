/* ============================================================
DATOS · Buscador «¿Esto se puede reciclar?»
   Cada residuo: [nombre, bolsa, consejo, palabras para encontrarlo]
   bolsa: b = blanca (aprovechables) · v = verde (orgánicos) · n = negra (no aprovechables) · e = punto especial
   Es una guía general (Colombia, código de colores). Lo que recibe cada ruta de recolección
   cambia por zona: confirma con la empresa de aseo local.
   ============================================================ */
const RES_BOLSA = {
  b: { nombre: "Bolsa blanca", sub: "Aprovechables", estado: "Se puede aprovechar", cls: "bg-white text-ink border-borderEco", box: "bg-sage border-emeraldEco/40", dot: "bg-white border border-slate-300" },
  v: { nombre: "Bolsa verde", sub: "Orgánicos", estado: "Va a compostaje", cls: "bg-emeraldEco text-white border-emeraldEco", box: "bg-emerald-50 border-emeraldEco/40", dot: "bg-emeraldEco" },
  n: { nombre: "Bolsa negra", sub: "No aprovechables", estado: "No se recicla", cls: "bg-slate-800 text-white border-slate-800", box: "bg-slate-100 border-slate-300", dot: "bg-slate-800" },
  e: { nombre: "Punto especial", sub: "Residuo especial", estado: "Entrega aparte", cls: "bg-amberEco text-white border-amberEco", box: "bg-amber-50 border-amberEco/40", dot: "bg-amberEco" },
};
const RES = [
  ["Botella plástica", "b", "Vacía, enjuagada, seca y aplastada. Ponle la tapa. Antes de botarla, piensa si la puedes reutilizar como maceta.", "botella plastico pet gaseosa agua envase"],
  ["Envase plástico limpio", "b", "Enjuágalo y déjalo secar antes de echarlo a la bolsa blanca. Un envase con restos de comida se echa a perder.", "envase tarro frasco plastico shampoo yogur recipiente"],
  ["Bolsa plástica limpia", "b", "Limpia y seca puede ir en la blanca, pero depende de lo que reciba el recolector de tu zona. Mejor reutilízala.", "bolsa plastico supermercado"],
  ["Cartón seco", "b", "Aplana las cajas y mantenlas secas. El cartón mojado o con grasa pierde valor para el reciclaje.", "carton caja empaque seco"],
  ["Papel de cuaderno", "b", "Papel limpio y seco, sin grasa ni comida. Puedes usar las hojas por los dos lados antes de reciclar.", "papel cuaderno hoja oficina periodico revista libro"],
  ["Vidrio", "b", "Botellas y frascos enteros y lavados. Envuelve el vidrio roto en papel o cartón y márcalo para que nadie se corte.", "vidrio botella frasco frascos cristal"],
  ["Lata de aluminio", "b", "Vacía y enjuagada. Aplástala si puedes, pero cuida los bordes cortantes.", "lata aluminio gaseosa cerveza metal"],
  ["Lata de conservas", "b", "Vacía, enjuagada y sin restos de comida. Dobla hacia adentro el borde cortante de la tapa.", "lata atun conserva sardina hojalata metal acero"],
  ["Ropa en buen estado", "b", "Si todavía sirve, dónala o cámbiala. Si está rota, úsala como trapo antes de botarla.", "ropa tela camisa pantalon textil zapato"],
  ["Cáscaras de fruta", "v", "Van a la bolsa verde o a tu compostera casera. Sin carne, grasa ni lácteos si haces compost en casa.", "cascara fruta banano naranja platano restos organico"],
  ["Restos de verdura", "v", "Orgánico: bolsa verde o compostaje. Troceado se descompone más rápido.", "verdura vegetal tomate cebolla lechuga restos comida"],
  ["Cáscara de huevo", "v", "Orgánico. Triturada es un buen aporte de calcio para el compost.", "huevo cascara"],
  ["Café y bolsitas de té", "v", "Los residuos de café y té son orgánicos. Revisa que la bolsita no sea de plástico.", "cafe te bolsita borra"],
  ["Hojas y pasto", "v", "Orgánico: sirve para compost o para cubrir la tierra de tus plantas (acolchado).", "hojas pasto poda jardin ramas"],
  ["Pañal", "n", "No se recicla: bolsa negra, bien cerrado. Considera pañales de tela si es posible.", "panal desechable bebe toalla higienica"],
  ["Caja de pizza con grasa", "n", "La parte con grasa no se recicla. Puedes separar la tapa limpia (blanca) y echar la parte sucia a la negra.", "pizza caja grasa grasosa"],
  ["Servilleta usada", "n", "Papel sucio con comida o grasa: bolsa negra. Si es solo un poco de comida y haces compost, puede ir allí.", "servilleta papel higienico papel sucio pañuelo"],
  ["Envoltura de papas o dulces", "n", "Los empaques metalizados son de varias capas y casi nunca se aprovechan: bolsa negra.", "envoltura paquete papas chitos dulce metalizada empaque snack"],
  ["Icopor", "n", "El icopor usado para comida casi nunca se recicla. Lo mejor es evitarlo y reutilizar el que ya tienes.", "icopor poliestireno espuma vasos desechables"],
  ["Colillas de cigarrillo", "n", "Bolsa negra, bien apagadas. Nunca al suelo ni a los caños: contaminan el agua.", "colilla cigarrillo cigarro"],
  ["Pilas", "e", "Contienen metales pesados: no van a ninguna de las tres bolsas. Guárdalas en un frasco y entrégalas en un punto de recolección de pilas.", "pila pilas bateria baterias"],
  ["Bombillos", "e", "Los bombillos ahorradores contienen mercurio: entrégalos en un punto de recolección. Nunca los rompas.", "bombillo bombilla luz led fluorescente"],
  ["Aceite usado", "e", "Nunca lo botes por el lavaplatos ni al caño. Guárdalo en una botella cerrada y pregunta en tu zona dónde lo reciben.", "aceite cocina usado frito grasa"],
  ["Medicamentos vencidos", "e", "No van a la basura común ni al caño. Se entregan en puntos de recolección de medicamentos (farmacias o secretaría de salud).", "medicina medicamento pastillas jarabe vencido"],
  ["Aparatos electrónicos", "e", "Celulares, cargadores y electrodomésticos dañados se entregan en campañas o puntos de recolección de residuos electrónicos.", "celular cargador electronico computador radio televisor cable"],
];
// Los 9 botones rápidos de la portada (deben existir arriba, con el mismo nombre)
const RES_CHIPS = ["Botella plástica", "Cáscaras de fruta", "Pañal", "Cartón seco", "Caja de pizza con grasa", "Pilas", "Aceite usado", "Vidrio", "Servilleta usada"];
if (typeof module !== "undefined") module.exports = { RES, RES_BOLSA, RES_CHIPS };

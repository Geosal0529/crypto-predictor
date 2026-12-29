/* ---------- ترجمة الأسئلة وشروحها: X('النص العربي كما في مولّد السؤال', 'English', 'Svenska', 'Deutsch', 'Français', 'Español') ----------
   الأسئلة التي يتغير فيها ترتيب الكلمات أو مطابقتها بين اللغات مفاتيحها جمل كاملة (جملة لكل شكل ولون، ولكل اتجاه)، تولّدها الحلقات في أول الملف.
   اختبار test/i18n.test.js يولّد كل نوع بكل لغة ويفشل إن بقي حرف عربي أو اختلفت الأرقام عن النسخة العربية. */
(function () {
  var i, j;
  /* عدّ الأشكال: «كم مثلثاً أحمر في الصورة؟» */
  var SH = [['مثلثاً', 0, 'triangles', 'trianglar', 'Dreiecke', 'triangles', 'triángulos', 0], ['مربعاً', 0, 'squares', 'kvadrater', 'Quadrate', 'carrés', 'cuadrados', 0],
    ['دائرةً', 1, 'circles', 'cirklar', 'Kreise', 'cercles', 'círculos', 0], ['نجمةً', 1, 'stars', 'stjärnor', 'Sterne', 'étoiles', 'estrellas', 1]];      /* [بالعربية، مؤنث بالعربية، en، sv، de، fr، es، مؤنث بالفرنسية والإسبانية] */
  var CO = [['أحمر', 'حمراء', 'red', 'röda', 'rote', ['rouges', 'rouges'], ['rojos', 'rojas']], ['أزرق', 'زرقاء', 'blue', 'blå', 'blaue', ['bleus', 'bleues'], ['azules', 'azules']],
    ['أصفر', 'صفراء', 'yellow', 'gula', 'gelbe', ['jaunes', 'jaunes'], ['amarillos', 'amarillas']], ['أخضر', 'خضراء', 'green', 'gröna', 'grüne', ['verts', 'vertes'], ['verdes', 'verdes']]];
  for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) {
    X('كم ' + SH[i][0] + ' ' + CO[j][SH[i][1]] + ' في الصورة؟',
      'How many ' + CO[j][2] + ' ' + SH[i][2] + ' are in the picture?',
      'Hur många ' + CO[j][3] + ' ' + SH[i][3] + ' finns i bilden?',
      'Wie viele ' + CO[j][4] + ' ' + SH[i][4] + ' sind im Bild?',
      'Combien de ' + SH[i][5] + ' ' + CO[j][5][SH[i][7]] + ' y a-t-il dans l’image\u00A0?',
      (SH[i][7] ? '¿Cuántas ' : '¿Cuántos ') + SH[i][6] + ' ' + CO[j][6][SH[i][7]] + ' hay en la imagen?');
  }
  /* اتجاه الأسهم: «كم سهماً يشير إلى الأعلى؟» وشرحه */
  var DR = [['الأعلى', 'up', 'uppåt', 'nach oben', 'vers le haut', 'hacia arriba'], ['الأسفل', 'down', 'nedåt', 'nach unten', 'vers le bas', 'hacia abajo'],
    ['اليمين', 'right', 'åt höger', 'nach rechts', 'vers la droite', 'hacia la derecha'], ['اليسار', 'left', 'åt vänster', 'nach links', 'vers la gauche', 'hacia la izquierda']];
  for (i = 0; i < 4; i++) {
    X('كم سهماً يشير إلى ' + DR[i][0] + '؟', 'How many arrows point ' + DR[i][1] + '?', 'Hur många pilar pekar ' + DR[i][2] + '?', 'Wie viele Pfeile zeigen ' + DR[i][3] + '?',
      'Combien de flèches pointent ' + DR[i][4] + '\u00A0?', '¿Cuántas flechas apuntan ' + DR[i][5] + '?');
    X('الجواب {0}: عدد الأسهم المتجهة إلى ' + DR[i][0] + ' من بين {1} سهماً.', 'The answer is {0}: the arrows pointing ' + DR[i][1] + ', out of {1} arrows.', 'Svaret är {0}: pilarna som pekar ' + DR[i][2] + ', av {1} pilar.',
      'Die Antwort ist {0}: die Pfeile, die ' + DR[i][3] + ' zeigen, von {1} Pfeilen.', 'La réponse est {0}\u00A0: les flèches qui pointent ' + DR[i][4] + ', sur {1} flèches.', 'La respuesta es {0}: las flechas que apuntan ' + DR[i][5] + ', de {1} flechas.');
  }
})();
/* أسماء الألوان (اختيارات سؤال الذاكرة، وكلمات سؤال «الكلمة ولونها») */
X('أحمر', 'Red', 'Röd', 'Rot', 'Rouge', 'Rojo');
X('أزرق', 'Blue', 'Blå', 'Blau', 'Bleu', 'Azul');
X('أصفر', 'Yellow', 'Gul', 'Gelb', 'Jaune', 'Amarillo');
X('أخضر', 'Green', 'Grön', 'Grün', 'Vert', 'Verde');
/* puzzles.js */
X('دقة ملاحظة', 'Observation', 'Iakttagelse', 'Beobachtung', 'Observation', 'Observación');
X('الجواب {0}. في الصورة أشكال تشبه المطلوب ولا تُحسب: الشكل نفسه بلون آخر، واللون نفسه على شكل آخر.', 'The answer is {0}. The picture has look-alikes that do not count: the same shape in another color, and the same color on another shape.', 'Svaret är {0}. I bilden finns liknande figurer som inte räknas: samma form i en annan färg och samma färg på en annan form.', 'Die Antwort ist {0}. Im Bild gibt es ähnliche Formen, die nicht zählen: dieselbe Form in anderer Farbe und dieselbe Farbe auf einer anderen Form.', 'La réponse est {0}. L’image contient des formes ressemblantes qui ne comptent pas : la même forme dans une autre couleur, et la même couleur sur une autre forme.', 'La respuesta es {0}. En la imagen hay figuras parecidas que no cuentan: la misma forma en otro color y el mismo color en otra forma.');
X('بين هذه الرموز رمز واحد مختلف. في أي صف يختبئ؟', 'One of these characters is different. Which row is it hiding in?', 'Ett av de här tecknen är annorlunda. I vilken rad gömmer det sig?', 'Eines dieser Zeichen ist anders. In welcher Reihe versteckt es sich?', 'L’un de ces caractères est différent. Dans quelle ligne se cache-t-il ?', 'Uno de estos caracteres es distinto. ¿En qué fila se esconde?');
X('بين هذه الحروف حرف واحد مختلف. في أي صف يختبئ؟', 'One of these letters is different. Which row is it hiding in?', 'En av de här bokstäverna är annorlunda. I vilken rad gömmer den sig?', 'Einer dieser Buchstaben ist anders. In welcher Reihe versteckt er sich?', 'L’une de ces lettres est différente. Dans quelle ligne se cache-t-elle ?', 'Una de estas letras es distinta. ¿En qué fila se esconde?');
X('الصف {0}', 'Row {0}', 'Rad {0}', 'Reihe {0}', 'Ligne {0}', 'Fila {0}');
X('الرمز المختلف «{0}» بين رموز «{1}»، وهو في الصف {2}.', 'The different character “{0}” among the “{1}” characters is in row {2}.', 'Det avvikande tecknet ”{0}” bland tecknen ”{1}” finns i rad {2}.', 'Das abweichende Zeichen „{0}“ zwischen den Zeichen „{1}“ steht in Reihe {2}.', 'Le caractère différent « {0} » parmi les « {1} » est dans la ligne {2}.', 'El carácter distinto «{0}» entre los «{1}» está en la fila {2}.');
X('الحرف المختلف «{0}» بين حروف «{1}»، وهو في الصف {2}.', 'The different letter “{0}” among the “{1}” letters is in row {2}.', 'Den avvikande bokstaven ”{0}” bland bokstäverna ”{1}” finns i rad {2}.', 'Der abweichende Buchstabe „{0}“ zwischen den Buchstaben „{1}“ steht in Reihe {2}.', 'La lettre différente « {0} » parmi les « {1} » est dans la ligne {2}.', 'La letra distinta «{0}» entre las «{1}» está en la fila {2}.');
X('تفاح', 'Apple', 'Äpple', 'Apfel', 'Pomme', 'Manzana');
X('موز', 'Banana', 'Banan', 'Banane', 'Banane', 'Plátano');
X('عنب', 'Grapes', 'Druvor', 'Trauben', 'Raisin', 'Uvas');
X('تين', 'Fig', 'Fikon', 'Feige', 'Figue', 'Higo');
X('رمان', 'Pomegranate', 'Granatäpple', 'Granatapfel', 'Grenade', 'Granada');
X('خوخ', 'Peach', 'Persika', 'Pfirsich', 'Pêche', 'Melocotón');
X('مشمش', 'Apricot', 'Aprikos', 'Aprikose', 'Abricot', 'Albaricoque');
X('كرز', 'Cherry', 'Körsbär', 'Kirsche', 'Cerise', 'Cereza');
X('برتقال', 'Orange', 'Apelsin', 'Orange', 'Orange', 'Naranja');
X('ليمون', 'Lemon', 'Citron', 'Zitrone', 'Citron', 'Limón');
X('بطيخ', 'Watermelon', 'Vattenmelon', 'Wassermelone', 'Pastèque', 'Sandía');
X('فراولة', 'Strawberry', 'Jordgubbe', 'Erdbeere', 'Fraise', 'Fresa');
X('توت', 'Mulberry', 'Mullbär', 'Maulbeere', 'Mûre', 'Mora');
X('تمر', 'Date', 'Dadel', 'Dattel', 'Datte', 'Dátil');
X('إجاص', 'Pear', 'Päron', 'Birne', 'Poire', 'Pera');
X('مانجو', 'Mango', 'Mango', 'Mango', 'Mangue', 'Mango');
X('أسد', 'Lion', 'Lejon', 'Löwe', 'Lion', 'León');
X('نمر', 'Tiger', 'Tiger', 'Tiger', 'Tigre', 'Tigre');
X('فيل', 'Elephant', 'Elefant', 'Elefant', 'Éléphant', 'Elefante');
X('زرافة', 'Giraffe', 'Giraff', 'Giraffe', 'Girafe', 'Jirafa');
X('حصان', 'Horse', 'Häst', 'Pferd', 'Cheval', 'Caballo');
X('جمل', 'Camel', 'Kamel', 'Kamel', 'Chameau', 'Camello');
X('ذئب', 'Wolf', 'Varg', 'Wolf', 'Loup', 'Lobo');
X('ثعلب', 'Fox', 'Räv', 'Fuchs', 'Renard', 'Zorro');
X('أرنب', 'Rabbit', 'Kanin', 'Hase', 'Lapin', 'Conejo');
X('غزال', 'Gazelle', 'Gasell', 'Gazelle', 'Gazelle', 'Gacela');
X('دب', 'Bear', 'Björn', 'Bär', 'Ours', 'Oso');
X('قرد', 'Monkey', 'Apa', 'Affe', 'Singe', 'Mono');
X('نسر', 'Eagle', 'Örn', 'Adler', 'Aigle', 'Águila');
X('بومة', 'Owl', 'Uggla', 'Eule', 'Chouette', 'Búho');
X('سلحفاة', 'Turtle', 'Sköldpadda', 'Schildkröte', 'Tortue', 'Tortuga');
X('تمساح', 'Crocodile', 'Krokodil', 'Krokodil', 'Crocodile', 'Cocodrilo');
X('ذاكرة', 'Memory', 'Minne', 'Gedächtnis', 'Mémoire', 'Memoria');
X('احفظ هذه الكلمات جيداً!', 'Memorize these words well!', 'Lägg de här orden på minnet!', 'Merk dir diese Wörter gut!', 'Retiens bien ces mots !', '¡Memoriza bien estas palabras!');
X('أي كلمة لم تكن على الشاشة؟', 'Which word was not on the screen?', 'Vilket ord fanns inte på skärmen?', 'Welches Wort war nicht auf dem Bildschirm?', 'Quel mot n’était pas à l’écran ?', '¿Qué palabra no estaba en la pantalla?');
X('الكلمة «{0}» لم تظهر. الكلمات التي ظهرت: {1}.', 'The word “{0}” was not shown. The words shown: {1}.', 'Ordet ”{0}” visades inte. Orden som visades: {1}.', 'Das Wort „{0}“ wurde nicht gezeigt. Gezeigt wurden: {1}.', 'Le mot « {0} » n’a pas été montré. Les mots montrés : {1}.', 'La palabra «{0}» no apareció. Las palabras que aparecieron: {1}.');
X('احفظ هذه الأعداد جيداً!', 'Memorize these numbers well!', 'Lägg de här talen på minnet!', 'Merk dir diese Zahlen gut!', 'Retiens bien ces nombres !', '¡Memoriza bien estos números!');
X('أي عدد لم يكن على الشاشة؟', 'Which number was not on the screen?', 'Vilket tal fanns inte på skärmen?', 'Welche Zahl war nicht auf dem Bildschirm?', 'Quel nombre n’était pas à l’écran ?', '¿Qué número no estaba en la pantalla?');
X('العدد {0} لم يظهر. الأعداد التي ظهرت: {1}.', 'The number {0} was not shown. The numbers shown: {1}.', 'Talet {0} visades inte. Talen som visades: {1}.', 'Die Zahl {0} wurde nicht gezeigt. Gezeigt wurden: {1}.', 'Le nombre {0} n’a pas été montré. Les nombres montrés : {1}.', 'El número {0} no apareció. Los números que aparecieron: {1}.');
X('احفظ لون كل مربع مع رقمه!', 'Memorize the color of each square with its number!', 'Lägg varje rutas färg och nummer på minnet!', 'Merk dir die Farbe jedes Quadrats mit seiner Nummer!', 'Retiens la couleur de chaque carré avec son numéro !', '¡Memoriza el color de cada cuadrado con su número!');
X('ما لون المربع رقم {0}؟', 'What color was square number {0}?', 'Vilken färg hade ruta nummer {0}?', 'Welche Farbe hatte Quadrat Nummer {0}?', 'De quelle couleur était le carré numéro {0} ?', '¿De qué color era el cuadrado número {0}?');
X('ألوان المربعات بالترتيب من 1 إلى 6: {0}.', 'The colors of the squares in order from 1 to 6: {0}.', 'Rutornas färger i ordning från 1 till 6: {0}.', 'Die Farben der Quadrate der Reihe nach von 1 bis 6: {0}.', 'Les couleurs des carrés dans l’ordre de 1 à 6 : {0}.', 'Los colores de los cuadrados en orden del 1 al 6: {0}.');
X('كم كلمة مكتوبة بلونٍ يطابق معناها؟', 'How many words are written in the color they name?', 'Hur många ord är skrivna i den färg som ordet betyder?', 'Wie viele Wörter stehen in der Farbe, die sie nennen?', 'Combien de mots sont écrits dans la couleur qu’ils désignent ?', '¿Cuántas palabras están escritas en el color que nombran?');
X('الجواب {0} من {1}. تُحسب الكلمة حين يكون لون حروفها هو اللون الذي تسميه، ولا تُحسب إن كُتبت بلون آخر.', 'The answer is {0} of {1}. A word counts when the color of its letters is the color it names, and does not count if it is written in another color.', 'Svaret är {0} av {1}. Ett ord räknas när bokstävernas färg är den färg ordet betyder, och räknas inte om det är skrivet i en annan färg.', 'Die Antwort ist {0} von {1}. Ein Wort zählt, wenn die Farbe seiner Buchstaben die Farbe ist, die es nennt, und zählt nicht, wenn es in einer anderen Farbe steht.', 'La réponse est {0} sur {1}. Un mot compte quand la couleur de ses lettres est celle qu’il désigne, et ne compte pas s’il est écrit dans une autre couleur.', 'La respuesta es {0} de {1}. Una palabra cuenta cuando el color de sus letras es el color que nombra, y no cuenta si está escrita en otro color.');
X('ابدأ بالعدد {0}', 'Start with {0}', 'Börja med {0}', 'Beginne mit {0}', 'Commence avec {0}', 'Empieza con {0}');
X('اضرب في {0}', 'Multiply by {0}', 'Multiplicera med {0}', 'Multipliziere mit {0}', 'Multiplie par {0}', 'Multiplica por {0}');
X('اقسم على {0}', 'Divide by {0}', 'Dividera med {0}', 'Teile durch {0}', 'Divise par {0}', 'Divide entre {0}');
X('أضف {0}', 'Add {0}', 'Lägg till {0}', 'Addiere {0}', 'Ajoute {0}', 'Suma {0}');
X('اطرح {0}', 'Subtract {0}', 'Dra ifrån {0}', 'Subtrahiere {0}', 'Soustrais {0}', 'Resta {0}');
X('سلسلة حسابية: تابع العمليات بتركيز!', 'A chain of calculations: follow the steps closely!', 'En räknekedja: följ stegen noga!', 'Eine Rechenkette: Verfolge die Schritte genau!', 'Une chaîne de calculs : suis bien les étapes !', 'Una cadena de cálculos: ¡sigue bien los pasos!');
X('ما الناتج النهائي؟', 'What is the final result?', 'Vad blir slutresultatet?', 'Was ist das Endergebnis?', 'Quel est le résultat final ?', '¿Cuál es el resultado final?');
X('الخطوات بالترتيب: {0}.', 'The steps in order: {0}.', 'Stegen i ordning: {0}.', 'Die Schritte der Reihe nach: {0}.', 'Les étapes dans l’ordre : {0}.', 'Los pasos en orden: {0}.');
X(' ثم ', ', then ', ', sedan ', ', dann ', ', puis ', ', luego ');

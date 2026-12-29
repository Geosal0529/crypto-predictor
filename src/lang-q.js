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
(function () {
  var i;
  /* ألوان بصيغها: [مؤنث عربي، مذكر عربي معرّف، en، sv جمع/معرّف، de صفة جمع، de مؤنث مرفوع، de مجرور، fr جمع مذكر، fr مفرد مذكر، fr مفرد مؤنث، es جمع مذكر، es مفرد مذكر، es مفرد مؤنث، المذكر العربي] */
  var C = [['حمراء', 'الأحمر', 'red', 'röda', 'rote', 'rote', 'roten', 'rouges', 'rouge', 'rouge', 'rojos', 'rojo', 'roja', 'أحمر', 'röd', 'rot'],
    ['زرقاء', 'الأزرق', 'blue', 'blå', 'blaue', 'blaue', 'blauen', 'bleus', 'bleu', 'bleue', 'azules', 'azul', 'azul', 'أزرق', 'blå', 'blau'],
    ['صفراء', 'الأصفر', 'yellow', 'gula', 'gelbe', 'gelbe', 'gelben', 'jaunes', 'jaune', 'jaune', 'amarillos', 'amarillo', 'amarilla', 'أصفر', 'gul', 'gelb'],
    ['خضراء', 'الأخضر', 'green', 'gröna', 'grüne', 'grüne', 'grünen', 'verts', 'vert', 'verte', 'verdes', 'verde', 'verde', 'أخضر', 'grön', 'grün']];
  for (i = 0; i < 4; i++) {
    /* مجموع الأعداد داخل الدوائر الملوّنة */
    X('ما مجموع الأعداد داخل الدوائر ال' + C[i][0] + '؟', 'What is the sum of the numbers inside the ' + C[i][2] + ' circles?', 'Vad är summan av talen i de ' + C[i][3] + ' cirklarna?',
      'Wie groß ist die Summe der Zahlen in den ' + C[i][6] + ' Kreisen?', 'Quelle est la somme des nombres dans les cercles ' + C[i][7] + '\u00A0?', '¿Cuánto suman los números dentro de los círculos ' + C[i][10] + '?');
    /* لمحة خاطفة: نقاط ملوّنة */
    X('كم نقطة ' + C[i][0] + ' ظهرت؟', 'How many ' + C[i][2] + ' dots appeared?', 'Hur många ' + C[i][3] + ' prickar visades?', 'Wie viele ' + C[i][4] + ' Punkte waren zu sehen?',
      'Combien de points ' + C[i][7] + ' sont apparus\u00A0?', '¿Cuántos puntos ' + C[i][10] + ' aparecieron?');
    /* ذاكرة الأشكال: أي شكل كان لونه كذا */
    X('أي شكل كان لونه ' + C[i][13] + '؟', 'Which shape was ' + C[i][2] + '?', 'Vilken form var ' + C[i][14] + '?', 'Welche Form war ' + C[i][15] + '?', 'Quelle forme était ' + C[i][9] + '\u00A0?', '¿Qué figura era ' + C[i][12] + '?');
    /* الصناديق الملوّنة وعباراتها */
    X('الصندوق ' + C[i][1], 'The ' + C[i][2] + ' box', 'Den ' + C[i][3] + ' lådan', 'Die ' + C[i][5] + ' Kiste', 'Le coffre ' + C[i][8], 'El cofre ' + C[i][11]);
    X('الجائزة في الصندوق ' + C[i][1], 'The prize is in the ' + C[i][2] + ' box', 'Priset finns i den ' + C[i][3] + ' lådan', 'Der Preis ist in der ' + C[i][6] + ' Kiste', 'Le prix est dans le coffre ' + C[i][8], 'El premio está en el cofre ' + C[i][11]);
    X('الجائزة ليست في الصندوق ' + C[i][1], 'The prize is not in the ' + C[i][2] + ' box', 'Priset finns inte i den ' + C[i][3] + ' lådan', 'Der Preis ist nicht in der ' + C[i][6] + ' Kiste', 'Le prix n’est pas dans le coffre ' + C[i][8], 'El premio no está en el cofre ' + C[i][11]);
  }
  /* ذاكرة الأشكال: ما لون الشكل كذا */
  var S = [['المثلث', 'the triangle', 'triangeln', 'das Dreieck', 'le triangle', 'el triángulo'], ['المربع', 'the square', 'kvadraten', 'das Quadrat', 'le carré', 'el cuadrado'], ['الدائرة', 'the circle', 'cirkeln', 'der Kreis', 'le cercle', 'el círculo'],
    ['النجمة', 'the star', 'stjärnan', 'der Stern', 'l’étoile', 'la estrella'], ['المعيّن', 'the diamond', 'romben', 'die Raute', 'le losange', 'el rombo'], ['السداسي', 'the hexagon', 'sexhörningen', 'das Sechseck', 'l’hexagone', 'el hexágono']];
  for (i = 0; i < 6; i++) X('ما لون ' + S[i][0] + '؟', 'What color was ' + S[i][1] + '?', 'Vilken färg hade ' + S[i][2] + '?', 'Welche Farbe hatte ' + S[i][3] + '?', 'De quelle couleur était ' + S[i][4] + '\u00A0?', '¿De qué color era ' + S[i][5] + '?');
  /* لغز الترتيب: أطول وأقصر، أكبر وأصغر سناً، أسرع وأبطأ. الأسماء في الألمانية والفرنسية والإسبانية أسماء ذكور كلها، فتصح صيغة المذكر في الجملة والسؤال؛ والأسماء الفرنسية تبدأ بحرف ساكن (لا qu’ قبلها). في الإنجليزية والسويدية لا تتغير الصيغة، فالأسماء فيهما ذكور وإناث */
  var A = [['أطول', 'is taller than', 'är längre än', 'ist größer als', 'est plus grand que', 'es más alto que', 'الأطول', 'Who is the tallest?', 'Vem är längst?', 'Wer ist der Größte?', 'Qui est le plus grand\u00A0?', '¿Quién es el más alto?'],
    ['أقصر', 'is shorter than', 'är kortare än', 'ist kleiner als', 'est plus petit que', 'es más bajo que', 'الأقصر', 'Who is the shortest?', 'Vem är kortast?', 'Wer ist der Kleinste?', 'Qui est le plus petit\u00A0?', '¿Quién es el más bajo?'],
    ['أكبر', 'is older than', 'är äldre än', 'ist älter als', 'est plus âgé que', 'es mayor que', 'الأكبر سناً', 'Who is the oldest?', 'Vem är äldst?', 'Wer ist der Älteste?', 'Qui est le plus âgé\u00A0?', '¿Quién es el mayor?'],
    ['أصغر', 'is younger than', 'är yngre än', 'ist jünger als', 'est plus jeune que', 'es menor que', 'الأصغر سناً', 'Who is the youngest?', 'Vem är yngst?', 'Wer ist der Jüngste?', 'Qui est le plus jeune\u00A0?', '¿Quién es el menor?'],
    ['أسرع', 'is faster than', 'är snabbare än', 'ist schneller als', 'est plus rapide que', 'es más rápido que', 'الأسرع', 'Who is the fastest?', 'Vem är snabbast?', 'Wer ist der Schnellste?', 'Qui est le plus rapide\u00A0?', '¿Quién es el más rápido?'],
    ['أبطأ', 'is slower than', 'är långsammare än', 'ist langsamer als', 'est plus lent que', 'es más lento que', 'الأبطأ', 'Who is the slowest?', 'Vem är långsammast?', 'Wer ist der Langsamste?', 'Qui est le plus lent\u00A0?', '¿Quién es el más lento?']];
  for (i = 0; i < 6; i++) {
    X('{0} ' + A[i][0] + ' من {1}', '{0} ' + A[i][1] + ' {1}', '{0} ' + A[i][2] + ' {1}', '{0} ' + A[i][3] + ' {1}', '{0} ' + A[i][4] + ' {1}', '{0} ' + A[i][5] + ' {1}');
    X('من ' + A[i][6] + '؟', A[i][7], A[i][8], A[i][9], A[i][10], A[i][11]);
  }
  /* شرح لغز الترتيب: من الأكثر إلى الأقل */
  X('الترتيب من الأطول إلى الأقصر: {0}', 'From tallest to shortest: {0}', 'Från längst till kortast: {0}', 'Vom Größten zum Kleinsten: {0}', 'Du plus grand au plus petit\u00A0: {0}', 'Del más alto al más bajo: {0}');
  X('الترتيب من الأكبر سناً إلى الأصغر سناً: {0}', 'From oldest to youngest: {0}', 'Från äldst till yngst: {0}', 'Vom Ältesten zum Jüngsten: {0}', 'Du plus âgé au plus jeune\u00A0: {0}', 'Del mayor al menor: {0}');
  X('الترتيب من الأسرع إلى الأبطأ: {0}', 'From fastest to slowest: {0}', 'Från snabbast till långsammast: {0}', 'Vom Schnellsten zum Langsamsten: {0}', 'Du plus rapide au plus lent\u00A0: {0}', 'Del más rápido al más lento: {0}');
  X('من الثاني طولاً بعد الأطول؟', 'Who is the second tallest?', 'Vem är näst längst?', 'Wer ist der Zweitgrößte?', 'Qui est le deuxième plus grand\u00A0?', '¿Quién es el segundo más alto?');
  X('من الثاني سناً بعد الأكبر سناً؟', 'Who is the second oldest?', 'Vem är näst äldst?', 'Wer ist der Zweitälteste?', 'Qui est le deuxième plus âgé\u00A0?', '¿Quién es el segundo mayor?');
  X('من الثاني سرعةً بعد الأسرع؟', 'Who is the second fastest?', 'Vem är näst snabbast?', 'Wer ist der Zweitschnellste?', 'Qui est le deuxième plus rapide\u00A0?', '¿Quién es el segundo más rápido?');
  /* قواعد العملية المجهولة: «الأول» العدد قبل الرمز و«الثاني» العدد بعده (السطر يُكتب من اليسار في كل اللغات) */
  var R = ['الأول × 2 + الثاني', 'الأول + الثاني × 2', '(الأول + الثاني) × 2', 'الأول × الثاني + 1', 'الأول × الثاني − 1', 'الأول × 3 − الثاني', 'الأول × الثاني + الأول', 'الأول × الثاني + الثاني', 'مربع الأول + الثاني',
    'الأول + مربع الثاني', '(الأول + الثاني) × 3', 'الأول × الثاني + الأول + الثاني', 'مربع الأول − الثاني', 'الأول × (الأول + الثاني)', 'مربع الأول + مربع الثاني', '(الأول − الثاني) × (الأول + الثاني)', 'الأول × الثاني × 2 − الأول'];
  function sub(t, a, b) { return t.replace(/مربع الأول/g, a + '²').replace(/مربع الثاني/g, b + '²').replace(/الأول/g, a).replace(/الثاني/g, b); }
  /* في غير العربية تُكتب القاعدة بالحرفين a و b (والجملة التي تسبقها تقول: a العدد الأول و b الثاني)، فلا كلمات تُترجم */
  for (i = 0; i < R.length; i++) X(R[i], sub(R[i], 'a', 'b'), sub(R[i], 'a', 'b'), sub(R[i], 'a', 'b'), sub(R[i], 'a', 'b'), sub(R[i], 'a', 'b'));
})();
/* أسماء الأشكال التي لا ترد نصاً ثابتاً في الكود (shn) */
X('المعيّن', 'Diamond', 'Romb', 'Raute', 'Losange', 'Rombo');
X('السداسي', 'Hexagon', 'Sexhörning', 'Sechseck', 'Hexagone', 'Hexágono');
XN('hrs', ['{0} hour', '{0} hours'], ['{0} timme', '{0} timmar'], ['{0} Stunde', '{0} Stunden'], ['{0} heure', '{0} heures'], ['{0} hora', '{0} horas']);
XN('mins', ['{0} minute', '{0} minutes'], ['{0} minut', '{0} minuter'], ['{0} Minute', '{0} Minuten'], ['{0} minute', '{0} minutes'], ['{0} minuto', '{0} minutos']);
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
X('شكل تبدّل', 'different shape', 'annan form', 'andere Form', 'forme différente', 'forma distinta');
X('لون تغيّر', 'different color', 'annan färg', 'andere Farbe', 'couleur différente', 'color distinto');
X('مثلث انقلب', 'flipped triangle', 'vänd triangel', 'umgedrehtes Dreieck', 'triangle retourné', 'triángulo invertido');
X('كم فرقاً بين الصورتين؟', 'How many differences are there between the two pictures?', 'Hur många skillnader finns det mellan de två bilderna?', 'Wie viele Unterschiede gibt es zwischen den beiden Bildern?', 'Combien de différences y a-t-il entre les deux images ?', '¿Cuántas diferencias hay entre las dos imágenes?');
X('عدد الفروق {0}. أنواعها: {1}', 'Number of differences: {0}. Kinds: {1}', 'Antal skillnader: {0}. Typer: {1}', 'Anzahl der Unterschiede: {0}. Arten: {1}', 'Nombre de différences : {0}. Types : {1}', 'Número de diferencias: {0}. Tipos: {1}');
X('ذكاء بصري', 'Visual logic', 'Visuell logik', 'Visuelle Logik', 'Logique visuelle', 'Lógica visual');
X('كم مكعباً في هذا البناء؟ عُدّ المخفيّ منها أيضاً.', 'How many cubes are in this structure? Count the hidden ones too.', 'Hur många kuber finns i det här bygget? Räkna de dolda också.', 'Wie viele Würfel hat dieses Bauwerk? Zähle auch die verdeckten mit.', 'Combien de cubes y a-t-il dans cette construction ? Compte aussi ceux qui sont cachés.', '¿Cuántos cubos hay en esta construcción? Cuenta también los ocultos.');
X('الرقم على كل عمود ارتفاعه، والمجموع {0}', 'The number on each stack is its height; the total is {0}', 'Talet på varje stapel är dess höjd; summan är {0}', 'Die Zahl auf jedem Stapel ist seine Höhe; die Summe ist {0}', 'Le nombre sur chaque pile est sa hauteur ; le total est {0}', 'El número sobre cada pila es su altura; el total es {0}');
X('كم مثلثاً في هذا الشكل؟ عُدّ الصغير والكبير.', 'How many triangles are in this figure? Count the small ones and the large ones.', 'Hur många trianglar finns i den här figuren? Räkna både små och stora.', 'Wie viele Dreiecke sind in dieser Figur? Zähle die kleinen und die großen.', 'Combien de triangles y a-t-il dans cette figure ? Compte les petits et les grands.', '¿Cuántos triángulos hay en esta figura? Cuenta los pequeños y los grandes.');
X('كل مثلث يحدّه خطان مائلان وخط أفقي. نعدّ عند كل خط أفقي من الأسفل: {0}', 'Every triangle is bounded by two slanted lines and one horizontal line. Counting at each horizontal line, from the bottom up: {0}', 'Varje triangel begränsas av två sneda linjer och en vågrät linje. Vi räknar vid varje vågrät linje, nerifrån och upp: {0}', 'Jedes Dreieck wird von zwei schrägen Linien und einer waagerechten Linie begrenzt. Wir zählen an jeder waagerechten Linie, von unten nach oben: {0}', 'Chaque triangle est délimité par deux lignes obliques et une ligne horizontale. On compte à chaque ligne horizontale, de bas en haut : {0}', 'Cada triángulo está limitado por dos líneas inclinadas y una línea horizontal. Contamos en cada línea horizontal, de abajo arriba: {0}');
X('كم مربعاً في هذا الشكل؟ عُدّ المربعات بكل الأحجام.', 'How many squares are in this figure? Count squares of every size.', 'Hur många kvadrater finns i den här figuren? Räkna kvadrater i alla storlekar.', 'Wie viele Quadrate sind in dieser Figur? Zähle Quadrate jeder Größe.', 'Combien de carrés y a-t-il dans cette figure ? Compte les carrés de toutes les tailles.', '¿Cuántos cuadrados hay en esta figura? Cuenta los cuadrados de todos los tamaños.');
X('مربعات حدودها مرسومة كاملة: {0}، والمجموع {1}', 'Squares whose sides are fully drawn: {0}; total {1}', 'Kvadrater vars sidor är helt utritade: {0}; totalt {1}', 'Quadrate, deren Seiten vollständig gezeichnet sind: {0}; insgesamt {1}', 'Carrés dont les côtés sont entièrement tracés : {0} ; total {1}', 'Cuadrados con los lados completamente dibujados: {0}; total {1}');
X('كم مستطيلاً في هذا الشكل؟ المربع مستطيل أيضاً.', 'How many rectangles are in this figure? A square is a rectangle too.', 'Hur många rektanglar finns i den här figuren? En kvadrat är också en rektangel.', 'Wie viele Rechtecke sind in dieser Figur? Auch ein Quadrat ist ein Rechteck.', 'Combien de rectangles y a-t-il dans cette figure ? Un carré est aussi un rectangle.', '¿Cuántos rectángulos hay en esta figura? Un cuadrado también es un rectángulo.');
X('كل مستطيل حدوده الأربعة مرسومة كاملة يُحسب، صغيراً كان أو كبيراً: المجموع {0}', 'Every rectangle with all four sides fully drawn counts, small or large: {0} in total', 'Varje rektangel med alla fyra sidor helt utritade räknas, liten som stor: totalt {0}', 'Jedes Rechteck, dessen vier Seiten vollständig gezeichnet sind, zählt, ob klein oder groß: insgesamt {0}', 'Chaque rectangle dont les quatre côtés sont entièrement tracés compte, petit ou grand : {0} au total', 'Cada rectángulo con sus cuatro lados completamente dibujados cuenta, sea pequeño o grande: {0} en total');
X('عدد واحد من 1 إلى {0} غائب عن الصورة. ما هو؟', 'One number from 1 to {0} is missing from the picture. Which one?', 'Ett tal från 1 till {0} saknas i bilden. Vilket?', 'Eine Zahl von 1 bis {0} fehlt im Bild. Welche?', 'Un nombre de 1 à {0} manque dans l’image. Lequel ?', 'Falta un número del 1 al {0} en la imagen. ¿Cuál?');
X('العدد الغائب هو {0}', 'The missing number is {0}', 'Talet som saknas är {0}', 'Die fehlende Zahl ist {0}', 'Le nombre manquant est {0}', 'El número que falta es {0}');
X('عدد واحد ظهر في الصورة مرتين. ما هو؟', 'One number appears twice in the picture. Which one?', 'Ett tal finns två gånger i bilden. Vilket?', 'Eine Zahl kommt im Bild zweimal vor. Welche?', 'Un nombre apparaît deux fois dans l’image. Lequel ?', 'Un número aparece dos veces en la imagen. ¿Cuál?');
X('العدد {0} كُتب في الصورة مرتين، وكل عدد آخر كُتب مرة واحدة.', 'The number {0} is written twice in the picture; every other number is written once.', 'Talet {0} står två gånger i bilden; alla andra tal står en gång.', 'Die Zahl {0} steht zweimal im Bild; jede andere Zahl steht nur einmal da.', 'Le nombre {0} est écrit deux fois dans l’image ; tous les autres ne le sont qu’une fois.', 'El número {0} está escrito dos veces en la imagen; los demás, solo una vez.');
X('المثلث', 'Triangle', 'Triangel', 'Dreieck', 'Triangle', 'Triángulo');
X('المربع', 'Square', 'Kvadrat', 'Quadrat', 'Carré', 'Cuadrado');
X('الدائرة', 'Circle', 'Cirkel', 'Kreis', 'Cercle', 'Círculo');
X('النجمة', 'Star', 'Stjärna', 'Stern', 'Étoile', 'Estrella');
X('الأحمر', 'Red', 'Röd', 'Rot', 'Rouge', 'Rojo');
X('الأزرق', 'Blue', 'Blå', 'Blau', 'Bleu', 'Azul');
X('الأصفر', 'Yellow', 'Gul', 'Gelb', 'Jaune', 'Amarillo');
X('الأخضر', 'Green', 'Grön', 'Grün', 'Vert', 'Verde');
X('أي شكل هو الأكثر عدداً في الصورة؟', 'Which shape appears most often in the picture?', 'Vilken form finns det flest av i bilden?', 'Welche Form kommt im Bild am häufigsten vor?', 'Quelle forme apparaît le plus souvent dans l’image ?', '¿Qué figura aparece más veces en la imagen?');
X('أي لون هو الأكثر ظهوراً في الصورة؟', 'Which color appears most often in the picture?', 'Vilken färg förekommer oftast i bilden?', 'Welche Farbe kommt im Bild am häufigsten vor?', 'Quelle couleur apparaît le plus souvent dans l’image ?', '¿Qué color aparece más veces en la imagen?');
X('كل رقم يسير على خطه من اليمين إلى اليسار، وكلما صادف جسراً عبره إلى الخط الآخر. أي رقم يصل إلى النجمة؟', 'Each number travels along its line from right to left, and whenever it meets a bridge it crosses to the other line. Which number reaches the star?', 'Varje siffra följer sin linje från höger till vänster, och varje gång den möter en bro går den över till den andra linjen. Vilken siffra når stjärnan?', 'Jede Zahl wandert auf ihrer Linie von rechts nach links, und immer wenn sie auf eine Brücke trifft, wechselt sie auf die andere Linie. Welche Zahl erreicht den Stern?', 'Chaque nombre suit sa ligne de droite à gauche, et chaque fois qu’il rencontre un pont, il passe sur l’autre ligne. Quel nombre atteint l’étoile ?', 'Cada número avanza por su línea de derecha a izquierda y, cada vez que encuentra un puente, cruza a la otra línea. ¿Qué número llega a la estrella?');
X('الأسهل أن تبدأ من النجمة وتتبع الخط رجوعاً نحو اليمين، فتصل إلى الرقم {0}. عدد الجسور في طريقه: {1}', 'The easiest way is to start at the star and follow the line back toward the right: you arrive at number {0}. Bridges on its way: {1}', 'Enklast är att börja vid stjärnan och följa linjen bakåt åt höger: då kommer du till siffran {0}. Antal broar på vägen: {1}', 'Am einfachsten beginnst du beim Stern und folgst der Linie rückwärts nach rechts: So kommst du zur Zahl {0}. Brücken auf ihrem Weg: {1}', 'Le plus simple est de partir de l’étoile et de suivre la ligne à rebours vers la droite : on arrive au nombre {0}. Ponts sur son chemin : {1}', 'Lo más fácil es empezar en la estrella y seguir la línea hacia atrás, hacia la derecha: así llegas al número {0}. Puentes en su camino: {1}');
X('ثلاثة من هذه الأشكال شكلٌ واحد دُوِّر، والرابع صورته في المرآة. أيّها المختلف؟', 'Three of these figures are the same figure, rotated; the fourth is its mirror image. Which one is different?', 'Tre av de här figurerna är samma figur som har vridits; den fjärde är dess spegelbild. Vilken är annorlunda?', 'Drei dieser Figuren sind dieselbe Figur, nur gedreht; die vierte ist ihr Spiegelbild. Welche ist anders?', 'Trois de ces figures sont la même figure, tournée ; la quatrième est son image dans un miroir. Laquelle est différente ?', 'Tres de estas figuras son la misma figura, girada; la cuarta es su imagen en un espejo. ¿Cuál es la diferente?');
X('الشكل 1', 'Figure 1', 'Figur 1', 'Figur 1', 'Figure 1', 'Figura 1');
X('الشكل 2', 'Figure 2', 'Figur 2', 'Figur 2', 'Figure 2', 'Figura 2');
X('الشكل 3', 'Figure 3', 'Figur 3', 'Figur 3', 'Figure 3', 'Figura 3');
X('الشكل 4', 'Figure 4', 'Figur 4', 'Figur 4', 'Figure 4', 'Figura 4');
X('الشكل {0} لا ينطبق على البقية مهما دوّرته', 'Figure {0} cannot be made to match the others, however you rotate it', 'Figur {0} går inte att få att stämma med de andra, hur du än vrider den', 'Figur {0} lässt sich nicht mit den anderen zur Deckung bringen, wie man sie auch dreht', 'La figure {0} ne peut pas se superposer aux autres, quelle que soit la façon de la tourner', 'La figura {0} no coincide con las demás por mucho que la gires');
X('هذه ساعة كما تظهر في المرآة. كم الوقت الحقيقي؟', 'This is a clock as it looks in a mirror. What is the real time?', 'Så här ser en klocka ut i en spegel. Vad är klockan egentligen?', 'So sieht eine Uhr im Spiegel aus. Wie spät ist es wirklich?', 'Voici une horloge vue dans un miroir. Quelle heure est-il vraiment ?', 'Este es un reloj visto en un espejo. ¿Qué hora es en realidad?');
X('في المرآة تبدو {0}، والوقت الحقيقي {1}', 'In the mirror it looks like {0}; the real time is {1}', 'I spegeln ser den ut att visa {0}; den riktiga tiden är {1}', 'Im Spiegel sieht es aus wie {0}; die wirkliche Zeit ist {1}', 'Dans le miroir, on croit lire {0} ; l’heure réelle est {1}', 'En el espejo parece marcar {0}; la hora real es {1}');
X('الساعة الآن كما في الصورة. كم تصير بعد {0} و{1}؟', 'The clock shows the time now. What time will it be in {0} and {1}?', 'Klockan visar tiden just nu. Vad är klockan om {0} och {1}?', 'Die Uhr zeigt, wie spät es jetzt ist. Wie spät ist es in {0} und {1}?', 'L’horloge indique l’heure qu’il est maintenant. Quelle heure sera-t-il dans {0} et {1} ?', 'El reloj marca la hora que es ahora. ¿Qué hora será dentro de {0} y {1}?');
X('الساعة الآن {0}، وتصير {1}', 'It is {0} now, and it will be {1}', 'Klockan är {0} nu och blir {1}', 'Jetzt ist es {0}, dann wird es {1}', 'Il est {0} maintenant, et il sera {1}', 'El reloj marca {0} ahora y marcará {1}');
X('ذكاء', 'Logic', 'Logik', 'Logik', 'Logique', 'Lógica');
X('نرى من كل نرد وجهه العلوي فقط. ما مجموع نقاط الأوجه الخمسة الأخرى في النردات كلها؟ (مجموع أوجه النرد الواحد 21)', 'We see only the top face of each die. What is the total of the dots on the other five faces of all the dice? (The faces of one die add up to 21.)', 'Vi ser bara ovansidan av varje tärning. Hur många prickar finns det sammanlagt på de fem andra sidorna av alla tärningarna? (Sidorna på en tärning har sammanlagt 21 prickar.)', 'Wir sehen von jedem Würfel nur die Oberseite. Wie viele Augen haben die fünf anderen Seiten aller Würfel zusammen? (Die Seiten eines Würfels haben zusammen 21 Augen.)', 'On ne voit que la face du dessus de chaque dé. Quel est le total des points sur les cinq autres faces de tous les dés ? (Les faces d’un dé totalisent 21 points.)', 'Solo vemos la cara superior de cada dado. ¿Cuánto suman los puntos de las otras cinco caras de todos los dados? (Las caras de un dado suman 21 puntos.)');
X('نرى الوجه العلوي لكل نرد. ما مجموع النقاط على الأوجه السفلية الملامسة للطاولة؟ (في النرد كل وجهين متقابلين مجموعهما 7)', 'We see the top face of each die. What is the total of the dots on the bottom faces, the ones touching the table? (On a die, two opposite faces always add up to 7.)', 'Vi ser ovansidan av varje tärning. Hur många prickar finns det sammanlagt på undersidorna, de som ligger mot bordet? (På en tärning har två motsatta sidor alltid sammanlagt 7 prickar.)', 'Wir sehen die Oberseite jedes Würfels. Wie viele Augen haben die Unterseiten, die auf dem Tisch liegen, zusammen? (Bei einem Würfel ergeben zwei gegenüberliegende Seiten immer 7.)', 'On voit la face du dessus de chaque dé. Quel est le total des points sur les faces du dessous, celles qui touchent la table ? (Sur un dé, deux faces opposées totalisent toujours 7.)', 'Vemos la cara superior de cada dado. ¿Cuánto suman los puntos de las caras inferiores, las que tocan la mesa? (En un dado, dos caras opuestas siempre suman 7.)');
X('كل شكل يساوي عدداً. ما ناتج السطر الأخير؟', 'Each shape stands for a number. What is the result of the last row?', 'Varje form står för ett tal. Vad blir resultatet på sista raden?', 'Jede Form steht für eine Zahl. Was ergibt die letzte Zeile?', 'Chaque forme vaut un nombre. Quel est le résultat de la dernière ligne ?', 'Cada figura vale un número. ¿Cuál es el resultado de la última fila?');
X('{0} {1}، {2} {3}، {4} {5}، والضرب قبل الجمع، فالناتج {6}', '{0} = {1}, {2} = {3}, {4} = {5}; multiplication comes before addition, so the result is {6}', '{0} = {1}, {2} = {3}, {4} = {5}; multiplikation räknas före addition, så resultatet är {6}', '{0} = {1}, {2} = {3}, {4} = {5}; es gilt Punkt vor Strich, also ist das Ergebnis {6}', '{0} = {1}, {2} = {3}, {4} = {5} ; la multiplication passe avant l’addition, donc le résultat est {6}', '{0} = {1}, {2} = {3}, {4} = {5}; la multiplicación va antes que la suma, así que el resultado es {6}');
X('{0} {1}، {2} {3}، {4} {5}، فالناتج {6}', '{0} = {1}, {2} = {3}, {4} = {5}, so the result is {6}', '{0} = {1}, {2} = {3}, {4} = {5}, så resultatet är {6}', '{0} = {1}, {2} = {3}, {4} = {5}, also ist das Ergebnis {6}', '{0} = {1}, {2} = {3}, {4} = {5}, donc le résultat est {6}', '{0} = {1}, {2} = {3}, {4} = {5}, así que el resultado es {6}');
X('الزهرة {0} بتلات لا {1}', 'the flower has {0} petals, not {1}', 'blomman har {0} kronblad, inte {1}', 'die Blume hat {0} Blütenblätter, nicht {1}', 'la fleur a {0} pétales et non {1}', 'la flor tiene {0} pétalos y no {1}');
X('نقاط المربع {0} لا {1}', 'the square has {0} dots, not {1}', 'kvadraten har {0} prickar, inte {1}', 'das Quadrat hat {0} Punkte, nicht {1}', 'le carré a {0} points et non {1}', 'el cuadrado tiene {0} puntos y no {1}');
X('الأعمدة {0} لا {1}', 'there are {0} bars, not {1}', 'det är {0} staplar, inte {1}', 'es sind {0} Balken, nicht {1}', 'il y a {0} barres et non {1}', 'hay {0} barras y no {1}');
X('كل رسم يساوي عدداً. ما ناتج السطر الأخير؟', 'Each drawing stands for a number. What is the result of the last row?', 'Varje bild står för ett tal. Vad blir resultatet på sista raden?', 'Jede Zeichnung steht für eine Zahl. Was ergibt die letzte Zeile?', 'Chaque dessin vaut un nombre. Quel est le résultat de la dernière ligne ?', 'Cada dibujo vale un número. ¿Cuál es el resultado de la última fila?');
X('في السطر الأخير {0}؛ والضرب قبل الجمع: {1}', 'In the last row {0}; and multiplication comes before addition: {1}', 'På sista raden: {0}; dessutom räknas multiplikation före addition: {1}', 'In der letzten Zeile: {0}; außerdem gilt Punkt vor Strich: {1}', 'Dans la dernière ligne, {0} ; et la multiplication passe avant l’addition : {1}', 'En la última fila, {0}; y la multiplicación va antes que la suma: {1}');
X('، و', ', and ', ', och ', ', und ', ', et ', ', y ');
X('كل حجر يساوي مجموع الحجرين اللذين تحته. ما العدد مكان علامة الاستفهام؟', 'Each block equals the sum of the two blocks below it. Which number goes in place of the question mark?', 'Varje sten är summan av de två stenarna under den. Vilket tal ska stå i stället för frågetecknet?', 'Jeder Stein ist die Summe der beiden Steine darunter. Welche Zahl gehört an die Stelle des Fragezeichens?', 'Chaque brique vaut la somme des deux briques situées en dessous. Quel nombre remplace le point d’interrogation ?', 'Cada bloque vale la suma de los dos bloques que tiene debajo. ¿Qué número va en el lugar del signo de interrogación?');
X('صفوف الهرم من الأسفل إلى الأعلى: {0}. {1}', 'The rows of the pyramid, from bottom to top: {0}. {1}', 'Pyramidens rader nerifrån och upp: {0}. {1}', 'Die Reihen der Pyramide von unten nach oben: {0}. {1}', 'Les rangées de la pyramide, de bas en haut : {0}. {1}', 'Las filas de la pirámide, de abajo arriba: {0}. {1}');
X('العدد المجهول في الصف الأسفل هو {0}', 'The unknown number in the bottom row is {0}', 'Det okända talet i nedersta raden är {0}', 'Die unbekannte Zahl in der untersten Reihe ist {0}', 'Le nombre inconnu de la rangée du bas est {0}', 'El número desconocido de la fila de abajo es {0}');
X('القمة {0}', 'The top is {0}', 'Toppen är {0}', 'Die Spitze ist {0}', 'Le sommet vaut {0}', 'La cima vale {0}');
X('المعيّن عملية حسابية مجهولة، وقاعدتها واحدة في كل الأسطر. ما ناتج السطر الأخير؟', 'The diamond is an unknown operation, and its rule is the same in every row. What is the result of the last row?', 'Romben är ett okänt räknesätt, och regeln är densamma på alla rader. Vad blir resultatet på sista raden?', 'Die Raute ist eine unbekannte Rechenoperation, und ihre Regel ist in jeder Zeile dieselbe. Was ergibt die letzte Zeile?', 'Le losange est une opération inconnue, et sa règle est la même à chaque ligne. Quel est le résultat de la dernière ligne ?', 'El rombo es una operación desconocida, y su regla es la misma en todas las filas. ¿Cuál es el resultado de la última fila?');
X('القاعدة: {0}', 'The rule (a = first number, b = second number): {0}', 'Regeln (a = första talet, b = andra talet): {0}', 'Die Regel (a = erste Zahl, b = zweite Zahl): {0}', 'La règle (a = premier nombre, b = second nombre) : {0}', 'La regla (a = primer número, b = segundo número): {0}');
X('في هذا المربع مجموع كل صف يساوي مجموع كل عمود. ما العدد مكان علامة الاستفهام؟', 'In this square every row and every column has the same sum. Which number goes in place of the question mark?', 'I den här kvadraten har varje rad och varje kolumn samma summa. Vilket tal ska stå i stället för frågetecknet?', 'In diesem Quadrat haben jede Zeile und jede Spalte dieselbe Summe. Welche Zahl gehört an die Stelle des Fragezeichens?', 'Dans ce carré, chaque ligne et chaque colonne ont la même somme. Quel nombre remplace le point d’interrogation ?', 'En este cuadrado, cada fila y cada columna suman lo mismo. ¿Qué número va en el lugar del signo de interrogación?');
X('مجموع كل صف وكل عمود {0}', 'Every row and every column adds up to {0}', 'Varje rad och varje kolumn har summan {0}', 'Jede Zeile und jede Spalte ergibt {0}', 'Chaque ligne et chaque colonne totalisent {0}', 'Cada fila y cada columna suman {0}');
X('المسنّن الأحمر يدور مع عقارب الساعة. كم مسنّناً آخر يدور في الاتجاه نفسه؟', 'The red gear turns clockwise. How many other gears turn the same way?', 'Det röda kugghjulet snurrar medurs. Hur många andra kugghjul snurrar åt samma håll?', 'Das rote Zahnrad dreht sich im Uhrzeigersinn. Wie viele andere Zahnräder drehen sich in dieselbe Richtung?', 'La roue dentée rouge tourne dans le sens des aiguilles d’une montre. Combien d’autres roues tournent dans le même sens ?', 'El engranaje rojo gira en el sentido de las agujas del reloj. ¿Cuántos otros engranajes giran en el mismo sentido?');
X('كل مسنّنين متلاصقين يدوران في اتجاهين متعاكسين', 'Any two gears that touch turn in opposite directions', 'Två kugghjul som griper i varandra snurrar alltid åt motsatta håll', 'Zwei Zahnräder, die ineinandergreifen, drehen sich immer in entgegengesetzte Richtungen', 'Deux roues dentées qui se touchent tournent toujours en sens opposés', 'Dos engranajes que se tocan giran siempre en sentidos opuestos');
X('أي شكل كان في أقصى اليمين؟', 'Which shape was on the far right?', 'Vilken form var längst till höger?', 'Welche Form war ganz rechts?', 'Quelle forme était tout à droite ?', '¿Qué figura estaba en el extremo derecho?');
X('أي شكل كان في أقصى اليسار؟', 'Which shape was on the far left?', 'Vilken form var längst till vänster?', 'Welche Form war ganz links?', 'Quelle forme était tout à gauche ?', '¿Qué figura estaba en el extremo izquierdo?');
X('أي شكل كان في الوسط تماماً؟', 'Which shape was exactly in the middle?', 'Vilken form var precis i mitten?', 'Welche Form war genau in der Mitte?', 'Quelle forme était exactement au milieu ?', '¿Qué figura estaba justo en el centro?');
X('أي شكل لم يكن في الصورة؟', 'Which shape was not in the picture?', 'Vilken form fanns inte med i bilden?', 'Welche Form war nicht im Bild?', 'Quelle forme n’était pas dans l’image ?', '¿Qué figura no estaba en la imagen?');
X('احفظ الأشكال بألوانها ومواضعها!', 'Memorize the shapes, their colors and their positions!', 'Lägg formerna, deras färger och deras platser på minnet!', 'Merke dir die Formen, ihre Farben und ihre Positionen!', 'Mémorise les formes, leurs couleurs et leurs positions !', '¡Memoriza las figuras, sus colores y sus posiciones!');
X('الأشكال من اليمين إلى اليسار، ولون كل منها بين قوسين: {0}.', 'The shapes from left to right, each with its color in brackets: {0}.', 'Formerna från vänster till höger, med färgen inom parentes: {0}.', 'Die Formen von links nach rechts, jeweils mit der Farbe in Klammern: {0}.', 'Les formes de gauche à droite, avec la couleur entre parenthèses : {0}.', 'Las figuras de izquierda a derecha, con el color entre paréntesis: {0}.');
X('الشكل الغائب: {0}.', 'The shape that was missing: {0}.', 'Formen som saknades: {0}.', 'Die Form, die fehlte: {0}.', 'La forme absente : {0}.', 'La figura que faltaba: {0}.');
X('كم مرة ظهر الرقم {0}؟', 'How many times did the digit {0} appear?', 'Hur många gånger visades siffran {0}?', 'Wie oft war die Ziffer {0} zu sehen?', 'Combien de fois le chiffre {0} est-il apparu ?', '¿Cuántas veces apareció la cifra {0}?');
X('أي رقم لم يظهر على الشاشة؟', 'Which digit did not appear on the screen?', 'Vilken siffra visades inte på skärmen?', 'Welche Ziffer war nicht auf dem Bildschirm zu sehen?', 'Quel chiffre n’est pas apparu à l’écran ?', '¿Qué cifra no apareció en la pantalla?');
X('احفظ هذه الأرقام جيداً!', 'Memorize these digits well!', 'Lägg de här siffrorna noga på minnet!', 'Merke dir diese Ziffern gut!', 'Mémorise bien ces chiffres !', '¡Memoriza bien estas cifras!');
X('الأرقام التي ظهرت: {0}.', 'The digits that appeared: {0}.', 'Siffrorna som visades: {0}.', 'Die Ziffern, die zu sehen waren: {0}.', 'Les chiffres apparus : {0}.', 'Las cifras que aparecieron: {0}.');
X('عدد مرات ظهور الرقم {0}: {1}.', 'Number of times the digit {0} appeared: {1}.', 'Antal gånger siffran {0} visades: {1}.', 'Die Ziffer {0} kam {1}-mal vor.', 'Nombre d’apparitions du chiffre {0} : {1}.', 'Número de veces que apareció la cifra {0}: {1}.');
X('الرقم {0} ليس بينها.', 'The digit {0} is not among them.', 'Siffran {0} finns inte bland dem.', 'Die Ziffer {0} ist nicht dabei.', 'Le chiffre {0} n’en fait pas partie.', 'La cifra {0} no está entre ellas.');
X('لمحة خاطفة: نقاط ملوّنة تظهر لحظات ثم تختفي. انتبه لعدد كل لون!', 'A quick glimpse: colored dots appear for a moment, then disappear. Watch how many there are of each color!', 'En snabb skymt: färgade prickar visas en kort stund och försvinner sedan. Håll koll på hur många det är av varje färg!', 'Ein kurzer Blick: Farbige Punkte erscheinen für einen Moment und verschwinden wieder. Achte darauf, wie viele es von jeder Farbe sind!', 'Un bref aperçu : des points de couleur apparaissent un instant, puis disparaissent. Regarde bien combien il y en a de chaque couleur !', 'Un vistazo rápido: aparecen puntos de colores un instante y luego desaparecen. ¡Fíjate en cuántos hay de cada color!');
X('عدد النقاط من كل لون: {0}.', 'Dots of each color: {0}.', 'Antal prickar av varje färg: {0}.', 'Anzahl der Punkte je Farbe: {0}.', 'Nombre de points de chaque couleur : {0}.', 'Número de puntos de cada color: {0}.');
X('الجائزة في داخلي', 'The prize is in this box', 'Priset finns i den här lådan', 'Der Preis ist in dieser Kiste', 'Le prix est dans ce coffre', 'El premio está en este cofre');
X('الجائزة ليست في داخلي', 'The prize is not in this box', 'Priset finns inte i den här lådan', 'Der Preis ist nicht in dieser Kiste', 'Le prix n’est pas dans ce coffre', 'El premio no está en este cofre');
X('منطق', 'Deduction', 'Slutledning', 'Schlussfolgern', 'Déduction', 'Deducción');
X('في أحد الصناديق جائزة، وعلى كل صندوق عبارة. عبارة واحدة فقط صادقة. أين الجائزة؟', 'One of the boxes holds a prize, and each box has a statement on it. Only one statement is true. Where is the prize?', 'I en av lådorna finns ett pris, och på varje låda står ett påstående. Bara ett påstående är sant. Var finns priset?', 'In einer der Kisten ist ein Preis, und auf jeder Kiste steht eine Aussage. Nur eine Aussage ist wahr. Wo ist der Preis?', 'L’un des coffres contient un prix, et chaque coffre porte une affirmation. Une seule affirmation est vraie. Où est le prix ?', 'En uno de los cofres hay un premio, y cada cofre lleva una afirmación. Solo una afirmación es verdadera. ¿Dónde está el premio?');
X('في أحد الصناديق جائزة، وعلى كل صندوق عبارة. عبارة واحدة فقط كاذبة. أين الجائزة؟', 'One of the boxes holds a prize, and each box has a statement on it. Only one statement is false. Where is the prize?', 'I en av lådorna finns ett pris, och på varje låda står ett påstående. Bara ett påstående är falskt. Var finns priset?', 'In einer der Kisten ist ein Preis, und auf jeder Kiste steht eine Aussage. Nur eine Aussage ist falsch. Wo ist der Preis?', 'L’un des coffres contient un prix, et chaque coffre porte une affirmation. Une seule affirmation est fausse. Où est le prix ?', 'En uno de los cofres hay un premio, y cada cofre lleva una afirmación. Solo una afirmación es falsa. ¿Dónde está el premio?');
X('في أي صندوق آخر لا يصحّ شرط «واحدة فقط صادقة»', 'With the prize in any other box, the condition “only one is true” would not hold', 'Med priset i någon annan låda skulle villkoret ”bara ett är sant” inte stämma', 'Läge der Preis in einer anderen Kiste, wäre die Bedingung „nur eine ist wahr“ nicht erfüllt', 'Avec le prix dans un autre coffre, la condition « une seule est vraie » ne serait pas respectée', 'Con el premio en cualquier otro cofre, no se cumpliría la condición «solo una es verdadera»');
X('في أي صندوق آخر لا يصحّ شرط «واحدة فقط كاذبة»', 'With the prize in any other box, the condition “only one is false” would not hold', 'Med priset i någon annan låda skulle villkoret ”bara ett är falskt” inte stämma', 'Läge der Preis in einer anderen Kiste, wäre die Bedingung „nur eine ist falsch“ nicht erfüllt', 'Avec le prix dans un autre coffre, la condition « une seule est fausse » ne serait pas respectée', 'Con el premio en cualquier otro cofre, no se cumpliría la condición «solo una es falsa»');
X('سامي', 'Sam', 'Erik', 'Max', 'Paul', 'Juan');
X('رامي', 'Ben', 'Lars', 'Paul', 'Louis', 'Pedro');
X('هادي', 'Tom', 'Olle', 'Jonas', 'Victor', 'Luis');
X('كريم', 'Max', 'Nils', 'Felix', 'Jules', 'Carlos');
X('ليلى', 'Lily', 'Lisa', 'Lukas', 'Léo', 'Diego');
X('سلمى', 'Emma', 'Emma', 'Finn', 'Lucas', 'Pablo');
X('نور', 'Nora', 'Nora', 'Emil', 'Nathan', 'Mario');
X('تالا', 'Tara', 'Tova', 'Anton', 'Théo', 'Javier');
X('ماهر', 'Adam', 'Axel', 'Jakob', 'Simon', 'Andrés');
X('زياد', 'Luke', 'Hugo', 'Moritz', 'Gabriel', 'Sergio');
X('يارا', 'Sara', 'Sara', 'Karl', 'Raphaël', 'Hugo');
X('جود', 'Jade', 'Maja', 'Oskar', 'Martin', 'Daniel');
X('من يقع في الوسط تماماً بينهم؟', 'Who is exactly in the middle of the order?', 'Vem hamnar precis i mitten av ordningen?', 'Wer steht genau in der Mitte der Reihenfolge?', 'Qui se trouve exactement au milieu du classement ?', '¿Quién queda justo en el medio del orden?');
X('اقرأ المعلومات كلها ثم أجب: {0}', 'Read all the clues, then answer: {0}', 'Läs alla ledtrådar och svara sedan: {0}', 'Lies alle Hinweise und antworte dann: {0}', 'Lis tous les indices, puis réponds : {0}', 'Lee todas las pistas y luego responde: {0}');
X('، ثم ', ', then ', ', sedan ', ', dann ', ', puis ', ', luego ');
/* عبارة مكتوبة على صندوق: علامات التنصيص بحسب اللغة */
X('{0}: «{1}»', '{0}: “{1}”', '{0}: ”{1}”', '{0}: „{1}“', '{0}\u00A0: «\u00A0{1}\u00A0»', '{0}: «{1}»');
/* «حجم: عدد» في شرح عدّ المربعات: الفرنسية تضع مسافة قبل النقطتين */
X('{0}: {1}', '{0}: {1}', '{0}: {1}', '{0}: {1}', '{0}\u00A0: {1}', '{0}: {1}');

"""Podcast « Révision pour la route », rentrée du 4 janvier 2027 : le script, épisode par épisode.

Petit langage (voir monter.py) :
  ch("Titre")                 nouveau chapitre
  fr("…")                     la voix française
  ar("…")                     un mot ou une phrase arabe, une fois (texte vocalisé)
  rep("…")                    arabe, silence pour répéter, arabe
  q("question", "arabe", t)   question en français, signal, t secondes pour répondre, réponse deux fois
  v("arabe", "français", t)   on entend l'arabe, on répond en français
  p(1.5)                      un silence
"""

ALLER = lambda ch, fr, ar, rep, q, v, p: [
 ch("Bienvenue"),
 ar("السَّلَامُ عَلَيْكُمْ"), p(.5),
 fr("Bienvenue dans ta révision d'arabe pour la route. Cet épisode est fait pour l'aller. Au programme : le passé, puis les pronoms possessifs."),
 fr("Le principe est simple. Je pose une question en français, tu entends un petit son, et tu réponds à voix haute. Quelques secondes après, je te donne la bonne réponse, deux fois. Entre les deux, répète-la."),
 fr("Si tu te trompes, ce n'est pas grave, on continue. Et surtout, garde les yeux sur la route. Si la circulation demande ton attention, laisse filer. Tu réécouteras plus tard."),

 ch("Le passé : le cours"),
 fr("On commence par le passé. En arabe, c'est la fin du verbe qui dit qui a fait l'action."),
 fr("Prenons le verbe écrire. La forme de base, c'est : il a écrit."), rep("كَتَبَ"),
 fr("Pour il, on n'ajoute rien. Pour elle, on ajoute un t à la fin. Elle a écrit."), rep("كَتَبَتْ"),
 fr("Tu as écrit, quand tu parles à un garçon. La fin est le son ta."), rep("كَتَبْتَ"),
 fr("Tu as écrit, quand tu parles à une fille. La fin est le son ti."), rep("كَتَبْتِ"),
 fr("Et j'ai écrit. La fin est le son tou."), rep("كَتَبْتُ"),
 fr("Écoute ces trois-là à la suite. Seule la dernière voyelle change. Tu, à un garçon."), ar("كَتَبْتَ"), fr("Tu, à une fille."), ar("كَتَبْتِ"), fr("Et : je."), ar("كَتَبْتُ"), p(1),
 fr("Passons au pluriel, à partir de trois personnes. Ils ont écrit. La fin est le son ou, bien long."), rep("كَتَبُوا"),
 fr("Elles ont écrit. La fin est le son na, avec un a court."), rep("كَتَبْنَ"),
 fr("Vous avez écrit, pour des garçons ou un groupe mixte."), rep("كَتَبْتُمْ"),
 fr("Vous avez écrit, pour des filles seulement."), rep("كَتَبْتُنَّ"),
 fr("Et nous avons écrit. La fin est le son na, mais cette fois avec un a long."), rep("كَتَبْنَا"),
 fr("Attention, deux formes se ressemblent beaucoup. Elles ont écrit, avec un a court."), ar("كَتَبْنَ"), fr("Nous avons écrit, avec un a long."), ar("كَتَبْنَا"), p(1),
 fr("Dernier cas, le duel : quand ils sont exactement deux. Ils ont écrit, à deux."), rep("كَتَبَا"),
 fr("Elles ont écrit, à deux."), rep("كَتَبَتَا"),
 fr("Vous avez écrit, à deux."), rep("كَتَبْتُمَا"),

 ch("Exercices : écrire, au passé"),
 fr("À toi maintenant. Toujours avec le verbe écrire. Je te donne le français, tu donnes l'arabe."),
 q("J'ai écrit.", "كَتَبْتُ"), q("Elle a écrit.", "كَتَبَتْ"), q("Nous avons écrit.", "كَتَبْنَا"), q("Tu as écrit, à une fille.", "كَتَبْتِ"),
 q("Ils ont écrit.", "كَتَبُوا"), q("Tu as écrit, à un garçon.", "كَتَبْتَ"), q("Elles ont écrit.", "كَتَبْنَ"),
 q("Vous avez écrit, à des garçons.", "كَتَبْتُمْ"), q("Vous avez écrit, à des filles.", "كَتَبْتُنَّ"), q("Ils ont écrit, à deux.", "كَتَبَا"),

 ch("Exercices : d'autres verbes au passé"),
 fr("Les terminaisons ne changent pas, on change seulement de verbe. D'abord, un rappel des verbes, au passé, avec il. Répète après moi."),
 fr("Il a cassé."), rep("كَسَرَ"), fr("Il s'est assis."), rep("جَلَسَ"), fr("Il a mangé."), rep("أَكَلَ"), fr("Il s'est prosterné."), rep("سَجَدَ"), fr("Il a essuyé."), rep("مَسَحَ"), fr("Il s'est tu, il a gardé le silence."), rep("سَكَتَ"),
 fr("C'est parti."),
 q("J'ai cassé.", "كَسَرْتُ"), q("Elle s'est assise.", "جَلَسَتْ"), q("Ils ont mangé.", "أَكَلُوا"), q("Nous avons mangé.", "أَكَلْنَا"),
 q("Tu t'es assis, à un garçon.", "جَلَسْتَ"), q("Je me suis prosterné.", "سَجَدْتُ"), q("Vous avez cassé, à des garçons.", "كَسَرْتُمْ"),
 q("Tu as essuyé, à une fille.", "مَسَحْتِ"), q("Elles se sont assises.", "جَلَسْنَ"), q("Ils se sont prosternés.", "سَجَدُوا"),
 fr("Un petit piège pour finir. Le verbe se taire finit déjà par un t. Quand on ajoute la terminaison, les deux t se fondent en un seul, plus appuyé."),
 q("Je me suis tu, j'ai gardé le silence.", "سَكَتُّ"),

 ch("De l'arabe au français : qui a fait l'action ?"),
 fr("On inverse. Tu entends le verbe en arabe, et tu dis en français qui a fait quoi."),
 v("كَتَبُوا", "Ils ont écrit."), v("جَلَسْتُ", "Je me suis assis."), v("أَكَلَتْ", "Elle a mangé."), v("كَسَرْنَا", "Nous avons cassé."),
 v("سَجَدْتِ", "Tu t'es prosternée, à une fille."), v("أَكَلْتَ", "Tu as mangé, à un garçon."), v("جَلَسْنَ", "Elles se sont assises."), v("كَتَبْتُمْ", "Vous avez écrit, à des garçons."),

 ch("Les pronoms possessifs : le cours"),
 fr("Deuxième partie : mon, ton, son. En arabe, le possessif ne se met pas devant le nom. Il se colle à la fin."),
 fr("Un livre."), rep("كِتَابٌ"),
 fr("Quand on colle un possessif, le son oune de la fin disparaît. Écoute. Mon livre."), rep("كِتَابِي"),
 fr("Ton livre, à un garçon."), rep("كِتَابُكَ"), fr("Ton livre, à une fille."), rep("كِتَابُكِ"),
 fr("Son livre, à lui."), rep("كِتَابُهُ"), fr("Son livre, à elle."), rep("كِتَابُهَا"),
 fr("Voilà une différence importante avec le français. Son ou sa, en arabe, ne dépend pas de l'objet. Cela dépend de la personne qui possède : à lui, ou à elle."), p(.5),
 fr("Au pluriel, maintenant. Notre livre."), rep("كِتَابُنَا"), fr("Votre livre, à des garçons ou à un groupe mixte."), rep("كِتَابُكُمْ"), fr("Votre livre, à des filles."), rep("كِتَابُكُنَّ"),
 fr("Leur livre, à eux."), rep("كِتَابُهُمْ"), fr("Leur livre, à elles."), rep("كِتَابُهُنَّ"),

 ch("Exercices : mon, ton, son livre"),
 fr("À toi."),
 q("Mon livre.", "كِتَابِي"), q("Son livre, à elle.", "كِتَابُهَا"), q("Ton livre, à un garçon.", "كِتَابُكَ"), q("Notre livre.", "كِتَابُنَا"),
 q("Leur livre, à eux.", "كِتَابُهُمْ"), q("Ton livre, à une fille.", "كِتَابُكِ"), q("Son livre, à lui.", "كِتَابُهُ"), q("Votre livre, à des garçons.", "كِتَابُكُمْ"),

 ch("Exercices : d'autres noms"),
 fr("On change de nom. Écoute et répète."),
 fr("Une maison."), rep("دَارٌ"), fr("Une porte."), rep("بَابٌ"), fr("Une mère."), rep("أُمٌّ"), fr("Une main."), rep("يَدٌ"), fr("Un enfant."), rep("وَلَدٌ"), fr("Un pays."), rep("بَلَدٌ"),
 fr("À toi."),
 q("Ma maison.", "دَارِي"), q("Ta porte, à un garçon.", "بَابُكَ"), q("Sa mère, à lui.", "أُمُّهُ"), q("Sa main, à elle.", "يَدُهَا"),
 q("Notre pays.", "بَلَدُنَا"), q("Leur enfant, à eux.", "وَلَدُهُمْ"), q("Ta mère, à une fille.", "أُمُّكِ"), q("Votre maison, à des garçons.", "دَارُكُمْ"),
 fr("Et avec un nom au pluriel. Un livre, des livres."), ar("كِتَابٌ"), p(.4), ar("كُتُبٌ"), p(.8), q("Mes livres.", "كُتُبِي"),
 fr("Maintenant, de l'arabe au français."),
 v("كِتَابُهُ", "Son livre, à lui."), v("دَارُنَا", "Notre maison."), v("أُمِّي", "Ma mère."), v("يَدُهُ", "Sa main, à lui."), v("بَابُهُمْ", "Leur porte, à eux."),

 ch("Bilan de l'aller"),
 fr("Pour finir, on mélange tout, le passé et les possessifs."),
 q("Nous avons écrit.", "كَتَبْنَا"), q("Mon pays.", "بَلَدِي"), q("Elle a cassé.", "كَسَرَتْ"), q("Sa mère, à elle.", "أُمُّهَا"), q("Vous avez mangé, à des garçons.", "أَكَلْتُمْ"),
 q("Notre porte.", "بَابُنَا"), q("Ils se sont assis.", "جَلَسُوا"), q("Ta maison, à un garçon.", "دَارُكَ"), q("J'ai mangé.", "أَكَلْتُ"), q("Leur livre, à elles.", "كِتَابُهُنَّ"),
 fr("C'est la fin de l'aller. Bravo. Au retour, on verra le présent et la construction des phrases. Bonne journée, et à tout à l'heure."), p(.4),
 ar("مَعَ السَّلَامَةِ"),
]

RETOUR = lambda ch, fr, ar, rep, q, v, p: [
 ch("Échauffement"),
 ar("السَّلَامُ عَلَيْكُمْ"), p(.5),
 fr("C'est reparti pour le retour. Au programme : le présent, puis la construction des phrases. Même principe : une question, un petit son, tu réponds, et je te donne la réponse deux fois."),
 fr("D'abord, un échauffement avec ce que tu as vu à l'aller."),
 q("Elle a écrit.", "كَتَبَتْ"), q("Ils ont mangé.", "أَكَلُوا"), q("Ton livre, à une fille.", "كِتَابُكِ"), q("Nous avons cassé.", "كَسَرْنَا"), q("Sa main, à lui.", "يَدُهُ"), q("Tu t'es assis, à un garçon.", "جَلَسْتَ"),

 ch("Le présent : le cours"),
 fr("Au passé, on regardait la fin du verbe. Au présent, on regarde surtout le début."),
 fr("Il écrit. Le verbe commence par le son ya, et finit par le son ou."), rep("يَكْتُبُ"),
 fr("Elle écrit. On remplace le son ya par le son ta."), rep("تَكْتُبُ"),
 fr("Tu écris, à un garçon. C'est exactement la même forme que pour elle."), rep("تَكْتُبُ"),
 fr("Tu écris, à une fille. Même début, mais la fin s'allonge."), rep("تَكْتُبِينَ"),
 fr("J'écris. Le début est juste le son a."), rep("أَكْتُبُ"),
 fr("Et nous écrivons. Le début est le son na."), rep("نَكْتُبُ"),
 fr("On les reprend à la suite. Répète après chaque forme. Il, elle, tu, tu au féminin, je, nous."),
 ar("يَكْتُبُ"), p(1.8), ar("تَكْتُبُ"), p(1.8), ar("تَكْتُبُ"), p(1.8), ar("تَكْتُبِينَ"), p(2), ar("أَكْتُبُ"), p(1.8), ar("نَكْتُبُ"), p(1.8),

 ch("Exercices : écrire, au présent"),
 fr("À toi."),
 q("J'écris.", "أَكْتُبُ"), q("Elle écrit.", "تَكْتُبُ"), q("Nous écrivons.", "نَكْتُبُ"), q("Tu écris, à une fille.", "تَكْتُبِينَ"), q("Il écrit.", "يَكْتُبُ"), q("Tu écris, à un garçon.", "تَكْتُبُ"),

 ch("Du passé au présent"),
 fr("Au présent, la voyelle du milieu change d'un verbe à l'autre. Il n'y a pas de règle : elle s'apprend avec chaque verbe. Je te donne le passé, tu donnes le présent, toujours avec il."),
 fr("Un exemple. Il a étudié :"), ar("دَرَسَ"), fr("Il étudie :"), rep("يَدْرُسُ"),
 fr("À toi."),
 q("Il s'est assis :|جَلَسَ| Et au présent, il s'assoit ?", "يَجْلِسُ"), q("Il a cassé :|كَسَرَ| Et au présent, il casse ?", "يَكْسِرُ"), q("Il a essuyé :|مَسَحَ| Et au présent, il essuie ?", "يَمْسَحُ"),
 q("Il a mangé :|أَكَلَ| Et au présent, il mange ?", "يَأْكُلُ"), q("Il s'est prosterné :|سَجَدَ| Et au présent, il se prosterne ?", "يَسْجُدُ"), q("Il s'est tu :|سَكَتَ| Et au présent, il se tait ?", "يَسْكُتُ"),

 ch("Les verbes du tableau un"),
 fr("Voici maintenant les verbes du premier tableau d'Atalamou trois, à savoir pour la rentrée. Leur présent ne suit pas le modèle qu'on vient de voir, donc on apprend les deux formes par cœur. Écoute et répète."),
 fr("Le verbe être. Il était, puis, il est."), rep("كَانَ"), rep("يَكُونُ"), fr("Le verbe mourir. Il est mort, il meurt."), rep("مَاتَ"), rep("يَمُوتُ"), fr("Le verbe tourner. Il a tourné, il tourne."), rep("دَارَ"), rep("يَدُورُ"),
 fr("Le verbe aimer. Il a aimé, il aime."), rep("أَحَبَّ"), rep("يُحِبُّ"), fr("Le verbe enseigner. Il a enseigné, il enseigne."), rep("عَلَّمَ"), rep("يُعَلِّمُ"), fr("Le verbe épouser. Il a épousé, il épouse."), rep("تَزَوَّجَ"), rep("يَتَزَوَّجُ"),
 fr("À toi. Je donne le français, au passé ou au présent."),
 q("Il était.", "كَانَ"), q("Il aime.", "يُحِبُّ"), q("Il est mort.", "مَاتَ"), q("Il enseigne.", "يُعَلِّمُ"), q("Il est, au présent.", "يَكُونُ"), q("Il a épousé.", "تَزَوَّجَ"), q("Il tourne.", "يَدُورُ"),

 ch("Exercices : le présent avec d'autres verbes"),
 fr("On change de personne et de verbe. Prends ton temps."),
 q("Elle étudie.", "تَدْرُسُ"), q("Nous nous asseyons.", "نَجْلِسُ"), q("J'étudie.", "أَدْرُسُ"), q("Tu casses, à une fille.", "تَكْسِرِينَ", 6), q("Tu essuies, à un garçon.", "تَمْسَحُ"), q("Nous mangeons.", "نَأْكُلُ"),
 fr("Attention, le piège du verbe manger. Avec je, le a du début et la hamza du verbe se fondent en un seul a, long."),
 q("Je mange.", "آكُلُ"), q("Tu étudies, à une fille.", "تَدْرُسِينَ", 6),

 ch("Passé ou présent ?"),
 fr("De l'arabe au français. Écoute bien si c'est du passé ou du présent."),
 v("يَجْلِسُ", "Il s'assoit."), v("جَلَسَ", "Il s'est assis."), v("أَكْتُبُ", "J'écris."), v("كَتَبْتُ", "J'ai écrit."), v("نَأْكُلُ", "Nous mangeons."), v("أَكَلْنَا", "Nous avons mangé."),

 ch("La phrase : le cours"),
 fr("On passe à la construction des phrases. En français, on dit : le commerçant a mangé la poule. Sujet, verbe, complément."),
 fr("En arabe, on commence par le verbe. Puis vient le sujet, puis le complément. Écoute."), rep("أَكَلَ التَّاجِرُ الدَّجَاجَةَ", 5),
 fr("Mot à mot : a mangé, le commerçant, la poule."),
 fr("C'est la fin des mots qui dit qui fait quoi. Le sujet, celui qui fait l'action, finit par le son ou."), rep("التَّاجِرُ"),
 fr("Le complément, celui qui subit l'action, finit par le son a."), rep("الدَّجَاجَةَ"),
 fr("Et sans l'article, on ajoute un n. Le son oune pour le sujet, le son ane pour le complément. Un commerçant a mangé une poule."), rep("أَكَلَ تَاجِرٌ دَجَاجَةً", 5),
 fr("Retiens donc l'ordre : verbe, sujet, complément. Le sujet avec le son ou, le complément avec le son a."),

 ch("Exercices : verbe, sujet, complément"),
 fr("Un rappel des noms, d'abord. Un commerçant."), rep("تَاجِرٌ"), fr("Une poule."), rep("دَجَاجَةٌ"), fr("Un écrivain."), rep("كَاتِبٌ"), fr("Un coq."), rep("دِيكٌ"), fr("Une leçon."), rep("دَرْسٌ"),
 fr("À toi. Je te laisse plus de temps. Commence toujours par le verbe."),
 q("L'écrivain a écrit un livre.", "كَتَبَ الْكَاتِبُ كِتَابًا", 9), q("Le commerçant a essuyé la porte.", "مَسَحَ التَّاجِرُ الْبَابَ", 9), q("L'enfant a cassé la porte.", "كَسَرَ الْوَلَدُ الْبَابَ", 9),
 q("Un écrivain a cassé une porte.", "كَسَرَ كَاتِبٌ بَابًا", 9), q("L'enfant a écrit la leçon.", "كَتَبَ الْوَلَدُ الدَّرْسَ", 9), q("L'écrivain écrit un livre. Au présent, cette fois.", "يَكْتُبُ الْكَاتِبُ كِتَابًا", 9),

 ch("Quand le sujet est dans le verbe"),
 fr("Quand le sujet est je, tu, nous ou ils, il est déjà dans le verbe. On dit donc le verbe, puis tout de suite le complément. J'ai mangé la poule."), rep("أَكَلْتُ الدَّجَاجَةَ", 4),
 fr("À toi."),
 q("Ils ont mangé la poule.", "أَكَلُوا الدَّجَاجَةَ", 7), q("Tu as mangé un coq, à un garçon.", "أَكَلْتَ دِيكًا", 7), q("J'étudie la leçon.", "أَدْرُسُ الدَّرْسَ", 7),
 fr("Un piège, maintenant. Elle a cassé, c'est :"), ar("كَسَرَتْ"), fr("Le verbe finit par un t sans voyelle. Mais juste avant l'article, on ajoute le son i, pour pouvoir enchaîner. Elle a cassé la porte."), rep("كَسَرَتِ الْبَابَ", 4),
 q("Elle a mangé la poule.", "أَكَلَتِ الدَّجَاجَةَ", 7),
 fr("Même idée avec vous. On ajoute le son ou. Vous avez mangé la poule."), rep("أَكَلْتُمُ الدَّجَاجَةَ", 4),

 ch("Le complément collé au verbe"),
 fr("Le complément peut aussi être un pronom : le, la, les. En arabe, il se colle à la fin du verbe. Il l'a mangée, en parlant de la poule."), rep("أَكَلَهَا"),
 fr("Et si on précise le sujet, il vient après. Le commerçant l'a mangée."), rep("أَكَلَهَا التَّاجِرُ", 4),
 q("Il l'a écrit, en parlant du livre.", "كَتَبَهُ", 6), q("L'écrivain l'a écrit.", "كَتَبَهُ الْكَاتِبُ", 8),

 ch("Un peu d'avance : était, faisait"),
 fr("Pour finir, un peu d'avance sur le cours, parce que le premier texte d'Atalamou trois en est rempli. Avec le verbe être au passé, on décrit quelqu'un. L'enfant était petit."), rep("كَانَ الْوَلَدُ صَغِيرًا", 5),
 fr("Le sujet finit toujours par le son ou. La description, elle, finit par le son ane."),
 fr("Et si on met un verbe au présent juste après, cela donne l'imparfait. L'enfant mangeait."), rep("كَانَ الْوَلَدُ يَأْكُلُ", 5),
 q("L'enfant écrivait.", "كَانَ الْوَلَدُ يَكْتُبُ", 8),

 ch("Bilan du retour"),
 fr("Dernière ligne droite. On mélange tout."),
 q("J'écris.", "أَكْتُبُ"), q("Le commerçant a mangé la poule.", "أَكَلَ التَّاجِرُ الدَّجَاجَةَ", 9), q("Elle s'assoit.", "تَجْلِسُ"), q("Notre livre.", "كِتَابُنَا"), q("Ils ont écrit.", "كَتَبُوا"),
 q("Elle a cassé la porte.", "كَسَرَتِ الْبَابَ", 7), q("Tu écris, à une fille.", "تَكْتُبِينَ"), q("Il l'a mangée.", "أَكَلَهَا", 6),
 fr("C'est terminé. Bravo. Si une forme t'a résisté, réécoute seulement son chapitre, ou retrouve-la dans l'application, dans la partie leçons. Bonne rentrée."), p(.4),
 ar("مَعَ السَّلَامَةِ"),
]

BONUS_MOTS = [("أَدَبٌ","La politesse, les bonnes manières."),("غُلَامٌ","Un garçon."),("صَغِيرٌ","Petit."),("أُمٌّ","Une mère."),("بَعْدَ","Après."),("وَفَاةٌ","Une mort, un décès."),("زَوْجٌ","Un époux, ou une épouse."),
 ("كَمَا","Comme."),("وَلَدٌ","Un enfant."),("مَعَ","Avec."),("يَتِيمٌ","Un orphelin."),("مَرَّةٌ","Une fois."),("يَدٌ","Une main."),("صَحْفَةٌ","Une assiette, un grand plat."),("مِنْ هُنَا وَهُنَاكَ","De-ci, de-là."),
 ("كَثِيرٌ","Nombreux, beaucoup."),("كَيْفَ","Comment ?"),("كُلُّ شَيْءٍ","Toute chose, tout."),("فِي حِجْرِ","À la charge de quelqu'un."),("الْأَكْلُ وَالشُّرْبُ","Le repas : manger et boire.")]
PLURIELS = [("Petit, petits.","صَغِيرٌ","صِغَارٌ"),("Un enfant, des enfants.","وَلَدٌ","أَوْلَادٌ"),("Une mère, des mères.","أُمٌّ","أُمَّهَاتٌ"),("Une fois, des fois.","مَرَّةٌ","مَرَّاتٌ"),("Une main, des mains.","يَدٌ","أَيْدٍ"),("Un livre, des livres.","كِتَابٌ","كُتُبٌ")]

def BONUS(ch, fr, ar, rep, q, v, p):
    ordre = [8, 1, 13, 4, 10, 2, 16, 12, 9, 18, 5, 0, 11, 15, 3, 7, 6, 17, 14, 19]
    return [
     ch("Le vocabulaire du tableau un"),
     fr("Voici un épisode bonus, à garder pour les bouchons. On révise le vocabulaire du premier tableau d'Atalamou trois, celui du quatre janvier. Les verbes sont dans l'épisode du retour. Ici, ce sont les autres mots."),
     fr("Premier tour. Tu entends le mot en arabe, tu donnes le sens en français."),
     *[v(a, f, 4) for a, f in BONUS_MOTS],
     ch("Du français à l'arabe"),
     fr("Deuxième tour. Je dis le français, tu donnes l'arabe."),
     *[q(BONUS_MOTS[i][1], BONUS_MOTS[i][0], 4.5) for i in ordre],
     ch("Singulier et pluriel"),
     fr("Dernier tour, les pluriels. Écoute le singulier, puis donne le pluriel."),
     *[q(f + "|" + s + "|", pl, 4.5) for f, s, pl in PLURIELS],
     fr("Et voilà, tu as fait le tour du tableau. Bravo."), p(.4), ar("مَعَ السَّلَامَةِ"),
    ]

EPISODES = [("1 - Aller", "Aller : le passé et les possessifs", ALLER), ("2 - Retour", "Retour : le présent et la phrase", RETOUR), ("3 - Bonus", "Bonus : le vocabulaire du tableau 1", BONUS)]
ALBUM = "Révision pour la route (rentrée du 4 janvier 2027)"
FICHIER = "Revision arabe"

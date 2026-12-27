"""Podcast « Révision pour la route », 2e version (27 décembre 2026) : une notion par épisode, et la réponse toujours reconstruite.

Demandes de Sammy après écoute : plus lent, plus de temps pour répondre, voix plus fluides, voyelles longues qui s'entendent,
et surtout expliquer comment on fabrique la réponse. Petit langage : voir monter.py.
  q("question", "réponse", [pourquoi], s)   le « pourquoi » alterne français et arabe ; la réponse est redite après
  v("arabe", "français", [pourquoi], s)     de l'arabe au français
  guide(...)                                on fabrique la réponse en trois petites questions
"""

# ---------- 1. Le passé ----------
def P(base, coupe, qui, son): return ["On part de la base :", base, "On coupe la dernière voyelle :", coupe, f"Et {qui}, on ajoute :", son]
def Pc(coupe, qui, son): return ["On garde :", coupe, f"Et {qui}, on ajoute :", son]
JE, TUG, TUF, NOUS, VOUSG, VOUSF, ELLES = ("pour je", "ـتُ"), ("pour tu, à un garçon", "ـتَ"), ("pour tu, à une fille", "ـتِ"), ("pour nous", "ـنَا"), ("pour vous, à des garçons", "ـتُمْ"), ("pour vous, à des filles", "ـتُنَّ"), ("pour elles", "ـنَ")

def PASSE(ch, fr, ar, rep, q, v, p, guide):
    ch("Bienvenue")
    ar("السَّلَامُ عَلَيْكُمْ"); p(.8)
    fr("Voici la nouvelle version de ta révision. Elle est plus lente, avec une seule notion par épisode. Aujourd'hui, le passé.")
    fr("L'idée, c'est que tu saches fabriquer la réponse, pas seulement la deviner.")
    fr("À chaque question, tu entends un petit son, puis un long silence. Il est pour toi. Ensuite je donne la réponse, et je la reconstruis avec toi.")
    fr("Garde les yeux sur la route. Si tu rates une question, laisse-la passer.")

    ch("La recette du passé")
    fr("Tout part d'une seule forme. Il a écrit."); rep("كَتَبَ")
    fr("C'est la base. Elle a trois lettres : k, t, b. Et chacune porte un a.")
    fr("Pour dire je, tu, nous ou vous, la recette tient en deux gestes.")
    fr("Premier geste : on coupe la toute dernière voyelle. La base devient :"); ar("كَتَبْ"); p(.6)
    fr("Écoute la différence. D'abord la base entière."); ar("كَتَبَ"); fr("Puis la base coupée."); rep("كَتَبْ")
    fr("Deuxième geste : on colle une terminaison. C'est elle qui dit qui a fait l'action."); p(.4)
    fr("Pour je, la terminaison, c'est :"); ar("ـتُ"); fr("On prend la base coupée :"); ar("كَتَبْ"); fr("On ajoute :"); ar("ـتُ"); fr("Et voilà, j'ai écrit."); rep("كَتَبْتُ")
    fr("Pour tu, quand tu parles à un garçon, c'est :"); ar("ـتَ"); fr("Tu as écrit."); rep("كَتَبْتَ")
    fr("Pour tu, quand tu parles à une fille, c'est :"); ar("ـتِ"); fr("Tu as écrit."); rep("كَتَبْتِ")
    fr("Attention, c'est là qu'on se trompe le plus. Moi, c'est :"); ar("ـتُ"); fr("Toi, un garçon, c'est :"); ar("ـتَ"); fr("Et toi, une fille, c'est :"); ar("ـتِ"); p(.6)
    fr("Écoute les trois verbes entiers. Moi :"); ar("كَتَبْتُ"); fr("Toi, un garçon :"); ar("كَتَبْتَ"); fr("Toi, une fille :"); ar("كَتَبْتِ"); p(1.2)

    ch("On fabrique ensemble : je et tu")
    fr("Maintenant, on fabrique la réponse ensemble, étape par étape. Tu réponds à chaque étape.")
    guide("On veut dire : j'ai cassé.", [("La base. Comment dit-on : il a cassé ?", "كَسَرَ", 5), ("On coupe la dernière voyelle. Ça donne ?", "كَسَرْ", 5), ("Quelle est la terminaison pour je ?", "ـتُ", 4)], "كَسَرْتُ")
    guide("On veut dire : tu t'es assis, à un garçon.", [("La base. Comment dit-on : il s'est assis ?", "جَلَسَ", 5), ("On coupe la dernière voyelle. Ça donne ?", "جَلَسْ", 5), ("Quelle est la terminaison pour tu, à un garçon ?", "ـتَ", 4)], "جَلَسْتَ")
    guide("On veut dire : tu as mangé, à une fille.", [("La base. Comment dit-on : il a mangé ?", "أَكَلَ", 5), ("On coupe la dernière voyelle. Ça donne ?", "أَكَلْ", 5), ("Quelle est la terminaison pour tu, à une fille ?", "ـتِ", 4)], "أَكَلْتِ")

    ch("À toi : je et tu")
    fr("À toi, tout seul. Dans ta tête : la base, je coupe, je colle.")
    q("J'ai mangé.", "أَكَلْتُ", P("أَكَلَ", "أَكَلْ", *JE))
    q("Tu as écrit, à un garçon.", "كَتَبْتَ", P("كَتَبَ", "كَتَبْ", *TUG))
    q("Tu t'es assise, à une fille.", "جَلَسْتِ", P("جَلَسَ", "جَلَسْ", *TUF))
    q("Je me suis assis.", "جَلَسْتُ", Pc("جَلَسْ", *JE))
    q("Tu as cassé, à un garçon.", "كَسَرْتَ", Pc("كَسَرْ", *TUG))

    ch("Nous et vous")
    fr("Pour nous et pour vous, c'est la même recette. On coupe, puis on colle.")
    fr("Nous : la terminaison est na, avec un a bien long. Nous avons écrit."); rep("كَتَبْنَا")
    fr("Vous, à des garçons, ou à un groupe mixte : la terminaison est :"); ar("ـتُمْ"); fr("Vous avez écrit."); rep("كَتَبْتُمْ")
    fr("Vous, à des filles seulement : la terminaison est :"); ar("ـتُنَّ"); fr("Vous avez écrit."); rep("كَتَبْتُنَّ")
    guide("On fabrique : nous avons cassé.", [("La base. Il a cassé ?", "كَسَرَ", 5), ("On coupe. Ça donne ?", "كَسَرْ", 4), ("La terminaison pour nous ?", "ـنَا", 4)], "كَسَرْنَا")
    fr("À toi.")
    q("Nous avons mangé.", "أَكَلْنَا", P("أَكَلَ", "أَكَلْ", *NOUS))
    q("Vous avez écrit, à des garçons.", "كَتَبْتُمْ", Pc("كَتَبْ", *VOUSG))
    q("Vous avez cassé, à des filles.", "كَسَرْتُنَّ", Pc("كَسَرْ", *VOUSF))

    ch("Il, elle, ils : on ne coupe pas")
    fr("Trois personnes échappent au premier geste. Avec il, avec elle, et avec ils au pluriel, on ne coupe pas la base.")
    fr("Il a écrit : c'est la base, on n'ajoute rien."); rep("كَتَبَ")
    fr("Elle a écrit : on garde la base entière, et on ajoute juste un t à la fin."); rep("كَتَبَتْ")
    fr("Ils ont écrit : le dernier a devient un ou, bien long."); rep("كَتَبُوا")
    fr("À toi.")
    q("Elle a mangé.", "أَكَلَتْ", ["On garde la base entière :", "أَكَلَ", "Et on ajoute un t, pour elle."])
    q("Ils ont cassé.", "كَسَرُوا", ["On part de la base :", "كَسَرَ", "Pour ils, le dernier a devient un ou, bien long."])
    q("Elle s'est assise.", "جَلَسَتْ", ["On garde la base entière :", "جَلَسَ", "Et on ajoute un t, pour elle."])

    ch("Nous ou elles : le piège du a")
    fr("Il reste elles. On revient à la recette : on coupe, et on ajoute na, mais avec un a court. Elles ont écrit."); rep("كَتَبْنَ")
    fr("Compare avec nous, où le a est long."); rep("كَتَبْنَا")
    fr("La seule différence, c'est la longueur du dernier a. Écoute, et dis-moi : nous, ou elles ?")
    v("كَسَرْنَا", "Nous avons cassé.", ["Le dernier a est long : c'est nous."])
    v("أَكَلْنَ", "Elles ont mangé.", ["Le dernier a est court : ce sont elles."])
    v("جَلَسْنَا", "Nous nous sommes assis.", ["Le dernier a est long : c'est nous."])

    ch("Quand ils sont deux")
    fr("Dernier cas : quand ils sont exactement deux. Le signe du deux, c'est un a long à la fin.")
    fr("Ils ont écrit, à deux : la base, avec un a long."); rep("كَتَبَا")
    fr("Elles ont écrit, à deux : on part de elle, et on ajoute un a long."); ar("كَتَبَتْ"); rep("كَتَبَتَا")
    fr("Vous avez écrit, à deux : la base coupée, plus touma, avec un a long."); rep("كَتَبْتُمَا")
    q("Ils ont cassé, à deux.", "كَسَرَا", ["On garde la base :", "كَسَرَ", "Et on allonge le dernier a, parce qu'ils sont deux."])

    ch("De l'arabe au français")
    fr("On inverse. Tu entends le verbe, tu dis qui a fait quoi. Écoute surtout la fin.")
    v("كَتَبْتُ", "Moi, j'ai écrit.", ["On entend, à la fin :", "ـتُ", "C'est moi qui parle : j'ai."])
    v("أَكَلُوا", "Ils ont mangé.", ["À la fin, on entend un ou, bien long. Donc : ils, au pluriel."])
    v("جَلَسْتَ", "Tu t'es assis, à un garçon.", ["On entend, à la fin :", "ـتَ", "C'est toi, un garçon."])
    v("كَسَرَتْ", "Elle a cassé.", ["À la fin, on entend juste un t. Donc : elle."])
    v("كَتَبْتُمْ", "Vous avez écrit, à des garçons.", ["On entend, à la fin :", "ـتُمْ", "C'est vous."])

    ch("Le grand mélange")
    fr("On mélange tout. Même méthode : la base, est-ce que je coupe, et qu'est-ce que je colle ?")
    q("J'ai cassé.", "كَسَرْتُ", Pc("كَسَرْ", *JE))
    q("Ils se sont assis.", "جَلَسُوا", ["Ici, on garde la base entière :", "جَلَسَ", "Pour ils, le dernier a devient un ou, bien long."])
    q("Tu as mangé, à un garçon.", "أَكَلْتَ", Pc("أَكَلْ", *TUG))
    q("Elle a écrit.", "كَتَبَتْ", ["Ici, on garde la base entière :", "كَتَبَ", "On ajoute un t, pour elle."])
    q("Nous nous sommes assis.", "جَلَسْنَا", Pc("جَلَسْ", *NOUS))
    q("Elles ont cassé.", "كَسَرْنَ", Pc("كَسَرْ", *ELLES))

    ch("À retenir")
    fr("Trois phrases à retenir. Un : la base, c'est il au passé.")
    fr("Deux : avec il, avec elle, et avec ils au pluriel, on garde la base entière.")
    fr("Trois : pour les autres, on coupe la dernière voyelle, et on colle la terminaison. Moi :"); ar("ـتُ"); fr("Toi, un garçon :"); ar("ـتَ"); fr("Toi, une fille :"); ar("ـتِ"); fr("Nous :"); ar("ـنَا"); fr("Vous :"); ar("ـتُمْ"); p(.6)
    fr("Bravo. À très vite pour la suite."); ar("مَعَ السَّلَامَةِ")

# ---------- 2. Les pronoms possessifs ----------
def N(nom, sans, qui, son): return ["On part de :", nom, "On enlève le n de la fin :", sans, f"Et {qui}, on ajoute :", son]
def Nc(sans, qui, son): return ["On garde :", sans, f"Et {qui}, on ajoute :", son]
def MON(nom): return ["On part de :", nom, "On enlève tout le son oune, et on met un i long, pour mon."]
TONG, TONF, SONL, SONE, NOTRE, VOTREG, EUX = ("pour ton, à un garçon", "ـكَ"), ("pour ton, à une fille", "ـكِ"), ("pour lui", "ـهُ"), ("pour elle", "ـهَا"), ("pour notre", "ـنَا"), ("pour votre, à des garçons", "ـكُمْ"), ("pour eux", "ـهُمْ")
DECOUPES = {"أُمُّ": ("أُمُّهُ", -5), "ـتُ": ("كَتَبْتُ", 2), "ـتَ": ("كَتَبْتَ", 2), "ـتِ": ("كَتَبْتِ", 2), "ـتُمْ": ("كَتَبْتُمْ", 3), "ـتُنَّ": ("كَتَبْتُنَّ", 5), "ـنَ": ("كَتَبْنَ", 2),
            "ـكَ": ("كِتَابُكَ", 2), "ـكِ": ("كِتَابُكِ", 2), "ـهُ": ("كِتَابُهُ", 2), "ـهَا": ("كِتَابُهَا", 2), "ـنَا": ("كِتَابُنَا", 2), "ـكُمْ": ("كِتَابُكُمْ", 3), "ـهُمْ": ("كِتَابُهُمْ", 3), "ـكُنَّ": ("كِتَابُكُنَّ", 5), "ـهُنَّ": ("كِتَابُهُنَّ", 5)}   # terminaisons découpées dans un mot (longueurs.py)

def POSSESSIFS(ch, fr, ar, rep, q, v, p, guide):
    ch("La recette du possessif")
    ar("السَّلَامُ عَلَيْكُمْ"); p(.8)
    fr("Dans cet épisode : mon, ton, son. En français, on les met devant le nom. En arabe, on les colle à la fin.")
    fr("On part du nom. Un livre."); rep("كِتَابٌ")
    fr("Ce mot finit par le son oune. Premier geste : on enlève le n. Il reste le ou."); rep("كِتَابُ")
    fr("Deuxième geste : on colle la terminaison, qui dit à qui est le livre."); p(.4)
    fr("Ton livre, à un garçon, on ajoute :"); ar("ـكَ"); rep("كِتَابُكَ")
    fr("Ton livre, à une fille, on ajoute :"); ar("ـكِ"); rep("كِتَابُكِ")
    fr("Son livre, à lui, on ajoute un h soufflé, et ou :"); ar("ـهُ"); rep("كِتَابُهُ")
    fr("Son livre, à elle, un h soufflé, et un a long :"); ar("ـهَا"); rep("كِتَابُهَا")
    fr("Une seule exception : mon. On enlève aussi le ou, et on met un i long. Mon livre."); rep("كِتَابِي")
    fr("Retiens bien ceci. Son et sa ne dépendent pas de l'objet, comme en français. Ils dépendent du propriétaire. À lui :"); ar("ـهُ"); fr("À elle :"); ar("ـهَا")

    ch("On fabrique ensemble")
    guide("On veut dire : ta maison, à un garçon.", [("Le nom. Comment dit-on : une maison ?", "دَارٌ", 5), ("On enlève le n. Ça donne ?", "دَارُ", 5), ("La terminaison pour ton, à un garçon ?", "ـكَ", 4)], "دَارُكَ")
    guide("On veut dire : sa mère, à elle.", [("Le nom. Comment dit-on : une mère ?", "أُمٌّ", 5), ("On enlève le n. Ça donne ?", "أُمُّ", 5), ("La terminaison pour elle ?", "ـهَا", 4)], "أُمُّهَا")
    guide("On veut dire : ma maison.", [("Le nom. Une maison ?", "دَارٌ", 5), ("Pour mon et ma, on enlève tout le son oune. Et on met quoi à la place ?", "Un i long.", 5)], "دَارِي")

    ch("À toi : mon, ton, son")
    fr("À toi. Le nom, j'enlève le n, je colle.")
    q("Ton livre, à une fille.", "كِتَابُكِ", N("كِتَابٌ", "كِتَابُ", *TONF))
    q("Sa maison, à lui.", "دَارُهُ", N("دَارٌ", "دَارُ", *SONL))
    q("Mon livre.", "كِتَابِي", MON("كِتَابٌ"))
    fr("Un nouveau nom. Une porte."); rep("بَابٌ")
    q("Ta porte, à un garçon.", "بَابُكَ", N("بَابٌ", "بَابُ", *TONG))
    q("Sa porte, à elle.", "بَابُهَا", Nc("بَابُ", *SONE))
    fr("Encore un. Une main."); rep("يَدٌ")
    q("Ma main.", "يَدِي", MON("يَدٌ"))
    q("Sa main, à lui.", "يَدُهُ", Nc("يَدُ", *SONL))

    ch("Notre, votre, leur")
    fr("Au pluriel, c'est la même recette.")
    fr("Notre livre, on ajoute :"); ar("ـنَا"); rep("كِتَابُنَا")
    fr("Votre livre, à des garçons, ou à un groupe mixte :"); ar("ـكُمْ"); rep("كِتَابُكُمْ")
    fr("Leur livre, à eux :"); ar("ـهُمْ"); rep("كِتَابُهُمْ")
    fr("Et pour des filles seulement. Votre livre :"); ar("ـكُنَّ"); rep("كِتَابُكُنَّ")
    fr("Leur livre, à elles :"); ar("ـهُنَّ"); rep("كِتَابُهُنَّ")
    fr("Voici une astuce. Quand tu entends un k, c'est la personne à qui je parle."); ar("ـكَ"); ar("ـكِ"); ar("ـكُمْ"); fr("Quand tu entends un h, c'est la personne dont je parle."); ar("ـهُ"); ar("ـهَا"); ar("ـهُمْ"); p(.6)
    q("Notre maison.", "دَارُنَا", N("دَارٌ", "دَارُ", *NOTRE))
    q("Leur porte, à eux.", "بَابُهُمْ", N("بَابٌ", "بَابُ", *EUX))
    fr("Un pays."); rep("بَلَدٌ")
    q("Votre pays, à des garçons.", "بَلَدُكُمْ", N("بَلَدٌ", "بَلَدُ", *VOTREG))

    ch("De l'arabe au français")
    fr("On inverse. Écoute la fin : à qui est-ce ?")
    v("كِتَابُهُ", "Son livre, à lui.", ["On entend, à la fin :", "ـهُ", "C'est à lui."])
    v("دَارُنَا", "Notre maison.", ["On entend, à la fin :", "ـنَا", "C'est à nous."])
    v("أُمِّي", "Ma mère, à moi.", ["On entend un i long : c'est à moi."])
    v("بَابُكِ", "Ta porte, à une fille.", ["On entend, à la fin :", "ـكِ", "C'est à toi, une fille."])

    ch("Le grand mélange")
    q("Mon pays.", "بَلَدِي", MON("بَلَدٌ"))
    q("Sa mère, à lui.", "أُمُّهُ", Nc("أُمُّ", *SONL))
    q("Ton livre, à un garçon.", "كِتَابُكَ", Nc("كِتَابُ", *TONG))
    q("Leur maison, à eux.", "دَارُهُمْ", Nc("دَارُ", *EUX))
    q("Notre livre.", "كِتَابُنَا", Nc("كِتَابُ", *NOTRE))

    ch("À retenir")
    fr("Le nom finit par oune. J'enlève le n, et je colle. Toi, un garçon :"); ar("ـكَ"); fr("Toi, une fille :"); ar("ـكِ"); fr("À lui :"); ar("ـهُ"); fr("À elle :"); ar("ـهَا"); fr("Nous :"); ar("ـنَا"); fr("Et pour mon, tout le son oune part, et on met un i long."); ar("كِتَابِي")
    fr("Bravo."); ar("مَعَ السَّلَامَةِ")

# ---------- 3. Le présent ----------
def R(il, qui, son): return ["On part de il :", il, f"On remplace le son ya du début par {son}, {qui}."]
def RF(il): return ["On part de il :", il, "Au début, ta. Et à la fin, on remplace ou par ina, avec un i long."]
def F(passe, voy): return ["Au passé :", passe, "On met ya devant, la première lettre perd sa voyelle, " + voy + " et on finit par ou."]

def PRESENT(ch, fr, ar, rep, q, v, p, guide):
    ch("Le présent se lit au début")
    ar("السَّلَامُ عَلَيْكُمْ"); p(.8)
    fr("Dans cet épisode, le présent. Au passé, c'est la fin du verbe qui dit qui fait l'action. Au présent, c'est surtout le début.")
    fr("La forme de départ, c'est : il écrit."); rep("يَكْتُبُ")
    fr("Elle commence par ya : c'est la marque de il. Et elle finit par ou : c'est la marque du présent.")
    fr("Pour changer de personne, on remplace seulement le début.")
    fr("Je : on remplace ya par un simple a. J'écris."); rep("أَكْتُبُ")
    fr("Nous : on remplace ya par na. Nous écrivons."); rep("نَكْتُبُ")
    fr("Elle : on remplace ya par ta. Elle écrit."); rep("تَكْتُبُ")
    fr("Tu, à un garçon : c'est ta aussi. Exactement la même forme que pour elle."); rep("تَكْتُبُ")
    fr("Tu, à une fille : ta au début, et cette fois la fin change aussi. Le ou devient ina, avec un i long."); rep("تَكْتُبِينَ")

    ch("On fabrique ensemble : la personne")
    fr("Le verbe étudier. Il étudie."); rep("يَدْرُسُ")
    guide("On veut dire : j'étudie.", [("On part de il. Il étudie ?", "يَدْرُسُ", 5), ("Pour je, on remplace ya par quoi ?", "Par un simple a.", 4)], "أَدْرُسُ")
    guide("On veut dire : tu étudies, à une fille.", [("On part de il. Il étudie ?", "يَدْرُسُ", 5), ("Pour tu, que met-on au début ?", "Ta.", 4), ("Et pour une fille, que devient le ou de la fin ?", "Ina, avec un i long.", 5)], "تَدْرُسِينَ")
    fr("À toi.")
    q("Nous étudions.", "نَدْرُسُ", R("يَدْرُسُ", "pour nous", "na"))
    q("Elle étudie.", "تَدْرُسُ", R("يَدْرُسُ", "pour elle", "ta"))
    q("J'écris.", "أَكْتُبُ", R("يَكْتُبُ", "pour je", "un simple a"))
    q("Tu écris, à une fille.", "تَكْتُبِينَ", RF("يَكْتُبُ"))

    ch("Du passé au présent : la recette")
    fr("Comment passer du passé au présent ? Prenons : il a écrit."); ar("كَتَبَ"); fr("Il écrit."); ar("يَكْتُبُ"); p(.6)
    fr("Il y a quatre gestes. Un : on met ya devant. Deux : la première lettre perd sa voyelle. Trois : la lettre du milieu prend sa voyelle à elle. Quatre : on finit par ou.")
    fr("La voyelle du milieu, il n'y a pas de règle. C'est la seule chose à apprendre avec chaque verbe. On les révise.")
    fr("Avec un i au milieu : il s'assoit."); ar("جَلَسَ"); rep("يَجْلِسُ")
    fr("Avec un i au milieu : il casse."); ar("كَسَرَ"); rep("يَكْسِرُ")
    fr("Avec un a au milieu : il essuie."); ar("مَسَحَ"); rep("يَمْسَحُ")
    fr("Avec un ou au milieu : il mange."); ar("أَكَلَ"); rep("يَأْكُلُ")
    fr("À toi. Je te donne le passé, tu donnes le présent.")
    q("Il a cassé.|كَسَرَ|Et : il casse ?", "يَكْسِرُ", F("كَسَرَ", "on met un i au milieu,"))
    q("Il a mangé.|أَكَلَ|Et : il mange ?", "يَأْكُلُ", F("أَكَلَ", "on met un ou au milieu,"))
    q("Il s'est assis.|جَلَسَ|Et : il s'assoit ?", "يَجْلِسُ", F("جَلَسَ", "on met un i au milieu,"))
    q("Il a essuyé.|مَسَحَ|Et : il essuie ?", "يَمْسَحُ", F("مَسَحَ", "on met un a au milieu,"))

    ch("Les deux recettes ensemble")
    fr("Maintenant, on enchaîne : d'abord il au présent, puis on change le début.")
    guide("On veut dire : nous nous asseyons.", [("Il s'est assis, au passé ?", "جَلَسَ", 5), ("Il s'assoit, au présent ?", "يَجْلِسُ", 6), ("Pour nous, on remplace ya par quoi ?", "Par na.", 4)], "نَجْلِسُ")
    q("Elle casse.", "تَكْسِرُ", R("يَكْسِرُ", "pour elle", "ta"))
    q("Tu essuies, à un garçon.", "تَمْسَحُ", R("يَمْسَحُ", "pour tu", "ta"))
    q("Nous mangeons.", "نَأْكُلُ", R("يَأْكُلُ", "pour nous", "na"))
    fr("Un piège, avec manger. Pour je, le a du début se fond avec le verbe, qui commence déjà par une hamza. On obtient un seul a, très long. Je mange."); rep("آكُلُ")

    ch("Passé ou présent ?")
    fr("Écoute, et dis en français. Si tu entends ya, ta, na ou a au début et ou à la fin, c'est le présent.")
    v("نَكْتُبُ", "Nous écrivons.", ["Na au début, ou à la fin : c'est nous, au présent."])
    v("كَتَبْنَا", "Nous avons écrit.", ["On entend, à la fin :", "ـنَا", "C'est nous, au passé."])
    v("أَجْلِسُ", "Je m'assois.", ["Un simple a au début, ou à la fin : c'est je, au présent."])
    v("جَلَسْتُ", "Je me suis assis.", ["On entend, à la fin :", "ـتُ", "C'est moi, au passé."])

    ch("Les verbes du tableau un")
    fr("Pour la rentrée, il faut aussi six verbes par cœur, au passé et au présent. Ceux-là ne suivent pas la recette. Écoute et répète, le passé, puis le présent.")
    fr("Être : il était, il est."); rep("كَانَ"); rep("يَكُونُ")
    fr("Mourir : il est mort, il meurt."); rep("مَاتَ"); rep("يَمُوتُ")
    fr("Tourner : il a tourné, il tourne."); rep("دَارَ"); rep("يَدُورُ")
    fr("Remarque : ces trois-là se ressemblent. Un a long au passé, un ou long au présent."); p(.6)
    fr("Aimer : il a aimé, il aime."); rep("أَحَبَّ"); rep("يُحِبُّ")
    fr("Enseigner : il a enseigné, il enseigne."); rep("عَلَّمَ"); rep("يُعَلِّمُ")
    fr("Épouser : il a épousé, il épouse."); rep("تَزَوَّجَ"); rep("يَتَزَوَّجُ")
    fr("À toi.")
    q("Il était.", "كَانَ", ["Au passé, un a long. Au présent, un ou long :", "يَكُونُ"])
    q("Il meurt.", "يَمُوتُ", ["Au présent, un ou long. Au passé, un a long :", "مَاتَ"])
    q("Il aime.", "يُحِبُّ", ["Ici, le début est you, et non ya. Au passé :", "أَحَبَّ"])
    q("Il a enseigné.", "عَلَّمَ", ["Le l est double, on appuie dessus. Au présent :", "يُعَلِّمُ"])

    ch("À retenir")
    fr("Au présent, je pars de il, avec ya au début et ou à la fin. Je change seulement le début : a pour je, na pour nous, ta pour elle et pour tu. Et pour une fille, la fin devient ina.")
    fr("Bravo."); ar("مَعَ السَّلَامَةِ")

# ---------- 4. La phrase ----------
def S(verbe, sujet, compl, fv, fs, fc): return ["Un, le verbe :", verbe, f"Deux, {fs}, avec ou :", sujet, f"Trois, {fc}, avec a :", compl]

def PHRASE(ch, fr, ar, rep, q, v, p, guide):
    ch("L'ordre des mots")
    ar("السَّلَامُ عَلَيْكُمْ"); p(.8)
    fr("Dans cet épisode, on construit des phrases. En français, on dit : le commerçant a mangé la poule. Le sujet, le verbe, puis le complément.")
    fr("En arabe, on commence par le verbe. L'ordre devient : a mangé, le commerçant, la poule.")
    fr("Le verbe : a mangé."); ar("أَكَلَ"); fr("Le sujet : le commerçant."); ar("التَّاجِرُ"); fr("Le complément : la poule."); ar("الدَّجَاجَةَ"); p(.6)
    fr("Et la phrase entière."); rep("أَكَلَ التَّاجِرُ الدَّجَاجَةَ", 6)

    ch("La fin des mots dit qui fait quoi")
    fr("Celui qui fait l'action, c'est le sujet. Il finit par le son ou."); rep("التَّاجِرُ")
    fr("Ce qui subit l'action, c'est le complément. Il finit par le son a."); rep("الدَّجَاجَةَ")
    fr("Et sans l'article, quand on dit un ou une, on ajoute un n. Oune pour le sujet, ane pour le complément.")
    fr("Le commerçant, sujet."); ar("التَّاجِرُ"); fr("Un commerçant, sujet."); rep("تَاجِرٌ")
    fr("Le livre, complément."); ar("الْكِتَابَ"); fr("Un livre, complément."); rep("كِتَابًا")
    fr("Donc, deux questions à te poser pour chaque nom. Est-ce qu'il fait l'action, ou est-ce qu'il la subit ? Et : est-ce que c'est le, ou un ?")

    ch("On fabrique ensemble")
    guide("On veut dire : l'écrivain a écrit un livre.", [("On commence par le verbe. Il a écrit ?", "كَتَبَ", 5), ("Le sujet : l'écrivain, avec ou à la fin ?", "الْكَاتِبُ", 6), ("Le complément : un livre, avec ane à la fin ?", "كِتَابًا", 6)], "كَتَبَ الْكَاتِبُ كِتَابًا", 9)
    guide("On veut dire : l'enfant a cassé la porte.", [("Le verbe. Il a cassé ?", "كَسَرَ", 5), ("Le sujet : l'enfant ?", "الْوَلَدُ", 6), ("Le complément : la porte ?", "الْبَابَ", 6)], "كَسَرَ الْوَلَدُ الْبَابَ", 9)

    ch("À toi : des phrases entières")
    fr("À toi. Verbe, sujet avec ou, complément avec a. Je te laisse du temps.")
    q("Le commerçant a essuyé la porte.", "مَسَحَ التَّاجِرُ الْبَابَ", S("مَسَحَ", "التَّاجِرُ", "الْبَابَ", "", "le commerçant", "la porte"), 12)
    q("L'enfant a écrit la leçon.", "كَتَبَ الْوَلَدُ الدَّرْسَ", S("كَتَبَ", "الْوَلَدُ", "الدَّرْسَ", "", "l'enfant", "la leçon"), 12)
    q("Un commerçant a mangé une poule.", "أَكَلَ تَاجِرٌ دَجَاجَةً", ["Un, le verbe :", "أَكَلَ", "Deux, un commerçant, avec oune :", "تَاجِرٌ", "Trois, une poule, avec ane :", "دَجَاجَةً"], 12)
    fr("La même chose au présent : seul le verbe change.")
    q("L'écrivain écrit un livre.", "يَكْتُبُ الْكَاتِبُ كِتَابًا", ["Le verbe au présent :", "يَكْتُبُ", "Le sujet, avec ou :", "الْكَاتِبُ", "Le complément, avec ane :", "كِتَابًا"], 12)

    ch("Quand le sujet est dans le verbe")
    fr("Avec je, tu, nous ou ils, pas besoin de sujet : il est déjà dans la terminaison du verbe. On dit le verbe, puis tout de suite le complément.")
    guide("On fabrique : j'ai mangé la poule.", [("Le verbe. J'ai mangé ?", "أَكَلْتُ", 6), ("Le complément. La poule, avec a ?", "الدَّجَاجَةَ", 6)], "أَكَلْتُ الدَّجَاجَةَ", 8)
    q("J'étudie la leçon.", "أَدْرُسُ الدَّرْسَ", ["J'étudie :", "أَدْرُسُ", "La leçon, complément, avec a :", "الدَّرْسَ"], 10)
    q("Ils ont mangé la poule.", "أَكَلُوا الدَّجَاجَةَ", ["Ils ont mangé :", "أَكَلُوا", "La poule, complément, avec a :", "الدَّجَاجَةَ"], 10)

    ch("Le petit i de liaison")
    fr("Un piège. Elle a cassé, c'est :"); ar("كَسَرَتْ"); fr("Le verbe finit par un t sans voyelle. Mais l'article commence lui aussi par une lettre sans voyelle. Deux de suite, c'est impossible à prononcer.")
    fr("Alors on ajoute un petit i au t. Elle a cassé la porte."); rep("كَسَرَتِ الْبَابَ", 5)
    q("Elle a mangé la poule.", "أَكَلَتِ الدَّجَاجَةَ", ["Elle a mangé :", "أَكَلَتْ", "Devant l'article, le t prend un petit i. Et la poule, complément, finit par a."], 10)

    ch("Le complément collé au verbe")
    fr("Au lieu de la poule, on peut dire : la. Il l'a mangée. En arabe, ce pronom se colle à la fin du verbe. Pour le :"); ar("ـهُ"); fr("Pour la :"); ar("ـهَا")
    fr("Il a mangé."); ar("أَكَلَ"); fr("Il l'a mangée."); rep("أَكَلَهَا")
    fr("Et le sujet vient après. Le commerçant l'a mangée."); rep("أَكَلَهَا التَّاجِرُ", 5)
    q("Il l'a écrit, en parlant du livre.", "كَتَبَهُ", ["Il a écrit :", "كَتَبَ", "Et on colle, pour le :", "ـهُ"], 8)

    ch("Un peu d'avance : était, faisait")
    fr("Pour finir, une tournure qui revient sans cesse dans le premier texte. Avec le verbe être au passé, on décrit. L'enfant était petit."); rep("كَانَ الْوَلَدُ صَغِيرًا", 6)
    fr("L'enfant finit par ou, comme un sujet. Et petit finit par ane.")
    fr("Et avec un verbe au présent juste après, on obtient l'imparfait. L'enfant mangeait."); rep("كَانَ الْوَلَدُ يَأْكُلُ", 6)
    q("L'enfant écrivait.", "كَانَ الْوَلَدُ يَكْتُبُ", ["D'abord, était :", "كَانَ", "Puis l'enfant, avec ou :", "الْوَلَدُ", "Puis écrit, au présent :", "يَكْتُبُ"], 11)

    ch("À retenir")
    fr("Le verbe d'abord. Celui qui fait l'action finit par ou. Ce qui la subit finit par a. Et sans l'article, on ajoute un n.")
    fr("Bravo, et bonne rentrée."); ar("مَعَ السَّلَامَةِ")

# ---------- 5. Le vocabulaire du tableau 1 ----------
MOTS = [("أَدَبٌ","La politesse, les bonnes manières."),("غُلَامٌ","Un garçon."),("صَغِيرٌ","Petit."),("أُمٌّ","Une mère."),("بَعْدَ","Après."),("وَفَاةٌ","Une mort, un décès."),("زَوْجٌ","Un époux, ou une épouse."),
 ("كَمَا","Comme."),("وَلَدٌ","Un enfant."),("مَعَ","Avec."),("يَتِيمٌ","Un orphelin."),("مَرَّةٌ","Une fois."),("يَدٌ","Une main."),("صَحْفَةٌ","Une assiette, un grand plat."),("مِنْ هُنَا وَهُنَاكَ","De-ci, de-là."),
 ("كَثِيرٌ","Nombreux, beaucoup."),("كَيْفَ","Comment ?"),("كُلُّ شَيْءٍ","Toute chose, tout."),("فِي حِجْرِ","À la charge de quelqu'un."),("الْأَكْلُ وَالشُّرْبُ","Le repas : manger et boire.")]
PLURIELS = [("Petit, petits.","صَغِيرٌ","صِغَارٌ"),("Un enfant, des enfants.","وَلَدٌ","أَوْلَادٌ"),("Une mère, des mères.","أُمٌّ","أُمَّهَاتٌ"),("Une fois, des fois.","مَرَّةٌ","مَرَّاتٌ"),("Une main, des mains.","يَدٌ","أَيْدٍ"),("Un livre, des livres.","كِتَابٌ","كُتُبٌ")]

def VOCABULAIRE(ch, fr, ar, rep, q, v, p, guide):
    ch("Écouter et répéter")
    ar("السَّلَامُ عَلَيْكُمْ"); p(.8)
    fr("Cet épisode, c'est le vocabulaire du premier tableau d'Atalamou trois, pour le quatre janvier. Les verbes sont dans l'épisode sur le présent.")
    fr("D'abord, écoute chaque mot, et répète.")
    for a, f in MOTS: fr(f); rep(a, 3)
    ch("De l'arabe au français")
    fr("Maintenant, tu entends l'arabe, et tu donnes le sens.")
    for i in (4, 1, 13, 8, 10, 2, 16, 12, 9, 18, 5, 0, 11, 15, 3, 7, 6, 17, 14, 19): v(*MOTS[i], (), 5)
    ch("Du français à l'arabe")
    fr("Et dans l'autre sens. Je dis le français, tu donnes l'arabe.")
    for i in (8, 12, 0, 5, 16, 1, 9, 13, 2, 15, 4, 11, 18, 3, 10, 6, 7, 17, 19, 14): q(MOTS[i][1], MOTS[i][0], (), 6)
    ch("Singulier et pluriel")
    fr("Pour finir, les pluriels. Écoute le singulier, puis donne le pluriel.")
    for f, sing, plur in PLURIELS: q(f + "|" + sing + "|", plur, (), 6)
    fr("Bravo, tu as fait le tour du tableau."); ar("مَعَ السَّلَامَةِ")

EPISODES = [("1 - Le passé", "1. Le passé", PASSE), ("2 - Les possessifs", "2. Les pronoms possessifs", POSSESSIFS), ("3 - Le présent", "3. Le présent", PRESENT), ("4 - La phrase", "4. La construction des phrases", PHRASE), ("5 - Le vocabulaire", "5. Le vocabulaire du tableau 1", VOCABULAIRE)]
ALBUM = "Révision pour la route, version lente"
FICHIER = "Arabe lent"
VOIX, VITESSE = "M1", .92   # voix française Supertonic
TEMPO = 1                 # tous les silences, d'un coup (1.2 = 20 % plus longs)

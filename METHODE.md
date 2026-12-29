# Comment contrôler les exemplaires

[English](#english) · [Retour au premier essai](README.md)

## Règle de reprise

Une entrée monopolise un exemplaire jusqu’à sa sortie. Après la sortie, on lui ajoute le temps de remise en état, puis le temps de traversée si la prochaine entrée se fait de l’autre côté. La reprise est possible à l’égalité. Toute durée est entière et se mesure en secondes depuis un même zéro.

```text
disponible  = prochaine entrée − sortie
nécessaire  = remise en état + éventuelle traversée
marge       = disponible − nécessaire
```

Un passage fermé interdit de changer de côté **en coulisses**, même si le délai saisi est nul. En continuant sur le plateau un objet peut sortir à l’opposé de son entrée. C’est pourquoi le calcul teste chaque paire de repères directement. Il ne déduit jamais qu’un trajet direct existe parce que deux trajets successifs existent en passant par une scène intermédiaire.

## Affectation

1. Le programme trie les entrées par heure puis par ordre de saisie. Il construit une ligne par sortie et une colonne par entrée. Chaque case admissible est une reprise avec une marge positive ou nulle. Chaque sortie sert au plus une fois. Une entrée a au plus un prédécesseur.
2. Avec *n* entrées et *k* reprises, on a exactement *n − k* exemplaires. Une reprise avance strictement dans le temps puisque la durée sur scène est positive. Il n’existe donc aucun circuit fermé. En partant des entrées sans prédécesseur on retrouve les trajets de tous les objets.
3. La fonction `assign` de [plateau.js](plateau.js) résout l’affectation carrée par l’algorithme hongrois. Une reprise du même côté coûte 0, une traversée coûte 1 et une paire impossible coûte *n + 1*. Après résolution, on retire les paires impossibles. Perdre une reprise coûte davantage que toutes les traversées d’un plan. Tout appariement de taille maximale se complète en paires impossibles entre les lignes et colonnes restantes, puisqu’une paire admissible entre deux cases libres permettrait de l’agrandir. Le coût minimal donne donc d’abord le minimum d’exemplaires, puis le minimum de traversées.
4. Parmi ces plans, le calcul maximise la marge la plus courte. Il essaie par dichotomie des seuils de marge croissants parmi les valeurs possibles. Dès qu’un seuil impose un exemplaire ou une traversée en plus, tout seuil supérieur est également exclu. Si aucune reprise n’est prévue, il n’y a pas de marge à comparer.

Les trajets portent des numéros à partir de 01, par ordre de première entrée. Un autre plan peut être tout aussi bon. Les numéros sont à relire après modification. À 60 entrées, la matrice compte au plus 3 600 cases.

## Vérifier le minimum sans refaire le calcul

**Pourquoi ?** présente un groupe d’entrées et toutes les sorties distinctes qui pourraient les précéder directement, y compris celles qui ne sont pas retenues. Si six entrées ne disposent ensemble que de deux sorties possibles, au moins quatre doivent commencer un trajet. Ce raisonnement donne une borne inférieure. Les quatre trajets de la feuille prouvent qu’elle est atteinte.

Pour construire le groupe, `witness` part de toutes les entrées sans prédécesseur. Depuis chaque entrée atteinte, il ajoute toutes les sorties admissibles selon les temps initiaux. Depuis chacune de ces sorties, il ajoute l’entrée qu’elle sert dans le plan. Une sortie atteinte et libre permettrait, en inversant les liaisons le long du chemin, de faire une reprise de plus. Le plan étant maximal en nombre de reprises, chaque sortie atteinte sert une entrée distincte du groupe. Le nombre d’entrées du groupe moins le nombre de sorties atteintes est donc exactement le nombre d’exemplaires.

Avec les [lanternes](exemples/lanternes.json) et le passage fermé, examinez les entrées à 00:10, 00:20, 00:50, 00:53, 01:41 et 02:25. Les seules sorties réutilisables pour tout ce groupe sont celles de 00:30 et 00:42. La feuille donne quatre trajets.

## Ce que signifie le signal de chevauchement

Le plan suppose que la préparation commence à la sortie. Pour chaque objet à réemployer on compte l’intervalle allant de sa sortie incluse à l’instant où il est prêt, exclu. En tête de feuille, le premier instant où le plus grand nombre de préparations se recouvrent est signalé si ce nombre atteint deux.

À chaque **Donner**, la feuille et le TXT indiquent si un autre objet est encore en remise en état ou en traversée. La traversée commence à la fin de la remise en état. Un objet prêt, même en attente de sa prochaine entrée, ne figure plus dans cette note. Si plusieurs entrées ont lieu à la même seconde, lisez la note commune sous le premier **Donner** de ce top. Jusqu’à deux objets en cours, vous voyez leurs numéros. Au-delà, vous voyez combien d’objets sont dans chaque phase.

Décaler certaines tâches dans les marges peut changer ces deux observations. Le geste de donner sert de repère horaire. Sa durée, les déplacements des personnes et les rangements finaux restent hors calcul. Vérifiez en répétition qui peut prendre le relais.

## Format de fichier

JSON UTF-8, au plus 65 536 octets. [Exemple complet](exemples/valise.json). Cette version accepte ces champs obligatoires et refuse les champs inconnus, les clés répétées même échappées, les nombres négatifs, fractionnaires ou écrits avec un exposant.

| Champ | Contenu |
|---|---|
| `format` | `entre-deux-entrees/1` |
| `name` | Nom de l’objet |
| `reset`, `cross` | Secondes entières de 0 à 3 600. Remise en état puis supplément pour changer de côté |
| `closed` | Booléen. Si vrai, la traversée est interdite. Le temps est conservé pour la réouverture |
| `cues` | De 0 à 60 utilisations. Un document vide peut être enregistré. Il n’a pas de feuille de régie |
| `cues[].name` | Repère unique |
| `cues[].at`, `cues[].off` | Entiers entre 0 et 35 999. Sortie strictement après l’entrée |
| `cues[].from`, `cues[].to` | `J` pour Jardin, `C` pour Cour, respectivement à l’entrée et à la sortie |

Les noms sont sur une ligne, sans espace initial ni final. Limite de 40 points de code Unicode. Les caractères de contrôle et les marques directionnelles de substitution sont écartés. La comparaison des repères ignore la casse simple, les différences de normalisation NFC et les espaces répétés. L’affichage conserve l’écriture du nom.

Les temps de la feuille texte sont des minutes et secondes, pas des heures. À la même seconde, les sorties précèdent les entrées. Le JSON ne contient ni langue, ni historique, ni résultats calculés.

## English

A cue uses one copy from entrance until exit. A handoff is valid if the next entrance allows the reset and, for a different wing, the additional crossover time. Equality is allowed. A closed backstage crossover still permits the prop to travel across the stage during a cue.

Build one row per exit and one column per entrance. Each can be used at most once. With *n* cues and *k* direct reuses, the resulting paths require *n − k* copies. They cannot cycle because each cue takes positive time. A square assignment with costs 0 for same-wing reuse, 1 for a crossing and *n + 1* for an unavailable pair minimizes the copy count first, then the crossings. Discard unavailable pairs. A binary search over feasible slack values then maximizes the smallest margin while preserving both counts.

**Why?** lists a set of entrances and every distinct exit that could directly serve them under the original timing rules. Each exit can supply only one of them. Their difference is a lower bound on the number of presets. The numbered paths attain this bound. With the lanterns and a closed crossover, six entrances share two possible exits. Four copies are necessary and sufficient.

The notice at the top of the sheet counts preparations for reuse, starting at each exit and ending just before the prop is ready. It reports the first peak of two or more simultaneous preparations.

At each **Give** cue, the run sheet and TXT flag other props still being reset or carried across. A crossing starts as soon as the reset ends. A prop ready at that exact second or waiting for a later cue is left out. For simultaneous entrances, look under the first **Give** at that time for the shared note. It lists up to two copy numbers. For larger groups it gives the number of props in each phase.

Both observations assume work starts on exit. Using spare time to delay a task can change them. The handoff marks an instant. Its duration, crew travel and final storage are outside the model. Check assignments and routes in rehearsal.

**Files.** Use the [example](exemples/valise.json) as a template. The file is UTF-8 JSON, up to 65,536 bytes. Keep exactly the keys shown. Use whole, nonnegative seconds with no exponent. Set `reset` and `cross` between 0 and 3,600 each. Set `closed` to true to block crossings. Use 0 to 60 entries in `cues`. Each needs a unique name, an entrance `at` and a strictly later exit `off`, both within 0 to 35,999 seconds. Use `J` for Stage right and `C` for Stage left in `from` and `to`. Names must fit on one line in 40 Unicode code points without leading or trailing spaces. Duplicate keys are refused. The plan is recalculated on load.

Run `node --test tests.cjs` with Node.js 22 or 24 to check the examples, error cases and 600 small schedules against direct enumeration.

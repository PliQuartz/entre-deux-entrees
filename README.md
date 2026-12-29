# Entre deux entrées · Between entrances

[Essayer](https://pliquartz.github.io/entre-deux-entrees/) · [Try in English](https://pliquartz.github.io/entre-deux-entrees/#en) · [ZIP 1.0.0](https://github.com/PliQuartz/entre-deux-entrees/releases/download/v1.0.0/entre-deux-entrees-1.0.0.zip) · [MIT](LICENSE)

**How many identical props do you need?** Give each entrance and exit a time and a wing. Get a numbered preset list, backstage crossings and a printable run sheet. [English instructions](#english)

Une valise sort côté Cour. Vingt-trois secondes plus tard, il la faut côté Jardin. Le passage est-il assez long pour la préparer et la faire traverser ? Si la porte du fond est condamnée, combien de valises faut-il poser avant le lever ?

![La valise 01 doit passer de Cour à Jardin entre 00:42 et 01:05. Le calcul signale un relais sans marge.](apercu.png)

## Premier essai

1. Gardez les fichiers ensemble. Ouvrez [index.html](index.html) dans un navigateur récent. Aucun serveur, compte ou logiciel à installer.
2. Sur **Valise bleue**, préparez la n° 01 à Jardin comme indiqué au-dessus de la scène. Lisez la sortie du **Guichet** à 00:42. Il faut 5 s de remise en état puis 18 s de traversée. La même valise peut donc entrer à 01:05 pour **Quai trois**. Il ne reste aucune marge.
3. Basculez **Passage ouvert**. Il faut désormais **deux valises**, même si une seule est en scène à la fois. Ouvrez **Pourquoi 2 ?** pour voir les entrées qu’aucune sortie ne peut servir.
4. Ouvrez **Feuille de régie**. Posez d’abord le n° 01 à Jardin et le n° 02 à Jardin également. À 00:42, la première valise reste à Cour pour les adieux. La seconde est déjà disponible pour le quai. Imprimez ou téléchargez le TXT.

Les flèches parcourent les entrées par heure. Le repère souligné suit le même exemplaire jusqu’à sa prochaine entrée. Sur la scène vue de la salle, **Jardin est à gauche, Cour à droite**. Le numéro plein marque le côté de la sortie. Le numéro en pointillé indique où ramener le même objet.

## Faire sa propre conduite

Choisissez **Nouveau**. Travaillez avec un seul type d’objet interchangeable. Chronométrez la remise en état et la traversée séparément. Le calcul les additionne lors d’un changement de côté en coulisses. Réservez votre marge dans les temps saisis.

Si le passage est ouvert, laissez la case **Passage en coulisse fermé** décochée dans le formulaire. Sur le plan, **Passage ouvert** indique l’état actuel. Appuyez dessus pour le fermer. La commande affiche alors **Passage fermé**. Appuyez de nouveau pour le rouvrir.

- **Ajouter** crée une entrée et sa sortie. Indiquez un repère distinct, deux temps depuis le même zéro et les deux côtés. Écrivez `01:05` ou `65` pour 65 secondes. Pour deux objets présents en même temps, faites deux entrées avec des repères différents.
- **Coller depuis un tableur** ajoute toutes les lignes ensemble. Copiez cinq colonnes sans titre, séparées par des tabulations. L’ordre est *repère, temps d’entrée, côté d’entrée, temps de sortie, côté de sortie*. Utilisez J ou Jardin, C ou Cour. Les équivalents anglais SR et SL sont acceptés. Évitez les cellules multilignes et les guillemets d’encadrement.
- **Le crayon** modifie ou retire une entrée. Une sortie antérieure ou égale à l’entrée est refusée. Si le spectacle dépasse une heure, continuez à compter les minutes. `61:05` signifie une heure, une minute et cinq secondes.
- **Annuler** et **Rétablir** gardent jusqu’à 60 changements pendant la séance. Les numéros sont recalculés après chaque modification. Remplacez alors les feuilles périmées.

**Essai à partir d’un tableur.** Créez *Atlas*, choisissez 3 s de remise en état et 7 s de traversée, passage ouvert. Collez le contenu de [atlas.tsv](exemples/atlas.tsv) en texte brut, sans convertir les temps en heures de tableur. Deux exemplaires sont nécessaires. Modifiez l’entrée *A B* de 01:37 à 01:39. Un seul suffit alors, sans marge.

## Quand la première lanterne libre n’est pas la bonne

Chargez **Exemple 2** à partir du menu d’exemples ou ouvrez [lanternes.json](exemples/lanternes.json). Il faut deux lanternes. La première sortie à 00:30 doit servir **La barque** à 00:53. Si elle sert **Les étals** à 00:50, l’autre lanterne, sortie à 00:42, n’aura que 11 s pour un trajet de 23 s.

| Passage en coulisses | Exemplaires à placer |
|---|---:|
| Ouvert, 18 s de traversée et 5 s de remise en état | 2 |
| Ouvert, traversée portée à 19 s | 3 |
| Fermé | 4 |

Si vous commencez dès chaque sortie, deux préparations se recouvrent à 00:42 sur le premier plan. Sur la **Feuille de régie**, lisez aussi **Donner · Les étals** à 00:50. La n° 01 traverse encore vers Cour jusqu’à 00:53. Qui donne la n° 02 à Jardin pendant ce temps ? Le repère figure aussi dans le TXT. À 00:53, la traversée est finie.

## Couper une scène peut exiger un foulard de plus

Chargez **Exemple 3** ou ouvrez [foulard.json](exemples/foulard.json). Le passage est fermé. Posez le seul foulard à Jardin. Après **Conseil**, deux secondes suffisent pour le remettre en état. **Danse** l’emporte sur scène de Jardin à Cour, où il peut servir pour **Écho**.

1. Avec le crayon, retirez **Danse**. Il faut maintenant deux foulards. Entre 00:11 et 00:18, aucune scène ne transporte l’objet de Jardin à Cour.
2. Appuyez sur **Passage fermé** pour le rouvrir. Deux secondes de préparation et cinq de traversée remplissent exactement les sept secondes disponibles. Un seul foulard suffit.
3. Portez la traversée à six secondes. Il en faut de nouveau deux. Utilisez **Annuler** pour comparer.

## Conserver et transmettre

**Enregistrer** demande une copie JSON. Vérifiez qu’elle est présente et que vous pouvez la rouvrir avec **Ouvrir** avant de fermer. Les réglages et les entrées sont conservés. Les numéros sont recalculés à l’ouverture. L’historique d’annulation reste dans la séance. Comparez les repères de l’aperçu avant de remplacer votre plan. Pour revenir au premier exemple, ouvrez [valise.json](exemples/valise.json).

La feuille TXT et l’impression sont des documents de lecture. Désactivez les en-têtes et pieds de page du navigateur avant de partager une impression si le chemin local y figure. Les fichiers contiennent les repères en clair. L’outil ne transmet rien et ne conserve rien automatiquement. Un navigateur peut ignorer l’avertissement de départ, ou le montrer même après une demande de téléchargement.

## Limites et vérification

Jusqu’à 60 entrées, de 00:00 à 599:59, à la seconde entière. Chaque délai est compris entre 0 et 3 600 s. Les repères font 40 caractères au plus. Le trajet a la même durée dans les deux sens. L’accès fermé empêche uniquement les traversées en coulisses. L’objet peut changer de côté sur scène.

Le minimum concerne les objets. Les personnes sont supposées disponibles en parallèle. Le calcul ignore les costumes à changer, les obstacles, les trajets du personnel et les variations de rythme. Une marge nulle demande une vérification en répétition. Pour un objet continu d’une scène à l’autre sans sortie, utilisez une seule ligne. Écartez les consommables et les exemplaires non interchangeables.

Lisez [le calcul et le contrat de fichier](METHODE.md). Pour lancer les contrôles avec Node.js 22 ou 24, ouvrez le dossier et exécutez `node --test tests.cjs`. Aucune dépendance supplémentaire. Pour signaler un écart, donnez de préférence un exemple fictif minimal, les côtés, les temps et l’effet attendu. Gardez les documents de production privés.

## English

[Try it in English](https://pliquartz.github.io/entre-deux-entrees/#en) or open [index.html](index.html) in the extracted folder and click **EN**. Keep all files together. The page runs locally. Changing language keeps the names already in the plan.

1. Preset **Blue suitcase** #01 at Stage right. It exits Stage left at 00:42 and returns Stage right at 01:05. Resetting takes 5 seconds and crossing takes 18. One copy works with no spare time. Close **Crossover open**. You now need two copies. Open **Why 2?**, then **Run sheet** to see the preset and handoffs. Print or download the TXT file.
2. Choose **New** for your own prop. Time the reset and the backstage crossing separately. Include any buffer you need. For an open crossover, leave **Backstage crossover closed** unchecked. On the plan, **Crossover open** shows the current state. Press it to close the crossover. The switch now reads **Crossover closed**. Press again to reopen it. **Add cue** records one use, from entrance to exit. Give each cue a unique name. Enter `01:05` or `65` for 65 seconds, from the same zero. The exit must be later than the entrance. For two copies on stage at once, use two cues.
3. **Paste from a spreadsheet** accepts five tab-separated columns without a header. Use cue name, entrance time, entrance wing, exit time, exit wing. Keep times as plain text. In audience view **Stage right (SR, Jardin) is on your left and Stage left (SL, Cour) is on your right**. The solid number shows the exit wing. The dashed number is the same copy’s next entrance. The arrows move through cues in time order. Click the underlined cue to follow a particular copy.
4. Try **Example 2**. Two paper lanterns suffice with an 18-second crossing. On the **Run sheet** or in the TXT, find **Give · The stalls** at 00:50. If work starts at each exit, #01 is still crossing to Stage left until 00:53. Who hands over #02 at Stage right? Change the crossing to 19 seconds and you need three copies. Close the crossover and you need four. The first available lantern has to be kept for *The boat*, even though *The stalls* comes first.
5. Try **Example 3** or open [foulard.json](exemples/foulard.json). One scarf is enough with the crossover closed. The dance carries it across the stage. Use the pencil to remove **Dance** (*Danse* in the file). Now you need two scarves. Reopen the crossover. Two seconds to reset and five to cross fit exactly between 00:11 and 00:18, so you need one again. A six-second crossing brings you back to two.
6. **Save** requests a JSON copy. Check the download and use **Open** to reload it. The preview lets you cancel before replacing your work and clearing the undo history. Reprint the run sheet after edits, as copy numbers may change. Files contain your labels in plain text. No automatic storage or upload. The browser may suppress leave warnings or still show them after a download request.

One type of interchangeable prop, up to 60 cues, 00:00 through 599:59, whole seconds. Reset before each reuse, then add crossing time only when the wings differ. Each delay can range from 0 to 3,600 seconds. The model assumes equal travel times both ways and enough crew for concurrent tasks. It flags the first peak of overlapping preparations if work starts immediately. Rehearse every tight handoff. See [the method](METHODE.md#english) for the calculation and file format.

**Tests** · Run `node --test tests.cjs` in this folder with Node.js 22 or 24. The app itself needs only a browser. Report problems with a small fictional cue list and the result you expected.

[Signaler un écart · Report a problem](https://github.com/PliQuartz/entre-deux-entrees/issues) · PliQuartz · [Licence MIT](LICENSE)

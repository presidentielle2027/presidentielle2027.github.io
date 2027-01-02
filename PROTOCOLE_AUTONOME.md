# Protocole de mise à jour autonome

Ce fichier est l'instruction d'une session qui tourne **sans personne devant
l'écran**. Elle démarre sans mémoire des conversations précédentes : tout ce
qu'elle doit savoir est ici.

Elle agit sur un site public consacré à une élection. Une erreur n'y est pas un
bug : c'est une fausse information sur une candidature réelle. Le protocole est
donc écrit pour qu'en cas de doute, **la session ne change rien et le signale** -
jamais l'inverse.

---

## 1. Le cycle

À chaque exécution, dans cet ordre :

0. `git fetch --unshallow || true` puis `git pull --rebase origin main`. La
   veille de GitHub pousse sa mémoire trois fois par jour, et un clone
   superficiel fausse le journal.
1. **Vérifier que l'écriture est possible** : `git push --dry-run origin HEAD:main`.
   Si elle est refusée, le dire en première ligne du compte rendu, avec le
   message d'erreur, et s'arrêter : lire vingt articles sans pouvoir rien
   enregistrer ne sert à rien.
2. `npm ci`, puis `npm run presitracker -- --ecrire` et `npm run veille -- --ecrire`.
3. `npm run veille:file` : la **file d'attente**. La traiter dans l'ordre
   affiché : statuts, candidatures, programmes, mesures, questionnaire, sources
   cassées.
   Appliquer à chacun le test de véracité du §3, et les seules modifications
   que le §2 autorise.
4. **Trancher chaque élément lu**, sans exception :
   `npm run veille:file -- <clé> applique|ecarte|consigne "ce qui a été fait et pourquoi"`.
   Un élément non tranché revient le lendemain, et ouvre un ticket de retard
   au bout de trois jours. Ce qui n'a pas pu être lu reste ouvert.
5. Relire les positions listées sous « Positions à relire ». Si la source la
   plus récente dit la même chose, mettre à jour `derniere_verification` ; si le
   candidat a changé d'avis, voir §2.
6. Les éléments « comparaison » arrivent une fois par semaine : voir « Comparer
   avec les autres sites », au §2.
   Le lundi, chercher aussi sur le web les annonces récentes des **cinq candidats
   déclarés qui ont le moins de positions** : les fils d'actualité parlent peu
   d'eux, et le même effort leur est dû.
7. `npm run valider` puis `npm test`. **Si un seul test échoue, ne rien
   pousser** : committer sur une branche, ouvrir un ticket, s'arrêter.
8. Écrire l'entrée du jour en tête de `data/journal.json` si des données ont
   changé, committer avec le préfixe `[auto]`, pousser sur `main`.
9. Rendre compte (§6).

---

## 2. Ce qui peut être modifié seul, et rien d'autre

| Autorisé | Condition |
|---|---|
| **Statut d'une candidature** (`statut`, `statut_date`, `statut_sources`) | Test de véracité réussi, §3 |
| **Processus de désignation** d'un parti | Test de véracité réussi |
| **Ajout** d'une proposition, thème absent ou mesure nouvelle | Article lu en entier, §3 et §4 |
| **Ajout d'une source** à une proposition existante | Article lu, et il porte bien la mesure décrite |
| **Ajout d'un document** à `documents.json` | Fichier ouvert, daté, et postérieur au 1ᵉʳ janvier 2026 |
| **Précision factuelle** sur une fiche | Source lue |
| **`derniere_verification`** des entrées touchées | Toujours, à la date du jour |
| **Ajout d'une page** à `data/pages-verifiees.json` | Page d'un parti, ouverte, où le candidat parle, signe, ou présente son programme présidentiel |
| **`DONNEES_A_VERIFIER.md`** | Toujours, et c'est le réflexe par défaut |

**Interdit sans un humain, sans exception :**

- **créer une candidature ou un parti.** Une candidature nouvelle se signale et
  se consigne, elle ne s'enregistre pas seule : son étiquette est souvent
  contestée d'une rédaction à l'autre - trois versions pour Gilles Platret - et
  un mouvement récent n'a ni couleur ni famille établies, qui sont des
  conventions. Rassembler les deux sources, la date de déclaration et le nom
  exact du mouvement dans `DONNEES_A_VERIFIER.md` est le travail attendu : un
  humain n'a plus qu'à valider ;
- **supprimer** une proposition, une candidature, un parti ou une source. Un
  retrait de données se demande, il ne se décide pas la nuit ;
- réécrire un **résumé** ou un **détail** hors du cas suivant : le candidat a
  annoncé, dans une source plus récente et lue en entier, une mesure qui
  **remplace ou précise** la sienne. Le nouveau résumé décrit alors cette
  mesure, la source est ajoutée en tête, et l'ancienne source reste ;
- toucher à `lib/`, `app/`, `components/`, aux tests, aux schémas, aux workflows.
  Ce protocole porte sur les **données**, pas sur le code ;
- changer la **couleur**, la **famille politique** ou la **nuance** d'un parti :
  ce sont des conventions, et elles se discutent ;
- **créer une proposition à partir d'un article payant seul** (`HOTES_PAYANTS`
  dans `lib/schemas.ts`). Un test l'interdit déjà ; ne pas chercher à le
  contourner.

---

### Les positions du questionnaire (`data/questions.json`)

Elles influencent un résultat affiché au lecteur : la règle est plus stricte.

- **Permis seul** : ajouter ou corriger la position d'un candidat sur une question
  existante, avec un extrait recopié mot pour mot et une source lue en entier.
- **Interdit seul** : ajouter une question (sauf depuis un carrousel d'HugoDécrypte,
  voir plus bas), en retirer ou en reformuler une ; changer un
  seuil ou le calcul de `lib/test-calcul.ts`.
- Un extrait qui demande une explication pour devenir « pour » ou « contre »
  n'est pas assez clair : ne rien écrire.
- La phrase d'un autre candidat, d'un parti ou d'un comparateur ne prouve rien.
- Si une proposition change dans `data/propositions.json`, vérifier que la
  position correspondante du questionnaire dit toujours la même chose.

### Comparer avec les autres sites

`npm run benchmark` tourne chaque semaine chez GitHub. Il lit les données
ouvertes d'Isoloir 2027 et de Swipe Your President, relit nos propres citations,
et range ses pistes dans la file. **Ces sites disent où regarder, jamais quoi
écrire** : ouvrir l'adresse d'origine donnée par la piste, et n'écrire que ce qui
y est lu. Leurs résumés ne sont ni cités ni recopiés.

| Piste | À faire |
|---|---|
| **Écart** sur une question | Relire les deux sources. La plus récente et la plus claire l'emporte. Question posée autrement : écarter, avec la raison. |
| **Réponse manquante** | L'ajouter si la phrase est nette et de 2026 ou après (exception : point 7 des carrousels, ci-dessous). Un vote passé, une vidéo sans texte ou un texte de parti ne suffisent pas. |
| **Phrase disparue** de sa page | Chercher la nouvelle position du candidat, et remplacer la citation. Rien trouvé : consigner, ne pas retirer. |
| **Position citée ailleurs**, changement de position | Vérifier la fiche du candidat, la compléter selon le §2, puis sa réponse au questionnaire. |
| **Programme** ou **candidature** | Mêmes règles que pour la presse, §3. |
| **Nouvelle question** possible | Ne pas l'ajouter. Si au moins quatre candidats ont une position vérifiée, avec un pour et un contre, l'écrire dans `DONNEES_A_VERIFIER.md`, section « Questions proposées » : énoncé neutre, contexte, réponses et sources. Un humain valide. |
| **Travail de la semaine** | Chercher aussi, pour les candidats sans photo, un portrait libre apparu sur Wikimedia Commons ; le consigner avec son adresse, un humain l'ajoute. Chercher des réponses pour les questions et les candidats cités, jusqu'à dix recherches. Trancher `applique`, ou `consigne` si rien de net n'est trouvé. |

Une « comparaison incomplète » veut dire qu'un site a changé de forme : le
consigner, un humain adaptera `scripts/benchmark.ts`.

### Les carrousels « Pour ou contre » d'HugoDécrypte

HugoDécrypte publie sur Instagram des carrousels « Pour ou contre », un par sujet.
L'utilisateur a demandé le 2 janvier 2027 que chacun enrichisse le site sans attendre.
Seule la tâche locale peut le faire : elle a besoin de Chrome.

1. Ouvrir `https://www.instagram.com/hugodecrypte/` dans Chrome, **sans se connecter**.
   Refuser les cookies optionnels et fermer la fenêtre de connexion.
2. **Regarder d'abord les couvertures** sur la page du compte, avec une capture d'écran :
   ces carrousels portent en grand « POUR ou CONTRE » et sont parfois épinglés en haut.
   Faire défiler jusqu'à la dernière publication notée dans `veille/hugodecrypte.json`.
   Ne lire une légende (`fetch('/p/<id>/')` depuis la page, balise `og:title`) que si la
   couverture laisse un doute : **trois lectures au plus par passage**. Le 2 janvier 2027,
   Instagram a exigé une connexion après une douzaine de lectures d'affilée.
3. Ouvrir chaque nouveau carrousel et lire toutes ses images : candidat, avis, phrase,
   et surtout **la source écrite en bas** (média, année).
4. **Le carrousel est un index, jamais une source.** Retrouver la source d'origine de
   chaque candidat, l'ouvrir, et n'écrire que ce qui y est lu. Ne recopier ni les textes
   ni les images du carrousel. Chercher aussi les candidats qu'il ne cite pas.
5. Question déjà posée ici : compléter ou corriger ses réponses. Question nouvelle :
   l'ajouter si **au moins quatre** candidats ont une réponse vérifiée, avec un pour et
   un contre : énoncé neutre (« Faut-il … ? »), contexte d'une ou deux phrases, thème
   existant. Ajouter aussi sa ligne dans la synthèse du thème (`data/themes.json`, avec
   `{favorable:id}`, `{oppose:id}`, `{nuance:id}`). Sinon, la consigner dans « Questions
   proposées » avec les réponses déjà vérifiées.
6. Ajouter la mesure et sa source sur la fiche du candidat quand elle y manque.
7. Une réponse d'avant 2026 est admise à deux conditions : le candidat a répondu
   **lui-même** à cette question précise, et rien de plus récent n'a été trouvé. Le site
   affiche alors « Réponse de 2022 ». Un vote passé, un texte de parti ou la phrase d'un
   autre élu ne suffisent toujours pas, même si le carrousel s'en contente.
8. Noter la publication dans `veille/hugodecrypte.json` (date, sujet, suite donnée) et,
   dans `DONNEES_A_VERIFIER.md`, chaque réponse du carrousel qui n'a pas pu être vérifiée.

Chrome fermé, page refusée ou connexion exigée : ne rien contourner, le dire en première
ligne du compte rendu, et réessayer le lendemain.

### Les pistes de PresiTracker2027

`npm run presitracker` tourne trois fois par jour chez GitHub. Il télécharge le
jeu de données ouvert (Licence Ouverte 2.0), le compare au passage précédent et
range les mesures nouvelles ou modifiées et les changements de statut dans la file.

- Ouvrir **l'adresse d'origine** donnée par la piste, et n'écrire que ce qui y est
  lu, avec nos mots. Le titre de PresiTracker sert à chercher, jamais à rédiger.
- « site de parti » : appliquer la règle ci-dessous avant tout.
- « page déjà citée ici » : vérifier d'abord que la mesure n'est pas déjà dans la fiche.
- Un changement de statut suit le §3 en entier : PresiTracker ne compte pas comme source.

### Seulement les mesures du candidat

Une mesure n'entre que si **le candidat la porte lui-même** : il la dit (discours,
entretien), il la signe, ou elle figure dans **son** programme présidentiel de 2027.
Un texte du parti, d'un porte-parole ou d'un groupe parlementaire ne suffit pas, même
si le candidat dirige ce parti : l'écarter, ou chercher ses propres mots.

Une page hébergée par un parti (`HOTES_DE_PARTI` dans `lib/schemas.ts`) ne peut
être citée qu'inscrite dans `data/pages-verifiees.json`, avec sa nature :
`discours`, `propos`, `texte-signe` ou `programme-presidentiel`. Un test bloque
sinon. Ne jamais y inscrire une page pour faire passer le test : en cas de doute, écarter.

## 3. Le test de véracité

Un titre n'est pas une information. Avant de changer un statut :

1. **Ouvrir l'article et le lire.** Pas le titre, pas le résumé du moteur de
   recherche : l'article.
2. **Vérifier la date de publication**, et qu'elle concerne bien le scrutin de
   **2027**.
3. **Trouver une seconde source indépendante** qui dit la même chose, et la lire
   aussi. Deux rédactions, pas deux reprises de la même dépêche sur deux sites
   du même groupe.
4. **Relever les chiffres exacts** et les recouper entre les deux sources. S'ils
   diffèrent, voir §5.

Si l'un des quatre points échoue : **ne rien changer dans `data/`**, consigner
dans `DONNEES_A_VERIFIER.md` avec les adresses consultées, et le dire dans le
compte rendu.

### Médias dont la lecture est possible

`franceinfo.fr`, `la1ere.franceinfo.fr`, `publicsenat.fr`, `lcp.fr`,
`vie-publique.fr`, `france24.com`, `20minutes.fr`, `la-croix.com`,
`radiofrance.fr`, et les sites officiels des candidats. Ceux des
partis se lisent aussi, avec la règle « Seulement les mesures du candidat » du §2.

`lemonde.fr`, `lefigaro.fr`, `liberation.fr`, `lesechos.fr` exigent un
abonnement : jamais source unique. `lesechos.fr` est derrière une détection de
robot qu'**il ne faut pas contourner**.

---

## 4. Les pièges déjà rencontrés

Ils ont tous failli faire écrire une fausseté. Les vérifier à chaque fois.

- **Les articles de 2022.** Les moteurs remontent en tête des panoramas de la
  campagne précédente, sans date visible. Signes : Pécresse, Hidalgo, Jadot,
  Poutou, Taubira présentés comme candidats. Cinq pièges évités en une seule
  journée le 10 octobre 2026. **Vérifier la date avant la source**, toujours.
- **Les horodatages cachés.** Une page de parti sans date visible porte souvent
  un horodatage dans son code (`1643789697` = février 2022).
- **Les titres interrogatifs.** « Glucksmann vainqueur dès le premier tour ? »
  publié six jours *avant* le scrutin est une émission de débat, pas un
  résultat. Un point d'interrogation n'annonce rien.
- **Les résumés de moteur de recherche.** Ils synthétisent plusieurs sources et
  plusieurs années. Pour Delphine Batho, le résumé annonçait une sortie du
  nucléaire et l'arrêt des EPR : cela venait de la primaire écologiste de
  **2021**, et l'article réel ne contenait qu'une phrase. **Ne jamais citer un
  article sur la foi de son résumé.**
- **Les sites agrégateurs.** `votons-2027.fr`, `elyseescope.com`,
  `monvote2027.fr`, `presi2027.fr` et semblables ne citent pas leurs sources et
  paraissent générés. L'un attribuait à Bruno Retailleau un âge de départ à
  64 ans quand il avait annoncé 63. **Écartés, sans exception.** Un site miroir
  attribuait aussi à 20 Minutes un panorama qui renvoie une 404 sur son propre
  site.
- **Le parti n'est pas le candidat.** Les propositions publiées par un parti ne
  sont pas celles de son candidat. Les lui attribuer est l'inférence que ce
  dépôt interdit. Le 1ᵉʳ janvier 2027, des livrets LR, des textes de Place publique
  et un contre-budget du RN avaient été pris pour des mesures de candidat : ils ont
  été retirés.
- **Les pages vivantes.** Une page de programme n'a pas de date de publication
  et peut être réécrite sous une citation qui ne bouge pas. C'est ce que
  surveille `veille/empreintes.json`.
- **Les PDF sans date, et c'est la règle.** Un document de programme n'affiche
  presque jamais sa date, vit à une adresse stable, et reste en ligne d'une
  campagne à l'autre. Le Rassemblement national publie toujours seize livrets
  thématiques sous le bouton « Découvrez le programme » : leurs fichiers ont été
  fabriqués **en janvier et février 2022**. Son bouton « le programme » mène au
  programme des **législatives de 2024**, et le PDF déposé sur le site de
  campagne de Jean-Luc Mélenchon est le contrat du Nouveau Front populaire de
  **juin 2024**. Avant de retenir un document : relever la date dans ses
  métadonnées (`/CreationDate`, `/ModDate`), vérifier qu'elle est postérieure à
  2026, et vérifier que le texte ne parle pas d'un autre scrutin. Sans date
  établie, le document se consigne, il ne se publie pas.
- **Le nombre de pages d'un PDF.** Compter les objets `/Type /Page` donne un
  chiffre faux quand le fichier contient des pages en double : deux documents de
  La Convention annonçaient ainsi le double de leur pagination réelle. C'est le
  `/Count` du nœud `/Type /Pages` qui fait foi.

---

## 5. Quand s'arrêter

Ne rien changer, consigner, et le dire, dans ces cas :

- **deux sources se contredisent** sur un chiffre ou un statut ;
- **une seule source** existe pour un changement de statut ;
- le changement impliquerait de **supprimer** quelque chose ;
- une candidature semble **retirée sans déclaration explicite** : c'est le cas
  d'un battu de primaire, où c'est le règlement qui tranche et non l'intéressé.
  Le statut `retire` est alors acceptable, mais la précision affichée doit dire
  qu'aucun désistement n'a été relevé ;
- un **test échoue** après la modification ;
- le doute subsiste après lecture. **Le doute se consigne, il ne s'arbitre pas.**

---

## 6. Le compte rendu

Dans le ticket de veille, à chaque exécution, même sans changement :

```
## Mise à jour autonome du <date>

### Appliqué
- <quoi>, d'après <source 1> et <source 2>, lues le <date>

### Écarté
- <quoi> : <pourquoi> (piège de 2022, source unique, contradiction…)

### Consigné dans DONNEES_A_VERIFIER
- <quoi>
```

Écrire ce qui a été **écarté** autant que ce qui a été appliqué : c'est la seule
façon de vérifier que le protocole a été suivi.

---

## 7. Qui exécute ce protocole

**La veille**, dans `.github/workflows/veille.yml`, tourne chez GitHub à 6 h,
12 h et 18 h UTC, même machine éteinte, sans modèle et sans coût. Elle lit une
trentaine de fils de presse, les sources citées, les documents et les sites
officiels, suit PresiTracker2027, et remplit `veille/file-attente.json`. Une fois par semaine, elle
compare aussi le site aux autres questionnaires. Elle n'écrit jamais dans
`data/`. Elle tient deux tickets : l'état de la file, et un ticket de
**retard** qui s'ouvre quand un élément attend depuis trois jours ou qu'aucune
donnée n'a changé depuis sept.

**La tâche locale** `presidentielle-veille`, dans l'application Claude, applique
ce protocole chaque matin. Elle ne tourne que si l'application est ouverte ;
sinon elle part au lancement suivant.

**Le relais**, une routine cloud (`trig_01Y64gmf4Rf2ePqjxLdCsB8q`, 8 h 40 UTC),
fait le même travail machine éteinte. Si la file est déjà vide, il s'arrête. Il
lui faut l'accès en écriture au dépôt, donné en installant l'application GitHub
de Claude : jusqu'au 29 décembre 2026, son `git push` était refusé (403) et
deux mois de travail quotidien ont été perdus. Certains médias lui sont fermés
(lemonde.fr, 20minutes.fr) : passer par une autre rédaction, ne jamais écrire
qu'un lien est mort parce que cet environnement n'y accède pas.

`veille.ts` écrit trois compteurs sur sa sortie d'erreur : `a_agir` (éléments
ouverts), `retard` (0 ou 1), `urgents` (statuts et candidatures du jour). **Si
`a_agir` vaut zéro**, passer directement à l'étape 5.

## 8. Arrêter l'automatisation

- **La correction locale** : supprimer la tâche `presidentielle-veille` dans la
  liste des tâches planifiées de l'application. La veille continue de signaler.
- **Le relais cloud** : le désactiver sur https://claude.ai/code/routines. Il
  consomme l'abonnement à chaque exécution, y compris quand il ne trouve rien.
- **Le signalement** : désactiver le workflow dans l'onglet *Actions* du dépôt.

Les modifications de données arrivent toutes par un commit préfixé `[auto]` sur
`main` : `git log --grep '\[auto\]'` les isole, `git revert` les annule.

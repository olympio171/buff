# Buff

La tier list de l'optimisation humaine : 194 leviers (sommeil, sport, nutrition, compléments, mental, apparence, sexe et hormones, prévention, gadgets, cas médicaux) classés de S à D, avec pour chacun le prix, le délai avant effet, le temps par jour, la solidité des preuves et les stats qu'il améliore.

Site : https://olympio171.github.io/buff/

## Ce qu'il y a dedans

- **Accueil** : la tier list complète, l'ordre dans lequel s'y mettre, cinq builds de départ.
- **Fiches** : les 194 leviers, avec recherche, filtres (catégorie, tier, méconnus, gratuits, dans mon build) et tris.
- **Une page par levier** : effet, comment faire, précautions, source, buffs.
- **Mon build** : ta fiche de perso. Six stats, niveau, classe, coût par mois, temps par jour, malus, prochains leviers à ajouter. Tout reste dans le navigateur (localStorage), rien n'est envoyé.
- **Méthode** : comment on classe, et toutes les sources.

Le style : une descente du ciel à la chute. Les séraphins en tier S, les anges déchus en D, le fruit défendu pour les cas à part. Plumes blanches pour les points gagnés, noires pour les points perdus.

Les peintures bougent : le séraphin suit la souris des yeux, l'ange déchu tombe avec le défilement, l'éclipse se referme. Des plumes tombent dans le vent, blanches en haut, noires en bas, et le vitrail s'allume verre par verre. Un bouton en bas de page fige tout, et le réglage « réduire les animations » de l'appareil est respecté.

Pas de framework, pas de dépendance, pas de cookie, pas de pub.

## Modifier le site

Les données sont dans `src/levers.json` (un levier par ligne, `al` contient les mots en plus pour la recherche) et `src/meta.mjs` (tiers, catégories, stats, builds de départ). Les auréoles et la rosace en vitrail sont dessinées dans `tools/art.mjs`.

```
node tools/build.mjs     # régénère toutes les pages HTML, data.js, sitemap.xml
node tools/serve.mjs     # aperçu sur http://localhost:4173/buff/
```

`assets/style.css`, `assets/app.js`, et pour les animations `assets/vie.css` et `assets/vie.js`, s'éditent à la main. Les pages HTML sont générées : ne les modifie pas directement.

L'image de partage `assets/og.jpg` se régénère avec `node tools/og.mjs`, puis en ouvrant http://localhost:4173/buff/tools/_og.html avec le serveur d'aperçu lancé.

Les tableaux de `assets/img/` sont des images originales : scènes 3D faites dans Blender, puis passées dans `tools/images/paint.py` pour l'effet peinture à l'huile. Chaque scène a son script dans `tools/images/`.

Un tableau animé a deux couches de plus dans `assets/img/vie/` : son ciel sans le personnage (`-fond`) et la carte de ce qui bouge (`-carte`). `tools/images/vie.py` les calcule avec la position des yeux et des lumières, rangée dans `src/vie.json`. La force du vent est le `vent` de `tools/build.mjs` : 1, ou 0 pour un air calme.

## Avertissement

Informations générales, pas un avis médical. Demande à ton médecin avant tout complément si tu as un traitement, une maladie chronique, si tu es enceinte ou mineur.

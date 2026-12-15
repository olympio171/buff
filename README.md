# Buff

La tier list de l'optimisation humaine : 132 leviers (sommeil, sport, nutrition, compléments, mental, prévention, gadgets, cas médicaux) classés de S à D, avec pour chacun le prix, le délai avant effet, le temps par jour, la solidité des preuves et les stats qu'il améliore.

Site : https://olympio171.github.io/buff/

## Ce qu'il y a dedans

- **Accueil** : la tier list complète, l'ordre dans lequel s'y mettre, cinq builds de départ.
- **Fiches** : les 132 leviers, avec recherche, filtres (catégorie, tier, méconnus, gratuits, dans mon build) et tris.
- **Une page par levier** : effet, comment faire, précautions, source, buffs.
- **Mon build** : ta fiche de perso. Six stats, niveau, classe, coût par mois, temps par jour, malus, prochains leviers à ajouter. Tout reste dans le navigateur (localStorage), rien n'est envoyé.
- **Méthode** : comment on classe, et toutes les sources.

Pas de framework, pas de dépendance, pas de cookie, pas de pub.

## Modifier le site

Les données sont dans `src/levers.json` (un levier par ligne) et `src/meta.mjs` (tiers, catégories, stats, builds de départ). Le dessin du corps et de l'hexagone est dans `tools/figure.mjs`.

```
node tools/build.mjs     # régénère toutes les pages HTML, data.js, sitemap.xml
node tools/serve.mjs     # aperçu sur http://localhost:4173/buff/
```

`assets/style.css` et `assets/app.js` s'éditent à la main. Les pages HTML sont générées : ne les modifie pas directement.

L'image de partage `assets/og.png` se régénère avec `node tools/og.mjs`, puis en ouvrant http://localhost:4173/buff/tools/_og.html avec le serveur d'aperçu lancé.

## Avertissement

Informations générales, pas un avis médical. Demande à ton médecin avant tout complément si tu as un traitement, une maladie chronique, si tu es enceinte ou mineur.

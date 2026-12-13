# WaterFurnace

Pompes à chaleur géothermiques WaterFurnace : modes, températures, puissance et état dans Gladys.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **WaterFurnace** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l’intégration apparaît dans la liste.

## Configuration

Ouvrez l’onglet **Configuration** et saisissez l’e-mail et le mot de passe de votre compte WaterFurnace Symphony (site ou appli). Vous pouvez changer l’intervalle de rafraîchissement (60 à 3600 secondes, 300 par défaut). Enregistrez, puis cliquez sur **Tester la connexion** : l’intégration indique combien de pompes à chaleur elle a trouvées.

L’intégration lit le cloud WaterFurnace : une connexion internet est nécessaire. Elle est en lecture seule : elle ne modifie jamais les réglages de votre unité.

## Utilisation

Ouvrez l’onglet de découverte des **appareils** : un appareil par pompe à chaleur de votre compte est proposé. Ajoutez-le pour obtenir : température et humidité de la pièce, consignes de chauffage et de climatisation, températures d’eau entrante, d’eau sortante et d’air soufflé, cinq puissances (totale, compresseur, ventilateur, chauffage d’appoint, pompe de boucle) et le mode de fonctionnement en texte. Les températures sont reçues en °F et Gladys les convertit dans votre unité.

## Scènes et tableaux de bord

- **Déclencheur « Mode de fonctionnement modifié »** : se déclenche quand une pompe change de mode. Variables : nom de la pompe, nouveau mode, mode précédent.
- **Déclencheur « Pompe à chaleur hors ligne »** : se déclenche une fois quand une pompe ne répond plus au cloud. Variable : nom de la pompe.
- **Action « Rafraîchir une pompe à chaleur »** : lit le cloud tout de suite. Sorties : unité en ligne, mode de fonctionnement.
- **Widget « Pompe à chaleur »** : température de la pièce, puissance, mode, connexion et bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-waterfurnace/issues).

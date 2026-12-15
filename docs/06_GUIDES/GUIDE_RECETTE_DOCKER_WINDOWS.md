# Essayer la branche de l'assistant sur un poste Windows : les commandes

Recette **jetable**, données **fictives** uniquement. La double authentification y est désactivée : ne jamais faire cela sur
un serveur réel. Ces commandes n'ont pas été rejouées sur Windows ; la création du compte, elle, est couverte par les tests.

Une seule fois, dans PowerShell **en administrateur** (puis redémarrer si Windows le demande), et activer Ubuntu dans Docker
Desktop (Settings > Resources > WSL integration) :

```text
wsl --install -d Ubuntu
```

Installer et démarrer, dans PowerShell :

```text
wsl -d Ubuntu -- bash -lc "sudo apt-get update && sudo apt-get install -y git && cd ~ && git clone --branch claude/assistant-rssi https://github.com/yousername-ha/suivi-audits.git"
wsl -d Ubuntu -- bash -lc "cd ~/suivi-audits && sudo ./scripts/dev/recette-locale.sh"
```

La seconde commande prend 10 à 20 minutes, puis affiche le compte administrateur : identifiant **recette**, mot de passe **recette** (fixe, poste de test seulement).
Ouvrir `https://localhost`, accepter l'avertissement de certificat, se connecter. Il n'y a ni assistant d'installation, ni
jeton, ni double authentification. Il reste à activer l'assistant et à saisir la clé du modèle dans Plateforme > Assistant
RSSI ([guide Mistral](GUIDE_ASSISTANT_MISTRAL.md), étape 4) : la validation ouvre son flux, et l'exécutant d'exploitation
démarre alors le relais (en général en moins d'une minute).

Reprendre une version plus récente de la branche :

```text
wsl -d Ubuntu -- bash -lc "cd ~/suivi-audits && git pull && sudo ./scripts/dev/recette-locale.sh"
```

Mot de passe changé ou compte verrouillé : la commande suivante remet `recette` / `recette` et déverrouille le compte.

```text
wsl -d Ubuntu -- bash -lc "cd ~/suivi-audits && sudo docker compose exec app suivi recette-locale"
```

Données de test et remise à neuf, depuis l'écran : Administration > Configuration système, panneau « Instance de test »
(visible seulement sur ce poste de test : adresse `localhost` et double authentification désactivée, compte administrateur).

- « Charger les données de test » remplit toutes les rubriques d'un établissement de santé fictif (pilotage, risques,
  fournisseurs et contacts, vulnérabilités : machines, groupes, produits, surface externe, Active Directory, tendances ;
  documents…), en une minute environ. Il est refusé si l'instance contient déjà des données : faire « Tout effacer » d'abord.
- « Tout effacer… » demande de recopier `TOUT EFFACER`, puis remet l'instance comme une installation neuve (données, comptes
  et réglages ; le journal d'audit est gardé) et recrée le compte **recette** / **recette** : l'écran revient à la connexion.

Tout arrêter et tout effacer, conteneurs compris (efface **toutes** les données de la recette) :

```text
wsl -d Ubuntu -- bash -lc "cd ~/suivi-audits && sudo docker compose --profile assistant --profile antivirus down && sudo rm -rf /srv/suivi-audits/donnees && rm .env"
```

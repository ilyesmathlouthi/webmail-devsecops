# webmail-devsecops

Application Webmail (Express.js) intégrée à une chaîne **DevSecOps** (CI/CD avec GitHub Actions) et une stack de **supervision** (Prometheus, cAdvisor et Grafana) orchestrée via Docker Compose.

## Architecture & Services

| Service / Composant | Rôle | Port / Accès |
| :--- | :--- | :--- |
| **Webmail App** (`app/`) | Application web Express.js | `3000` |
| **Prometheus** (`observability/prometheus.yml`) | Collecte des métriques (`webmail`, `cadvisor`, `prometheus`) | `9090` |
| **cAdvisor** | Métriques des conteneurs (CPU, mémoire, etc.) | Collecté par Prometheus |
| **Grafana** | Tableau de bord (`Webmail DevSecOps`) | `3001` (`admin` / `admin`) |
| **GitHub Actions** (`.github/workflows/devsecops.yml`) | Pipeline CI/CD & sécurité (SAST/Secrets, SCA/Conteneur, DAST OWASP ZAP) | Onglet **Actions** GitHub |

## Démarrage local

```bash
docker compose up -d
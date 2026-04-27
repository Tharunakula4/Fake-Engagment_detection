# Fake Engagement Detection & Authenticity Scoring System

An AI-powered influencer marketing platform that detects whether a social media creator's following and engagement is genuine or artificially inflated. Vendors can browse creators and review their authenticity score before accepting collaboration deals.

---

## Architecture

```
React Native Mobile App  ←→  Node.js REST API  ←→  Python ML Module
     (MobileAppV2)              (backend/)            (ml-module/)
```

---

## User Roles

| Role | Description |
|---|---|
| **Creator** | Registers profile + social stats, receives an authenticity score |
| **Vendor** | Browses creators, views scores, sends and manages collaboration deals |

---

## Authenticity Tiers

| Score | Tier | Meaning |
|---|---|---|
| 80 – 100 | 🟢 **Authentic** | Genuine creator — safe to partner with |
| 60 – 79 | 🟡 **Suspicious** | Some signals of fake/bought engagement |
| 0 – 59 | 🔴 **Inauthentic** | Strong fake engagement indicators — do not partner |

---

## Tech Stack

### ML Module (Python)
| Library | Version | Purpose |
|---|---|---|
| Python | 3.10+ | Runtime |
| scikit-learn | 1.4.2 | Random Forest, Isolation Forest, StandardScaler, NearestNeighbors |
| pandas | 2.2.2 | Data loading, feature engineering |
| numpy | 1.26.4 | Array operations |
| networkx | 3.3 | Graph construction, clustering coefficient |
| joblib | 1.4.2 | Model serialization (.pkl files) |

### Backend (Node.js)
| Technology | Purpose |
|---|---|
| Node.js + Express | REST API server |
| MongoDB + Mongoose | Database + ODM |
| Firebase Admin SDK | JWT token verification |
| child_process.spawn | Spawning Python ML subprocess |

### Mobile App (React Native)
| Technology | Purpose |
|---|---|
| React Native | Cross-platform iOS/Android |
| TypeScript | Type-safe code |
| React Navigation | Stack + bottom-tab navigation |
| Axios | HTTP calls to backend |
| Firebase Auth (REST) | Email/password authentication |
| AsyncStorage | Token and session persistence |

---

## Project Structure

```
FakeEngagementApp/
├── dataset/
│   └── processed/
│       └── features_dataset.csv       # 14,368 rows, 18 features
│
├── ml-module/
│   ├── data_preprocessing/
│   │   ├── merge_datasets.py          # Step 1 — merge CSVs
│   │   └── feature_engineering.py    # Step 2 — extract 18 features
│   ├── models/
│   │   ├── train_classifier.py        # Step 3 — Random Forest
│   │   └── train_anomaly.py           # Step 4 — Isolation Forest
│   ├── network_analysis/
│   │   └── network_score.py           # Step 5 — k-NN graph scoring
│   ├── scoring/
│   │   └── authenticity_score.py      # Step 6 — aggregate 3 signals
│   ├── api/
│   │   └── predict.py                 # Step 7 — Node.js entry point
│   └── saved_models/
│       ├── classifier.pkl             # Random Forest pipeline
│       ├── anomaly_model.pkl          # Isolation Forest
│       ├── anomaly_scaler.pkl
│       └── anomaly_norm_params.json
│
├── backend/
│   └── src/
│       ├── app.js
│       ├── server.js
│       ├── middlewares/
│       ├── modules/
│       │   ├── creators/
│       │   ├── users/
│       │   ├── vendors/
│       │   └── promotions/
│       ├── routes/
│       └── services/
│           └── ml.service.js          # Node.js ↔ Python bridge
│
├── MobileAppV2/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── navigation/
│       ├── screens/
│       │   ├── auth/
│       │   ├── creator/
│       │   └── vendor/
│       └── theme/
│
├── Dockerfile
├── requirements.txt
└── README.md
```

---

## ML Models

### 1. Random Forest Classifier
- **Purpose:** Bot probability detection
- **Dataset:** Cresci-2017 (14,368 accounts — 3,474 genuine + 10,894 fake)
- **Config:** 300 estimators, `class_weight='balanced'`, 70/15/15 train/val/test split
- **Results:**

| Metric | Value |
|---|---|
| Test Accuracy | 98.75% |
| F1-Score (weighted) | 99.17% |
| ROC-AUC | 99.86% |
| 5-Fold CV F1 | 99.07% ± 0.09% |

### 2. Isolation Forest (Anomaly Detection)
- **Purpose:** Detect anomalous account behaviour
- **Type:** Unsupervised
- **ROC-AUC:** 0.6084
- **Note:** Uses percentile-based normalization (p5/p95) saved in `anomaly_norm_params.json`

### 3. k-NN Network Analysis
- **Purpose:** Graph-based clustering score
- **Method:** k=10 nearest neighbours in feature space, clustering coefficient + degree centrality
- **Weight:** 0.30 in final score

### Authenticity Score Formula

```
score = (0.55 × (1 − bot_probability))
      + (0.15 × (1 − anomaly_score))
      + (0.30 × (1 − network_score))
      × 100
```

Weights are proportional to each component's ROC-AUC on the test set.

### 18 Features Used

| # | Feature | Description |
|---|---|---|
| 1 | `statuses_count` | Total posts |
| 2 | `followers_count` | Number of followers |
| 3 | `friends_count` | Number following |
| 4 | `favourites_count` | Lifetime likes given **(#1 most important — 37.8%)** |
| 5 | `listed_count` | Times listed by others |
| 6 | `verified` | Verification badge |
| 7 | `default_profile` | Default theme |
| 8 | `default_profile_image` | No custom profile picture |
| 9 | `geo_enabled` | Location sharing |
| 10 | `account_age_days` | Days since account creation |
| 11 | `follower_following_ratio` | followers / (following + 1) |
| 12 | `activity_rate` | posts / (age_days + 1) |
| 13 | `engagement_proxy` | listed / (followers + 1) |
| 14 | `tweet_to_followers` | posts / (followers + 1) |
| 15 | `has_url` | Bio contains URL |
| 16 | `has_description` | Bio text non-empty |
| 17 | `name_length` | Screen name length |
| 18 | `digits_in_name` | Digits in screen name |

---

## API Endpoints

### Auth
```
GET  /api/auth/me                        # Get current user profile + role
```

### Creators
```
POST   /api/creators                     # Register creator profile
GET    /api/creators                     # List all creators (paginated, filterable)
GET    /api/creators/:id                 # Get creator by ID
PUT    /api/creators                     # Update creator profile
GET    /api/creators/:id/score           # Get authenticity score (?refresh=true to re-score)
```

### Vendors
```
POST   /api/users/register               # Register vendor profile
GET    /api/vendors/creators             # Search creators (niche, country, price, score)
GET    /api/vendors/creators/saved       # Get bookmarked creators
GET    /api/vendors/creators/:id         # View creator profile as vendor
POST   /api/vendors/creators/save        # Bookmark / unbookmark creator
```

### Promotions
```
POST   /api/promotions                   # Send proposal (vendor)
GET    /api/promotions/vendor            # Get vendor's sent proposals
PUT    /api/promotions/edit              # Edit pending proposal (vendor)
DELETE /api/promotions/:id               # Delete proposal (vendor)
GET    /api/promotions/creator           # Get creator's received proposals
PUT    /api/promotions/status            # Accept / reject proposal (creator)
```

---

## Setup & Running

### Prerequisites
- Python 3.10+
- Node.js 20+
- MongoDB Atlas account
- Firebase project

### 1. Clone the repo
```bash
git clone https://github.com/<your-username>/FakeEngagementApp.git
cd FakeEngagementApp
```

### 2. Python ML Setup
```bash
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
```

### 3. Train ML Models (optional — pre-trained models included)
```bash
python ml-module/data_preprocessing/merge_datasets.py
python ml-module/data_preprocessing/feature_engineering.py
python ml-module/models/train_classifier.py
python ml-module/models/train_anomaly.py
```

### 4. Backend Setup
```bash
cd backend
npm install
```

Create `backend/.env`:
```env
PORT=5000
MONGO_URI=<your-mongodb-uri>
FIREBASE_PROJECT_ID=<your-project-id>
FIREBASE_CLIENT_EMAIL=<your-client-email>
FIREBASE_PRIVATE_KEY=<your-private-key>
PYTHON_BIN=python3
ML_TIMEOUT_MS=60000
```

```bash
npm run dev
```

### 5. Mobile App Setup
```bash
cd MobileAppV2
npm install
```

Update `src/api/config.ts`:
```typescript
export const BASE_URL = 'http://<YOUR_MACHINE_IP>:5000/api';
```

```bash
npx react-native run-android --device=<device-id>
```

---

## Deployment

The backend is deployed on **Render** using Docker.

- **Live API:** `https://fake-engage-detect-1.onrender.com`
- **Health check:** `https://fake-engage-detect-1.onrender.com/`

The Dockerfile installs both Python (for ML) and Node.js (for the API) in a single container.

---

## Dataset

**Cresci-2017** — Twitter bot detection benchmark dataset.

| Subset | Label | Count |
|---|---|---|
| genuine_accounts | Genuine (0) | 3,474 |
| social_spambots_1–3 | Fake (1) | 2,140 |
| traditional_spambots_1–4 | Fake (1) | 2,558 |
| fake_followers | Fake (1) | 4,196 |
| **Total** | | **14,368** |

---

## License

This project is built for academic purposes as a Final Year Project.

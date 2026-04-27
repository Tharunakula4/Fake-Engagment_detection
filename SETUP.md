# Environment & Project Setup Guide

This guide explains how to set up the entire project from scratch — including cloning, installing dependencies, configuring credentials, and running all three layers.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Clone the Repository](#2-clone-the-repository)
3. [Python ML Module Setup](#3-python-ml-module-setup)
4. [Backend Setup](#4-backend-setup)
5. [Mobile App Setup](#5-mobile-app-setup)
6. [MongoDB Atlas](#6-mongodb-atlas)
7. [Firebase](#7-firebase)
8. [Render Deployment](#8-render-deployment)
9. [Quick Checklist](#9-quick-checklist)

---

## 1. Prerequisites

Make sure the following are installed on your machine before starting:

| Tool | Version | Download |
|---|---|---|
| Node.js | 20+ | https://nodejs.org |
| Python | 3.10+ | https://www.python.org/downloads |
| Git | Latest | https://git-scm.com |
| Android Studio | Latest | https://developer.android.com/studio |
| JDK | 17+ | https://www.oracle.com/java/technologies/downloads |
| MongoDB Compass (optional) | Latest | https://www.mongodb.com/products/compass |

Verify installations:
```bash
node -v
python --version
git --version
java -version
```

---

## 2. Clone the Repository

```bash
git clone https://github.com/<your-username>/FakeEngagementApp.git
cd FakeEngagementApp
```

---

## 3. Python ML Module Setup

### Step 1 — Create virtual environment
```bash
python -m venv venv
```

### Step 2 — Activate virtual environment

Windows:
```bash
venv\Scripts\activate
```

Mac/Linux:
```bash
source venv/bin/activate
```

### Step 3 — Install dependencies
```bash
pip install -r requirements.txt
```

### Step 4 — Train ML models (optional — pre-trained models already included)

Only run these if you want to retrain from scratch:
```bash
python ml-module/data_preprocessing/merge_datasets.py
python ml-module/data_preprocessing/feature_engineering.py
python ml-module/models/train_classifier.py
python ml-module/models/train_anomaly.py
```

### Step 5 — Verify models exist

Windows:
```bash
dir ml-module\saved_models
```

Mac/Linux:
```bash
ls ml-module/saved_models
```

You should see:
```
classifier.pkl
anomaly_model.pkl
anomaly_scaler.pkl
anomaly_norm_params.json
```

### Step 6 — Test the ML module
```bash
echo '{"followers_count": 85000, "friends_count": 320, "statuses_count": 1200, "favourites_count": 62000, "listed_count": 0, "verified": 1, "default_profile": 0, "default_profile_image": 0, "geo_enabled": 0, "account_age_days": 1800}' | python ml-module/api/predict.py
```

Expected output:
```json
{
  "authenticity_score": 86,
  "risk_level": "Authentic",
  "bot_probability": 0.159,
  "anomaly_score": 0.0,
  "network_score": 0.172
}
```

---

## 4. Backend Setup

### Step 1 — Install dependencies
```bash
cd backend
npm install
```

### Step 2 — Create environment file

Create `backend/.env`:
```env
PORT=5000
MONGO_URI=<see Section 6>
FIREBASE_PROJECT_ID=<see Section 7>
FIREBASE_CLIENT_EMAIL=<see Section 7>
FIREBASE_PRIVATE_KEY=<see Section 7>
PYTHON_BIN=python3
ML_TIMEOUT_MS=60000
```

### Step 3 — Run the backend
```bash
npm run dev
```

You should see:
```
✅ MongoDB connected
🚀 Server running on port 5000
```

### Step 4 — Test the backend

Open browser or Postman:
```
http://localhost:5000/
```

Expected response:
```json
{
  "status": "online",
  "service": "FakeEngageDetect API"
}
```

### Step 5 — Test ML integration
```bash
node test-ml.js
```

Expected output:
```
Results: 3 passed | 0 failed
```

---

## 5. Mobile App Setup

### Step 1 — Install dependencies
```bash
cd MobileAppV2
npm install
```

### Step 2 — Configure API URL

Update `MobileAppV2/src/api/config.ts`:

For local development (device and PC on same Wi-Fi):
```typescript
export const BASE_URL = 'http://<YOUR_MACHINE_IP>:5000/api';
```

Find your machine IP on Windows:
```bash
ipconfig
```
Look for **IPv4 Address** under Wi-Fi adapter (e.g. `192.168.1.42`).

For production (Render):
```typescript
export const BASE_URL = 'https://fake-engage-detect-1.onrender.com/api';
```

### Step 3 — Add Firebase config

Place `google-services.json` (downloaded from Firebase Console) at:
```
MobileAppV2/android/app/google-services.json
```

See Section 7 for how to download this file.

### Step 4 — Connect Android device

1. Enable **Developer Options** on your Android phone:
   - Go to **Settings** → **About Phone**
   - Tap **Build Number** 7 times
2. Enable **USB Debugging** in Developer Options
3. Connect phone via USB
4. Verify device is detected:
```bash
adb devices
```

### Step 5 — Run the app
```bash
npx react-native run-android --device=<device-id>
```

Replace `<device-id>` with the ID shown by `adb devices`.

### Step 6 — Build release APK (optional)
```bash
cd android
gradlew assembleRelease
```

APK will be at:
```
android/app/build/outputs/apk/release/app-release.apk
```

Install directly to device:
```bash
adb install app\build\outputs\apk\release\app-release.apk
```

---

## 6. MongoDB Atlas

### Step 1 — Create a free account
1. Go to https://www.mongodb.com/cloud/atlas
2. Click **Try Free** and sign up

### Step 2 — Create a cluster
1. Click **Build a Database**
2. Choose **M0 Free Tier**
3. Select a cloud provider and region (any)
4. Click **Create**

### Step 3 — Create a database user
1. Go to **Database Access** (left sidebar)
2. Click **Add New Database User**
3. Choose **Password** authentication
4. Set a username and password — save these
5. Set role to **Atlas Admin**
6. Click **Add User**

### Step 4 — Whitelist your IP
1. Go to **Network Access** (left sidebar)
2. Click **Add IP Address**
3. Click **Allow Access from Anywhere** (`0.0.0.0/0`) for development
4. Click **Confirm**

### Step 5 — Get the connection string
1. Go to **Database** → Click **Connect** on your cluster
2. Choose **Drivers** → **Node.js**
3. Copy the connection string:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
4. Replace `<username>` and `<password>` with your database user credentials
5. Add your database name before the `?`:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/fakeEngagementDB?retryWrites=true&w=majority
   ```

### Final value
```env
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/fakeEngagementDB?retryWrites=true&w=majority
```

---

## 7. Firebase

### Step 1 — Create a Firebase project
1. Go to https://console.firebase.google.com
2. Click **Add project**
3. Enter a project name (e.g. `FakeEngageDetect`)
4. Disable Google Analytics (optional)
5. Click **Create project**

### Step 2 — Enable Email/Password Authentication
1. Go to **Authentication** (left sidebar)
2. Click **Get started**
3. Under **Sign-in method**, click **Email/Password**
4. Toggle **Enable** to ON
5. Click **Save**

### Step 3 — Get Firebase Admin SDK credentials (for backend)
1. Go to **Project Settings** (gear icon top left)
2. Click the **Service accounts** tab
3. Click **Generate new private key**
4. Click **Generate key** — a JSON file will download
5. Open the JSON file and copy these three values into your `.env`:

```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"
```

> Wrap `FIREBASE_PRIVATE_KEY` in double quotes and keep the `\n` characters as-is.

### Step 4 — Get Firebase Web API Key (for mobile app)
1. Go to **Project Settings** → **General** tab
2. Scroll down to **Your apps**
3. If no app exists, click **Add app** → choose **Web** (`</>`)
4. Register the app
5. Copy the **Web API Key**

Update `MobileAppV2/src/api/config.ts`:
```typescript
export const FIREBASE_API_KEY = 'AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX';
```

### Step 5 — Add Android app to Firebase
1. In Firebase Console → **Project Settings** → **General**
2. Under **Your apps**, click **Add app** → choose **Android**
3. Enter your Android package name — found in `MobileAppV2/android/app/build.gradle`:
   ```
   applicationId "com.mobileappv2"
   ```
4. Click **Register app**
5. Download `google-services.json`
6. Place it at: `MobileAppV2/android/app/google-services.json`

> `google-services.json` is in `.gitignore` — never commit it.

---

## 8. Render Deployment

### Step 1 — Create a Render account
1. Go to https://render.com
2. Sign up with GitHub

### Step 2 — Create a new Web Service
1. Click **New** → **Web Service**
2. Connect your GitHub repository
3. Select the `FakeEngagementApp` repo

### Step 3 — Configure the service

| Setting | Value |
|---|---|
| Name | `fake-engage-detect` |
| Runtime | **Docker** |
| Branch | `main` |
| Dockerfile path | `./Dockerfile` |

### Step 4 — Add environment variables

In Render → Your Service → **Environment**, add:

| Key | Value |
|---|---|
| `PORT` | `5000` |
| `MONGO_URI` | your MongoDB connection string |
| `FIREBASE_PROJECT_ID` | your Firebase project ID |
| `FIREBASE_CLIENT_EMAIL` | your Firebase client email |
| `FIREBASE_PRIVATE_KEY` | your Firebase private key (with quotes) |
| `PYTHON_BIN` | `python3` |
| `ML_TIMEOUT_MS` | `60000` |

### Step 5 — Deploy
1. Click **Create Web Service**
2. Render will build the Docker image and deploy
3. Your API will be live at: `https://<your-service-name>.onrender.com`
4. Test it: `https://<your-service-name>.onrender.com/` should return `{"status":"online"}`

---

## 9. Quick Checklist

### Python ML
- [ ] Virtual environment created and activated
- [ ] `pip install -r requirements.txt` completed
- [ ] Model files exist in `ml-module/saved_models/`
- [ ] `python ml-module/api/predict.py` test passes

### Backend
- [ ] `npm install` completed in `backend/`
- [ ] `backend/.env` file created with all values
- [ ] `npm run dev` starts without errors
- [ ] MongoDB connected successfully
- [ ] `node test-ml.js` passes

### MongoDB Atlas
- [ ] Cluster created (M0 free tier)
- [ ] Database user created with password
- [ ] IP whitelist set to `0.0.0.0/0`
- [ ] `MONGO_URI` copied to `.env`

### Firebase
- [ ] Project created
- [ ] Email/Password auth enabled
- [ ] Admin SDK private key downloaded
- [ ] `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` in `.env`
- [ ] Web API Key copied to `config.ts`
- [ ] `google-services.json` placed in `MobileAppV2/android/app/`

### Mobile App
- [ ] `npm install` completed in `MobileAppV2/`
- [ ] `BASE_URL` updated in `config.ts`
- [ ] `FIREBASE_API_KEY` updated in `config.ts`
- [ ] `google-services.json` present
- [ ] Device connected and visible via `adb devices`
- [ ] App builds and runs successfully

### Render
- [ ] GitHub repo connected
- [ ] Docker runtime selected
- [ ] All environment variables added
- [ ] Deployment successful
- [ ] Health check returns `{"status":"online"}`

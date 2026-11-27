# 🎙️ Suno Saathi – Awaaz Se Sarkari Seva

> **"Aap Boliye, Suno Saathi Sunega."**
> *You speak, Suno Saathi listens.*

A voice-first civic services platform for rural and semi-urban India. Citizens can report infrastructure problems (road damage, streetlight issues, water supply, garbage collection) by speaking naturally in **Hindi, Bhojpuri, Maithili, Hinglish, or English** — no typing, no government office visits required.

---

## 📱 Features

### For Citizens
- **🎤 Voice-First Interface** — Speak naturally in 5 languages/dialects
- **📍 GPS + Manual Location** — Auto-detect or select on map
- **📸 Photo Evidence** — Camera capture or gallery upload with compression
- **📋 Complaint Tracking** — Real-time status timeline with TTS readout
- **🌐 Offline Support** — Queue complaints when offline, sync when online
- **🔐 Biometric Auth** — Fingerprint/Face ID for quick access
- **🌙 Dark/Light Theme** — Auto-switch with system preference

### For Administrators
- **📊 Real-time Dashboard** — KPIs, charts, heatmaps
- **📝 Complaint Management** — Search, filter, paginate, bulk actions
- **📈 Analytics** — Trends, resolution times, language distribution, engagement
- **🔐 Secure Admin Login** — Email/password + biometric authentication
- **⚡ Quick Actions** — Export, broadcast, settings

### Technical Highlights
- **Clean Architecture** — Feature-based modular structure
- **Riverpod State Management** — Type-safe, testable providers
- **GoRouter Navigation** — Deep linking, StatefulShellRoute for bottom nav
- **Material 3 + Custom Theme** — Warm orange/cream palette, elderly-friendly
- **Full Localization** — 5 languages with easy_localization
- **Firebase Backend** — Auth, Firestore, Storage, Functions, Messaging, Crashlytics
- **Comprehensive Demo Mode** — All features work without real backend

---

## 🏗️ Architecture

```
lib/
├── core/
│   ├── constants/        # App constants, categories, statuses
│   ├── router/           # GoRouter configuration (24 routes)
│   ├── services/         # Initialization, Firebase, FirebaseOptions
│   ├── theme/            # Material3 theme, extensions, gradients
│   └── utils/            # Logger, helpers, validators
├── features/
│   ├── auth/             # Splash, onboarding, language, permissions
│   ├── home/             # Home screen with greeting, mic, quick actions
│   ├── voice_assistant/  # Voice UI, STT/TTS, AI conversation engine
│   ├── complaints/       # 8 screens for full complaint lifecycle
│   ├── profile/          # Profile, settings, help, legal screens
│   └── admin/            # Login, dashboard, management, analytics
└── main.dart             # App entry point
```

---

## 🚀 Quick Start

### Prerequisites
- **Flutter SDK** ≥ 3.19.0
- **Dart SDK** ≥ 3.3.0
- **Android Studio** / **VS Code** with Flutter extension
- **Firebase CLI** (`npm install -g firebase-tools`)
- **Node.js** ≥ 20 (for Cloud Functions)
- **Git**

### 1. Clone & Setup
```bash
git clone <repository-url>
cd sunosaathi
flutter pub get
cd functions && npm install && cd ..
```

### 2. Firebase Project Setup
```bash
# Login to Firebase
firebase login

# Create new project (or use existing)
firebase projects:create sunosaathi-app

# Initialize Firebase in project
firebase init
# Select: Firestore, Functions, Storage, Hosting, Emulators
```

### 3. Configure Firebase Apps
1. Go to **Firebase Console** → Project Settings → General
2. Add **Android App**: `com.sunosaathi.app`
3. Add **iOS App**: `com.sunosaathi.app` (optional)
4. Add **Web App**: (optional)
5. Download `google-services.json` → `android/app/`
6. Download `GoogleService-Info.plist` → `ios/Runner/` (iOS only)

### 4. Generate Firebase Options
```bash
# Install FlutterFire CLI
dart pub global activate flutterfire_cli

# Configure (select your project and platforms)
flutterfire configure --project=sunosaathi-app
```
This generates `lib/core/services/firebase_options.dart` with real keys.

### 5. Configure Environment
```bash
cp .env.template .env
# Edit .env with your actual values
```

### 6. Run Development
```bash
# Start Firebase emulators (optional)
firebase emulators:start

# Run app
flutter run
```

---

## 🔧 Detailed Setup

### Android Configuration

#### `android/app/build.gradle.kts`
```kotlin
android {
    namespace = "com.sunosaathi.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.sunosaathi.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
        multiDexEnabled = true
    }

    signingConfigs {
        create("release") {
            storeFile = file(System.getenv("KEYSTORE_PATH") ?: "")
            storePassword = System.getenv("KEYSTORE_PASSWORD")
            keyAlias = System.getenv("KEY_ALIAS")
            keyPassword = System.getenv("KEY_PASSWORD")
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
            minifyEnabled = true
            shrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
}

dependencies {
    implementation(platform("com.google.firebase:firebase-bom:32.8.0"))
    implementation("com.google.firebase:firebase-analytics-ktx")
    implementation("com.google.firebase:firebase-crashlytics-ktx")
    implementation("com.google.firebase:firebase-messaging-ktx")
}
```

#### `android/build.gradle.kts`
```kotlin
plugins {
    id("com.android.application") version "8.2.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.20" apply false
    id("com.google.gms.google-services") version "4.4.1" apply false
    id("com.google.firebase.crashlytics") version "2.9.9" apply false
}
```

#### `android/settings.gradle.kts`
```kotlin
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "sunosaathi"
include(":app")
```

### iOS Configuration (Optional)

#### `ios/Runner/Info.plist`
```xml
<key>NSMicrophoneUsageDescription</key>
<string>आवाज़ से शिकायत दर्ज करने के लिए माइक्रोफ़ोन एक्सेस चाहिए</string>
<key>NSCameraUsageDescription</key>
<string>फ़ोटो सबूत के लिए कैमरा एक्सेस चाहिए</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>गैलरी से फ़ोटो चुनने के लिए एक्सेस चाहिए</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>आपका स्थान पता लगाने के लिए GPS एक्सेस चाहिए</string>
<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>पृष्ठभूमि में भी स्थान ट्रैक करने के लिए</string>
<key>FirebaseAppDelegateProxyEnabled</key>
<false/>
```

### Firestore Indexes
Run this to create required composite indexes:
```bash
firebase firestore:indexes
```
Or manually create in Firebase Console:
- `complaints`: `userId` (ASC) + `createdAt` (DESC)
- `complaints`: `status` (ASC) + `createdAt` (DESC)
- `complaints`: `category` (ASC) + `status` (ASC) + `createdAt` (DESC)
- `notifications`: `userId` (ASC) + `createdAt` (DESC)

---

## 🏃‍♂️ Running the App

### Development
```bash
# Debug mode (hot reload)
flutter run

# Specific device
flutter run -d <device_id>

# With flavor
flutter run --flavor dev
```

### Emulators
```bash
# Start all emulators
firebase emulators:start

# Only functions
firebase emulators:start --only functions

# With UI
firebase emulators:start --ui
```

### Testing
```bash
# Unit tests
flutter test

# Integration tests
flutter test integration_test/

# Coverage
flutter test --coverage
genhtml coverage/lcov.info -o coverage/html
```

---

## 📦 Building for Release

### Android APK (Debug/Profile/Release)
```bash
# Debug APK
flutter build apk --debug

# Profile APK
flutter build apk --profile

# Release APK (unsigned)
flutter build apk --release

# Release APK (signed) - requires keystore env vars
flutter build apk --release \
  --dart-define=FIREBASE_API_KEY=$FIREBASE_ANDROID_API_KEY
```

### Android App Bundle (.aab) — **For Play Store**
```bash
# Build AAB
flutter build appbundle --release

# With environment variables
flutter build appbundle --release \
  --dart-define=FIREBASE_API_KEY=$FIREBASE_ANDROID_API_KEY \
  --dart-define=GOOGLE_MAPS_API_KEY=$GOOGLE_MAPS_API_KEY

# Output: build/app/outputs/bundle/release/app-release.aab
```

### iOS (macOS only)
```bash
# Build for device
flutter build ios --release

# Build IPA (requires Xcode)
flutter build ipa --release
```

### Web
```bash
flutter build web --release
# Output: build/web/
```

---

## 🔐 Signing & Keystore

### Generate Keystore
```bash
keytool -genkey -v \
  -keystore sunosaathi-release.keystore \
  -alias sunosaathi \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass <password> \
  -keypass <password> \
  -dname "CN=Suno Saathi, OU=Engineering, O=Suno Saathi, L=Patna, ST=Bihar, C=IN"
```

### Configure Signing (CI/CD)
Set these as **GitHub Secrets** or **GitLab CI Variables**:
```
KEYSTORE_PATH=path/to/sunosaathi-release.keystore
KEYSTORE_PASSWORD=your_store_password
KEY_ALIAS=sunosaathi
KEY_PASSWORD=your_key_password
```

### Verify Signature
```bash
# Check APK signature
apksigner verify --print-certs build/app/outputs/apk/release/app-release.apk

# Check AAB signature
apksigner verify --print-certs build/app/outputs/bundle/release/app-release.aab
```

---

## 🔥 Firebase Deployment

### Deploy Firestore Rules
```bash
firebase deploy --only firestore:rules
```

### Deploy Storage Rules
```bash
firebase deploy --only storage
```

### Deploy Cloud Functions
```bash
cd functions
npm run build
firebase deploy --only functions
```

### Deploy Hosting (Web)
```bash
flutter build web --release
firebase deploy --only hosting
```

### Deploy Everything
```bash
firebase deploy
```

---

## 🧪 Testing Instructions

### Manual Testing Checklist

#### Voice Assistant
- [ ] Hindi speech recognition works
- [ ] Hinglish (code-mixed) works
- [ ] Bhojpuri/Maithili recognition
- [ ] TTS reads back in correct language
- [ ] Vibration feedback on listen start/end
- [ ] Text fallback works when STT fails
- [ ] Conversation flow: Category → Location → Details → Photo → Review → Confirm

#### Complaint Flow
- [ ] Category selection (4 categories)
- [ ] GPS location auto-fill
- [ ] Manual map location picker
- [ ] Camera capture + gallery upload
- [ ] Photo compression (< 2MB)
- [ ] Review screen with TTS readout
- [ ] Submission generates demo ID
- [ ] Offline queue + sync

#### Admin Dashboard
- [ ] Login with demo credentials
- [ ] Biometric login works
- [ ] Dashboard stats load
- [ ] Charts render (pie, bar, line)
- [ ] Complaint management: search, filter, paginate
- [ ] Status update dialog
- [ ] Analytics: KPIs, trends, heatmap, language dist
- [ ] Side navigation responsive

#### Profile & Settings
- [ ] Language change persists
- [ ] Voice gender/speed settings
- [ ] Notification toggles
- [ ] Data export / clear cache
- [ ] Demo mode toggle
- [ ] Biometric enable/disable

### Automated Testing
```bash
# Widget tests
flutter test test/widget_test.dart

# Golden tests (visual regression)
flutter test --update-goldens
flutter test

# Integration tests on device
flutter test integration_test/app_test.dart -d <device_id>
```

---

## 🌐 Localization

### Supported Languages
| Code | Language | Native Name |
|------|----------|-------------|
| `hi` | Hindi | हिंदी |
| `en` | English | English |
| `bho` | Bhojpuri | भोजपुरी |
| `mai` | Maithili | मैथिली |
| `hing` | Hinglish | Hinglish |

### Adding Translations
1. Edit `assets/translations/<lang>.json`
2. Run: `flutter pub run easy_localization:generate -S assets/translations -O lib/generated -f keys -o locale_keys.g.dart`
3. Use: `LocaleKeys.key.tr()`

---

## 📊 Analytics & Monitoring

### Firebase Console Dashboards
- **Crashlytics** — Crashes, non-fatals, ANRs
- **Analytics** — Events, funnels, retention
- **Performance** — App start, screen render, network
- **Firestore** — Usage, queries, indexes

### Custom Events Tracked
- `voice_session_start` / `voice_session_end`
- `complaint_submitted` (with category, language)
- `complaint_status_changed`
- `language_changed`
- `demo_mode_toggled`
- `admin_login`

---

## 🛡️ Security

### Implemented
- ✅ Firebase Security Rules (user isolation, admin access)
- ✅ Biometric authentication (local_auth)
- ✅ Secure storage for tokens (flutter_secure_storage)
- ✅ Network security config (cleartext disabled)
- ✅ ProGuard/R8 obfuscation (release builds)
- ✅ Certificate pinning ready

### Recommended for Production
- [ ] App Check (reCAPTCHA / DeviceCheck)
- [ ] Certificate pinning implementation
- [ ] Regular security audits
- [ ] Penetration testing
- [ ] Data encryption at rest (Firestore auto-encrypts)

---

## 🐛 Troubleshooting

### Common Issues

#### `flutterfire configure` fails
```bash
# Ensure logged in
firebase login --reauth
# Check project access
firebase projects:list
```

#### Gradle build fails
```bash
cd android && ./gradlew clean && cd ..
flutter clean && flutter pub get
```

#### iOS pod install fails
```bash
cd ios && pod deintegrate && pod install && cd ..
```

#### STT not working on device
- Check microphone permission granted
- Ensure Google app installed & updated
- Try offline speech packs in Settings

#### FCM notifications not received
- Check `google-services.json` in `android/app/`
- Verify FCM token in user document
- Test with Firebase Console test message

---

## 📁 Project Structure Details

```
sunosaathi/
├── android/                    # Android native code
│   ├── app/
│   │   ├── google-services.json    # ← ADD YOURS
│   │   ├── src/main/
│   │   │   ├── AndroidManifest.xml
│   │   │   ├── res/
│   │   │   └── kotlin/.../MainActivity.kt
│   │   └── build.gradle.kts
│   └── build.gradle.kts
├── ios/                        # iOS native code (optional)
│   ├── Runner/
│   │   ├── GoogleService-Info.plist  # ← ADD YOURS
│   │   └── Info.plist
│   └── Podfile
├── functions/                  # Cloud Functions (TypeScript)
│   ├── src/index.ts
│   ├── package.json
│   └── tsconfig.json
├── lib/                        # Flutter app
│   ├── core/
│   ├── features/
│   ├── generated/              # ← Auto-generated (l10n)
│   ├── main.dart
│   └── firebase_options.dart   # ← GENERATED by flutterfire
├── assets/
│   ├── translations/           # JSON locale files
│   ├── images/
│   └── lottie/
├── test/                       # Unit/Widget tests
├── integration_test/           # Integration tests
├── firestore.rules             # Security rules
├── storage.rules               # Storage rules
├── firebase.json               # Firebase config
├── .env.template               # Env template
├── pubspec.yaml
└── README.md
```

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push branch: `git push origin feature/amazing-feature`
5. Open Pull Request

### Code Style
- Follow [Effective Dart](https://dart.dev/guides/language/effective-dart)
- Run `dart format .` before commit
- Run `flutter analyze` — zero errors required
- Write tests for new features

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

## 🙏 Acknowledgments

- **Flutter Team** — Amazing framework
- **Firebase** — Backend infrastructure
- **Riverpod** — State management
- **fl_chart** — Beautiful charts
- **easy_localization** — i18n made easy
- **All open-source contributors**

---

## 📞 Support

- **Email**: support@sunosaathi.in
- **Phone**: 1800-123-4567
- **WhatsApp**: +91-98765-43210
- **Website**: https://sunosaathi.in

---

**Made with ❤️ for Digital India**

*Suno Saathi — Awaaz Se Sarkari Seva*
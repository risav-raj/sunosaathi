# Suno Saathi - Build Instructions

## 📋 Prerequisites

### System Requirements
- **OS**: Windows 10/11, macOS 12+, or Linux
- **RAM**: Minimum 8GB (16GB recommended)
- **Storage**: 10GB free space
- **Flutter SDK**: 3.19.0 or higher
- **Dart SDK**: 3.3.0 or higher (comes with Flutter)
- **Android Studio**: Latest stable version
- **JDK**: 17 (comes with Android Studio)
- **Node.js**: 20 LTS (for Cloud Functions)
- **Firebase CLI**: `npm install -g firebase-tools`

### Verify Installation
```bash
flutter doctor -v
# Should show all green checkmarks for Android toolchain
```

---

## 🚀 Quick Start (Development)

### 1. Clone & Setup
```bash
git clone <repository-url>
cd sunosaathi
flutter pub get
cd functions && npm install && cd ..
```

### 2. Firebase Setup
```bash
# Login to Firebase
firebase login

# Create project (or use existing)
firebase projects:create sunosaathi-app

# Initialize Firebase
firebase init
# Select: Firestore, Functions, Storage, Hosting, Emulators
```

### 3. Configure Firebase Apps
1. Go to **Firebase Console** → Project Settings → General
2. Add **Android App**: `com.sunosaathi.app`
3. Add **iOS App**: `com.sunosaathi.app` (optional)
4. Add **Web App** (optional)
5. Download `google-services.json` → `android/app/`
6. Download `GoogleService-Info.plist` → `ios/Runner/` (iOS only)

### 4. Generate Firebase Options
```bash
dart pub global activate flutterfire_cli
flutterfire configure --project=sunosaathi-app
```

### 5. Run Development
```bash
# With emulators (recommended)
firebase emulators:start &
flutter run

# Or direct to device
flutter run -d <device_id>
```

---

## 🔧 Android Build Configuration

### Keystore Generation
```bash
keytool -genkey -v \
  -keystore sunosaathi-release.keystore \
  -alias sunosaathi \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass <your_store_password> \
  -keypass <your_key_password> \
  -dname "CN=Suno Saathi, OU=Engineering, O=Suno Saathi, L=Patna, ST=Bihar, C=IN"
```

### Environment Variables (CI/CD)
Set these as **GitHub Secrets** or **GitLab CI Variables**:
```
KEYSTORE_PATH=path/to/sunosaathi-release.keystore
KEYSTORE_PASSWORD=your_store_password
KEY_ALIAS=sunosaathi
KEY_PASSWORD=your_key_password
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
FIREBASE_ANDROID_API_KEY=your_firebase_android_api_key
```

### Gradle Properties (`android/gradle.properties`)
```properties
# Already configured in project
org.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=1g
org.gradle.parallel=true
android.enableR8.fullMode=true
```

---

## 📦 Building Release Artifacts

### Debug APK
```bash
flutter build apk --debug
# Output: build/app/outputs/apk/debug/app-debug.apk
```

### Profile APK
```bash
flutter build apk --profile
# Output: build/app/outputs/apk/profile/app-profile.apk
```

### Release APK (Unsigned)
```bash
flutter build apk --release
# Output: build/app/outputs/apk/release/app-release-unsigned.apk
```

### Release APK (Signed) - **For Testing**
```bash
flutter build apk --release \
  --dart-define=FIREBASE_API_KEY=$FIREBASE_ANDROID_API_KEY \
  --dart-define=GOOGLE_MAPS_API_KEY=$GOOGLE_MAPS_API_KEY
# Output: build/app/outputs/apk/release/app-release.apk
```

### Release App Bundle (.aab) - **For Play Store** ⭐
```bash
flutter build appbundle --release \
  --dart-define=FIREBASE_API_KEY=$FIREBASE_ANDROID_API_KEY \
  --dart-define=GOOGLE_MAPS_API_KEY=$GOOGLE_MAPS_API_KEY
# Output: build/app/outputs/bundle/release/app-release.aab
```

---

## ✅ Build Verification

### Check APK Signature
```bash
# Verify APK signature
apksigner verify --print-certs build/app/outputs/apk/release/app-release.apk

# Verify AAB signature
apksigner verify --print-certs build/app/outputs/bundle/release/app-release.aab
```

### Analyze APK Size
```bash
# APK Analyzer (Android Studio)
# Or command line
aapt dump badging build/app/outputs/apk/release/app-release.apk

# Bundletool for AAB
bundletool build-apks --bundle=build/app/outputs/bundle/release/app-release.aab \
  --output=build/app/outputs/bundle/release/app-release.apks \
  --ks=sunosaathi-release.keystore \
  --ks-pass=pass:<password> \
  --ks-key-alias=sunosaathi \
  --key-pass=pass:<password>
```

### Test Installation
```bash
# Install debug APK
adb install -r build/app/outputs/apk/debug/app-debug.apk

# Install release APK (signed)
adb install -r build/app/outputs/apk/release/app-release.apk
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

## 🌐 Environment-Specific Builds

### Development
```bash
flutter run --flavor dev \
  --dart-define=ENV=development \
  --dart-define=FIREBASE_API_KEY=$DEV_FIREBASE_API_KEY
```

### Staging
```bash
flutter build appbundle --release --flavor staging \
  --dart-define=ENV=staging \
  --dart-define=FIREBASE_API_KEY=$STAGING_FIREBASE_API_KEY
```

### Production
```bash
flutter build appbundle --release --flavor prod \
  --dart-define=ENV=production \
  --dart-define=FIREBASE_API_KEY=$PROD_FIREBASE_API_KEY \
  --dart-define=GOOGLE_MAPS_API_KEY=$PROD_GOOGLE_MAPS_API_KEY
```

---

## 🐛 Troubleshooting Build Issues

### Common Issues

#### 1. "Keystore not found"
```bash
# Ensure keystore path is correct in environment variables
echo $KEYSTORE_PATH
```

#### 2. "Gradle out of memory"
```bash
# Increase JVM heap in gradle.properties
org.gradle.jvmargs=-Xmx6g -XX:MaxMetaspaceSize=2g
```

#### 3. "Duplicate class" errors
```bash
flutter clean
cd android && ./gradlew clean && cd ..
flutter pub get
```

#### 4. "Firebase options not found"
```bash
flutterfire configure --project=sunosaathi-app
```

#### 5. "Google Maps API key invalid"
- Check `android/app/src/main/AndroidManifest.xml` meta-data
- Verify API key in Google Cloud Console
- Ensure Maps SDK for Android is enabled

#### 6. "R8/ProGuard errors"
```bash
# Check proguard-rules.pro for missing keep rules
# Add -keep rules for third-party libraries
```

### Build Cache Issues
```bash
# Clear all caches
flutter clean
cd android && ./gradlew clean && cd ..
rm -rf ~/.gradle/caches
flutter pub get
```

---

## 📱 Testing on Devices

### Physical Device
```bash
# Enable USB debugging on device
adb devices

# Install and run
flutter run -d <device_id>
```

### Emulator
```bash
# Create AVD in Android Studio
# Or command line
avdmanager create avd -n test_device -k "system-images;android-34;default;x86_64"

# Start emulator
emulator -avd test_device

# Run app
flutter run -d test_device
```

---

## 📊 Performance Optimization

### R8 Full Mode (Already enabled)
```gradle
android.enableR8.fullMode=true
```

### Tree Shaking
```yaml
# pubspec.yaml - ensure unused code is removed
flutter:
  assets:
    # Only include used assets
```

### Split APKs (Optional)
```gradle
android {
    bundle {
        density {
            enableSplit = true
        }
        abi {
            enableSplit = true
        }
        language {
            enableSplit = true
        }
    }
}
```

---

## 🔐 Security Checklist

- [ ] Keystore stored securely (not in repo)
- [ ] API keys in environment variables only
- [ ] ProGuard/R8 enabled for release
- [ ] Network security config configured
- [ ] Certificate pinning implemented (production)
- [ ] Firebase App Check enabled (production)
- [ ] Debug logging disabled in release
- [ ] Test with `flutter build apk --release --analyze-size`

---

## 📋 Release Checklist

### Pre-Release
- [ ] Version code incremented in `pubspec.yaml`
- [ ] Version name updated (semantic versioning)
- [ ] Changelog updated
- [ ] All tests passing
- [ ] Firebase rules deployed
- [ ] Functions deployed
- [ ] Play Console listing updated

### Build
- [ ] Signed AAB generated
- [ ] Signature verified
- [ ] Tested on multiple devices/API levels
- [ ] Screenshots captured for Play Store
- [ ] Privacy policy URL accessible

### Post-Release
- [ ] Upload to Play Console (Internal/Closed/Open testing)
- [ ] Monitor Crashlytics for crashes
- [ ] Monitor Analytics for adoption
- [ ] Rollout gradually (5% → 20% → 50% → 100%)

---

## 🔄 CI/CD Pipeline Example (GitHub Actions)

```yaml
name: Android Release

on:
  push:
    tags: ['v*']

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Flutter
        uses: subosito/flutter-action@v2
        with:
          flutter-version: '3.19.0'
          
      - name: Setup Java
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
          
      - name: Decode Keystore
        run: echo "${{ secrets.KEYSTORE_BASE64 }}" | base64 -d > sunosaathi-release.keystore
        
      - name: Build AAB
        run: |
          flutter build appbundle --release \
            --dart-define=FIREBASE_API_KEY=${{ secrets.FIREBASE_API_KEY }} \
            --dart-define=GOOGLE_MAPS_API_KEY=${{ secrets.GOOGLE_MAPS_API_KEY }}
            
      - name: Sign AAB
        run: |
          jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 \
            -keystore sunosaathi-release.keystore \
            -storepass ${{ secrets.KEYSTORE_PASSWORD }} \
            -keypass ${{ secrets.KEY_PASSWORD }} \
            build/app/outputs/bundle/release/app-release.aab \
            ${{ secrets.KEY_ALIAS }}
            
      - name: Upload Artifact
        uses: actions/upload-artifact@v4
        with:
          name: app-release.aab
          path: build/app/outputs/bundle/release/app-release.aab
```

---

## 📞 Support

For build issues:
1. Check `flutter doctor -v`
2. Review this troubleshooting guide
3. Check GitHub Issues
4. Contact: dev@sunosaathi.in

---

**Happy Building! 🚀**
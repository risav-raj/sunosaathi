# Suno Saathi ProGuard Rules
# Add project specific ProGuard rules here.

# Flutter wrapper
-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.** { *; }
-keep class io.flutter.util.** { *; }
-keep class io.flutter.view.** { *; }
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }

# Firebase
-keep class com.google.firebase.** { *; }
-dontwarn com.google.firebase.**

# Google Play Services
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.android.gms.**

# OkHttp
-keep class okhttp3.** { *; }
-dontwarn okhttp3.**

# Retrofit
-keep class retrofit2.** { *; }
-dontwarn retrofit2.**

# Gson
-keep class com.google.gson.** { *; }
-dontwarn com.google.gson.**

# Kotlin coroutines
-keep class kotlinx.coroutines.** { *; }
-dontwarn kotlinx.coroutines.**

# Riverpod
-keep class io.flutter.plugins.riverpod.** { *; }

# Speech to Text
-keep class com.csdcorp.speech_to_text.** { *; }
-dontwarn com.csdcorp.speech_to_text.**

# TTS
-keep class com.github.sjitech.flutter_tts.** { *; }

# Local Auth
-keep class com.dexterous.flutterlocalauth.** { *; }

# Secure Storage
-keep class com.it_nomads.fluttersecurestorage.** { *; }

# Geolocator
-keep class com.baseflow.geolocator.** { *; }

# Image Picker
-keep class io.flutter.plugins.imagepicker.** { *; }

# Permission Handler
-keep class com.baseflow.permissionhandler.** { *; }

# Connectivity
-keep class com.dexterous.flutterconnectivity.** { *; }

# Shared Preferences
-keep class io.flutter.plugins.sharedpreferences.** { *; }

# URL Launcher
-keep class io.flutter.plugins.urllauncher.** { *; }

# Vibration
-keep class com.benjamindean.vibration.** { *; }

# Easy Localization
-keep class com.transistorsoft.easy_localization.** { *; }

# Fl Chart
-keep class com.github.philipplackers.fl_chart.** { *; }

# Lottie
-keep class com.airbnb.lottie.** { *; }

# Photo View
-keep class com.flutter.plugins.photoview.** { *; }

# Cached Network Image
-keep class com.flutter.plugins.cached_network_image.** { *; }

# Record
-keep class com.llfbandit.record.** { *; }

# Just Audio
-keep class com.ryanheise.just_audio.** { *; }

# Device Info
-keep class com.flutter.plugins.device_info.** { *; }

# Package Info
-keep class com.flutter.plugins.package_info.** { *; }

# Keep annotations
-keepattributes *Annotation*
-keepattributes Signature
-keepattributes InnerClasses
-keepattributes EnclosingMethod

# Keep native methods
-keepclasseswithmembernames class * {
    native <methods>;
}

# Keep setters in Views so that animations can still work.
-keepclassmembers public class * extends android.view.View {
    void set*(***);
    *** get*();
}

# We want to keep methods in Activity that could be used in the XML attribute onClick
-keepclassmembers class * extends android.app.Activity {
    public void *(android.view.View);
}

# Keep parcelable creator
-keepclassmembers class * implements android.os.Parcelable {
    static ** CREATOR;
}

# Keep enum values
-keepclassmembers enum * {
    **[] $VALUES;
    public *;
}

# Keep class members that are used by Gson/JSON serialization
-keepclassmembers class * {
    @com.google.gson.annotations.SerializedName <fields>;
}

# Optimizations
-dontoptimize
-dontobfuscate
-dontshrink
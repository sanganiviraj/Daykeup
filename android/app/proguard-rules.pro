# Release (R8) keep rules for Dayekup.
# React Native itself ships consumer rules; the rules below cover the libraries and our own
# native code that are reached by reflection or by name from JavaScript / the manifest.

# --- React Native core / bridge ---------------------------------------------------------------
-keep,allowobfuscation @interface com.facebook.proguard.annotations.DoNotStrip
-keep,allowobfuscation @interface com.facebook.proguard.annotations.KeepGettersAndSetters
-keep,allowobfuscation @interface com.facebook.react.bridge.ReactMethod
-keep,allowobfuscation @interface com.facebook.react.module.annotations.ReactModule

-keep @com.facebook.proguard.annotations.DoNotStrip class *
-keepclassmembers class * {
    @com.facebook.proguard.annotations.DoNotStrip *;
    @com.facebook.proguard.annotations.DoNotStripAny *;
}
-keepclassmembers @com.facebook.proguard.annotations.KeepGettersAndSetters class * {
    void set*(***);
    *** get*();
}
-keepclassmembers class * {
    @com.facebook.react.uimanager.annotations.ReactProp <methods>;
    @com.facebook.react.uimanager.annotations.ReactPropGroup <methods>;
    @com.facebook.react.bridge.ReactMethod <methods>;
}
-dontwarn com.facebook.react.**
-keep,includedescriptorclasses class com.facebook.react.bridge.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# --- Hermes / JNI -----------------------------------------------------------------------------
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class com.facebook.hermes.reactexecutor.** { *; }

# --- react-native-webview (mini-games run in a WebView) ---------------------------------------
-keep class com.reactnativecommunity.webview.** { *; }
-dontwarn com.reactnativecommunity.webview.**

# --- react-native-fs (photo storage) ----------------------------------------------------------
-keep class com.rnfs.** { *; }
-dontwarn com.rnfs.**

# --- react-native-image-picker (motivational photo) -------------------------------------------
-keep class com.imagepicker.** { *; }
-dontwarn com.imagepicker.**

# --- Other autolinked native views ------------------------------------------------------------
-keep class com.BV.LinearGradient.** { *; }
-keep class com.th3rdwave.safeareacontext.** { *; }
-keep class com.swmansion.rnscreens.** { *; }
-keep class com.horcrux.svg.** { *; }
-keep class com.reactnativecommunity.blurview.** { *; }
-keep class com.reactnativecommunity.** { *; }

# --- Dayekup alarm native module, receivers and services --------------------------------------
# The module is looked up by name from JS; receivers/services/activities are named in the manifest.
-keep class com.dayekup.alarm.** { *; }
-keep class com.dayekup.MainActivity { *; }
-keep class com.dayekup.MainApplication { *; }
-keepclassmembers class com.dayekup.alarm.NativeAlarmModule {
    @com.facebook.react.bridge.ReactMethod <methods>;
}
-keep class * extends android.content.BroadcastReceiver
-keep class * extends android.app.Service

# --- Crash reports: keep readable stack traces after minification ----------------------------
-keepattributes SourceFile,LineNumberTable,*Annotation*,Signature,InnerClasses,EnclosingMethod
-renamesourcefileattribute SourceFile
-keep public class * extends java.lang.Exception

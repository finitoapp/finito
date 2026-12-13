# The SDK finds its implementations by class name (APIProxy, DeviceEngineImpl)
# and binds JNI to the terminal's system libraries by name.
-keep class com.nexgo.** { *; }
-keep class com.xinguodu.** { *; }
-keep class com.xgd.** { *; }
-dontwarn com.nexgo.**
-dontwarn com.xinguodu.**
-dontwarn com.xgd.**

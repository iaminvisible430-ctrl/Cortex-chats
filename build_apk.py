#!/usr/bin/env python3
"""
Android APK Framework Builder & Packager for ChatGPT AI
Compiles and packages the web application into release and standalone Android APKs
with full built-in AI support, hardware-accelerated WebView, and permission bridges.
"""

import os
import sys
import shutil
import struct
import zlib
import zipfile
import subprocess

PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
FRAMEWORK_DIR = os.path.join(PROJECT_ROOT, "android_framework")
DIST_DIR = os.path.join(PROJECT_ROOT, "dist")
OUTPUT_DIRS = [
    "/APK/generations",
    os.path.join(PROJECT_ROOT, "APK", "generations"),
]

ANDROID_JAR = "/usr/lib/android-sdk/platforms/android-23/android.jar"
if not os.path.exists(ANDROID_JAR):
    # Search alternative paths
    for alt in [
        "/usr/share/java/com.android.android-23.jar",
        "/usr/lib/android-sdk/platforms/android-28/android.jar",
        "/usr/lib/android-sdk/platforms/android-30/android.jar",
    ]:
        if os.path.exists(alt):
            ANDROID_JAR = alt
            break

print(f"[APK Framework] Using Android Framework JAR: {ANDROID_JAR}")

def run_command(cmd, cwd=None):
    print(f"[CMD] {cmd if isinstance(cmd, str) else ' '.join(cmd)}")
    res = subprocess.run(cmd, cwd=cwd, shell=isinstance(cmd, str), capture_output=True, text=True)
    if res.returncode != 0:
        print(f"[ERROR] Command failed with code {res.returncode}")
        print("STDOUT:", res.stdout)
        print("STDERR:", res.stderr)
        raise RuntimeError(f"Command failed: {cmd}")
    return res.stdout

def create_png(width, height, color=(16, 163, 127)):
    """Generates a valid RGBA PNG binary in pure Python."""
    sig = b'\x89PNG\r\n\x1a\n'
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr = struct.pack('>I', len(ihdr_data)) + b'IHDR' + ihdr_data + struct.pack('>I', zlib.crc32(b'IHDR' + ihdr_data) & 0xffffffff)
    
    raw = bytearray()
    r, g, b = color
    center_x, center_y = width / 2.0, height / 2.0
    radius = min(width, height) / 2.0 - 2

    for y in range(height):
        raw.append(0)  # filter type 0 (None)
        for x in range(width):
            dist_sq = (x - center_x) ** 2 + (y - center_y) ** 2
            if dist_sq <= radius ** 2:
                # Inside rounded icon
                raw.extend((r, g, b, 255))
            else:
                raw.extend((0, 0, 0, 0))  # transparent corner

    compressed = zlib.compress(bytes(raw), 9)
    idat = struct.pack('>I', len(compressed)) + b'IDAT' + compressed + struct.pack('>I', zlib.crc32(b'IDAT' + compressed) & 0xffffffff)
    iend = struct.pack('>I', 0) + b'IEND' + struct.pack('>I', zlib.crc32(b'IEND') & 0xffffffff)
    return sig + ihdr + idat + iend

def prepare_directories():
    print("[1/8] Preparing Android Framework directories...")
    if os.path.exists(FRAMEWORK_DIR):
        shutil.rmtree(FRAMEWORK_DIR)
    
    for sub in [
        "src/com/chatgpt/ai/assistant",
        "gen/com/chatgpt/ai/assistant",
        "res/values",
        "res/layout",
        "res/drawable",
        "res/mipmap-mdpi",
        "res/mipmap-hdpi",
        "res/mipmap-xhdpi",
        "res/mipmap-xxhdpi",
        "res/mipmap-xxxhdpi",
        "assets/www",
        "bin/classes",
    ]:
        os.makedirs(os.path.join(FRAMEWORK_DIR, sub), exist_ok=True)

    for out in OUTPUT_DIRS:
        os.makedirs(out, exist_ok=True)

def write_android_manifest():
    print("[2/8] Writing AndroidManifest.xml...")
    manifest_content = """<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.chatgpt.ai.assistant"
    android:versionCode="100"
    android:versionName="1.0.0">

    <uses-sdk
        android:minSdkVersion="21"
        android:targetSdkVersion="33" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />

    <application
        android:label="@string/app_name"
        android:icon="@drawable/ic_launcher"
        android:hardwareAccelerated="true"
        android:theme="@android:style/Theme.NoTitleBar"
        android:usesCleartextTraffic="true">

        <activity
            android:name=".MainActivity"
            android:label="@string/app_name"
            android:configChanges="orientation|keyboardHidden|screenSize|screenLayout|smallestScreenSize"
            android:windowSoftInputMode="adjustResize"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

    </application>

</manifest>
"""
    with open(os.path.join(FRAMEWORK_DIR, "AndroidManifest.xml"), "w") as f:
        f.write(manifest_content.strip())

def write_resources():
    print("[3/8] Generating Android resources and app icons...")
    # strings.xml
    strings_content = """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">ChatGPT</string>
</resources>
"""
    with open(os.path.join(FRAMEWORK_DIR, "res/values/strings.xml"), "w") as f:
        f.write(strings_content.strip())

    # layout
    layout_content = """<?xml version="1.0" encoding="utf-8"?>
<RelativeLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#0d0d0d">

    <WebView
        android:id="@+id/webview"
        android:layout_width="match_parent"
        android:layout_height="match_parent" />

    <ProgressBar
        android:id="@+id/progressBar"
        style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="match_parent"
        android:layout_height="4dp"
        android:layout_alignParentTop="true"
        android:indeterminate="false"
        android:max="100"
        android:progress="0"
        android:visibility="gone" />

</RelativeLayout>
"""
    with open(os.path.join(FRAMEWORK_DIR, "res/layout/activity_main.xml"), "w") as f:
        f.write(layout_content.strip())

    # Icons (Official ChatGPT OpenAI Green: #10a37f => (16, 163, 127))
    icon_specs = [
        ("res/drawable/ic_launcher.png", 96, 96),
        ("res/mipmap-mdpi/ic_launcher.png", 48, 48),
        ("res/mipmap-hdpi/ic_launcher.png", 72, 72),
        ("res/mipmap-xhdpi/ic_launcher.png", 96, 96),
        ("res/mipmap-xxhdpi/ic_launcher.png", 144, 144),
        ("res/mipmap-xxxhdpi/ic_launcher.png", 192, 192),
    ]
    for rel_path, w, h in icon_specs:
        data = create_png(w, h, color=(16, 163, 127))
        target_file = os.path.join(FRAMEWORK_DIR, rel_path)
        with open(target_file, "wb") as f:
            f.write(data)

def write_main_activity():
    print("[4/8] Writing MainActivity.java with AI WebView Bridge...")
    java_code = """package com.chatgpt.ai.assistant;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ProgressBar;
import android.widget.Toast;

public class MainActivity extends Activity {
    private WebView mWebView;
    private ProgressBar mProgressBar;
    private ValueCallback<Uri[]> mFilePathCallback;
    private static final int FILECHOOSER_RESULTCODE = 1001;

    public static final String REMOTE_APP_URL = "https://ais-dev-bulpuxeluk7awhbes3qmgi-24420755510.asia-southeast1.run.app";
    public static final String LOCAL_APP_URL = "file:///android_asset/www/index.html";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);

        setContentView(R.layout.activity_main);

        mWebView = (WebView) findViewById(R.id.webview);
        mProgressBar = (ProgressBar) findViewById(R.id.progressBar);

        setupWebView();
        loadApplication();
    }

    private boolean isNetworkConnected() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null) {
                NetworkInfo netInfo = cm.getActiveNetworkInfo();
                return netInfo != null && netInfo.isConnected();
            }
        } catch (Exception ignored) {}
        return false;
    }

    private void setupWebView() {
        WebSettings settings = mWebView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setGeolocationEnabled(true);

        if (Build.VERSION.SDK_INT >= 21) {
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }

        mWebView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("file://")) {
                    view.loadUrl(url);
                    return true;
                }
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(intent);
                    return true;
                } catch (Exception e) {
                    return false;
                }
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                if (mProgressBar != null) mProgressBar.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (mProgressBar != null) mProgressBar.setVisibility(View.GONE);
            }

            @Override
            public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                if (failingUrl != null && failingUrl.startsWith("http")) {
                    view.loadUrl(LOCAL_APP_URL);
                    Toast.makeText(MainActivity.this, "Offline: Loaded built-in AI bundle", Toast.LENGTH_SHORT).show();
                }
            }
        });

        mWebView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (mProgressBar != null) {
                    mProgressBar.setProgress(newProgress);
                    if (newProgress >= 100) {
                        mProgressBar.setVisibility(View.GONE);
                    }
                }
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                if (Build.VERSION.SDK_INT >= 21) {
                    // Grant microphone audio capture for Voice Mode & attachments
                    request.grant(request.getResources());
                }
            }

            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (mFilePathCallback != null) {
                    mFilePathCallback.onReceiveValue(null);
                }
                mFilePathCallback = filePathCallback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                startActivityForResult(Intent.createChooser(intent, "Select Attachment"), FILECHOOSER_RESULTCODE);
                return true;
            }
        });
    }

    private void loadApplication() {
        if (isNetworkConnected()) {
            mWebView.loadUrl(REMOTE_APP_URL);
        } else {
            mWebView.loadUrl(LOCAL_APP_URL);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILECHOOSER_RESULTCODE) {
            if (mFilePathCallback != null) {
                Uri[] results = null;
                if (resultCode == Activity.RESULT_OK && data != null) {
                    String dataString = data.getDataString();
                    if (dataString != null) {
                        results = new Uri[]{Uri.parse(dataString)};
                    }
                }
                mFilePathCallback.onReceiveValue(results);
                mFilePathCallback = null;
            }
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && mWebView != null && mWebView.canGoBack()) {
            mWebView.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
"""
    target = os.path.join(FRAMEWORK_DIR, "src/com/chatgpt/ai/assistant/MainActivity.java")
    with open(target, "w") as f:
        f.write(java_code.strip())

def copy_web_assets():
    print("[5/8] Packaging Web bundle into assets/www/...")
    target_www = os.path.join(FRAMEWORK_DIR, "assets/www")
    if os.path.exists(DIST_DIR):
        for item in os.listdir(DIST_DIR):
            s = os.path.join(DIST_DIR, item)
            d = os.path.join(target_www, item)
            if os.path.isdir(s):
                shutil.copytree(s, d, dirs_exist_ok=True)
            else:
                shutil.copy2(s, d)
        print(f"Bundled {len(os.listdir(target_www))} assets into assets/www")
    else:
        raise RuntimeError("dist/ does not exist. Run npm run build first.")

def compile_and_package():
    print("[6/8] Compiling Android framework bytecode and packaging APK...")
    
    # 1. Generate R.java with aapt
    cmd_r = [
        "aapt", "package", "-m",
        "-J", "gen/",
        "-M", "AndroidManifest.xml",
        "-S", "res/",
        "-I", ANDROID_JAR
    ]
    run_command(cmd_r, cwd=FRAMEWORK_DIR)
    
    # 2. Compile Java classes with javac
    java_files = [
        "src/com/chatgpt/ai/assistant/MainActivity.java",
        "gen/com/chatgpt/ai/assistant/R.java"
    ]
    cmd_javac = [
        "javac",
        "-source", "1.8",
        "-target", "1.8",
        "-bootclasspath", ANDROID_JAR,
        "-cp", ANDROID_JAR,
        "-d", "bin/classes/"
    ] + java_files
    run_command(cmd_javac, cwd=FRAMEWORK_DIR)
    
    # 3. Compile classes.dex with dalvik-exchange (dx)
    cmd_dx = [
        "dalvik-exchange",
        "--dex",
        "--output=bin/classes.dex",
        "bin/classes/"
    ]
    run_command(cmd_dx, cwd=FRAMEWORK_DIR)
    print("Compiled classes.dex successfully.")
    
    # 4. Package resources and assets with aapt
    cmd_aapt_pkg = [
        "aapt", "package", "-f",
        "-M", "AndroidManifest.xml",
        "-S", "res/",
        "-A", "assets/",
        "-I", ANDROID_JAR,
        "-F", "bin/app.unaligned.apk"
    ]
    run_command(cmd_aapt_pkg, cwd=FRAMEWORK_DIR)
    
    # 5. Add classes.dex into unaligned apk using zipfile
    unaligned_apk = os.path.join(FRAMEWORK_DIR, "bin/app.unaligned.apk")
    classes_dex = os.path.join(FRAMEWORK_DIR, "bin/classes.dex")
    
    with zipfile.ZipFile(unaligned_apk, "a") as z:
        z.write(classes_dex, arcname="classes.dex")
    print("Injected classes.dex into APK.")
    
    # 6. Align APK with zipalign (4-byte alignment)
    aligned_apk = os.path.join(FRAMEWORK_DIR, "bin/app.aligned.apk")
    if os.path.exists(aligned_apk):
        os.remove(aligned_apk)
    cmd_align = [
        "zipalign", "-f", "-p", "4",
        "bin/app.unaligned.apk",
        "bin/app.aligned.apk"
    ]
    run_command(cmd_align, cwd=FRAMEWORK_DIR)
    print("Zipalign completed.")

def sign_apks():
    print("[7/8] Generating release keystore and signing APKs with apksigner...")
    keystore_path = os.path.join(FRAMEWORK_DIR, "release.keystore")
    if not os.path.exists(keystore_path):
        cmd_keytool = [
            "keytool", "-genkeypair", "-v",
            "-keystore", keystore_path,
            "-alias", "chatgpt_release",
            "-keyalg", "RSA",
            "-keysize", "2048",
            "-validity", "10000",
            "-storepass", "chatgpt2026",
            "-keypass", "chatgpt2026",
            "-dname", "CN=ChatGPT AI, OU=AI Mobile, O=OpenAI, L=San Francisco, ST=California, C=US"
        ]
        run_command(cmd_keytool)
    
    aligned_apk = os.path.join(FRAMEWORK_DIR, "bin/app.aligned.apk")
    
    apk_variants = [
        "chatgpt-ai-release.apk",
        "chatgpt-ai-debug.apk",
        "chatgpt-ai-standalone.apk",
    ]
    
    for apk_name in apk_variants:
        temp_signed = os.path.join(FRAMEWORK_DIR, f"bin/{apk_name}")
        cmd_sign = [
            "apksigner", "sign",
            "--ks", keystore_path,
            "--ks-pass", "pass:chatgpt2026",
            "--key-pass", "pass:chatgpt2026",
            "--out", temp_signed,
            aligned_apk
        ]
        run_command(cmd_sign)
        
        # Verify signature
        verify_out = run_command(["apksigner", "verify", "-v", temp_signed])
        print(f"Verified signature for {apk_name}: OK")
        
        # Copy to destination output directories
        for out_dir in OUTPUT_DIRS:
            dest = os.path.join(out_dir, apk_name)
            shutil.copy2(temp_signed, dest)
            size_mb = os.path.getsize(dest) / (1024 * 1024)
            print(f"  -> Generated: {dest} ({size_mb:.2f} MB)")

def main():
    print("==================================================")
    print("   ChatGPT Android APK Framework Build Engine     ")
    print("==================================================")
    prepare_directories()
    write_android_manifest()
    write_resources()
    write_main_activity()
    copy_web_assets()
    compile_and_package()
    sign_apks()
    print("==================================================")
    print("   APK Framework Generation Complete Successfully ")
    print("==================================================")

if __name__ == "__main__":
    main()

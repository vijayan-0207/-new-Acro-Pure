# Setting AcroPure as the Default PDF Viewer on Android (Capacitor)

The web app (`src/App.tsx`) already listens for `window.AcroPureAndroid.consumePendingPdf()` and the `acropure-native-pdf` event. Add the two native Android files below in your local `android/` folder so Samsung/Android lists **AcroPure PDF Reader** in the **"Open with → Always"** chooser for all `.pdf` files.

## 1. Update `android/app/src/main/AndroidManifest.xml`

Inside `<activity android:name=".MainActivity" ...>`, set `android:launchMode="singleTask"` and add this `<intent-filter>`:

```xml
<activity
    android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation"
    android:name=".MainActivity"
    android:label="@string/title_activity_main"
    android:theme="@style/AppTheme.NoActionBarLaunch"
    android:launchMode="singleTask"
    android:exported="true">

    <!-- Existing MAIN / LAUNCHER filter stays here -->

    <!-- Register as a PDF Viewer for "Open with -> Always" -->
    <intent-filter>
        <action android:name="android.intent.action.VIEW" />
        <category android:name="android.intent.category.DEFAULT" />
        <category android:name="android.intent.category.BROWSABLE" />
        <data android:scheme="content" />
        <data android:scheme="file" />
        <data android:mimeType="application/pdf" />
    </intent-filter>
</activity>
```

## 2. Update `android/app/src/main/java/com/vijayan/acropurepdf/MainActivity.java`

Replace `MainActivity.java` with:

```java
package com.vijayan.acropurepdf;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private String pendingPdfJson = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WebView webView = getBridge().getWebView();
        webView.addJavascriptInterface(new PdfBridge(), "AcroPureAndroid");

        handleIncomingIntent(getIntent(), false);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent, true);
    }

    private void handleIncomingIntent(Intent intent, boolean notifyWeb) {
        if (intent == null) return;
        String action = intent.getAction();
        Uri uri = intent.getData();
        if (!Intent.ACTION_VIEW.equals(action) || uri == null) return;

        try (InputStream input = getContentResolver().openInputStream(uri)) {
            if (input == null) return;
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            byte[] chunk = new byte[16384];
            int read;
            while ((read = input.read(chunk)) != -1) {
                buffer.write(chunk, 0, read);
            }

            String base64 = Base64.encodeToString(buffer.toByteArray(), Base64.NO_WRAP);
            String fileName = resolveFileName(uri);

            JSONObject payload = new JSONObject();
            payload.put("name", fileName);
            payload.put("base64", base64);
            pendingPdfJson = payload.toString();

            if (notifyWeb && getBridge() != null && getBridge().getWebView() != null) {
                WebView webView = getBridge().getWebView();
                webView.post(() -> webView.evaluateJavascript(
                    "window.dispatchEvent(new Event('acropure-native-pdf'))", null
                ));
            }
        } catch (Exception ignored) {
        }
    }

    private String resolveFileName(Uri uri) {
        String name = "Document.pdf";
        if ("content".equals(uri.getScheme())) {
            try (Cursor cursor = getContentResolver().query(uri, null, null, null, null)) {
                if (cursor != null && cursor.moveToFirst()) {
                    int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                    if (idx >= 0) {
                        String found = cursor.getString(idx);
                        if (found != null && !found.trim().isEmpty()) {
                            name = found;
                        }
                    }
                }
            } catch (Exception ignored) {
            }
        } else if (uri.getLastPathSegment() != null) {
            name = uri.getLastPathSegment();
        }
        return name;
    }

    public class PdfBridge {
        @JavascriptInterface
        public String consumePendingPdf() {
            String data = pendingPdfJson;
            pendingPdfJson = null;
            return data;
        }
    }
}
```

## 3. Rebuild and Set Default on Galaxy M21

1. Run `npm run build && npx cap sync` in VS Code.
2. Rebuild the APK in Android Studio (`Build → Generate APKs`) and install it on your Galaxy M21.
3. Tap any `.pdf` in **My Files** or **WhatsApp** → choose **AcroPure PDF Reader** → tap **Always**.

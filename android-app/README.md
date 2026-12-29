# TypeKey Native Android Keyboard APK

This folder contains the **complete, ready-to-build native Kotlin Android Keyboard (`InputMethodService`)** that shows up inside:
- **Settings → Available on-screen keyboard**
- **Choose input method**
- Works inside **WhatsApp, Instagram, SMS, Chrome, and every app**

Included features:
- Circular 3D vintage typewriter keys + top platen bar
- Dedicated top number row **`1 2 3 4 5 6 7 8 9 0`**
- Long-press symbol popup on letter/number/period keys
- **16 themes** (Retro Mint, Walnut Elite, Classic Wood, Royal Crimson, and more)
- Real mechanical **`.wav` typewriter sounds + brass carriage bell** (`res/raw/`)
- Shift / double-tap Caps Lock, hold-to-repeat Backspace, `#+=` symbols, and Emoji layer
- Built-in Settings screen with **Enable TypeKey** & **Choose keyboard** buttons

## Build the APK in 2 ways
### Option 1: Free Cloud Build (No PC / Android Studio needed)
1. Push this repository to **GitHub**.
2. Open the **Actions** tab → **Build TypeKey Android APK** → **Run workflow**.
3. Wait ~2 minutes and download **`TypeKey-debug-apk`**.
4. Unzip and install **`app-debug.apk`** on your phone!

### Option 2: Android Studio
1. Open the **`android-app`** folder in Android Studio.
2. Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
3. Install the APK, open **TypeKey**, tap **Enable TypeKey** → turn **On** → tap **Choose keyboard** → pick **TypeKey**.

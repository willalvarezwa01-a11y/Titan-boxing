# Guía para generar el APK de Android · Clash of Titans Boxing

El proyecto ya está completamente preparado tanto como **PWA instalable** como proyecto nativo **Capacitor Android** en la carpeta `/android`, incluyendo un flujo automático en **GitHub Actions** (`.github/workflows/android-apk.yml`).

---

## Opción 1: Descargar el APK compilado automáticamente en GitHub (Sin instalar Android Studio)

1. Sube este proyecto a tu repositorio en **GitHub.com**.
2. Entra a la pestaña **Actions** de tu repositorio en GitHub.
3. Selecciona el workflow **Compilar Android APK (Clash of Titans Boxing)** (se ejecuta automáticamente al hacer `push` a `main` o puedes lanzarlo manualmente con **Run workflow**).
4. Cuando termine (~2-3 minutos), baja a **Artifacts** y descarga **`ClashOfTitansBoxing-APK`**, que contiene el archivo **`app-debug.apk`** listo para instalar en tu teléfono Android.

---

## Opción 2: Compilar el APK en tu computadora con Android Studio / Gradle

Requisitos: **Node.js 22+**, **Java JDK 21+**, y **Android SDK** (o Android Studio).

```bash
# 1. Instalar dependencias
npm install --legacy-peer-deps

# 2. Compilar el juego y sincronizar con Android
npm run android:sync

# 3a. Generar el APK directamente desde terminal:
npm run android:apk
# El APK quedará en: android/app/build/outputs/apk/debug/app-debug.apk

# 3b. O abrir el proyecto en Android Studio para firmar Release APK / Play Store:
npx cap open android
```

---

## Nota sobre Modo Online PvP en Android
- El **Modo Historia (12 episodios + Cinemáticas + Campamento)** y **Combate Libre** funcionan **100% sin internet** dentro del APK.
- Para el **Modo Online PvP**, en la pantalla de Lobby Online puedes ingresar la dirección `wss://tu-servidor` donde tengas desplegado `server.ts`.

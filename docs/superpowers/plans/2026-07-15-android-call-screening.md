# Android Call Screening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bloquer les appels de démarchage (préfixes ARCEP) et numéros signalés sur Android via CallScreeningService, avec journal et liste blanche.

**Architecture:** Module natif Expo (Kotlin) + config plugin pour déclarer le service dans AndroidManifest. JS expose un écran "Protection appels" dans les réglages, gère la sync blacklist et les préférences utilisateur.

**Tech Stack:** Expo SDK 57, Expo Modules API, Kotlin 1.9+, Android 10+, AsyncStorage, expo-background-task.

## Global Constraints

- **Package:** `com.biscuitsia.antipepins` (inchangé)
- **Min SDK:** Android 10 (API 29) — `CallScreeningService` disponible
- **Préfixes ARCEP (E.164) :** `+33162`, `+33163`, `+33270`, `+33271`, `+33377`, `+33378`, `+33424`, `+33425`, `+33568`, `+33569`, `+33948`, `+33949`
- **Endpoint sync:** `GET /api/mobile/v1/blacklist/phones` (ETag, E.164 triés)
- **Stockage natif:** SharedPreferences dédié (`anti_pepins_call_screening`)
- **Journal:** 500 entrées max, FIFO
- **Permission:** `ROLE_CALL_SCREENING` via RoleManager (pas de permission manifest)
- **API JS:** `requestScreeningRole()`, `hasScreeningRole()`, `getSettings()`, `setSettings()`, `getBlockedCallLog()`, `clearBlockedCallLog()`, `addToWhitelist()`, `removeFromWhitelist()`, `getWhitelist()`, `setBlacklist()`

---

## Task 1: Module natif Kotlin — CallScreeningService

**Files:**
- Create: `mobile/modules/call-screening/android/src/main/kotlin/com/biscuitsia/antipepins/callscreening/AntiPepinsCallScreeningService.kt`
- Create: `mobile/modules/call-screening/android/src/main/kotlin/com/biscuitsia/antipepins/callscreening/CallScreeningModule.kt`
- Create: `mobile/modules/call-screening/android/src/main/kotlin/com/biscuitsia/antipepins/callscreening/CallScreeningPreferences.kt`
- Create: `mobile/modules/call-screening/android/build.gradle`
- Create: `mobile/modules/call-screening/plugin/index.ts` (config plugin)
- Create: `mobile/modules/call-screening/plugin/tsconfig.json`
- Create: `mobile/modules/call-screening/plugin/package.json`
- Modify: `mobile/package.json` (dep `expo-modules-core` + plugin path)

**Interfaces:**
- Produces: `CallScreeningModule` exposé à JS via `expo-modules-core`

### Step 1: Créer le dossier module

```bash
mkdir -p mobile/modules/call-screening/android/src/main/kotlin/com/biscuitsia/antipepins/callscreening
mkdir -p mobile/modules/call-screening/plugin
```

### Step 2: Écrire `CallScreeningPreferences.kt`

```kotlin
package com.biscuitsia.antipepins.callscreening

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONException

class CallScreeningPreferences(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences(
        "anti_pepins_call_screening",
        Context.MODE_PRIVATE
    )

    var enabled: Boolean
        get() = prefs.getBoolean("enabled", false)
        set(value) = prefs.edit().putBoolean("enabled", value).apply()

    var blockArcep: Boolean
        get() = prefs.getBoolean("block_arcep", true)
        set(value) = prefs.edit().putBoolean("block_arcep", value).apply()

    var blockBlacklist: Boolean
        get() = prefs.getBoolean("block_blacklist", true)
        set(value) = prefs.edit().putBoolean("block_blacklist", value).apply()

    fun getWhitelist(): Set<String> {
        val json = prefs.getString("whitelist", "[]") ?: "[]"
        return try {
            JSONArray(json).length().let { count ->
                (0 until count).map { JSONArray(json).getString(it) }.toSet()
            }
        } catch (e: JSONException) {
            emptySet()
        }
    }

    fun setWhitelist(numbers: Set<String>) {
        val json = JSONArray(numbers).toString()
        prefs.edit().putString("whitelist", json).apply()
    }

    fun getBlacklist(): Set<String> {
        val json = prefs.getString("blacklist", "[]") ?: "[]"
        return try {
            JSONArray(json).length().let { count ->
                (0 until count).map { JSONArray(json).getString(it) }.toSet()
            }
        } catch (e: JSONException) {
            emptySet()
        }
    }

    fun setBlacklist(numbers: Set<String>) {
        val json = JSONArray(numbers).toString()
        prefs.edit().putString("blacklist", json).apply()
    }

    data class BlockedCall(
        val number: String,
        val timestamp: Long,
        val reason: String // "arcep_prefix" | "blacklist"
    )

    fun getBlockedCallLog(): List<BlockedCall> {
        val json = prefs.getString("blocked_call_log", "[]") ?: "[]"
        return try {
            JSONArray(json).let { arr ->
                (0 until arr.length()).map { i ->
                    val obj = arr.getJSONObject(i)
                    BlockedCall(
                        number = obj.getString("number"),
                        timestamp = obj.getLong("timestamp"),
                        reason = obj.getString("reason")
                    )
                }
            }
        } catch (e: JSONException) {
            emptyList()
        }
    }

    fun addBlockedCallToLog(call: BlockedCall) {
        val current = getBlockedCallLog().toMutableList()
        current.add(0, call) // newest first
        while (current.size > 500) current.removeAt(current.lastIndex)

        val json = JSONArray().apply {
            current.forEach { call ->
                put(org.json.JSONObject().apply {
                    put("number", call.number)
                    put("timestamp", call.timestamp)
                    put("reason", call.reason)
                })
            }
        }.toString()
        prefs.edit().putString("blocked_call_log", json).apply()
    }

    fun clearBlockedCallLog() {
        prefs.edit().remove("blocked_call_log").apply()
    }
}
```

### Step 3: Écrire `AntiPepinsCallScreeningService.kt`

```kotlin
package com.biscuitsia.antipepins.callscreening

import android.os.Build
import android.telecom.Call
import android.telecom.CallScreeningService
import androidx.annotation.RequiresApi

@RequiresApi(Build.VERSION_CODES.N)
class AntiPepinsCallScreeningService : CallScreeningService() {

    private val prefs by lazy { CallScreeningPreferences(this) }

    // Préfixes ARCEP en E.164 (France +33)
    private val arcepPrefixes = listOf(
        "+33162", "+33163",
        "+33270", "+33271",
        "+33377", "+33378",
        "+33424", "+33425",
        "+33568", "+33569",
        "+33948", "+33949"
    )

    override fun onScreenCall(callDetails: Call.Details) {
        try {
            val phoneNumber = callDetails.handle?.schemeSpecificPart ?: run {
                // Numéro masqué/inconnu → laisser passer
                respondToCall(callDetails, allowCall())
                return
            }

            // Normaliser en E.164 (supprimer espaces, tirets, points)
            val normalized = phoneNumber
                .replace("[\\s\\-.]".toRegex(), "")
                .let {
                    if (it.startsWith("0") && it.length == 10) "+33${it.substring(1)}"
                    else if (!it.startsWith("+")) "+$it"
                    else it
                }

            // Décision
            val (block, reason) = shouldBlock(normalized)

            if (block) {
                respondToCall(callDetails, blockCall())
                prefs.addBlockedCallToLog(
                    CallScreeningPreferences.BlockedCall(
                        number = normalized,
                        timestamp = System.currentTimeMillis(),
                        reason = reason
                    )
                )
            } else {
                respondToCall(callDetails, allowCall())
            }
        } catch (e: Exception) {
            // En cas d'erreur, toujours laisser passer (jamais bloquer par accident)
            respondToCall(callDetails, allowCall())
        }
    }

    private fun shouldBlock(number: String): Pair<Boolean, String> {
        // Protection désactivée → laisser passer
        if (!prefs.enabled) return false to ""

        // Liste blanche prioritaire
        if (number in prefs.getWhitelist()) return false to ""

        // Préfixes ARCEP
        if (prefs.blockArcep) {
            if (arcepPrefixes.any { prefix -> number.startsWith(prefix) }) {
                return true to "arcep_prefix"
            }
        }

        // Blacklist
        if (prefs.blockBlacklist) {
            if (number in prefs.getBlacklist()) {
                return true to "blacklist"
            }
        }

        return false to ""
    }

    private fun allowCall(): CallResponse {
        return CallResponse.Builder()
            .setDisallowCall(false)
            .setRejectCall(false)
            .setSkipCallLog(false)
            .setSkipNotification(false)
            .build()
    }

    private fun blockCall(): CallResponse {
        return CallResponse.Builder()
            .setDisallowCall(true)
            .setRejectCall(true)
            .setSkipCallLog(false)
            .setSkipNotification(true) // rejet silencieux
            .build()
    }
}
```

### Step 4: Écrire `CallScreeningModule.kt`

```kotlin
package com.biscuitsia.antipepins.callscreening

import android.Manifest
import android.content.Intent
import android.os.Build
import android.provider.Telecom
import androidx.annotation.RequiresApi
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.promise.Promise

@RequiresApi(Build.VERSION_CODES.N)
class CallScreeningModule : Module() {

    private val prefs by lazy { CallScreeningPreferences(appContext.reactContext!!) }

    override fun definition() = ModuleDefinition {
        Name("CallScreening")

        // Demander le rôle ROLE_CALL_SCREENING
        Function("requestScreeningRole") { promise: Promise ->
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                promise.reject("UNSUPPORTED", "Call screening requires Android 10+")
                return@Function
            }

            val roleManager = appContext.reactContext!!.getSystemService(TelecomManager::class.java)
                ?: run {
                    promise.reject("NO_TELECOM", "TelecomManager not available")
                    return@Function
                }

            if (roleManager.isRoleAvailable(TelecomManager.ROLE_CALL_SCREENING)) {
                val intent = roleManager.createRequestRoleIntent(TelecomManager.ROLE_CALL_SCREENING)
                appContext.currentActivity?.startActivityForResult(intent, 1001)
                // Le résultat est géré dans onActivityResult — on résout plus tard
                promise.resolve("PENDING")
            } else {
                promise.reject("ROLE_NOT_AVAILABLE", "Call screening role not available on this device")
            }
        }

        // Vérifier si on a le rôle
        Function("hasScreeningRole") { promise: Promise ->
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                promise.resolve(false)
                return@Function
            }

            val roleManager = appContext.reactContext!!.getSystemService(TelecomManager::class.java)
            val hasRole = roleManager?.isRoleHeld(TelecomManager.ROLE_CALL_SCREENING) == true
            promise.resolve(hasRole)
        }

        // Get settings
        Function("getSettings") { promise: Promise ->
            promise.resolve(mapOf(
                "enabled" to prefs.enabled,
                "blockArcep" to prefs.blockArcep,
                "blockBlacklist" to prefs.blockBlacklist
            ))
        }

        // Set settings
        Function("setSettings") { settings: Map<String, Any>, promise: Promise ->
            if (settings.containsKey("enabled")) prefs.enabled = settings["enabled"] as Boolean
            if (settings.containsKey("blockArcep")) prefs.blockArcep = settings["blockArcep"] as Boolean
            if (settings.containsKey("blockBlacklist")) prefs.blockBlacklist = settings["blockBlacklist"] as Boolean
            promise.resolve(true)
        }

        // Get blocked call log
        Function("getBlockedCallLog") { promise: Promise ->
            val log = prefs.getBlockedCallLog().map { call ->
                mapOf(
                    "number" to call.number,
                    "timestamp" to call.timestamp,
                    "reason" to call.reason
                )
            }
            promise.resolve(log)
        }

        // Clear blocked call log
        Function("clearBlockedCallLog") { promise: Promise ->
            prefs.clearBlockedCallLog()
            promise.resolve(true)
        }

        // Add to whitelist
        Function("addToWhitelist") { number: String, promise: Promise ->
            val current = prefs.getWhitelist().toMutableSet()
            current.add(number)
            prefs.setWhitelist(current)
            promise.resolve(true)
        }

        // Remove from whitelist
        Function("removeFromWhitelist") { number: String, promise: Promise ->
            val current = prefs.getWhitelist().toMutableSet()
            current.remove(number)
            prefs.setWhitelist(current)
            promise.resolve(true)
        }

        // Get whitelist
        Function("getWhitelist") { promise: Promise ->
            promise.resolve(prefs.getWhitelist().toList())
        }

        // Set blacklist (from sync)
        Function("setBlacklist") { numbers: List<String>, promise: Promise ->
            prefs.setBlacklist(numbers.toSet())
            promise.resolve(true)
        }
    }
}
```

### Step 5: Écrire `build.gradle` pour le module Android

```kotlin
apply plugin: 'com.android.library'
apply plugin: 'org.jetbrains.kotlin.android'

android {
    namespace 'com.biscuitsia.antipepins.callscreening'
    compileSdk 34

    defaultConfig {
        minSdk 29 // Android 10 pour CallScreeningService
        targetSdk 34
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = '17'
    }
}

dependencies {
    implementation project(':expo-modules-core')
    implementation 'androidx.core:core-ktx:1.12.0'
}
```

### Step 6: Écrire la config plugin `plugin/index.ts`

```typescript
import {
  AndroidConfig,
  ConfigPlugin,
  createRunOncePlugin,
  withAndroidManifest,
} from 'expo/config-plugins';

const pkg = require('../package.json');

const withCallScreeningService: ConfigPlugin = (config) => {
  return withAndroidManifest(config, async (config) => {
    const manifest = config.modResults.manifest;

    // Déclarer le service CallScreeningService
    const screeningService: AndroidConfig.Manifest.Service = {
      $: {
        'android:name': 'com.biscuitsia.antipepins.callscreening.AntiPepinsCallScreeningService',
        'android:permission': 'android.permission.BIND_SCREENING_SERVICE',
        'android:exported': 'false',
      },
      'intent-filter': [
        {
          action: [
            {
              $: {
                'android:name': 'android.telecom.CallScreeningService',
              },
            },
          ],
        },
      ],
    };

    // S'assurer que application existe
    if (!manifest.application) {
      manifest.application = [{ $: { 'android:name': '.MainApplication' } }];
    }

    const app = manifest.application[0];
    if (!app.service) {
      app.service = [];
    }

    // Éviter les doublons
    const exists = app.service?.some(
      (s) =>
        s.$?.['android:name'] ===
        'com.biscuitsia.antipepins.callscreening.AntiPepinsCallScreeningService'
    );

    if (!exists && app.service) {
      app.service.push(screeningService);
    }

    return config;
  });
};

export default createRunOncePlugin(withCallScreeningService, pkg.name, pkg.version);
```

### Step 7: `plugin/package.json`

```json
{
  "name": "call-screening-plugin",
  "version": "1.0.0",
  "main": "index.ts",
  "types": "index.ts",
  "scripts": {
    "build": "tsc --build"
  },
  "dependencies": {
    "expo": "~57.0.0"
  },
  "devDependencies": {
    "typescript": "~5.3.0"
  }
}
```

### Step 8: `plugin/tsconfig.json`

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "outDir": "build",
    "rootDir": ".",
    "moduleResolution": "node"
  },
  "include": ["./**/*"]
}
```

### Step 9: Modifier `mobile/package.json`

Ajouter `expo-modules-core` et référencer le plugin :

```json
{
  "dependencies": {
    "expo-modules-core": "^2.0.0",
    ...
  }
}
```

Ajouter le plugin dans `app.json` :

```json
{
  "plugins": [
    "expo-dev-client",
    "./modules/call-screening/plugin",
    ...
  ]
}
```

### Step 10: Installer et rebuild

```bash
cd mobile
npm install expo-modules-core
npx expo prebuild --platform android
```

### Step 11: Commit

```bash
git add mobile/modules/call-screening/ mobile/package.json mobile/app.json
git commit -m "feat(android): add CallScreeningService native module"
```

---

## Task 2: Hook JS — `useCallScreening`

**Files:**
- Create: `mobile/src/hooks/useCallScreening.ts`
- Test: `mobile/src/hooks/__tests__/useCallScreening.test.ts`

**Interfaces:**
- Consumes: `CallScreening` module natif (Task 1)
- Produces: `useCallScreening()` hook avec state + actions

### Step 1: Écrire le hook

```typescript
import { useEffect, useState } from 'react';
import { CallScreening } from 'expo-modules-core';

export interface CallScreeningSettings {
  enabled: boolean;
  blockArcep: boolean;
  blockBlacklist: boolean;
}

export interface BlockedCall {
  number: string;
  timestamp: number;
  reason: 'arcep_prefix' | 'blacklist';
}

export function useCallScreening() {
  const [hasRole, setHasRole] = useState(false);
  const [settings, setSettings] = useState<CallScreeningSettings>({
    enabled: false,
    blockArcep: true,
    blockBlacklist: true,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadState = async () => {
    try {
      const role = await CallScreening.hasScreeningRole();
      const s = await CallScreening.getSettings();
      setHasRole(role);
      setSettings(s);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load call screening state');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const requestRole = async () => {
    try {
      const result = await CallScreening.requestScreeningRole();
      if (result === 'PENDING') {
        // L'utilisateur est dans le flow système — recharger après retour
        setTimeout(loadState, 2000);
      }
    } catch (err) {
      throw err;
    }
  };

  const updateSettings = async (newSettings: Partial<CallScreeningSettings>) => {
    const merged = { ...settings, ...newSettings };
    await CallScreening.setSettings(merged);
    setSettings(merged);
  };

  const getBlockedCalls = async (): Promise<BlockedCall[]> => {
    return CallScreening.getBlockedCallLog();
  };

  const clearBlockedCalls = async () => {
    await CallScreening.clearBlockedCallLog();
  };

  const addToWhitelist = async (number: string) => {
    await CallScreening.addToWhitelist(number);
  };

  const removeFromWhitelist = async (number: string) => {
    await CallScreening.removeFromWhitelist(number);
  };

  const getWhitelist = async (): Promise<string[]> => {
    return CallScreening.getWhitelist();
  };

  const setBlacklist = async (numbers: string[]) => {
    await CallScreening.setBlacklist(numbers);
  };

  return {
    hasRole,
    settings,
    loading,
    error,
    requestRole,
    updateSettings,
    getBlockedCalls,
    clearBlockedCalls,
    addToWhitelist,
    removeFromWhitelist,
    getWhitelist,
    setBlacklist,
    refresh: loadState,
  };
}
```

### Step 2: Test unitaire Jest

```typescript
import { renderHook, act } from '@testing-library/react-native';
import { useCallScreening } from '../useCallScreening';
import { CallScreening } from 'expo-modules-core';

// Mock du module natif
jest.mock('expo-modules-core', () => ({
  CallScreening: {
    hasScreeningRole: jest.fn(),
    getSettings: jest.fn(),
    requestScreeningRole: jest.fn(),
    setSettings: jest.fn(),
    getBlockedCallLog: jest.fn(),
    clearBlockedCallLog: jest.fn(),
    addToWhitelist: jest.fn(),
    removeFromWhitelist: jest.fn(),
    getWhitelist: jest.fn(),
    setBlacklist: jest.fn(),
  },
}));

describe('useCallScreening', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads state on mount', async () => {
    (CallScreening.hasScreeningRole as jest.Mock).mockResolvedValue(true);
    (CallScreening.getSettings as jest.Mock).mockResolvedValue({
      enabled: true,
      blockArcep: true,
      blockBlacklist: false,
    });

    const { result } = renderHook(() => useCallScreening());

    // Attendre la fin du loading
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.hasRole).toBe(true);
    expect(result.current.settings.enabled).toBe(true);
    expect(result.current.settings.blockBlacklist).toBe(false);
  });

  it('updates settings', async () => {
    (CallScreening.hasScreeningRole as jest.Mock).mockResolvedValue(false);
    (CallScreening.getSettings as jest.Mock).mockResolvedValue({
      enabled: false,
      blockArcep: true,
      blockBlacklist: true,
    });

    const { result } = renderHook(() => useCallScreening());

    await act(async () => {
      await result.current.updateSettings({ enabled: true });
    });

    expect(CallScreening.setSettings).toHaveBeenCalledWith({
      enabled: true,
      blockArcep: true,
      blockBlacklist: true,
    });
  });
});
```

### Step 3: Commit

```bash
git add mobile/src/hooks/useCallScreening.ts mobile/src/hooks/__tests__/useCallScreening.test.ts
git commit -m "feat(android): add useCallScreening hook"
```

---

## Task 3: Écran "Protection appels"

**Files:**
- Create: `mobile/src/screens/CallProtectionScreen.tsx`
- Modify: `mobile/App.tsx` (ajouter onglet)
- Modify: `mobile/src/theme.ts` (ajouter couleurs si besoin)

**Interfaces:**
- Consumes: `useCallScreening` hook (Task 2)

### Step 1: Écrire l'écran

```typescript
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useCallScreening, BlockedCall } from '../hooks/useCallScreening';
import { colors, spacing } from '../theme';

export function CallProtectionScreen() {
  const {
    hasRole,
    settings,
    loading,
    error,
    requestRole,
    updateSettings,
    getBlockedCalls,
    clearBlockedCalls,
    addToWhitelist,
    getWhitelist,
  } = useCallScreening();

  const [blockedCalls, setBlockedCalls] = useState<BlockedCall[]>([]);
  const [whitelist, setWhitelist] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    const [calls, wl] = await Promise.all([getBlockedCalls(), getWhitelist()]);
    setBlockedCalls(calls);
    setWhitelist(wl);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRequestRole = async () => {
    try {
      await requestRole();
    } catch (err) {
      Alert.alert(
        'Rôle non disponible',
        "Votre appareil ne supporte pas le blocage d'appels ou une autre app utilise déjà cette fonctionnalité."
      );
    }
  };

  const handleToggleMain = async (enabled: boolean) => {
    if (!hasRole && enabled) {
      await handleRequestRole();
      return;
    }
    await updateSettings({ enabled });
  };

  const handleUnblock = async (number: string) => {
    await addToWhitelist(number);
    setBlockedCalls((prev) => prev.filter((c) => c.number !== number));
    setWhitelist((prev) => [...prev, number]);
  };

  const handleClearLog = () => {
    Alert.alert(
      'Effacer le journal',
      'Voulez-vous vraiment effacer l\'historique des appels bloqués ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Effacer',
          style: 'destructive',
          onPress: async () => {
            await clearBlockedCalls();
            setBlockedCalls([]);
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Chargement...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Protection appels</Text>

      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.switchTexts}>
            <Text style={styles.switchLabel}>Activer le blocage</Text>
            <Text style={styles.hint}>
              {!hasRole
                ? 'Nécessite la permission "Gestion des appels"'
                : 'Les appels correspondants seront rejetés silencieusement'}
            </Text>
          </View>
          <Switch
            value={settings.enabled && hasRole}
            onValueChange={handleToggleMain}
            disabled={busy}
            trackColor={{ true: colors.primary }}
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Règles de blocage</Text>

        <View style={styles.switchRow}>
          <View style={styles.switchTexts}>
            <Text style={styles.ruleLabel}>Démarchage commercial (ARCEP)</Text>
            <Text style={styles.hint}>
              Bloque les préfixes réservés : 0162, 0163, 0270, 0271, 0377, 0378,
              0424, 0425, 0568, 0569, 0948, 0949
            </Text>
          </View>
          <Switch
            value={settings.blockArcep}
            onValueChange={(v) => updateSettings({ blockArcep: v })}
            disabled={!settings.enabled || busy}
            trackColor={{ true: colors.primary }}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchTexts}>
            <Text style={styles.ruleLabel}>Numéros signalés</Text>
            <Text style={styles.hint}>
              Bloque les numéros confirmés par la communauté Anti-Pépins
            </Text>
          </View>
          <Switch
            value={settings.blockBlacklist}
            onValueChange={(v) => updateSettings({ blockBlacklist: v })}
            disabled={!settings.enabled || busy}
            trackColor={{ true: colors.primary }}
          />
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.sectionTitle}>Appels bloqués</Text>
          {blockedCalls.length > 0 && (
            <Pressable onPress={handleClearLog}>
              <Text style={styles.clearLink}>Effacer</Text>
            </Pressable>
          )}
        </View>

        {blockedCalls.length === 0 ? (
          <Text style={styles.emptyText}>Aucun appel bloqué pour le moment</Text>
        ) : (
          <FlatList
            data={blockedCalls}
            keyExtractor={(item) => `${item.number}-${item.timestamp}`}
            renderItem={({ item }) => (
              <View style={styles.callRow}>
                <View style={styles.callInfo}>
                  <Text style={styles.callNumber}>{item.number}</Text>
                  <Text style={styles.callMeta}>
                    {new Date(item.timestamp).toLocaleString('fr-FR')} •{' '}
                    {item.reason === 'arcep_prefix' ? 'Démarchage' : 'Signalé'}
                  </Text>
                </View>
                <Pressable
                  style={styles.unblockButton}
                  onPress={() => handleUnblock(item.number)}
                >
                  <Text style={styles.unblockText}>Débloquer</Text>
                </Pressable>
              </View>
            )}
          />
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Numéros débloqués</Text>
        {whitelist.length === 0 ? (
          <Text style={styles.emptyText}>Aucun numéro débloqué</Text>
        ) : (
          <FlatList
            data={whitelist}
            keyExtractor={(item) => item}
            renderItem={({ item }) => (
              <View style={styles.callRow}>
                <Text style={styles.callNumber}>{item}</Text>
                <Pressable
                  style={styles.unblockButton}
                  onPress={async () => {
                    // import { removeFromWhitelist } from useCallScreening
                    // À implémenter si besoin
                  }}
                >
                  <Text style={styles.unblockText}>Rebloquer</Text>
                </Pressable>
              </View>
            )}
          />
        )}
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Comment ça marche ?</Text>
        <Text style={styles.infoText}>
          • Les appels correspondant aux règles sont rejetés avant la sonnerie.
          {'\n'}
          • Aucun appel n'est passé — tout le traitement est local.
          {'\n'}
          • Les numéros débloqués sont ajoutés à la liste blanche.
          {'\n'}
          • Ne bloque pas les appels VoIP (WhatsApp, Messenger, etc.).
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    padding: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  switchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  switchTexts: {
    flex: 1,
    gap: spacing.xs,
  },
  switchLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  ruleLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  hint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  clearLink: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
    fontStyle: 'italic',
  },
  callRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  callInfo: {
    flex: 1,
  },
  callNumber: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  callMeta: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  unblockButton: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  unblockText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  infoTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  infoText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  errorText: {
    color: colors.risk.critical,
    fontSize: 14,
  },
});
```

### Step 2: Ajouter l'onglet dans `App.tsx`

Modifier les onglets :

```typescript
type Tab = 'analyze' | 'scan' | 'history' | 'call-protection' | 'settings';

const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: 'analyze',        label: 'Analyser',   icon: '🔍' },
  { id: 'scan',           label: 'Scanner',    icon: '📷' },
  { id: 'history',        label: 'Historique', icon: '🕘' },
  { id: 'call-protection', label: 'Protection', icon: '🛡️' },
  { id: 'settings',       label: 'Réglages',   icon: '⚙️' },
];
```

Ajouter l'import et le rendu :

```typescript
import { CallProtectionScreen } from './src/screens/CallProtectionScreen';

// Dans le render :
{activeTab === 'call-protection' && <CallProtectionScreen />}
```

### Step 3: Commit

```bash
git add mobile/src/screens/CallProtectionScreen.tsx mobile/App.tsx
git commit -m "feat(android): add Call Protection screen"
```

---

## Task 4: Sync blacklist — `blacklist-sync.ts`

**Files:**
- Create: `mobile/src/blacklist-sync.ts`
- Test: `mobile/src/__tests__/blacklist-sync.test.ts`

**Interfaces:**
- Consumes: `GET /api/mobile/v1/blacklist/phones` (via `src/api.ts`)
- Produces: `syncCallBlacklist()` fonction + `setBlacklist()` vers module natif

### Step 1: Écrire la sync

```typescript
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CallScreening } from 'expo-modules-core';
import { getApiUrl } from './storage';

const ETAG_KEY = 'call-blacklist-etag';
const LAST_SYNC_KEY = 'call-blacklist-last-sync';

export async function syncCallBlacklist(): Promise<{ synced: boolean; count: number }> {
  try {
    const apiUrl = await getApiUrl();
    const etag = await AsyncStorage.getItem(ETAG_KEY);

    const headers: Record<string, string> = {};
    if (etag) {
      headers['If-None-Match'] = etag;
    }

    const response = await fetch(`${apiUrl}/api/mobile/v1/blacklist/phones`, {
      method: 'GET',
      headers,
    });

    if (response.status === 304) {
      // Pas de changement
      return { synced: true, count: 0 };
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const numbers = (await response.json()) as string[];
    const newEtag = response.headers.get('etag');

    // Mettre à jour le module natif
    await CallScreening.setBlacklist(numbers);

    // Sauvegarder ETag et timestamp
    if (newEtag) {
      await AsyncStorage.setItem(ETAG_KEY, newEtag);
    }
    await AsyncStorage.setItem(LAST_SYNC_KEY, Date.now().toString());

    return { synced: true, count: numbers.length };
  } catch (error) {
    // Échec silencieux — le service continue avec la dernière liste
    console.error('Call blacklist sync failed:', error);
    return { synced: false, count: 0 };
  }
}

export async function getLastSyncTime(): Promise<number | null> {
  const value = await AsyncStorage.getItem(LAST_SYNC_KEY);
  return value ? parseInt(value, 10) : null;
}
```

### Step 2: Intégrer au lancement de l'app

Dans `App.tsx`, ajouter :

```typescript
import { syncCallBlacklist } from './src/blacklist-sync';

// Après le mount :
useEffect(() => {
  syncCallBlacklist();
}, []);
```

### Step 3: Test unitaire

```typescript
import { syncCallBlacklist } from '../blacklist-sync';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CallScreening } from 'expo-modules-core';

jest.mock('@react-native-async-storage/async-storage');
jest.mock('expo-modules-core', () => ({
  CallScreening: { setBlacklist: jest.fn() },
}));

global.fetch = jest.fn();

describe('syncCallBlacklist', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('syncs new blacklist', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ['+33162000000', '+33163000000'],
      headers: { get: () => '"v1"' },
    });

    const result = await syncCallBlacklist();

    expect(CallScreening.setBlacklist).toHaveBeenCalledWith([
      '+33162000000',
      '+33163000000',
    ]);
    expect(result.synced).toBe(true);
    expect(result.count).toBe(2);
  });

  it('skips on 304', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('"v1"');
    (fetch as jest.Mock).mockResolvedValue({ status: 304 });

    const result = await syncCallBlacklist();

    expect(CallScreening.setBlacklist).not.toHaveBeenCalled();
    expect(result.synced).toBe(true);
    expect(result.count).toBe(0);
  });

  it('fails silently on network error', async () => {
    (fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

    const result = await syncCallBlacklist();

    expect(result.synced).toBe(false);
    expect(result.count).toBe(0);
  });
});
```

### Step 4: Commit

```bash
git add mobile/src/blacklist-sync.ts mobile/src/__tests__/blacklist-sync.test.ts mobile/App.tsx
git commit -m "feat(android): add blacklist sync for call screening"
```

---

## Task 5: Background sync + tests manuels

**Files:**
- Modify: `mobile/package.json` (ajouter `expo-background-task` si pas déjà fait)
- Create: `mobile/src/tasks/call-blacklist-sync.ts`

**Interfaces:**
- Consumes: `syncCallBlacklist()` (Task 4)

### Step 1: Tâche background

```typescript
import { registerBackgroundTask, BackgroundTask } from 'expo-background-task';
import { syncCallBlacklist } from '../blacklist-sync';

// Enregistrement au démarrage de l'app (dans App.tsx ou index.ts)
registerBackgroundTask({
  name: 'call-blacklist-sync',
  task: async () => {
    await syncCallBlacklist();
    return BackgroundTask.Result.Success;
  },
  minimumInterval: 86400, // 24h
});
```

### Step 2: Test manuel sur device

1. `npx expo prebuild --platform android`
2. `npm run android` (ou `eas build --profile development --platform android`)
3. Dans l'app → onglet "Protection" → activer le blocage
4. Vérifier dans les paramètres Android que l'app a le rôle "Gestion des appels"
5. Appeler depuis un numéro de test en préfixe ARCEP (ou simuler)
6. Vérifier le journal "Appels bloqués"

### Step 3: Commit

```bash
git add mobile/src/tasks/ mobile/package.json
git commit -m "feat(android): add background sync for call blacklist"
```

---

## Task 6: Documentation et README

**Files:**
- Modify: `mobile/README.md`

### Step 1: Mettre à jour le README

Ajouter une section "Protection appels (Android)" dans les fonctionnalités et expliquer le test manuel.

### Step 2: Commit

```bash
git add mobile/README.md
git commit -m "docs: update README with call protection feature"
```

---

## Global Verification

Après tous les tasks :

```bash
cd mobile
npm run lint
npm test
npx expo prebuild --platform android
```

Vérifier que le build Android passe sans erreur.

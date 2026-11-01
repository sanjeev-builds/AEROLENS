# Local setup and baseline recovery

For the current asset task, use [BLENDER_VALIDATION.md](BLENDER_VALIDATION.md). Blender 4.5.15 LTS is now installed at `C:\Program Files\Blender Foundation\Blender 4.5\blender.exe`; imports and emission checks pass, but [normal discrepancies](BLENDER_EMISSION_FIX.md) must be resolved before the background audit can save a candidate and render three views. That task stops at editable-master acceptance; the Unity setup below is a later reference, not authorization to create the application during asset validation.

## Current installed checkout: no reinstall needed

The user completed setup and `npm ci`. The pinned checkout and engine suite have now been verified. Use the installed dependencies; the recovery/install sequence later in this document applies only if they are absent on another machine.

From the AeroLens root:

```powershell
node asset-pipeline/cli/export.mjs
node --test --test-isolation=none asset-pipeline/tests/pipeline.test.mjs
```

See [pipeline usage](../asset-pipeline/README.md) for output paths. To test browser hosting in independently launched regular PowerShell:

```powershell
Set-Location 'C:\Users\Sanjeev\Desktop\AEROLENS\upstream\mechanica'
npm.cmd run dev:local -- --host 127.0.0.1 --port 5173 --strictPort
```

This task environment fails at Vite's Windows `exec('net use')` with `spawn EPERM`. No install-script approval has been shown necessary for that failure. Sharp and the native resolver load successfully. Do not approve all pending scripts or run another install simply to address this environment error; capture the next exact failure in the regular terminal first.

## Historical recovery instructions / fresh machine setup

Open a regular PowerShell terminal from Windows Terminal or the Start menu, outside this managed task's command environment. Run these steps from `C:\Users\Sanjeev\Desktop\AEROLENS`. Commands below are recovery instructions, not claims of successful execution here.

## Restore the pinned baseline

The continuation recheck traced these restrictions to this process's inherited `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY` values (`127.0.0.1:9`) and `NPM_CONFIG_OFFLINE=true`. They were absent from persisted User/Machine environment and the inspected Git/npm configuration files. The injecting parent is unverified. A child `powershell -NoProfile` launched from this task still inherits the restrictions, so use a new terminal launched independently from Windows Terminal or Start. Do not clear or override controls in this managed session, or overwrite global Git/npm settings.

Run each command below separately and stop if it fails. In the independent terminal, `npm.cmd config get offline` should report `false` before installation. If it still reports `true`, or cloning still fails at the loopback proxy, stop and inspect the independently launched terminal's inherited configuration with its administrator; do not change global settings or share full configuration files/tokens.

Smallest sequence to obtain the pinned checkout and dependencies:

```powershell
Set-Location 'C:\Users\Sanjeev\Desktop\AEROLENS'
npm.cmd config get offline
powershell -NoProfile -File .\tools\Setup-Upstream.ps1
Set-Location .\upstream\mechanica
npm.cmd ci
```

The setup script reads `upstream/mechanica.lock.json`, obtains a separate checkout, detaches it at the exact commit, and verifies the lockfile and license. It stops on dirty existing work, an unexpected origin or a non-repository directory. It installs no dependencies. Do not copy `.local/mechanica-review` into the checkout; that ignored snapshot is only inspection evidence.

Before executing a newly obtained checkout, check for any local `AGENTS.md`, read `README.md`, `package.json` and the install scripts. At the pin reviewed here, normal `npm ci` is supported; Linux-specific `install:ci` is unnecessary on Windows.

```powershell
node --version
npm.cmd --version
node .\node_modules\eslint\bin\eslint.js . --ignore-pattern dist --ignore-pattern .next
npm.cmd run test:engines
npm.cmd run test:local
npm.cmd run build:next
npm.cmd run dev:local -- --host 127.0.0.1 --port 5173 --strictPort
```

Stop and investigate each failed step before treating later results as validation. `test:local` includes `build:local` and then the rendered HTML/component checks. Record the exact Node/npm versions with results; the installed Node `24.19.0` satisfies `>=22.13.0`, while upstream CI uses major 22. Avoid `npm install`, which could change the dependency resolution. Do not run auto-fix commands during baseline measurement.

After the server actually reports ready, open `http://127.0.0.1:5173`. Check turbofan assembled, cutaway and fully separated modes, rotor playback, selection and reassembly; record screenshots and browser errors. Stop the server with Ctrl+C. This is a browser baseline, not a Quest test. Keep any native Windows Vite/Cloudflare errors distinct from engine defects.

From the AeroLens root, `python .\tools\Verify-ReviewSnapshot.py` verifies the existing local review cache, and `powershell -NoProfile -File .\tools\Setup-Upstream.ps1 -VerifyOnly` checks the real checkout once available.

## Install the missing applications manually

1. Install **Blender 4.5.15 LTS, Windows x64**, available from [Blender's LTS downloads](https://www.blender.org/download/LTS/) at inspection time. This is a conservative starting version, not a tested AeroLens dependency. Record the executable path. Run `& 'C:\Program Files\Blender Foundation\Blender 4.5\blender.exe' --version` if installed at that default location; otherwise use the actual path.
2. Download [Unity Hub](https://unity.com/download), sign in locally and activate an appropriate license. In **Installs → Install Editor**, select **Unity 6.3 LTS** as the candidate starting line. Confirm the desired Meta XR packages support the chosen editor patch before creating the XR project. Record that patch; package/editor compatibility is not yet tested.
3. In the editor install options (or **Installs → editor menu → Add modules**), select **Android Build Support**, **Android SDK & NDK Tools**, and **OpenJDK**. Unity documents these dependencies in its [Android setup instructions](https://docs.unity3d.com/6000.3/Documentation/Manual/android-sdksetup.html). Use Unity's bundled versions, rather than pointing the editor at the existing general-purpose Java 21/25 installations.
4. Check **Edit → Preferences → External Tools → Android** uses the editor-installed SDK, NDK, JDK and Gradle. Confirm `<editor directory>\Editor\Data\PlaybackEngines\AndroidPlayer\SDK\platform-tools\adb.exe version`. No separate Android Studio installation is needed just to obtain Unity's supported toolchain.
5. Once installed, create the actual Unity project at `apps/AeroLens/` and commit its editor/package locks and settings. Select OpenXR and compatible Meta packages against their official compatibility guidance at that time. Do not assume a package stack is validated because installation succeeds.

Blender/Unity installation can happen while the shell baseline is being recovered. Headset USB authorization, developer-mode setup and performance capture are later validation steps; this foundation does not require changing headset settings yet.

# AeroLens operating model v1 - equations and limits

This is a **hypothetical educational test bench**, not a commercial engine model or NASA EngineSim port. It combines assumed transient control lags with quasi-steady, constant-property Brayton relations. Geometry is generic procedural Three.js; the validated GLB/Blender candidate is preserved separately. No calibrated dimensions, compressor maps, shaft inertia, surge margin, emissions, thrust, altitude response or certified fuel consumption are available, so those outputs/controls are omitted.

## One source of operating truth

`src/simulation.mjs` owns phase, commanded throttle, actual spool states/angles, station conditions, estimated airflow/fuel and liner temperature. `operatingProjection` derives rotor velocities, gas colours, flow ratios and synthesized-audio parameters from it. `bench.mjs` owns mode, explicit pause/suspension, experiment and bounded history. Visualization settings (flow, thermal, sound, volume and visual playback) are separate from the operating model; measured application frame performance remains in Diagnostics.

Every simulation step is **1/120 s**. An elapsed-time accumulator retains fractional steps; model tests compare 30, 72 and 120 Hz delivery. The app passes elapsed wall time to the model while the bench is active; visibility loss or a frame gap >5 s suspends it, requiring explicit resumption rather than silently catching up. Exploded inspection freezes time, gas, RPM, trends and effects, mutes sound and latches pause until reassembly and Resume bench. Start/experiment while dismantled is rejected. Inspection mode freezes the operating model; its optional Play is explicitly illustrative visual playback, not an RPM command.

## Primary references

- [NASA Glenn compressor thermodynamics](https://www.grc.nasa.gov/www/k-12/airplane/compth.html): pressure/temperature relation with efficiency and compressor specific work.
- [NASA Glenn burner thermodynamics](https://www.grc.nasa.gov/www/k-12/airplane/burnth.html): fuel/air energy balance, distinct from compressor/turbine isentropic relations.
- [NASA Glenn turbine thermodynamics](https://www.grc.nasa.gov/www/k-12/airplane/powtrbth.html): work extraction, efficiency and total-pressure/temperature decrease.
- [EngineSim manual](https://www.grc.nasa.gov/www/k-12/airplane/ngnsim7.html) and [current Engine Parameter Interactive documentation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/enginesimu/): linked component analysis, design versus off-design distinctions and station outputs. AeroLens does not implement EngineSim's maps, design solver or validated examples.

## Units and scenario constants

Internal units: **K, Pa absolute total, kg/s, seconds, rev/min and radians**. Displayed Celsius uses `K - 273.15`; pressures divide Pa by 1000 for kPa. RPM is rounded to 50 rev/min, temperatures to whole °C and every reading is marked approximate. These display increments do not imply accuracy.

Fixed notional ambient: `288.15 K`, `101325 Pa`; `cp=1005 J/(kg K)`, `gamma=1.4`, `R=287 J/(kg K)`. Assumed efficiencies: compressor `.82`, turbine `.88`, burner `.98`, mechanical `.97`. Assumed fuel lower heating value: `43 MJ/kg`. Variable gas properties, bleed and cooling losses are not resolved. Combustor total-pressure loss is `2% * primary normalized speed²`.

| Assumed scenario parameter | Turbofan | Turbojet | Turboprop |
| --- | ---: | ---: | ---: |
| Primary speed scale, RPM | HP 12000 | Core 10000 | Gas generator 12000 |
| Secondary speed scale, RPM | LP 5000 | none | Power turbine 8000 |
| Primary idle normalized speed | .60 | .58 | .60 |
| Secondary idle normalized speed | .28 | none | .32 |
| Full primary compressor pressure ratio | 12 | 8 | 7 |
| Full fan pressure ratio | 1.55 | 1 | 1 |
| Core mass-flow scale, kg/s | 20 | 18 | 8 |
| Bypass mass-flow scale, kg/s | 80 | 0 | 0 |
| Mixed burner outlet target at full command, K | 1450 | 1350 | 1250 |
| Primary response lag, s | 2.0 | 2.2 | 2.1 |
| Secondary response lag, s | 3 | none | 3 |
| Power shaft / propeller reduction | n/a | n/a | 4:1 |

**All entries are demonstration assumptions, not manufacturer specifications or inferred properties of the model.** Differences between these configurations are not an efficiency or performance ranking.

## Dynamic states and controller assumptions

Off -> Starting -> Idle/Running -> Shutting down -> Off. A start first targets a notional 20% starter speed with a `.45 s` lag. After >=1 s and primary speed >15%, the model permits heat addition and targets idle. Starting completes near primary idle and, where applicable, secondary idle. Commanded throttle is clamped to [0,1]; it remains an input rather than actual RPM.

The assumed normalized primary setpoint is `Nidle + u*(1-Nidle)`. Starting holds its idle command regardless of a preselected higher throttle. The exact first-order step is `Nnew = Ntarget + (Nold-Ntarget)*exp(-dt/tau)`. Secondary target follows **actual primary speed**, interpolating through secondary idle to full speed, with its own lag. This illustrates coupled transient timing; it is not `J*domega/dt = torque` or validated spool matching. During shutdown, primary and secondary coast toward zero with assumed 3.2 s / 4 s lags. Off is reached below 0.2% speed, while the wall can continue cooling.

Fuel/air ratio follows its requested value with an assumed `.7 s` opening / `.25 s` closing lag. This represents control/valve response, not a certified starting sequence, flameout or relight model.

## Station thermodynamics

Let `a=(gamma-1)/gamma`. Station totals use the same constant `cp` throughout:

1. TF fan ratio: `PRfan = 1 + (PRfan,max-1)*Nlp²`; other engines use 1. The fan raises both core and bypass inlet totals.
2. Compressor ratio: `PRc = 1 + (PRc,max-1)*Nprimary²`. For each compression element, `Tout = Tin * [1 + (PR^a - 1)/etaC]` and `Pout=Pin*PR`; `wc=cp*(Tout-Tin)`.
3. Core/bypass estimates: `mdotCore=coreScale*Nprimary`, `mdotBypass=bypassScale*Nlp`. There is no geometry-calibrated capture area or compressor map. These are explicitly notional estimates.
4. Burner's requested mixed outlet target is `T0+520+(T4,max-T0-520)*u`. Solve the constant-property energy balance for requested fuel ratio: `f = cp*(T4target-T3)/(etaB*LHV-cp*T4target)`, nonnegative and capped at .05. Actual lagged `f` gives `(1+f)*cp*T4 = cp*T3 + f*etaB*LHV`; `mdotFuel=f*mdotCore`. T4 is **mixed outlet gas**, not the flame zone.
5. HP/core turbine requested work covers compressor work with mechanical efficiency and added fuel mass accounted for. TF LP requested work covers fan work on core+bypass flow. The TP power turbine has an assumed load extraction law, `cp*(T45-T0)*(.15+.35*Npower²)`, rather than a solved propeller torque map.
6. Each turbine limits extraction to the available pressure expansion down to ambient: `wmax=etaT*cp*Tin*[1-(P0/Pin)^a]`; `w=min(wrequested,wmax)`, `Tout=Tin-w/cp`, `Pout=Pin*[1-w/(etaT*cp*Tin)]^(1/a)`. `workLimited` is retained in state. Speed control is still kinematic; saturation is not fed back as a physical torque solution.

Locations: inlet/fan; **Tt3/Pt3 compressor exit**; **Tt4 mixed burner outlet**; `T45` after HP/gas-generator rows; **Tt5 final turbine exit before the exhaust duct**. Tt5 is not a calibrated exhaust probe or nozzle static temperature. No nozzle/thrust solver or fuel-economy comparison is presented.

The combustor explanation includes compressed-air entry, injector fuel addition, heat release and mixed outlet gas. The actual geometry shows a liner and injectors, but individual dilution jets, cooling films and local flame temperatures are unresolved; none are invented as measured values.

## Separate wall heating approximation

Estimated liner wall temperature obeys `dTw/dt = kg*(Tt4-Tw) - ka*(Tw-T0)` with `kg=.05*(mdotCore/coreScale) s^-1` and `ka=.012 s^-1`. The exact exponential update uses equilibrium `(kg*Tt4+ka*T0)/(kg+ka)` and time constant `1/(kg+ka)`. This is a lumped heat-transfer assumption without material/thickness calibration. With flow off, ambient cooldown has ~83 s time constant. It is a separate reading; the outer casing is never coloured as though it were hot gas.

## Actual drive hierarchy and animation

`drive-rig.mjs` binds existing nodes to logical shaft groups spanning the functional inspection modules; no meshes are transferred between assemblies and no position/normal buffers change. It validates expected rotor counts and gearbox names before accepting the model.

- TF: fan + last three turbine rows -> LP; nine compressor + first two turbine rows -> HP. The long inner shaft is LP, short outer sleeve HP. Fan spinner/hub and compressor drum follow their assigned shaft; stators/bearings stay fixed.
- TJ: front core rotor + nine compressor + all five turbine rows + shaft -> one core spool. The source's front row is built as a rotating row despite an earlier “guide vanes” label; runtime/tour wording now states **Inlet & first rotor**.
- TP: front compressor row + nine compressor + first two turbine rows -> gas generator; last three rows + long power shaft + gearbox sun -> power turbine. Source gearing has 20 sun / 60 fixed ring teeth, so stationary-ring carrier/output speed is `powerRPM/4`; the propeller uses that output. Planet relative angle is `-(sunAngle-carrierAngle)` for the equal 20-tooth sun/planets.

The source's continuous turbine drum cannot represent independent HP/LP hardware, so it remains a static unresolved support surface. Source bearing/shaft packaging, mechanical load and shaft interfaces are schematic, not a reviewed engineering assembly. Logical rotation linkage is tested; that is not mechanical validation.

The model integrates physical angle using `omega = RPM*2*pi/60`. Rendered phase increments use **physical angle delta * .005 * visualPlayback**, so at visual 1× rotation is slowed 200×. Changing playback changes only subsequent rotor phase and schematic advection; instrument RPM, model time, fuel/temperature and sound pitch do not change. The gear ratio remains exact under visual scaling. Reset experiment explicitly resets the virtual model Off, wall to ambient and history; this reset is not a simulated cooldown.

## Flow, heatmap and sound

Upstream airflow was inspected: it used 2400 independently timed streaks, could run while playback paused, and included an external hot jet/shock-diamond effect. That is unsuitable for this connected bench. The new bounded overlay reuses its MIT deterministic-seed idea, with <=240 fixed streaks and six gas-colour station rings. It has no independently animated engine-speed mapping.

Core/bypass advection integrates their normalized scenario mass-flow rates; one normalized-flow second advances `.08` path cycles before visual playback scaling. Fixed tracer count does **not** measure mass. Brightness is proportional to normalized path mass flow, and colour uses the model's station gas K on a shared 288..1450 K scale. Paths lie in declared annular passage envelopes traced from procedural profiles. TP exhaust follows the source's two Catmull-Rom duct centrelines, not a fictitious straight jet. Solids/blade wakes, turbulence, swirl and local velocity are not solved. This is **schematic flow, not CFD**. Shutdown reduces advection and intensity with actual coasting flow.

Heatmap rings and streak colours represent gas in internal passages. They do not make the casing glow and are distinct from the liner wall estimate. Cutaway clips effects with the same plane as engine materials.

Optional local Web Audio synthesis uses two oscillators and filtered noise: primary pitch `60 + primaryRPM/60*3 Hz`, secondary pitch `40 + secondaryRPM/60*4 Hz`; gain follows actual normalized primary speed and volume; noise follows actual fuel ratio. These are chosen auditory cues, not blade-passing predictions or recordings. Pitch/gain use smooth ramps. Audio initializes only on a user action, keeps one graph, stops/disconnects on engine changes, and suspends/mutes on app/session suspension. There are no third-party audio files.

## Experiment and verification boundary

The manual experiment waits for Idle, holds it for 3 model seconds, commands 75% for 12 s, returns to 0% for 12 s, then completes. Trend history retains at most 240 samples at ~4 Hz (last ~60 s). Primary RPM and Tt4 share model time but have labelled, separate plot scales. Model and renderer/audio/resource tests are separate from physical Quest validation. Browser automation may use a clearly labelled synthetic simulation-clock advance for deterministic journeys; performance measurements use real RAF intervals. Muted browser audio checks do not establish audible quality or headset operation.

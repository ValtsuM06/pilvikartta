# aurora.js notes

Built 2026-12-23. `node test.js` checks everything against `testdata.json` (truth computed offline in Python). `work/` holds the fit and build scripts: edit `work/aurora.src.js` + `work/rest.js`, then run `work/build.py`. The scripts expect the source repositories under `ref/`, which has been deleted (names and commits below). Ship only `aurora.js`.

## Formulas
1. **maglat / maglon**: least-squares polynomials (order 5: 21 terms, order 6: 28 terms) in x=(lat-68)/14, y=(lon-20)/45, fitted to AACGM-v2 at 110 km, epoch 2026.97. Valid lat 54..82, lon -25..65. **mlt** = 12 + (maglon - noon meridian)/15; the noon meridian is the subsolar longitude plus 4 harmonics x quadratic in declination, fitted to aacgmv2's `convert_mlt` for 2026-2027.
2. **oval**: Zhang & Paxton (2008) electron energy flux, erg/cm2/s: A exp(x/C)/(1+exp(x/D))^2, x = colatitude - B, with A..D Fourier series in MLT for 6 Kp bins; interpolated between bins by hemispheric power. Evaluated from a 0.25 h x 0.5 deg table.
3. **view**: 8 azimuths around magnetic north x 8 elevations (5..66 deg) x 3 emission heights (110/140/180 km, weights .5/.3/.2), plus zenith. Weight = extinction (0.25 mag/airmass, homogeneous spherical atmosphere) x horizon mask (0 at 3 deg, full at 9 deg) x (85 % constant + 15 % van Rhijn). V = 0.5 x brightest direction + 0.5 x sky mean, x (1 - up to 0.2 after 23 MLT). index = 10 q/(1+q), q=(V/2.9)^1.45: monotonic, saturating (V=2.9 gives 5; Kp 8-9 gives about 7.5-8.7, never 10). `dir` is Z from 60 deg elevation up, otherwise N or S of the magnetic east-west line.
   `opt.ov`: flux = 0.5 x Kp model + 0.5 x 0.17 erg/% x ov. With kp null, ov alone. `opt.boost` multiplies V.
4. **wind**: dPhi/dt = v^(4/3) BT^(2/3) sin^(8/3)(theta/2), BT = hypot(By,Bz). Hourly component means counted back from the latest arrival (at most now + 1 h), weights 0.65^h over 4 h as in OVATION Prime. Then k = -0.874 + 3.736 ln(1+P/8000) + 1.246 (v/400)^2 sqrt(n/5), compressed above 5.28 by 0.386; without density k = -1.295 + 5.505 ln(1+P/12000) + 1.708 v/400, compressed above 5.495 by 0.552. Own fit, not Newell 2008 (that formula could not be retrieved).
5. **mag**: FMI describes R as absolute differences of successive 10 s means of X, Y and Z over 10 minutes, newest 5 min weight 1, older 0.5, minus a station constant. Scale and offset are not published; fitted here: R = 45.4 S - 2.3 (S = weighted mean of |dX|+|dY|+|dZ|). With 1-minute data R is approximated as 9.69 S (xyz) or 13.43 S (xy only).
6. **sun / moon**: Astronomical Almanac short solar formula; moon = 13 longitude, 7 latitude, 4 distance terms with amplitudes fitted to PyEphem, topocentric. Geometric altitudes, no refraction.
7. **sky**: smoothstep from -6 to -12 deg (0.5 at -9), up to 1.5 deg narrower for index 4..8. Moon: up to -50 % x illum^2 x altitude ramp (full at 25 deg), full effect at index <= 2, 8 % of it from about index 5.

## Accuracy measured
- maglat max 0.017 deg; mlt max 0.034 h (400 random points, Jul 2026 - Jul 2027); sun max 0.007 deg; moon altitude max 0.064 deg, illumination max 0.0005.
- oval table vs direct formula: max 0.05 erg.
- 1 erg equatorward edge at MLT 23.5, Kp 0..7: 68.0 65.6 63.3 61.5 60.2 59.1 56.2 54.5. OVATION Prime at MLT 23 (dPhi typical of each Kp): 65.7 64.7 63.2 61.6 60.6 59.1 58.6 57.6; same model at MLT 23: 68.2 65.8 63.4 61.7 60.3 59.1 56.0 54.3.
- wind over OMNI2 1988-2020 vs GFZ Kp (82 000 three-hour windows): rms 0.65 with density, 0.77 without, 0.71 from 1 h of data only. Hold-out (fit on even years, test on odd): 0.65 and 0.78.
- mag: 10 s formula vs FMI's published R, 1560 values from one night: rms about 4, one outlier of 61. 1-minute approximation vs the 10 s formula, 4 nights x 10 stations: same level in 97.9 % (xyz) / 97.4 % (xy), but 90 % of the samples are level 0; it finds 89 % of level >= 1, and 8 % / 12 % of its level >= 1 results are false. Single values can be 40 % off.
- index vs FMI: 1005 station-nights (observed Kp, highest FMI level of the night), AUC 0.969 for "at least lower threshold" vs 0.892 for Kp alone. Share reaching the lower threshold: index 2-3 48 %, 3-4 87 %, 4-5 99 %; upper threshold: 4-5 35 %, 5-6 79 %, 6-7 96 %. These nights were chosen by activity, so the shares are not a forecast skill. They were not used in tuning.

## Sources
| What | Source | Licence |
|---|---|---|
| AACGM-v2 | aacgmv2 2.7.1 (PyPI) | offline only |
| Oval coefficients | Zhang & Paxton 2008, JASTP 70, 1231. Read from st-bender/pyeppaurora@ceef329 `Zhang2008.txt`; compared by eye with the tables reprinted in Sigernes et al. 2011, swsc/2011003 | repo GPL-2.0, article CC BY-NC 3.0. Only the published numbers are used, no code |
| OVATION Prime comparison, 0.65 weights, post-midnight dimming | lkilcommons/OvationPyme@dd774c3 | LGPL-3.0, offline; no tables shipped |
| Solar wind | NASA OMNI2 via illoonego/NASA-OMNI2-Analysis@5eba5d9 | repo MIT |
| Kp | GFZ, from the pyspaceweather package's SW-All.txt | data CC BY 4.0 |
| R definition | space.fmi.fi/image/realtime/SSA/r-index/information/ | none stated |
| Station thresholds, 10 s samples, FMI R references, Kp nights | juusimaa/revontulet@fea5b07 (thresholds read from fmi.fi 2026-10-22) | repo AGPL-3.0, no code used; FMI data CC BY 4.0 |
| ov scale, rtsw samples | glitchr-omnisense/omnilab-swpc@e8e36a4 | MIT |
| rtsw field names, format changes | NWS notice SCN 26-21 | none stated |

## Limits and open points
- Not opened (fetch permission not given): FMI `r_index_latest_fi.json` and NOAA `propagated-solar-wind-1-hour.json`. FMI thresholds and the propagated field names are therefore second-hand.
- NOAA's Kp/latitude table did not come through in either page tried. NOAA's text gives about 67 deg at low activity.
- 0.17 erg/% comes from one OVATION snapshot (2026-10-15, Kp 2.33). The 0.5 blend weight, emission weights, extinction, diffuse share, 20 % post-midnight dimming and moon strength are judgement.
- The index scale (2.9, 1.45) was tuned to guide-style targets, not to brightness measurements.
- The oval is an average: no substorm timing or arcs. At Kp 6+ it reaches 2.6-3.3 deg further south than OVATION Prime at MLT 23.
- OMNI By/Bz are taken as GSM; the file does not say so, but the By-Bz slope changes sign between April (+0.33) and October (-0.21) as GSM should.
- Masi has no FMI threshold in the source: it gets the nearest station's, with `est:true` and `name:null`.

# Pilvikartta

Pilviennuste ja revontulipaikat Pohjois-Suomeen, Pohjois-Ruotsiin ja Pohjois-Norjaan (leveyspiiristä 63,5 pohjoiseen). Sovellus toimii kokonaan selaimessa osoitteessa https://valtsum06.github.io/pilvikartta/.

## Tiedostot

| Tiedosto | Sisältö |
|---|---|
| `index.html` | valmis sovellus (rakennetaan kansiosta `src`) |
| `lib/`, `fontit/` | karttakirjasto MapLibre GL ja kirjasimet Alegreya ja Alegreya Sans |
| `sw.js` | pitää sovelluksen rungon käytettävissä ilman verkkoa |
| `paikat.bin` | salattu paikkalista, avain ei ole tässä repossa |

Lähdekoodi `src`-kansiossa: `app.1.js` (tietojen haku), `app.2.js` (mallien yhdistäminen ja kartta), `app.3.js` (käyttöliittymä), `engine.js` (laskenta taustasäikeessä), `aurora.js` (revontulimalli, kuu ja aurinko), `taivas.js` (piirros taivaasta), `kartta.js` (kartan tyyli ja WebGL-kerrokset), `lite.js` (varakartta ilman WebGL-tukea).

Rakennus: `cd src && npm install && python3 build.py`. Valmis sivu syntyy kansioon `src/out`. Mallipisteet lasketaan skriptillä `points.py`. Testi `testi.py` ajaa sovelluksen keinotekoisella datalla.

## Tiedot ja lisenssit

- Ilmatieteen laitos: MEPS-malli, ennuste, pilvihavainnot, magnetometrit (CC BY 4.0)
- Open-Meteo: ECMWF, DWD, UK Met Office, Météo-France, DMI, NOAA (CC BY 4.0, ilmainen rajapinta vain ei-kaupalliseen käyttöön)
- SMHI: pilvihavainnot. MET Norway: lentokenttien säähavainnot (CC BY 4.0)
- NOAA SWPC: Kp-ennuste, aurinkotuuli, OVATION
- EUMETSAT: satelliittikuvat. Fintraffic / digitraffic.fi: kelikamerat (CC BY 4.0)
- Ajoajat: OSRM:n julkinen palvelu (vain kevyeen, ei-kaupalliseen käyttöön)
- Kartta: OpenFreeMap © OpenMapTiles, data © OpenStreetMap (ODbL)
- Revontulisoikio: Zhang & Paxton 2008. Tarkemmat lähteet ja tarkkuusluvut: `src/AURORA.md`
- Kirjasimet: SIL Open Font License. MapLibre GL: BSD 3-Clause

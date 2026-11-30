// Regenerate: npm i world-atlas@2.0.2 d3-geo@3.1.1 topojson-client@3.1.0 topojson-simplify@3.0.3 && node gen-map.js ../map.js
const fs = require("fs");
const tc = require("topojson-client");
const ts = require("topojson-simplify");
const d3 = require("d3-geo");
let topo = require("world-atlas/countries-50m.json");
topo = ts.presimplify(topo);
topo = ts.simplify(topo, 0.002);

// [dataset name, display name, continent, aliases...]
const C = `
Algeria|Algeria|AF
Angola|Angola|AF
Benin|Benin|AF|dahomey
Botswana|Botswana|AF
Burkina Faso|Burkina Faso|AF|burkina
Burundi|Burundi|AF
Cabo Verde|Cabo Verde|AF|cape verde
Cameroon|Cameroon|AF
Central African Rep.|Central African Republic|AF|car|central africa
Chad|Chad|AF
Comoros|Comoros|AF
Congo|Republic of the Congo|AF|congo|republic of congo|congo republic|congo brazzaville|roc
Dem. Rep. Congo|DR Congo|AF|drc|dr congo|democratic republic of the congo|democratic republic of congo|congo kinshasa|zaire|d r congo
Côte d'Ivoire|Côte d'Ivoire|AF|ivory coast|cote divoire|cote d ivoire
Djibouti|Djibouti|AF
Egypt|Egypt|AF
Eq. Guinea|Equatorial Guinea|AF
Eritrea|Eritrea|AF
eSwatini|Eswatini|AF|swaziland
Ethiopia|Ethiopia|AF
Gabon|Gabon|AF
Gambia|Gambia|AF|the gambia
Ghana|Ghana|AF
Guinea|Guinea|AF|guinea conakry
Guinea-Bissau|Guinea-Bissau|AF|guinea bissau
Kenya|Kenya|AF
Lesotho|Lesotho|AF
Liberia|Liberia|AF
Libya|Libya|AF
Madagascar|Madagascar|AF
Malawi|Malawi|AF
Mali|Mali|AF
Mauritania|Mauritania|AF
Mauritius|Mauritius|AF
Morocco|Morocco|AF
Mozambique|Mozambique|AF
Namibia|Namibia|AF
Niger|Niger|AF
Nigeria|Nigeria|AF
Rwanda|Rwanda|AF
São Tomé and Principe|São Tomé and Príncipe|AF|sao tome|sao tome and principe|sao tome principe
Senegal|Senegal|AF
Seychelles|Seychelles|AF
Sierra Leone|Sierra Leone|AF
Somalia|Somalia|AF
South Africa|South Africa|AF|rsa
S. Sudan|South Sudan|AF
Sudan|Sudan|AF
Tanzania|Tanzania|AF
Togo|Togo|AF
Tunisia|Tunisia|AF
Uganda|Uganda|AF
Zambia|Zambia|AF
Zimbabwe|Zimbabwe|AF
Albania|Albania|EU
Andorra|Andorra|EU
Austria|Austria|EU
Belarus|Belarus|EU|byelorussia|belorussia
Belgium|Belgium|EU
Bosnia and Herz.|Bosnia and Herzegovina|EU|bosnia|bosnia herzegovina|bih
Bulgaria|Bulgaria|EU
Croatia|Croatia|EU
Cyprus|Cyprus|EU
Czechia|Czechia|EU|czech republic|czech
Denmark|Denmark|EU
Estonia|Estonia|EU
Finland|Finland|EU
France|France|EU
Germany|Germany|EU
Greece|Greece|EU
Hungary|Hungary|EU
Iceland|Iceland|EU
Ireland|Ireland|EU|republic of ireland|eire
Italy|Italy|EU
Kosovo|Kosovo|EU
Latvia|Latvia|EU
Liechtenstein|Liechtenstein|EU
Lithuania|Lithuania|EU
Luxembourg|Luxembourg|EU
Malta|Malta|EU
Moldova|Moldova|EU
Monaco|Monaco|EU
Montenegro|Montenegro|EU
Netherlands|Netherlands|EU|holland|the netherlands
Macedonia|North Macedonia|EU|macedonia
Norway|Norway|EU
Poland|Poland|EU
Portugal|Portugal|EU
Romania|Romania|EU
Russia|Russia|EU|russian federation
San Marino|San Marino|EU
Serbia|Serbia|EU
Slovakia|Slovakia|EU
Slovenia|Slovenia|EU
Spain|Spain|EU
Sweden|Sweden|EU
Switzerland|Switzerland|EU
Ukraine|Ukraine|EU
United Kingdom|United Kingdom|EU|uk|great britain|britain|gb|united kingdom of great britain and northern ireland
Vatican|Vatican City|EU|vatican|holy see
Afghanistan|Afghanistan|AS
Armenia|Armenia|AS
Azerbaijan|Azerbaijan|AS
Bahrain|Bahrain|AS
Bangladesh|Bangladesh|AS
Bhutan|Bhutan|AS
Brunei|Brunei|AS|brunei darussalam
Cambodia|Cambodia|AS|kampuchea
China|China|AS|prc|peoples republic of china
Georgia|Georgia|AS
India|India|AS
Indonesia|Indonesia|AS
Iran|Iran|AS|persia
Iraq|Iraq|AS
Israel|Israel|AS
Japan|Japan|AS
Jordan|Jordan|AS
Kazakhstan|Kazakhstan|AS
Kuwait|Kuwait|AS
Kyrgyzstan|Kyrgyzstan|AS|kyrgyz republic|kirghizia
Laos|Laos|AS|lao|lao pdr
Lebanon|Lebanon|AS
Malaysia|Malaysia|AS
Maldives|Maldives|AS
Mongolia|Mongolia|AS
Myanmar|Myanmar|AS|burma
Nepal|Nepal|AS
North Korea|North Korea|AS|dprk|korea dprk|n korea
Oman|Oman|AS
Pakistan|Pakistan|AS
Palestine|Palestine|AS|state of palestine|palestinian territories
Philippines|Philippines|AS
Qatar|Qatar|AS
Saudi Arabia|Saudi Arabia|AS|ksa|saudi
Singapore|Singapore|AS
South Korea|South Korea|AS|korea|republic of korea|s korea|rok
Sri Lanka|Sri Lanka|AS|ceylon
Syria|Syria|AS
Taiwan|Taiwan|AS|republic of china|roc taiwan
Tajikistan|Tajikistan|AS
Thailand|Thailand|AS|siam
Timor-Leste|Timor-Leste|AS|east timor|timor leste
Turkey|Turkey|AS|turkiye
Turkmenistan|Turkmenistan|AS
United Arab Emirates|United Arab Emirates|AS|uae|emirates
Uzbekistan|Uzbekistan|AS
Vietnam|Vietnam|AS|viet nam
Yemen|Yemen|AS
Antigua and Barb.|Antigua and Barbuda|NA|antigua|antigua barbuda
Bahamas|Bahamas|NA|the bahamas
Barbados|Barbados|NA
Belize|Belize|NA
Canada|Canada|NA
Costa Rica|Costa Rica|NA
Cuba|Cuba|NA
Dominica|Dominica|NA
Dominican Rep.|Dominican Republic|NA
El Salvador|El Salvador|NA|salvador
Grenada|Grenada|NA
Guatemala|Guatemala|NA
Haiti|Haiti|NA
Honduras|Honduras|NA
Jamaica|Jamaica|NA
Mexico|Mexico|NA
Nicaragua|Nicaragua|NA
Panama|Panama|NA
St. Kitts and Nevis|Saint Kitts and Nevis|NA|st kitts|st kitts and nevis|saint kitts|st christopher and nevis
Saint Lucia|Saint Lucia|NA|st lucia
St. Vin. and Gren.|Saint Vincent and the Grenadines|NA|st vincent|saint vincent|st vincent and the grenadines|st vincent and grenadines|saint vincent and grenadines
Trinidad and Tobago|Trinidad and Tobago|NA|trinidad|trinidad tobago
United States of America|United States|NA|usa|us|america|united states of america|the us|the usa
Argentina|Argentina|SA
Bolivia|Bolivia|SA
Brazil|Brazil|SA|brasil
Chile|Chile|SA
Colombia|Colombia|SA
Ecuador|Ecuador|SA
Guyana|Guyana|SA
Paraguay|Paraguay|SA
Peru|Peru|SA
Suriname|Suriname|SA|surinam
Uruguay|Uruguay|SA
Venezuela|Venezuela|SA
Australia|Australia|OC
Fiji|Fiji|OC
Kiribati|Kiribati|OC
Marshall Is.|Marshall Islands|OC|marshall islands
Micronesia|Micronesia|OC|federated states of micronesia|fsm
Nauru|Nauru|OC
New Zealand|New Zealand|OC|aotearoa|nz
Palau|Palau|OC
Papua New Guinea|Papua New Guinea|OC|png|papua
Samoa|Samoa|OC|western samoa
Solomon Is.|Solomon Islands|OC|solomons
Tonga|Tonga|OC
Tuvalu|Tuvalu|OC|ellice islands
Vanuatu|Vanuatu|OC
`.trim().split("\n").map(l => l.split("|"));

// visually merged into a guessable country
const MERGE = { "Somaliland": "Somalia", "N. Cyprus": "Cyprus" };
const DROP = new Set(["Antarctica", "Fr. S. Antarctic Lands", "Heard I. and McDonald Is."]);

const feats = tc.feature(topo, topo.objects.countries).features.filter(f => !DROP.has(f.properties.name));
const proj = d3.geoNaturalEarth1().rotate([-11, 0]);
const W = 1000, H = 520;
proj.fitExtent([[4, 4], [W - 4, H - 4]], { type: "FeatureCollection", features: feats });
const path = d3.geoPath(proj).digits(1);

const byName = new Map(feats.map(f => [f.properties.name, f]));
const out = [];
const used = new Set();
for (const [ds, name, cont, ...alias] of C) {
  let f = byName.get(ds);
  let d = "", c, area = 0;
  if (f) {
    used.add(ds);
    const parts = [f, ...Object.entries(MERGE).filter(([, v]) => v === ds).map(([k]) => { used.add(k); return byName.get(k); })];
    d = parts.map(p => path(p)).join("");
    area = parts.reduce((s, p) => s + path.area(p), 0);
    // centroid of the largest polygon, so islands/exclaves don't drag the marker into the sea
    const g = f.geometry;
    let best = g;
    if (g.type === "MultiPolygon") {
      let ba = -1;
      for (const poly of g.coordinates) { const pg = { type: "Polygon", coordinates: poly }; const a = path.area(pg); if (a > ba) { ba = a; best = pg; } }
    }
    c = path.centroid(best);
  } else if (ds === "Tuvalu") {
    c = proj([179.2, -8.5]);
  } else throw new Error("missing " + ds);
  out.push({ n: name, k: cont, a: alias, d, c: c.map(v => +v.toFixed(1)), s: area < 6 ? 1 : 0 });
}
// everything else (territories, W. Sahara, Greenland…) is plain, unguessable land
const rest = feats.filter(f => !used.has(f.properties.name)).map(f => path(f)).join("");
console.error("rest:", feats.filter(f => !used.has(f.properties.name)).map(f => f.properties.name).join(", "));
console.error("count", out.length, "small", out.filter(o => o.s).map(o => o.n).join(", "));
const grat = path(require("d3-geo").geoGraticule10());
const outline = path({ type: "Sphere" });
const js = "/* generated by tools/gen-map.js from world-atlas 50m (Natural Earth, public domain) */\nwindow.ATLAS=" + JSON.stringify({ w: W, h: H, sphere: outline, grat, rest, countries: out }) + ";\n";
fs.writeFileSync(process.argv[2], js);
console.error("bytes", js.length);

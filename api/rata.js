// Vercel Serverless Function: GET /api/rata?c=199692
// Zwraca minimalną ratę z Credit Space dla podanej ceny przy 15% wkładu i 35 latach
// (te same założenia co "rata od" na stronie starterhome.pl/dostepne-modele).
// Cel kredytu: budowa domu (Credit Space co=build) – klienci budują dom na własnej działce.

const LOGIN = process.env.CREDITSPACE_LOGIN || 'starterhome';
const PASSWORD = process.env.CREDITSPACE_PASSWORD || '9EZ3zEsQ';
const OKRES_LAT = 35; // maksymalny okres w Credit Space
const LTV = 85;       // kredyt 85% ceny = wkład własny 15%
const CEL = 'build';  // cel kredytu w Credit Space: budowa domu (wcześniej 'house' = zakup domu)

// "1.325,63&nbsp;zł" -> 1325.63
function liczba(txt) {
  const s = String(txt || '').replace(/&nbsp;/g, ' ').replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// Minimalna rata dla jednej ceny (albo null)
async function pobierz(cena) {
  const body = new URLSearchParams({
    u: LOGIN,
    p: PASSWORD,
    co: CEL,
    c: String(cena),
    t: String(OKRES_LAT),
    l: String(LTV),
    id: 'konfigurator',
  });
  const r = await fetch('https://www.creditspace.pl/plugin/ajax.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
    body,
  });
  const html = await r.text();
  // odpowiedź to fragment JS: $("div#hipoplugin_x #minRate").html("1.325,63&nbsp;zł")
  const pole = (nazwa) => {
    const m = html.match(new RegExp('#' + nazwa + '"\\)\\.html\\("([^"]*)"\\)'));
    return m ? m[1] : null;
  };
  return {
    rata: liczba(pole('minRate')),
    rataMax: liczba(pole('maxRate')),
    oferty: Number(pole('amountOffers')) || null,
  };
}

const poprawna = (c) => Number.isFinite(c) && c >= 10000 && c <= 5000000;

// GET /api/rata?c=199692            -> { cena, rata, rataMax, oferty, ... }
// GET /api/rata?c=177876,199692,... -> { raty: { "177876": 785.4, "199692": 882.47 } }
export default async function handler(req, res) {
  const ceny = String(req.query.c || '')
    .split(',')
    .map((x) => Math.round(Number(x)))
    .filter(poprawna);
  const lista = [...new Set(ceny)].slice(0, 20);

  if (!lista.length) {
    res.status(400).json({ error: 'Nieprawidłowa cena' });
    return;
  }

  try {
    // kilka cen naraz (lista modeli)
    if (String(req.query.c).includes(',')) {
      const wyniki = await Promise.all(lista.map((c) => pobierz(c).catch(() => null)));
      const raty = {};
      lista.forEach((c, i) => { if (wyniki[i] && wyniki[i].rata) raty[c] = wyniki[i].rata; });
      if (!Object.keys(raty).length) {
        res.status(502).json({ error: 'Brak danych z Credit Space' });
        return;
      }
      res.setHeader('Cache-Control', 'public, s-maxage=43200, stale-while-revalidate=86400');
      res.status(200).json({ raty, okresLat: OKRES_LAT, wkladProcent: 100 - LTV });
      return;
    }

    // jedna cena (pasek w konfiguratorze)
    const cena = lista[0];
    const w = await pobierz(cena);
    if (!w.rata) {
      res.status(502).json({ error: 'Brak danych z Credit Space' });
      return;
    }
    // cache na Vercelu: 12 h, potem odświeżenie w tle
    res.setHeader('Cache-Control', 'public, s-maxage=43200, stale-while-revalidate=86400');
    res.status(200).json({
      cena,
      rata: w.rata,            // minimalna rata (zł)
      rataMax: w.rataMax,
      oferty: w.oferty,
      okresLat: OKRES_LAT,
      wkladProcent: 100 - LTV,
    });
  } catch (e) {
    res.status(502).json({ error: 'Credit Space nie odpowiada' });
  }
}

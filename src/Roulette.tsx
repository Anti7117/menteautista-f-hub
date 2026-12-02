import { useState } from "react";
import "./roulette.css";

// a számok sorrendje a keréken (európai rulett)
const kerekSzamok = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14,
  31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

// a piros számok a rulettben
const pirosSzamok = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];

// egy szelet hány fok (360 / 37)
const szelet = 360 / kerekSzamok.length;

// meddig pörögjön a kerék (ezredmásodperc) - a CSS-ben is 4s van!
const porgesIdo = 4000;

// ezekből a zsetonokból lehet választani
const zsetonok = [1, 5, 10, 25, 100];

// megmondja hogy egy szám milyen színű
function szinMeghatarozas(szam: number) {
  if (szam === 0) {
    return "zold";
  }
  if (pirosSzamok.includes(szam)) {
    return "piros";
  }
  return "fekete";
}

// kisorsol egy véletlen számot 0 és 36 között
function sorsolas() {
  return Math.floor(Math.random() * 37);
}

// megmondja hogy egy fogadás nyert-e az adott számra
// a fogadások nevei: "s17" = egy szám, "t1" = 1. tucat, "o1" = 1. oszlop, "piros", "paros" stb.
function nyertE(kulcs: string, szam: number) {
  if (kulcs.startsWith("s")) {
    return szam === Number(kulcs.slice(1));
  }
  if (szam === 0) {
    return false; // a 0-ra csak a "s0" nyer
  }
  if (kulcs.startsWith("t")) {
    const tucat = Number(kulcs.slice(1)); // 1, 2 vagy 3
    return szam > (tucat - 1) * 12 && szam <= tucat * 12;
  }
  if (kulcs.startsWith("o")) {
    const oszlop = Number(kulcs.slice(1)); // 1, 2 vagy 3
    return szam % 3 === oszlop % 3;
  }
  if (kulcs === "piros") return szinMeghatarozas(szam) === "piros";
  if (kulcs === "fekete") return szinMeghatarozas(szam) === "fekete";
  if (kulcs === "paros") return szam % 2 === 0;
  if (kulcs === "paratlan") return szam % 2 === 1;
  if (kulcs === "kicsi") return szam <= 18;
  if (kulcs === "nagy") return szam >= 19;
  return false;
}

// hányszorosát kapod vissza a tétnek ha nyer (a tétet is beleértve)
function szorzo(kulcs: string) {
  if (kulcs.startsWith("s")) return 36; // 35x + a tét
  if (kulcs.startsWith("t") || kulcs.startsWith("o")) return 3; // 2x + a tét
  return 2; // piros, fekete, páros... 1x + a tét
}

// ezt írjuk ki ha a mező fölé viszed az egeret
function kifizetesSzoveg(kulcs: string) {
  return "fizet " + (szorzo(kulcs) - 1) + ":1";
}

// összeadja az összes tétet
function osszeg(tetek: Record<string, number>) {
  let ossz = 0;
  for (const kulcs in tetek) {
    ossz += tetek[kulcs];
  }
  return ossz;
}

// a kerék hátterét egy conic-gradient-ből rakjuk össze, minden szám egy szelet
let kerekHatter = "conic-gradient(from -" + szelet / 2 + "deg";
for (let i = 0; i < kerekSzamok.length; i++) {
  let szin = "#222";
  if (szinMeghatarozas(kerekSzamok[i]) === "piros") {
    szin = "#c0392b";
  }
  if (szinMeghatarozas(kerekSzamok[i]) === "zold") {
    szin = "green";
  }
  kerekHatter += ", " + szin + " " + i * szelet + "deg " + (i + 1) * szelet + "deg";
}
kerekHatter += ")";

function Roulette() {
  const [egyenleg, setEgyenleg] = useState(1000);
  const [valasztottZseton, setValasztottZseton] = useState(10);
  // az asztalon lévő tétek, pl. { piros: 20, s17: 5 }
  const [tetek, setTetek] = useState<Record<string, number>>({});
  const [elozoTetek, setElozoTetek] = useState<Record<string, number>>({});
  const [kisorsolt, setKisorsolt] = useState<number | null>(null);
  const [porog, setPorog] = useState(false);
  const [forgatas, setForgatas] = useState(0);
  const [uzenet, setUzenet] = useState("Válassz zsetont, kattints az asztalra, aztán pörgess!");
  const [uzenetTipus, setUzenetTipus] = useState("info"); // "info", "nyert" vagy "vesztett"
  const [elozmenyek, setElozmenyek] = useState<number[]>([]);
  // a korábbi tét-állapotok, ebből tudunk visszavonni
  const [tortenet, setTortenet] = useState<Record<string, number>[]>([]);

  const asztalonLevo = osszeg(tetek);

  // sima üzenet kiírása (nem nyert / vesztett)
  function info(szoveg: string) {
    setUzenet(szoveg);
    setUzenetTipus("info");
  }

  // új tétek beállítása: a régit elmentjük a visszavonáshoz, és az egyenleget is rendbe rakjuk
  function tetekModositasa(uj: Record<string, number>) {
    setTortenet([...tortenet, tetek]);
    setEgyenleg(egyenleg + asztalonLevo - osszeg(uj));
    setTetek(uj);
  }

  // az utolsó lépés visszavonása
  function visszavonas() {
    if (tortenet.length === 0) return;
    const elozo = tortenet[tortenet.length - 1];
    setTortenet(tortenet.slice(0, -1));
    setEgyenleg(egyenleg + asztalonLevo - osszeg(elozo));
    setTetek(elozo);
  }

  // bal klikk egy mezőre: rárakjuk a kiválasztott zsetont
  function tetRakas(kulcs: string) {
    if (porog) return;
    if (valasztottZseton > egyenleg) {
      info("Nincs ennyi zsetonod! Válassz kisebb zsetont.");
      return;
    }
    const regi = tetek[kulcs] || 0;
    tetekModositasa({ ...tetek, [kulcs]: regi + valasztottZseton });
  }

  // jobb klikk egy mezőre: levesszük róla a tétet
  function tetLevetel(kulcs: string, e: React.MouseEvent) {
    e.preventDefault(); // ne jöjjön fel a böngésző menüje
    if (porog || !tetek[kulcs]) return;
    const uj = { ...tetek };
    delete uj[kulcs];
    tetekModositasa(uj);
  }

  function tetekTorlese() {
    tetekModositasa({});
  }

  // az előző kör tétjeit rakja vissza
  function ujraUgyanaz() {
    const kell = osszeg(elozoTetek);
    if (kell > egyenleg + asztalonLevo) {
      info("Nincs elég zsetonod az előző tétekhez!");
      return;
    }
    tetekModositasa(elozoTetek);
  }

  function porgetes() {
    if (asztalonLevo === 0) {
      info("Előbb rakj tétet az asztalra!");
      return;
    }

    setPorog(true);
    setKisorsolt(null);
    info("Pörög... 🤞");

    const vegsoSzam = sorsolas();

    // kiszámoljuk mennyit kell forgatni hogy ez a szám a mutató alá kerüljön
    const hanyadik = kerekSzamok.indexOf(vegsoSzam);
    const celSzog = 360 - hanyadik * szelet;
    const egeszKorok = forgatas - (forgatas % 360); // lekerekítjük egész körre
    setForgatas(egeszKorok + 5 * 360 + celSzog); // + 5 teljes kör hogy látványos legyen

    // megvárjuk amíg a kerék megáll, utána kiértékelünk
    setTimeout(() => {
      setKisorsolt(vegsoSzam);
      kiertekeles(vegsoSzam);
      setPorog(false);
    }, porgesIdo);
  }

  function kiertekeles(szam: number) {
    // végigmegyünk az összes téten és összeadjuk a nyereményt
    let nyeremeny = 0;
    for (const kulcs in tetek) {
      if (nyertE(kulcs, szam)) {
        nyeremeny += tetek[kulcs] * szorzo(kulcs);
      }
    }

    // itt azért kell az (e => ...), mert az egyenleg közben már változhatott
    setEgyenleg((e) => e + nyeremeny);

    const szoveg = "A szám: " + szam + " (" + szinMeghatarozas(szam) + "). ";
    const tiszta = nyeremeny - asztalonLevo;
    if (tiszta > 0) {
      setUzenet(szoveg + "Nyertél " + tiszta + " zsetont! 🎉");
      setUzenetTipus("nyert");
    } else if (nyeremeny > 0) {
      setUzenet(szoveg + "Visszakaptál " + nyeremeny + " zsetont, de összesen " + -tiszta + " ment el.");
      setUzenetTipus("vesztett");
    } else {
      setUzenet(szoveg + "Sajnos most nem nyertél.");
      setUzenetTipus("vesztett");
    }

    // a tétek lekerülnek az asztalról, de megjegyezzük őket
    setElozoTetek(tetek);
    setTetek({});
    setTortenet([]);

    // az utolsó 10 szám
    setElozmenyek([szam, ...elozmenyek].slice(0, 10));
  }

  function ujrakezdes() {
    setEgyenleg(1000);
    setKisorsolt(null);
    setElozmenyek([]);
    setElozoTetek({});
    setTortenet([]);
    info("Újrakezdted! 1000 zsetonod van.");
  }

  // egy mező az asztalon (szám vagy külső fogadás)
  function mezo(kulcs: string, felirat: string, osztaly: string, hely: React.CSSProperties) {
    const nyertes = kisorsolt !== null && !porog && kulcs === "s" + kisorsolt;
    return (
      <div
        key={kulcs}
        className={"mezo " + osztaly + (nyertes ? " nyertes" : "")}
        style={hely}
        onClick={() => tetRakas(kulcs)}
        onContextMenu={(e) => tetLevetel(kulcs, e)}
        title={felirat + " – " + kifizetesSzoveg(kulcs)}
      >
        {felirat}
        {tetek[kulcs] && <span className="zseton-a-mezon">{tetek[kulcs]}</span>}
      </div>
    );
  }

  // az asztal 12 oszlop x 3 sor szám: felül 3,6,9..., középen 2,5,8..., alul 1,4,7...
  const szamMezok = [];
  for (let oszlop = 0; oszlop < 12; oszlop++) {
    for (let sor = 0; sor < 3; sor++) {
      const szam = 3 * (oszlop + 1) - sor;
      szamMezok.push(
        mezo("s" + szam, String(szam), szinMeghatarozas(szam), { gridColumn: oszlop + 2, gridRow: sor + 1 })
      );
    }
  }

  // a középső kör színe
  let kozepSzin = "";
  if (kisorsolt !== null) {
    kozepSzin = szinMeghatarozas(kisorsolt);
  }

  return (
    <div className="rulett">
      {/* fejléc */}
      <div className="fejlec">
        <div className="cim">
          <h2>♠ Grand Royale Kaszinó ♦</h2>
          <p>Európai rulett</p>
        </div>
        <div className="egyenleg">
          <div>
            Egyenleg
            <b>{egyenleg}</b>
          </div>
          <div>
            Az asztalon
            <b>{asztalonLevo}</b>
          </div>
        </div>
      </div>

      <div className="jatekter">
        {/* bal oldal: kerék, üzenet, előzmények */}
        <div className="bal-oldal">
          <div className="kerek-doboz">
            <div className="mutato"></div>

            <div className="kerek" style={{ background: kerekHatter, transform: "rotate(" + forgatas + "deg)" }}>
              {kerekSzamok.map((szam, index) => (
                <span
                  key={szam}
                  className="kerek-szam"
                  style={{ transform: "translate(-50%, -50%) rotate(" + index * szelet + "deg) translateY(-125px)" }}
                >
                  {szam}
                </span>
              ))}
            </div>

            <div className={"kozep " + kozepSzin}>{kisorsolt === null ? "?" : kisorsolt}</div>
          </div>

          <p className={"uzenet " + uzenetTipus}>{uzenet}</p>

          {egyenleg === 0 && asztalonLevo === 0 && !porog && (
            <div className="vege">
              <p>Elfogyott a zsetonod 😢</p>
              <button className="porgetes" onClick={ujrakezdes}>
                Újrakezdés
              </button>
            </div>
          )}

          <h3>Előző számok</h3>
          <div className="elozmenyek">
            {elozmenyek.length === 0 && <p className="tipp">Még nem volt pörgetés.</p>}
            {elozmenyek.map((szam, index) => (
              <span key={index} className={szinMeghatarozas(szam)}>
                {szam}
              </span>
            ))}
          </div>
        </div>

        {/* jobb oldal: zsetonok, asztal, gombok */}
        <div className="jobb-oldal">
          <h3>
            <span className="lepes">1</span> Válassz zsetont
          </h3>
          <div className="zseton-valaszto">
            {zsetonok.map((ertek) => (
              <div
                key={ertek}
                className={
                  "zseton zseton-" +
                  ertek +
                  (valasztottZseton === ertek ? " kivalasztott" : "") +
                  (ertek > egyenleg ? " nincs-ra-penz" : "")
                }
                onClick={() => setValasztottZseton(ertek)}
                title={ertek + " zseton"}
              >
                {ertek}
              </div>
            ))}
          </div>

          <h3>
            <span className="lepes">2</span> Rakd le az asztalra
          </h3>
          <p className="tipp">Kattints egy mezőre a tét rakásához • Jobb klikk: tét levétele a mezőről</p>

          <div className="asztal-doboz">
            <div className={"asztal" + (porog ? " letiltva" : "")}>
              {mezo("s0", "0", "zold", { gridColumn: 1, gridRow: "1 / 4" })}
              {szamMezok}

              {/* oszlopok (2:1) - a felső sor a 3. oszlop */}
              {mezo("o3", "2:1", "kulso", { gridColumn: 14, gridRow: 1 })}
              {mezo("o2", "2:1", "kulso", { gridColumn: 14, gridRow: 2 })}
              {mezo("o1", "2:1", "kulso", { gridColumn: 14, gridRow: 3 })}

              {/* tucatok */}
              {mezo("t1", "1-12", "kulso", { gridColumn: "2 / 6", gridRow: 4 })}
              {mezo("t2", "13-24", "kulso", { gridColumn: "6 / 10", gridRow: 4 })}
              {mezo("t3", "25-36", "kulso", { gridColumn: "10 / 14", gridRow: 4 })}

              {/* egyszerű esélyek */}
              {mezo("kicsi", "1-18", "kulso", { gridColumn: "2 / 4", gridRow: 5 })}
              {mezo("paros", "Páros", "kulso", { gridColumn: "4 / 6", gridRow: 5 })}
              {mezo("piros", "Piros", "piros", { gridColumn: "6 / 8", gridRow: 5 })}
              {mezo("fekete", "Fekete", "fekete", { gridColumn: "8 / 10", gridRow: 5 })}
              {mezo("paratlan", "Páratlan", "kulso", { gridColumn: "10 / 12", gridRow: 5 })}
              {mezo("nagy", "19-36", "kulso", { gridColumn: "12 / 14", gridRow: 5 })}
            </div>
          </div>

          <div className="gombok">
            <button onClick={visszavonas} disabled={porog || tortenet.length === 0}>
              ↶ Visszavonás
            </button>
            <button onClick={tetekTorlese} disabled={porog || asztalonLevo === 0}>
              ✕ Tétek törlése
            </button>
            <button onClick={ujraUgyanaz} disabled={porog || osszeg(elozoTetek) === 0}>
              ⟳ Előző tétek újra
            </button>
          </div>

          <h3>
            <span className="lepes">3</span> Pörgess!
          </h3>
          <button className="porgetes" onClick={porgetes} disabled={porog || asztalonLevo === 0}>
            {porog ? "Pörög..." : "Pörgetés! (" + asztalonLevo + " zseton)"}
          </button>

          <details className="szabalyok">
            <summary>Szabályok és kifizetések</summary>
            <ul>
              <li>
                <b>Egy szám</b> (0-36): 35:1
              </li>
              <li>
                <b>Tucat</b> (1-12, 13-24, 25-36) vagy <b>oszlop</b> (2:1): 2:1
              </li>
              <li>
                <b>Piros / Fekete, Páros / Páratlan, 1-18 / 19-36</b>: 1:1
              </li>
              <li>Ha 0 jön ki, csak a 0-ra tett fogadás nyer.</li>
              <li>Nyeréskor a tétet is visszakapod.</li>
            </ul>
          </details>
        </div>
      </div>

      {/* lábléc */}
      <footer className="lablec">
        <p>© 2026 Grand Royale Kaszinó • Csak virtuális zsetonokkal, valódi pénz nélkül.</p>
        <p className="vicc">
          Ezt az oldalt 100%-ban kézzel írta egy ember. Semmi mesterséges intelligencia. Esküszöm.
          <br />
          <span>Bip-bup. 🤖</span>
        </p>
      </footer>
    </div>
  );
}

export default Roulette;

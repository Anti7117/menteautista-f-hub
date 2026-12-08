import { useEffect, useState } from "react";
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

// ezres tagolás, pl. 1000 -> "1 000"
function szep(szam: number) {
  return szam.toLocaleString("hu-HU");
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
  let szin = "#1b1b1b";
  if (szinMeghatarozas(kerekSzamok[i]) === "piros") {
    szin = "#b3261e";
  }
  if (szinMeghatarozas(kerekSzamok[i]) === "zold") {
    szin = "#12784a";
  }
  const eleje = i * szelet;
  const vege = (i + 1) * szelet;
  // minden rekesz után egy vékony sárgaréz vonal
  kerekHatter += ", " + szin + " " + eleje + "deg " + (vege - 0.5) + "deg";
  kerekHatter += ", #c9a24a " + (vege - 0.5) + "deg " + vege + "deg";
}
kerekHatter += ")";

// melyik színű zsetonnal jelenjen meg egy tét az asztalon (a legnagyobb ami belefér)
function zsetonSzin(ertek: number) {
  let szin = zsetonok[0];
  for (const z of zsetonok) {
    if (ertek >= z) {
      szin = z;
    }
  }
  return szin;
}

// konfetti darabkák (egyszer sorsoljuk ki a helyüket, utána mindig ugyanazok)
const konfettiSzinek = ["#c9a24a", "#b3261e", "#f2ead3", "#12784a"];
const konfettik: { bal: number; kesleltetes: number; ido: number; szin: string }[] = [];
for (let i = 0; i < 60; i++) {
  konfettik.push({
    bal: Math.random() * 100,
    kesleltetes: Math.random() * 0.8,
    ido: 1.8 + Math.random() * 1.2,
    szin: konfettiSzinek[i % konfettiSzinek.length],
  });
}

// elmentett egyenleg betöltése (ha frissíted az oldalt, megmarad)
function egyenlegBetoltese() {
  try {
    const mentett = localStorage.getItem("rulett-egyenleg");
    if (mentett !== null && !isNaN(Number(mentett))) {
      return Number(mentett);
    }
  } catch {
    // ha nem elérhető a localStorage, marad az alap
  }
  return 1000;
}

function Roulette() {
  const [egyenleg, setEgyenleg] = useState(egyenlegBetoltese);
  const [valasztottZseton, setValasztottZseton] = useState(10);
  // az asztalon lévő tétek, pl. { piros: 20, s17: 5 }
  const [tetek, setTetek] = useState<Record<string, number>>({});
  const [elozoTetek, setElozoTetek] = useState<Record<string, number>>({});
  const [kisorsolt, setKisorsolt] = useState<number | null>(null);
  const [porog, setPorog] = useState(false);
  const [forgatas, setForgatas] = useState(0);
  const [uzenet, setUzenet] = useState("Válassz zsetont, rakd le az asztalra, aztán pörgess.");
  const [uzenetTipus, setUzenetTipus] = useState("info"); // "info", "nyert" vagy "vesztett"
  const [elozmenyek, setElozmenyek] = useState<number[]>([]);
  // a korábbi tét-állapotok, ebből tudunk visszavonni
  const [tortenet, setTortenet] = useState<Record<string, number>[]>([]);
  const [golyoSzog, setGolyoSzog] = useState(0); // a golyó forgatása (fok)
  const [golyoLent, setGolyoLent] = useState(true); // a golyó beesett-e a rekeszbe
  const [plusz, setPlusz] = useState({ ertek: 0, id: 0 }); // a felúszó "+X" felirat
  const [unnepel, setUnnepel] = useState(false); // konfetti
  // aranyszám: ha ez jön ki, minden nyerő tét duplán fizet. Minden kör után új sorsolódik.
  const [aranyszam, setAranyszam] = useState(sorsolas);

  const asztalonLevo = osszeg(tetek);

  // egyenleg mentése (pörgés közben a tét már nem jár vissza, ha frissítesz)
  useEffect(() => {
    try {
      localStorage.setItem("rulett-egyenleg", String(porog ? egyenleg : egyenleg + asztalonLevo));
    } catch {
      // nem baj ha nem sikerül
    }
  }, [egyenleg, asztalonLevo, porog]);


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
    if (porog) return;
    if (asztalonLevo === 0) {
      info("Előbb rakj tétet az asztalra!");
      return;
    }

    setPorog(true);
    setKisorsolt(null);
    info("Pörög...");

    const vegsoSzam = sorsolas();

    // kiszámoljuk mennyit kell forgatni hogy ez a szám a mutató alá kerüljön
    const hanyadik = kerekSzamok.indexOf(vegsoSzam);
    const celSzog = 360 - hanyadik * szelet;
    const egeszKorok = forgatas - (forgatas % 360); // lekerekítjük egész körre
    setForgatas(egeszKorok + 5 * 360 + celSzog); // + 5 teljes kör hogy látványos legyen

    // a golyó a másik irányba pörög, és a végén pont a mutatónál áll meg
    setGolyoSzog(golyoSzog - 8 * 360);
    setGolyoLent(false); // felugrik a külső pályára
    setTimeout(() => setGolyoLent(true), 50); // a CSS késleltetve ejti be
    setUnnepel(false);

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

    // aranyszám: dupla nyeremény
    const aranyTalalat = szam === aranyszam && nyeremeny > 0;
    if (aranyTalalat) {
      nyeremeny = nyeremeny * 2;
    }

    // itt azért kell az (e => ...), mert az egyenleg közben már változhatott
    setEgyenleg((e) => e + nyeremeny);

    let szoveg = "A szám: " + szam + " (" + szinMeghatarozas(szam) + "). ";
    if (aranyTalalat) {
      szoveg += "Aranyszám, dupla nyeremény! ";
    }
    const tiszta = nyeremeny - asztalonLevo;

    // telitalálat = egy számra tett tét nyert
    let telitalalat = false;
    for (const kulcs in tetek) {
      if (kulcs.startsWith("s") && nyertE(kulcs, szam)) {
        telitalalat = true;
      }
    }

    if (nyeremeny > 0) {
      setPlusz({ ertek: nyeremeny, id: plusz.id + 1 });
    }

    if (telitalalat || aranyTalalat) {
      setUzenet(szoveg + "Telitalálat! Nyertél " + tiszta + " zsetont!");
      setUzenetTipus("nyert");
      setUnnepel(true);
      setTimeout(() => setUnnepel(false), 3500);
    } else if (tiszta > 0) {
      setUzenet(szoveg + "Nyertél " + tiszta + " zsetont!");
      setUzenetTipus("nyert");
    } else if (nyeremeny > 0) {
      setUzenet(szoveg + "Visszakaptál " + nyeremeny + " zsetont, de összesen " + -tiszta + " ment el.");
      setUzenetTipus("vesztett");
    } else {
      setUzenet(szoveg + "Sajnos most nem nyertél.");
      setUzenetTipus("vesztett");
    }

    // új aranyszám a következő körre
    setAranyszam(sorsolas());

    // a tétek lekerülnek az asztalról, de megjegyezzük őket
    setElozoTetek(tetek);
    setTetek({});
    setTortenet([]);

    // az utolsó 10 szám
    setElozmenyek([szam, ...elozmenyek].slice(0, 10));
  }

  // szóközzel is lehet pörgetni
  useEffect(() => {
    function billentyu(e: KeyboardEvent) {
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault(); // ne görgessen le az oldal
        porgetes();
      }
    }
    window.addEventListener("keydown", billentyu);
    return () => window.removeEventListener("keydown", billentyu);
  });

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
    // pörgés után minden nyerő mező ki van emelve (szám, szín, tucat stb.)
    const nyertes = kisorsolt !== null && !porog && nyertE(kulcs, kisorsolt);
    return (
      <div
        key={kulcs}
        className={"mezo " + osztaly + (nyertes ? " nyertes" : "") + (kulcs === "s" + aranyszam && !porog ? " arany" : "")}
        style={hely}
        onClick={() => tetRakas(kulcs)}
        onContextMenu={(e) => tetLevetel(kulcs, e)}
        title={felirat + " – " + kifizetesSzoveg(kulcs)}
      >
        {felirat}
        {tetek[kulcs] && (
          <span className={"zseton-a-mezon zseton-" + zsetonSzin(tetek[kulcs])}>{tetek[kulcs]}</span>
        )}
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

  const elfogyott = egyenleg === 0 && asztalonLevo === 0 && !porog;

  return (
    <div className="rulett">
      {/* fejléc */}
      <header className="fejlec">
        <div className="cim">
          <h1>Grand Royale</h1>
          <span>Európai rulett</span>
        </div>
        <div className="fejlec-jobb">
          <div className="egyenleg">
            Egyenleg <b>{szep(egyenleg)}</b>
            {plusz.id > 0 && (
              <span key={plusz.id} className="plusz">
                +{szep(plusz.ertek)}
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="jatekter">
        {/* bal oldal: kerék, üzenet, előzmények */}
        <div className="bal-oldal">
          <div className="kerek-doboz">
            <div className="mutato"></div>

            <div className="kerek" style={{ background: kerekHatter, transform: "rotate(" + forgatas + "deg)" }}>
              {kerekSzamok.map((szam, index) => (
                <span
                  key={szam}
                  className={"kerek-szam" + (szam === aranyszam && !porog ? " arany" : "")}
                  style={{ transform: "translate(-50%, -50%) rotate(" + index * szelet + "deg) translateY(-150px)" }}
                >
                  {szam}
                </span>
              ))}
              {/* a kerék fa közepe a sárgaréz kereszttel (együtt forog a kerékkel) */}
              <div className="agy">
                <div className="kereszt"></div>
                <div className="kereszt keresztbe"></div>
              </div>
            </div>

            {/* a golyó: a külső elem forog, a belső elem viszi kintről befelé */}
            <div className="golyo-palya" style={{ transform: "rotate(" + golyoSzog + "deg)" }}>
              <div className={"golyo" + (golyoLent ? " lent" : "")}></div>
            </div>

            {kisorsolt !== null && <div className={"kozep " + kozepSzin}>{kisorsolt}</div>}
          </div>

          <p className={"uzenet " + uzenetTipus}>{elfogyott ? "Elfogyott a zsetonod." : uzenet}</p>
          {elfogyott && (
            <button className="porgetes" onClick={ujrakezdes}>
              Újrakezdés
            </button>
          )}

          <div className="elozmenyek">
            <span className="felirat">Utolsó számok</span>
            {elozmenyek.length === 0 && <span className="felirat">–</span>}
            {elozmenyek.map((szam, index) => (
              <span key={index} className={"elozo " + szinMeghatarozas(szam)}>
                {szam}
              </span>
            ))}
          </div>
        </div>

        {/* jobb oldal: zsetonok, asztal, gombok */}
        <div className="jobb-oldal">
          <div className="zseton-sor">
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
            <p className="tipp">
              Bal klikk: tét rakása
              <br />
              Jobb klikk: levétel
            </p>
          </div>

          <div className="asztal-doboz">
            <div className={"asztal" + (porog ? " letiltva" : "")}>
              {mezo("s0", "0", "zold", { gridColumn: 1, gridRow: "1 / 4" })}
              {szamMezok}

              {/* oszlopok (2:1) - a felső sor a 3. oszlop */}
              {mezo("o3", "2:1", "kulso", { gridColumn: 14, gridRow: 1 })}
              {mezo("o2", "2:1", "kulso", { gridColumn: 14, gridRow: 2 })}
              {mezo("o1", "2:1", "kulso", { gridColumn: 14, gridRow: 3 })}

              {/* tucatok */}
              {mezo("t1", "1–12", "kulso", { gridColumn: "2 / 6", gridRow: 4 })}
              {mezo("t2", "13–24", "kulso", { gridColumn: "6 / 10", gridRow: 4 })}
              {mezo("t3", "25–36", "kulso", { gridColumn: "10 / 14", gridRow: 4 })}

              {/* egyszerű esélyek */}
              {mezo("kicsi", "1–18", "kulso", { gridColumn: "2 / 4", gridRow: 5 })}
              {mezo("paros", "Páros", "kulso", { gridColumn: "4 / 6", gridRow: 5 })}
              {mezo("piros", "Piros", "kulso rombusz rombusz-piros", { gridColumn: "6 / 8", gridRow: 5 })}
              {mezo("fekete", "Fekete", "kulso rombusz rombusz-fekete", { gridColumn: "8 / 10", gridRow: 5 })}
              {mezo("paratlan", "Páratlan", "kulso", { gridColumn: "10 / 12", gridRow: 5 })}
              {mezo("nagy", "19–36", "kulso", { gridColumn: "12 / 14", gridRow: 5 })}
            </div>
          </div>

          <p className="arany-info">
            Aranyszám ebben a körben: <b>{aranyszam}</b> · ha ez jön ki, minden nyerő tét <b>duplán</b> fizet
          </p>

          {/* gombok + pörgetés egy sorban, hogy ne kelljen görgetni */}
          <div className="vezerlok">
            <button onClick={visszavonas} disabled={porog || tortenet.length === 0}>
              Visszavonás
            </button>
            <button onClick={tetekTorlese} disabled={porog || asztalonLevo === 0}>
              Törlés
            </button>
            <button onClick={ujraUgyanaz} disabled={porog || osszeg(elozoTetek) === 0}>
              Ismétlés
            </button>
            <span className="tet-osszeg">
              Tét: <b>{szep(asztalonLevo)}</b>
            </span>
            <button className="porgetes" onClick={porgetes} disabled={porog || asztalonLevo === 0}>
              {porog ? "Pörög..." : "Pörgetés"}
              {!porog && <kbd>Szóköz</kbd>}
            </button>
          </div>

          <details className="szabalyok">
            <summary>Szabályok és kifizetések</summary>
            <ul>
              <li>Egy szám (0–36): 35:1</li>
              <li>Tucat (1–12, 13–24, 25–36) vagy oszlop (2:1): 2:1</li>
              <li>Piros / fekete, páros / páratlan, 1–18 / 19–36: 1:1</li>
              <li>Ha 0 jön ki, csak a 0-ra tett fogadás nyer.</li>
              <li>Nyeréskor a tétet is visszakapod.</li>
              <li>Aranyszám: minden körben új. Ha kijön, minden nyerő tét nyereménye duplázódik.</li>
            </ul>
          </details>
        </div>
      </div>

      {/* konfetti telitalálatnál */}
      {unnepel && (
        <div className="konfetti">
          {konfettik.map((k, i) => (
            <span
              key={i}
              style={{
                left: k.bal + "%",
                backgroundColor: k.szin,
                animationDelay: k.kesleltetes + "s",
                animationDuration: k.ido + "s",
              }}
            ></span>
          ))}
        </div>
      )}

      {/* lábléc */}
      <footer className="lablec">
        <p>© 2026 Grand Royale · Csak virtuális zsetonokkal, valódi pénz nélkül.</p>
        <p className="vicc">
          Eskü nem ChatGPT csinálta xd Hanem egy autista 😉
          <br />
          <span>Bip-bup. 🤖</span>
        </p>
      </footer>
    </div>
  );
}

export default Roulette;

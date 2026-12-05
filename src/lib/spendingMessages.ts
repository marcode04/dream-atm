import { formatCurrency, isValidWithdrawal, type Currency } from './atm';

export const spendingMessageTiers = [
  {
    id: 'small-treats',
    maxAmount: 10,
    templates: [
      '{name}, pretvori {total} u kafu i kratak trenutak u kom si glavni lik.',
      'Odvoji {total} za pecivo, {name}. Svaki dobar plan zaslužuje mrvice.',
      '{name}, kupi otmenu olovku za {total} i zapiši mnogo veći budžet.',
      'Potroši {total} na malu biljku, {name}. Konačno investicija koju možeš da zalivaš.',
      '{name}, neka {total} časti pauzu za grickalice. Mejlovi mogu da sačekaju.',
      'Uzmi polovnu knjigu za {total}, {name}. Neko je već platio sve zaplete.',
      '{name}, proglasi {total} fondom za hitan sladoled. Ovo deluje kao hitan slučaj.',
      'Kupi razglednicu za {total}, {name}. Pošalji dokaz da ponekad izlaziš napolje.',
      '{name}, odvoji {total} za šarene čarape. I tvoji članci zaslužuju novi imidž.',
      'Neka {total} plati skretanje do pekare, {name}. Usputni put lepše miriše.',
      '{name}, potroši {total} na svesku za ideje vredne bar duplo više.',
      'Neka {total} bude tvoj ulog za kokice, {name}. Ponesi i dramatične komentare.',
      '{name}, kupi malo čokolade za {total}. Diverzifikacija portfolija, ali ukusna.',
      'Uzmi nešto zanimljivo iz polovne radnje za {total}, {name}. Tajanstvena prošlost je uključena.',
      '{name}, odvoji {total} za svež hleb. Hleb je sasvim razumna ličnost.',
      'Neka {total} plati krede za asfalt, {name}. Za remek-delo ti ne treba pretplata.',
      '{name}, potroši {total} na blesavu nalepnicu. Laptop ti je postao previše ozbiljan.',
      'Uzmi mali buket za {total}, {name}. Ne treba ti poseban povod.',
      '{name}, svrati na buvljak sa {total}. Vrati se s predmetom i dobrom pričom.',
      'Odvoji {total} za šolju za višekratnu upotrebu, {name}. Daj kafi stalnu adresu.',
    ],
  },
  {
    id: 'dinner-plans',
    maxAmount: 100,
    templates: [
      '{name}, izvedi {total} na picu. Tvoj izmišljeni računovođa dobija parče.',
      'Potroši {total} na večeru s prijateljem, {name}. Naručite priču za prepričavanje.',
      '{name}, pretvori {total} u piknik. Plafon restorana sada je nebo.',
      'Odvoji {total} za bioskopsko veče, {name}. Glasna mišljenja planiraj posebno.',
      '{name}, upiši čas grnčarije za {total}. Napravi činiju s najboljim namerama.',
      'Neka {total} plati veče društvenih igara, {name}. Uslovi prijateljstva se primenjuju.',
      '{name}, isprobaj novi recept za {total}. Alarm za dim nije kuhinjski tajmer.',
      'Svrati u muzejsku prodavnicu sa {total}, {name}. Kultura lepo stoji na cegaru.',
      '{name}, odvoji {total} za lokalni koncert. Tvoja plejlista zaslužuje izlet.',
      'Potroši {total} na branč, {name}. Doručak sa svojim PR timom.',
      '{name}, neka {total} sponzoriše malu večeru s nepotrebno dramatičnim menijem.',
      'Potroši {total} na pribor za crtanje, {name}. Talenat nije uslov na kasi.',
      '{name}, odvoji {total} za kurs kuvanja. Konačno domaći zadatak koji možeš da pojedeš.',
      'Neka {total} bude budžet za knjižaru, {name}. Gomila nepročitanih knjiga želi društvo.',
      '{name}, probaj sobu za bekstvo za {total}. Sastanak s kog smeš da pobegneš.',
      'Potroši {total} na otmenu poslasticu, {name}. Počni od najvažnijeg jela.',
      '{name}, idi na kuglanje za {total}. Gađaj čunjeve, ne novi identitet.',
      'Odvoji {total} za voz do nekog obližnjeg mesta, {name}. Zovi to mikro-avantura.',
      '{name}, kupi slagalicu i grickalice za {total}. Mirno veče s razvojem zapleta.',
      'Potroši {total} na popodnevnu turu hrane, {name}. Istraži svaku pekaru.',
    ],
  },
  {
    id: 'shopping-spree',
    maxAmount: 1000,
    templates: [
      '{name}, odvoji {total} za aparat za kafu. Postani svoj preskupi kafić.',
      'Potroši {total} na vikend-beg, {name}. Vežbaj poruku da nisi u kancelariji.',
      '{name}, zameni {total} za bolju radnu stolicu. Podrži svoje sumnjive odluke.',
      'Odvoji {total} za bicikl, {name}. Tvoj put do posla traži obrt u zapletu.',
      '{name}, unapredi slušalice za {total}. Pošalji pozadinskoj buci odbijenicu.',
      'Potroši {total} na kurs hobija, {name}. Postani zanimljiv/a u novom pravcu.',
      '{name}, odvoji {total} za foto-aparat. Tvoj ručak zaslužuje profesionalnu dokumentaciju.',
      'Uzmi divno nepraktičan kaput za {total}, {name}. Neka svaki ulazak u prostoriju bude događaj.',
      '{name}, unapredi kuhinjsku opremu za {total}. Špatula je dosad nosila ceo tim.',
      'Odvoji {total} za koncert, {name}. Sakupi uspomene i jednu preskupu majicu.',
      '{name}, neka {total} bude budžet za kampovanje. Plati da spavaš negde drugde.',
      'Uzmi obnovljeni gedžet za {total}, {name}. Nova prilika za kabl za punjenje.',
      '{name}, odvoji {total} za muzički instrument. Komšije čekaju tvoj debi.',
      'Neka {total} plati malo preuređenje sobe, {name}. Pomeranje lampe se računa kao vizija.',
      '{name}, potroši {total} na spa dan. Tvoja ramena rade neplaćene prekovremene.',
      'Odvoji {total} za teleskop, {name}. Proširi vidike svog maštarenja.',
      '{name}, kupi kvalitetne cipele za hodanje za {total}. Daj spontanom izletu pravu obuću.',
      'Neka {total} plati paket časova, {name}. Danas grnčarija, sutra misteriozni talenat.',
      '{name}, odvoji {total} za projektor. Dnevna soba traži glavnu ulogu.',
      'Potroši {total} na nezaboravan izlet u blizini, {name}. Ponesi malo, prepričavaj sve.',
    ],
  },
  {
    id: 'luxury-mode',
    maxAmount: 10000,
    templates: [
      '{name}, odvoji {total} za pravi odmor. Neka tvoj kalendar pozeleni od zavisti.',
      'Potroši {total} na radnu stanicu iz snova, {name}. Isto odlaganje obaveza, vrhunska oprema.',
      '{name}, pretvori {total} u kućni bioskop. Imenuj sebe za šefa kokica.',
      'Odvoji {total} za sofu po meri, {name}. Ambiciji treba udobno mesto za sedenje.',
      '{name}, neka {total} finansira dugo čekanu avanturu. Plan puta sme da ima praznine.',
      'Potroši {total} na mali kućni studio, {name}. Tvoji nastupi pod tušem postaju profesionalni.',
      '{name}, odvoji {total} za prelepu baštu. Postani neko ko priča o zemljištu.',
      'Iskoristi {total} za nezaboravno putovanje vozom, {name}. Neka pejzaž preuzima skrolovanje.',
      '{name}, neka {total} bude ozbiljan budžet za fotografiju. Nastavi da slikaš mačku.',
      'Odvoji {total} za večeru koju sprema kuvar kod tebe, {name}. Neko drugi može da nađe mutilicu.',
      '{name}, unapredi uslove za spavanje za {total}. Luksuzno iskustvo od osam sati, svake noći.',
      'Potroši {total} na radionicu iz snova, {name}. Kupi alat pre nego što nađeš šta da popravljaš.',
      '{name}, odvoji {total} za spektakularnu proslavu. Pozovi ljude, ne očekivanja.',
      'Uzmi odeću po meri za {total}, {name}. Tvoj ulazak sada ima sopstveni dizajnerski tim.',
      '{name}, neka {total} sponzoriše pauzu za učenje. Stavi radoznalost u plan puta.',
      'Odvoji {total} za dizajnerski kutak za čitanje, {name}. Konačno vrhunski uslovi za prvo poglavlje.',
      '{name}, iskoristi {total} za slikovito putovanje kolima. Ostavi dosta za neplanirane vidikovce.',
      'Neka {total} plati raskošnu opremu za hobi, {name}. Početnički entuzijazam, direktorska oprema.',
      '{name}, preuredi terasu za {total}. Tvoje biljke zaslužuju atmosferu krovnog bara.',
      'Potroši {total} na iskustvo s liste želja, {name}. Neka opisi uz fotografije rade prekovremeno.',
    ],
  },
  {
    id: 'island-dreams',
    maxAmount: Infinity,
    templates: [
      '{name}, odvoji {total} za izmišljeno ostrvo. Za početak nazovi plažu po sebi.',
      'Pokreni fond za zamišljeni zamak sa {total}, {name}. Šanac se doplaćuje.',
      '{name}, pretvori {total} u budžet za svemirski turizam. Spisak za pakovanje traži gravitaciju.',
      'Odvoji {total} za vinski podrum iz mašte, {name}. Počni šeširom koji izgleda veoma zvanično.',
      '{name}, neka {total} finansira izmišljeni butik-hotel. Svaka soba dobija dramatično ime.',
      'Potroši {total} na planove za zamišljenu jahtu, {name}. Prvo vežbaj mahanje s balkona.',
      '{name}, odvoji {total} za biblioteku iz snova. Pokretne merdevine su obavezne.',
      'Zamisli privatnu opservatoriju za {total}, {name}. Uvedi noćnu smenu za maštanje.',
      '{name}, neka {total} bude početna ponuda za izmišljeno planinsko utočište. Oblaci nisu uključeni.',
      'Odvoji {total} za zamišljeni muzej dinosaurusa, {name}. Zaposli nekoga da izgovara njihova imena.',
      '{name}, neka {total} pokrene izmišljeni kafić na Mesecu. Sjajan pogled, malo atmosfere.',
      'Potroši {total} na nacrt sela kućica na drvetu, {name}. Sastanci upravnog odbora su na granama.',
      '{name}, odvoji {total} za privatnu železnicu iz mašte. Najavljuj svako stajanje zbog grickalica.',
      'Isplaniraj fantastični akvarijum za {total}, {name}. Postavi zlatnu ribicu za direktora finansija.',
      '{name}, neka {total} inspiriše izmišljeni filmski festival. Snimci s odmora konačno prolaze.',
      'Odvoji {total} za izmišljenu botaničku palatu, {name}. Seti se ko će morati da je zaliva.',
      '{name}, skiciraj zabavni park iz snova za {total}. Red za čekanje doprinosi realizmu.',
      'Neka {total} finansira zamišljenu ekspediciju, {name}. Otkrij mesto s vrhunskom poslugom u sobi.',
      '{name}, odvoji {total} za izmišljeno carstvo poslastica. Prvi ukaz: više cimeta.',
      'Potroši {total} na sanjarenje o privatnom muzeju umetnosti, {name}. Da, crteži s frižidera dobijaju krilo.',
    ],
  },
] as const;

export interface SpendingMessage {
  id: string;
  text: string;
}

export function generateSpendingMessage(
  name: string,
  amount: number,
  currency: Currency,
  recentMessageIds: readonly string[] = [],
  random: () => number = Math.random,
): SpendingMessage {
  const tier = spendingMessageTiers.find((candidate) => amount <= candidate.maxAmount);
  if (!tier || !isValidWithdrawal(amount)) {
    throw new RangeError('Spending advice requires a positive whole withdrawal amount.');
  }

  const messages = tier.templates.map((template, index) => ({
    id: `${tier.id}:${index}`,
    template,
  }));
  const available = messages.filter((message) => !recentMessageIds.includes(message.id));
  // If every template is in history, recycle the one that was used least recently.
  const candidates = available.length > 0
    ? available
    : [...messages].sort(
        (a, b) => recentMessageIds.lastIndexOf(a.id) - recentMessageIds.lastIndexOf(b.id),
      ).slice(0, 1);
  const selected = candidates[Math.floor(random() * candidates.length)];
  const total = formatCurrency(amount, currency);
  return {
    id: selected.id,
    text: selected.template.replace(/\{name\}|\{total\}/g, (token) =>
      token === '{name}' ? name : total,
    ),
  };
}

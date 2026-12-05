import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  atmReducer,
  formatCurrency,
  initialAtmState,
  isValidName,
  isValidWithdrawal,
  normalizeName,
  type Currency,
} from "./lib/atm";
import { getSpendingAdvice } from "./lib/advice";

const processingMessages = [
  "Razmatramo tvoju finansijsku neodgovornost…",
  "Proveravamo da li je ovo dobra ideja…",
  "Tvoj novčanik je počeo da brine…",
  "Pregovaramo s tvojim budućim ja…",
];

function Card({
  name,
  inserted = false,
}: {
  name: string;
  inserted?: boolean;
}) {
  return (
    <div
      className={`bank-card${inserted ? " bank-card--inserted" : ""}`}
      aria-label={`Virtuelna kartica Banke loših odluka za ${name}`}
    >
      <div className="card-topline">
        <span className="card-chip" aria-hidden="true">
          <span />
        </span>
        <span className="card-sparkle" aria-hidden="true">
          ✳
        </span>
      </div>
      <div className="card-mark">
        B<span>✳</span>D
      </div>
      <div className="card-brand">BANKA LOŠIH ODLUKA</div>
      <div className="card-name">{name}</div>
      <div className="card-foot">
        <span>SUMNJIVA KARTICA</span>
        <span>∞ / ∞</span>
      </div>
    </div>
  );
}

function Bills({ currency }: { currency: Currency }) {
  const symbol = currency === "EUR" ? "€" : "дин.";
  return (
    <div
      className={`cash-fan cash-fan--${currency.toLowerCase()}`}
      aria-hidden="true"
    >
      {[0, 1, 2].map((bill) => (
        <div className={`bill bill--${bill + 1}`} key={bill}>
          <span>{symbol}</span>
          <i>
            DOBRE
            <br />
            ODLUKE
            <br />
            NISU UKLJUČENE
          </i>
          <b>{symbol}</b>
        </div>
      ))}
    </div>
  );
}

function App() {
  const [state, dispatch] = useReducer(atmReducer, initialAtmState);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [amountInput, setAmountInput] = useState("100");
  const [currencyInput, setCurrencyInput] = useState<Currency>("EUR");
  const [error, setError] = useState("");
  const [processingIndex, setProcessingIndex] = useState(0);
  const [suggestion, setSuggestion] = useState("");
  const [adviceSource, setAdviceSource] = useState<"ai" | "local">("local");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioContext = useRef<AudioContext | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const recentMessageIds = useRef<string[]>([]);

  const playChime = useCallback(() => {
    if (!soundEnabledRef.current || !audioContext.current) return;
    const oscillator = audioContext.current.createOscillator();
    const gain = audioContext.current.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(660, audioContext.current.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      990,
      audioContext.current.currentTime + 0.13,
    );
    gain.gain.setValueAtTime(0.0001, audioContext.current.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.12,
      audioContext.current.currentTime + 0.02,
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      audioContext.current.currentTime + 0.3,
    );
    oscillator.connect(gain);
    gain.connect(audioContext.current.destination);
    oscillator.start();
    oscillator.stop(audioContext.current.currentTime + 0.31);
  }, []);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      void audioContext.current?.close();
    };
  }, []);

  useEffect(() => {
    if (state.stage !== "processing") return;
    const messageTimer = window.setInterval(() => {
      setProcessingIndex((index) => (index + 1) % processingMessages.length);
    }, 650);
    const dispenseTimer = window.setTimeout(() => {
      dispatch({ type: "CASH_DISPENSED" });
      playChime();
    }, 2800);
    return () => {
      window.clearInterval(messageTimer);
      window.clearTimeout(dispenseTimer);
    };
  }, [playChime, state.stage]);

  useEffect(() => {
    if (state.stage !== "cash") return;
    const controller = new AbortController();
    let active = true;
    let adviceTimer: ReturnType<typeof setTimeout>;
    const minimumCashAnimation = new Promise<void>((resolve) => {
      adviceTimer = setTimeout(resolve, 2300);
    });
    const advice = getSpendingAdvice({
      name: state.name,
      amount: state.amount,
      currency: state.currency,
      recentMessageIds: recentMessageIds.current,
      endpoint: import.meta.env.VITE_AI_ADVICE_URL,
      signal: controller.signal,
    });
    void Promise.all([advice, minimumCashAnimation]).then(([nextSuggestion]) => {
      if (!active) return;
      if (nextSuggestion.templateId) {
        recentMessageIds.current = [
          ...recentMessageIds.current,
          nextSuggestion.templateId,
        ].slice(-10);
      }
      setSuggestion(nextSuggestion.text);
      setAdviceSource(nextSuggestion.source);
      dispatch({ type: "ADVICE_SHOWN" });
    });
    return () => {
      active = false;
      controller.abort();
      clearTimeout(adviceTimer);
    };
  }, [state.amount, state.currency, state.name, state.stage]);

  const handleCreateCard = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = normalizeName(`${firstName} ${lastName}`);
    if (!firstName.trim() || !lastName.trim() || !isValidName(name)) {
      setError(
        "Unesi ime i prezime da bismo personalizovali tvoju karticu.",
      );
      return;
    }
    setError("");
    dispatch({ type: "CARD_CREATED", name });
  };

  const handleWithdrawal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(amountInput);
    if (!isValidWithdrawal(amount)) {
      setError("Unesi pozitivan ceo broj.");
      return;
    }
    setError("");
    setProcessingIndex(0);
    dispatch({ type: "WITHDRAWAL_REQUESTED", amount, currency: currencyInput });
  };

  const handleSoundToggle = () => {
    if (!soundEnabled && "AudioContext" in window) {
      audioContext.current ??= new window.AudioContext();
      if (audioContext.current.state === "suspended") {
        void audioContext.current.resume();
      }
    }
    setSoundEnabled((enabled) => !enabled);
  };

  const startOver = () => {
    dispatch({ type: "START_OVER" });
    setFirstName("");
    setLastName("");
    setAmountInput("100");
    setCurrencyInput("EUR");
    setError("");
    setSuggestion("");
  };

  return (
    <main className="page-shell">
      <div className="ambient ambient--one" aria-hidden="true" />
      <div className="ambient ambient--two" aria-hidden="true" />
      <header className="site-header">
        <div className="wordmark">
          <span className="wordmark-icon" aria-hidden="true">
            B<span>✳</span>D
          </span>
          <span>BANKA LOŠIH ODLUKA</span>
        </div>
        <button
          className="sound-toggle"
          type="button"
          onClick={handleSoundToggle}
          aria-pressed={soundEnabled}
          aria-label={
            soundEnabled
              ? "Isključi zvučne efekte"
              : "Uključi zvučne efekte"
          }
          title={soundEnabled ? "Zvuk uključen" : "Zvuk isključen"}
        >
          <span aria-hidden="true">{soundEnabled ? "♫" : "♪"}</span>
          <span>{soundEnabled ? "ZVUK UKLJUČEN" : "ZVUK ISKLJUČEN"}</span>
        </button>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">
          <span /> ATM ZA TVOJE IMPULSIVNE KUPOVINE
        </p>
        <h1 id="page-title">
          Tvoj novac.
          <br />
          <em>Tvoje sumnjive odluke.</em>
        </h1>
      </section>

      <section className="atm-wrap" aria-label="Bankomat Banke loših odluka">
        <div className="machine">
          <div className="machine-top">
            <div className="machine-brand">
              <span className="machine-symbol" aria-hidden="true">
                B<span>✳</span>D
              </span>
              <span>
                BANKA
                <br />
                LOŠIH ODLUKA
              </span>
            </div>
            <div className="machine-status">
              <span /> SKORO SPREMAN
            </div>
          </div>
          <div className="machine-body">
            <div className="screen-frame">
              <div className="screen">
                <div className="screen-meta">
                  <span>
                    <i /> SIGURNO NESIGURAN
                  </span>
                  <span>BR. 00{state.stage === "welcome" ? "1" : "2"}</span>
                </div>
                <div
                  className="screen-content"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {state.stage === "welcome" && (
                    <div className="welcome-panel screen-enter">
                      <p className="screen-kicker">
                        MALO FINANSIJSKE FANTAZIJE
                      </p>
                      <h2>
                        Hajde da bude
                        <br />
                        lično.
                      </h2>
                      <p className="screen-copy">
                        Prvo nam reci koga danas navodimo na ovo.
                      </p>
                      <form
                        className="name-form"
                        onSubmit={handleCreateCard}
                        noValidate
                      >
                        <label>
                          <span>IME</span>
                          <input
                            autoComplete="given-name"
                            value={firstName}
                            onChange={(event) =>
                              setFirstName(event.target.value)
                            }
                            placeholder="npr. Milan"
                            maxLength={50}
                          />
                        </label>
                        <label>
                          <span>PREZIME</span>
                          <input
                            autoComplete="family-name"
                            value={lastName}
                            onChange={(event) =>
                              setLastName(event.target.value)
                            }
                            placeholder="npr. Petrović"
                            maxLength={50}
                          />
                        </label>
                        {error && (
                          <p className="form-error" role="alert">
                            {error}
                          </p>
                        )}
                        <button className="primary-button" type="submit">
                          Napravi moju izmišljenu karticu{" "}
                          <span aria-hidden="true">↗</span>
                        </button>
                      </form>
                      <p className="tiny-note">
                        Nema pravog novca ni kartice. Zasad ni pravih kajanja.
                      </p>
                    </div>
                  )}

                  {state.stage === "card" && (
                    <div className="card-panel screen-enter">
                      <p className="screen-kicker">
                        TVOJA NOVA OMILJENA LOŠA IDEJA
                      </p>
                      <h2>
                        Izgledaš sjajno,
                        <br />
                        {state.name.split(" ")[0]}.
                      </h2>
                      <div className="card-preview">
                        <Card name={state.name} inserted />
                      </div>
                      <p className="screen-copy">
                        Tvoja ekskluzivna, potpuno izmišljena debitna kartica
                        je spremna.
                      </p>
                      <button
                        className="primary-button"
                        type="button"
                        onClick={() => dispatch({ type: "CARD_INSERTED" })}
                      >
                        Ubaci karticu i nastavi <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  )}

                  {state.stage === "withdrawal" && (
                    <div className="withdraw-panel screen-enter">
                      <div className="welcome-back">
                        <p className="screen-kicker">
                          OPET SI TU, {state.name.split(" ")[0].toUpperCase()}
                        </p>
                        <h2>
                          U koliku nevolju
                          <br />
                          možemo da upadnemo?
                        </h2>
                      </div>
                      <form onSubmit={handleWithdrawal} noValidate>
                        <div className="amount-label">
                          <label htmlFor="withdrawal-amount">
                            IZNOS ZA PODIZANJE
                          </label>
                          <span>BEZ GORNJE GRANICE</span>
                        </div>
                        <div className="amount-input-wrap">
                          <span>{currencyInput === "EUR" ? "€" : "дин."}</span>
                          <input
                            id="withdrawal-amount"
                            type="number"
                            inputMode="numeric"
                            step="1"
                            placeholder="Unesi bilo koji iznos"
                            value={amountInput}
                            onChange={(event) =>
                              setAmountInput(event.target.value)
                            }
                            aria-describedby={
                              error ? "withdrawal-error" : "amount-help"
                            }
                          />
                          <span className="amount-code">{currencyInput}</span>
                        </div>
                        <div
                          className="currency-select"
                          aria-label="Izaberi valutu"
                        >
                          {(["EUR", "RSD"] as const).map((currency) => (
                            <button
                              className={
                                currencyInput === currency
                                  ? "currency-option is-selected"
                                  : "currency-option"
                              }
                              type="button"
                              key={currency}
                              aria-pressed={currencyInput === currency}
                              onClick={() => setCurrencyInput(currency)}
                            >
                              {currency === "EUR" ? "€ EUR" : "дин. RSD"}
                            </button>
                          ))}
                        </div>
                        <div
                          className="quick-amounts"
                          aria-label="Brzi izbor iznosa"
                        >
                          {[100, 1000, 2000, 5000].map((amount) => (
                            <button
                              type="button"
                              className={
                                Number(amountInput) === amount
                                  ? "quick-amount is-picked"
                                  : "quick-amount"
                              }
                              key={amount}
                              aria-pressed={Number(amountInput) === amount}
                              onClick={() => {
                                setAmountInput(String(amount));
                                setError("");
                              }}
                            >
                              {currencyInput === "EUR" ? "€" : "дин."}
                              {amount.toLocaleString("sr-RS")}
                            </button>
                          ))}
                        </div>
                        {error && (
                          <p
                            className="form-error"
                            id="withdrawal-error"
                            role="alert"
                          >
                            {error}
                          </p>
                        )}
                        <button
                          className="primary-button dispense-button"
                          type="submit"
                        >
                          Podigni izmišljeni novac{" "}
                          <span aria-hidden="true">↗</span>
                        </button>
                        <p className="tiny-note" id="amount-help">
                          Unesi bilo koji pozitivan ceo broj. Bankomat nema
                          gornju granicu, a tvoj izmišljeni novčanik se ne žali.
                          {import.meta.env.VITE_AI_ADVICE_URL &&
                            " Iznos i valuta šalju se Cloudflare AI-ju radi predloga. Tvoje ime ostaje u ovom pregledaču."}
                        </p>
                      </form>
                    </div>
                  )}

                  {state.stage === "processing" && (
                    <div className="processing-panel screen-enter">
                      <div className="spinner" aria-hidden="true">
                        <span />
                      </div>
                      <p className="screen-kicker">SAMO TRENUTAK</p>
                      <h2>
                        Obrađujemo
                        <br />
                        tvoju odluku.
                      </h2>
                      <p className="processing-message" key={processingIndex}>
                        {processingMessages[processingIndex]}
                      </p>
                      <div className="progress-track">
                        <span />
                      </div>
                      <p className="tiny-note">
                        Naši mali računovođe rade na tome.
                      </p>
                    </div>
                  )}

                  {state.stage === "cash" && (
                    <div className="cash-panel screen-enter">
                      <p className="screen-kicker">
                        TRENUTAK SUMNJIVOG TRIJUMFA
                      </p>
                      <h2>
                        Keš, otprilike
                        <br />
                        stiže.
                      </h2>
                      <Bills currency={state.currency} />
                      <p className="dispensed-amount">
                        {formatCurrency(state.amount, state.currency)}
                      </p>
                      <p className="cash-caption">
                        ZA {state.name.toUpperCase()} · IZMIŠLJENI NOVAC
                      </p>
                    </div>
                  )}

                  {state.stage === "advice" && (
                    <div className="advice-panel screen-enter">
                      <div className="advice-stamp" aria-hidden="true">
                        SAVET
                        <br />
                        OTPRILIKE
                      </div>
                      <p className="screen-kicker">
                        PORUKA OD TVOG BUDUĆEG JA
                      </p>
                      <h2>
                        Lep potez,
                        <br />
                        {state.name.split(" ")[0]}.
                      </h2>
                      <div className="receipt">
                        <div className="receipt-edge" aria-hidden="true" />
                        <div className="receipt-heading">
                          <span>ŠTETA</span>
                          <strong>
                            {formatCurrency(state.amount, state.currency)}
                          </strong>
                        </div>
                        <p>{suggestion}</p>
                        <div className="receipt-foot">
                          {adviceSource === "ai"
                            ? "AI PREDLOG UŽIVO · SAMO ZABAVA"
                            : import.meta.env.VITE_AI_ADVICE_URL
                              ? "AI NIJE DOSTUPAN · LOKALNI PREDLOZI USKAČU"
                              : "LOKALNI PREDLOG · SAMO ZABAVA"}
                        </div>
                      </div>
                      <div className="advice-actions">
                        <button
                          className="primary-button"
                          type="button"
                          onClick={() => {
                            setAmountInput("100");
                            setCurrencyInput(state.currency);
                            setError("");
                            dispatch({ type: "WITHDRAW_AGAIN" });
                          }}
                        >
                          Napravi još jednu lošu odluku{" "}
                          <span aria-hidden="true">↗</span>
                        </button>
                        <button
                          className="text-button"
                          type="button"
                          onClick={startOver}
                        >
                          Počni ispočetka
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <div className="screen-footer">
                  <span>TVOJ NOVAC, TVOJA STVAR (NAVODNO)</span>
                  <span aria-hidden="true">✳</span>
                </div>
              </div>
            </div>
            <aside className="machine-controls" aria-label="Kontrole bankomata">
              <div className="control-label">
                PRITISNI DUGME
                <br />
                ZA SREĆU
              </div>
              <div className="button-grid" aria-hidden="true">
                {Array.from({ length: 9 }, (_, index) => (
                  <span key={index} />
                ))}
              </div>
              <div className="card-slot">
                <span
                  className={
                    state.stage === "card"
                      ? "slot-light is-active"
                      : "slot-light"
                  }
                />
                <i />
                <span>ULAZ ZA KARTICU</span>
              </div>
            </aside>
          </div>
          <div className="machine-bottom">
            <span className="bottom-led" />
            <span>NE UBACUJ PRAVU KARTICU</span>
            <span>OSN. NIKAD</span>
          </div>
        </div>
      </section>

      <footer className="page-footer">
        <span>NIJE BANKA. SIGURNO NIJE FINANSIJSKI SAVET.</span>
        <span>
          SAMO ZA IZMIŠLJENU POTROŠNJU <b>✳</b>
        </span>
      </footer>
    </main>
  );
}

export default App;

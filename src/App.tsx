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
  "Consulting your financial irresponsibility…",
  "Checking whether this is a good idea…",
  "Making your wallet nervous…",
  "Negotiating with your future self…",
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
      aria-label={`Virtual Bank of Bad Decisions card for ${name}`}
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
      <div className="card-brand">BANK OF BAD DECISIONS</div>
      <div className="card-name">{name}</div>
      <div className="card-foot">
        <span>QUESTIONABLE DEBIT</span>
        <span>∞ / ∞</span>
      </div>
    </div>
  );
}

function Bills({ currency }: { currency: Currency }) {
  const symbol = currency === "EUR" ? "€" : "$";
  return (
    <div
      className={`cash-fan cash-fan--${currency.toLowerCase()}`}
      aria-hidden="true"
    >
      {[0, 1, 2].map((bill) => (
        <div className={`bill bill--${bill + 1}`} key={bill}>
          <span>{symbol}</span>
          <i>
            GOOD
            <br />
            DECISIONS
            <br />
            NOT INCLUDED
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
  const [amountInput, setAmountInput] = useState("40");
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
        "Please enter your first and last name to personalize your card.",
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
      setError("Enter a positive whole number.");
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
    setAmountInput("40");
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
          <span>BANK OF BAD DECISIONS</span>
        </div>
        <button
          className="sound-toggle"
          type="button"
          onClick={handleSoundToggle}
          aria-pressed={soundEnabled}
          aria-label={
            soundEnabled
              ? "Mute optional sound effects"
              : "Enable optional sound effects"
          }
          title={soundEnabled ? "Sound on" : "Sound off"}
        >
          <span aria-hidden="true">{soundEnabled ? "♫" : "♪"}</span>
          <span>{soundEnabled ? "SOUND ON" : "SOUND OFF"}</span>
        </button>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">
          <span /> THE ATM FOR YOUR INNER IMPULSE BUYER
        </p>
        <h1 id="page-title">
          Your money.
          <br />
          <em>Your questionable decisions.</em>
        </h1>
      </section>

      <section className="atm-wrap" aria-label="Bank of Bad Decisions ATM">
        <div className="machine">
          <div className="machine-top">
            <div className="machine-brand">
              <span className="machine-symbol" aria-hidden="true">
                B<span>✳</span>D
              </span>
              <span>
                BANK OF
                <br />
                BAD DECISIONS
              </span>
            </div>
            <div className="machine-status">
              <span /> READY-ish
            </div>
          </div>
          <div className="machine-body">
            <div className="screen-frame">
              <div className="screen">
                <div className="screen-meta">
                  <span>
                    <i /> SECURELY UNSECURE
                  </span>
                  <span>NO. 00{state.stage === "welcome" ? "1" : "2"}</span>
                </div>
                <div
                  className="screen-content"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {state.stage === "welcome" && (
                    <div className="welcome-panel screen-enter">
                      <p className="screen-kicker">
                        A LITTLE FINANCIAL FANTASY
                      </p>
                      <h2>
                        Let's make it
                        <br />
                        personal.
                      </h2>
                      <p className="screen-copy">
                        First, tell us who we're enabling today.
                      </p>
                      <form
                        className="name-form"
                        onSubmit={handleCreateCard}
                        noValidate
                      >
                        <label>
                          <span>FIRST NAME</span>
                          <input
                            autoComplete="given-name"
                            value={firstName}
                            onChange={(event) =>
                              setFirstName(event.target.value)
                            }
                            placeholder="e.g. Milan"
                            maxLength={50}
                          />
                        </label>
                        <label>
                          <span>LAST NAME</span>
                          <input
                            autoComplete="family-name"
                            value={lastName}
                            onChange={(event) =>
                              setLastName(event.target.value)
                            }
                            placeholder="e.g. Tarot"
                            maxLength={50}
                          />
                        </label>
                        {error && (
                          <p className="form-error" role="alert">
                            {error}
                          </p>
                        )}
                        <button className="primary-button" type="submit">
                          Create my imaginary card{" "}
                          <span aria-hidden="true">↗</span>
                        </button>
                      </form>
                      <p className="tiny-note">
                        No real money. No real card. No real regrets (yet).
                      </p>
                    </div>
                  )}

                  {state.stage === "card" && (
                    <div className="card-panel screen-enter">
                      <p className="screen-kicker">
                        YOUR NEW FAVORITE BAD IDEA
                      </p>
                      <h2>
                        Looking good,
                        <br />
                        {state.name.split(" ")[0]}.
                      </h2>
                      <div className="card-preview">
                        <Card name={state.name} inserted />
                      </div>
                      <p className="screen-copy">
                        Your exclusive, completely imaginary debit card is
                        ready.
                      </p>
                      <button
                        className="primary-button"
                        type="button"
                        onClick={() => dispatch({ type: "CARD_INSERTED" })}
                      >
                        Insert card & continue <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  )}

                  {state.stage === "withdrawal" && (
                    <div className="withdraw-panel screen-enter">
                      <div className="welcome-back">
                        <p className="screen-kicker">
                          WELCOME BACK, {state.name.split(" ")[0].toUpperCase()}
                        </p>
                        <h2>
                          How much trouble
                          <br />
                          can we get into?
                        </h2>
                      </div>
                      <form onSubmit={handleWithdrawal} noValidate>
                        <div className="amount-label">
                          <label htmlFor="withdrawal-amount">
                            CUSTOM WITHDRAWAL AMOUNT
                          </label>
                          <span>NO UPPER LIMIT</span>
                        </div>
                        <div className="amount-input-wrap">
                          <span>{currencyInput === "EUR" ? "€" : "$"}</span>
                          <input
                            id="withdrawal-amount"
                            type="number"
                            inputMode="numeric"
                            step="1"
                            placeholder="Enter any amount"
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
                          aria-label="Select currency"
                        >
                          {(["EUR", "USD"] as const).map((currency) => (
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
                              {currency === "EUR" ? "€ EUR" : "$ USD"}
                            </button>
                          ))}
                        </div>
                        <div
                          className="quick-amounts"
                          aria-label="Quick amount"
                        >
                          {[20, 40, 80, 120].map((amount) => (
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
                              {currencyInput === "EUR" ? "€" : "$"}
                              {amount}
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
                          Withdraw imaginary cash{" "}
                          <span aria-hidden="true">↗</span>
                        </button>
                        <p className="tiny-note" id="amount-help">
                          Enter any positive whole number. The ATM has no upper
                          limit; your imaginary wallet has no complaints.
                          {import.meta.env.VITE_AI_ADVICE_URL &&
                            " Amount and currency are sent to Cloudflare AI for a suggestion. Your name stays in this browser."}
                        </p>
                      </form>
                    </div>
                  )}

                  {state.stage === "processing" && (
                    <div className="processing-panel screen-enter">
                      <div className="spinner" aria-hidden="true">
                        <span />
                      </div>
                      <p className="screen-kicker">PLEASE HOLD YOUR HORSES</p>
                      <h2>
                        Processing
                        <br />
                        your decision.
                      </h2>
                      <p className="processing-message" key={processingIndex}>
                        {processingMessages[processingIndex]}
                      </p>
                      <div className="progress-track">
                        <span />
                      </div>
                      <p className="tiny-note">
                        Our tiny accountants are on it.
                      </p>
                    </div>
                  )}

                  {state.stage === "cash" && (
                    <div className="cash-panel screen-enter">
                      <p className="screen-kicker">
                        A MOMENT OF QUESTIONABLE TRIUMPH
                      </p>
                      <h2>
                        Cash-ish
                        <br />
                        is on its way.
                      </h2>
                      <Bills currency={state.currency} />
                      <p className="dispensed-amount">
                        {formatCurrency(state.amount, state.currency)}
                      </p>
                      <p className="cash-caption">
                        FOR {state.name.toUpperCase()} · IMAGINARY TENDER
                      </p>
                    </div>
                  )}

                  {state.stage === "advice" && (
                    <div className="advice-panel screen-enter">
                      <div className="advice-stamp" aria-hidden="true">
                        ADVICE
                        <br />
                        ISH
                      </div>
                      <p className="screen-kicker">
                        A NOTE FROM YOUR FUTURE SELF
                      </p>
                      <h2>
                        Well played,
                        <br />
                        {state.name.split(" ")[0]}.
                      </h2>
                      <div className="receipt">
                        <div className="receipt-edge" aria-hidden="true" />
                        <div className="receipt-heading">
                          <span>THE DAMAGE</span>
                          <strong>
                            {formatCurrency(state.amount, state.currency)}
                          </strong>
                        </div>
                        <p>{suggestion}</p>
                        <div className="receipt-foot">
                          {adviceSource === "ai"
                            ? "LIVE AI SUGGESTION · JUST FOR FUN"
                            : import.meta.env.VITE_AI_ADVICE_URL
                              ? "AI UNAVAILABLE · LOCAL CATALOG TO THE RESCUE"
                              : "LOCAL CATALOG · JUST FOR FUN"}
                        </div>
                      </div>
                      <div className="advice-actions">
                        <button
                          className="primary-button"
                          type="button"
                          onClick={() => {
                            setAmountInput("40");
                            setCurrencyInput(state.currency);
                            setError("");
                            dispatch({ type: "WITHDRAW_AGAIN" });
                          }}
                        >
                          Make another bad decision{" "}
                          <span aria-hidden="true">↗</span>
                        </button>
                        <button
                          className="text-button"
                          type="button"
                          onClick={startOver}
                        >
                          Start over
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <div className="screen-footer">
                  <span>YOUR MONEY, YOUR BUSINESS (ALLEGEDLY)</span>
                  <span aria-hidden="true">✳</span>
                </div>
              </div>
            </div>
            <aside className="machine-controls" aria-label="ATM controls">
              <div className="control-label">
                PUSH BUTTON
                <br />
                FOR GOOD LUCK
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
                <span>CARD SLOT</span>
              </div>
            </aside>
          </div>
          <div className="machine-bottom">
            <span className="bottom-led" />
            <span>DO NOT INSERT YOUR ACTUAL CARD</span>
            <span>EST. NEVER</span>
          </div>
        </div>
      </section>

      <footer className="page-footer">
        <span>NOT A BANK. DEFINITELY NOT FINANCIAL ADVICE.</span>
        <span>
          MADE FOR IMAGINARY SPENDING ONLY <b>✳</b>
        </span>
      </footer>
    </main>
  );
}

export default App;

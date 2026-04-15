/**
 * DESIGN: Painel de Controle Operacional Dark HUD
 * Fundo: azul-marinho profundo | Ciano luminoso | Verde/Vermelho neon
 * Tipografia: Rajdhani (display) + JetBrains Mono (mono) + DM Sans (UI)
 * Cada portão tem 1 tag RFID associada; ao inserir a tag correta, a barreira abre por 3s
 */

import { useState, useEffect, useRef, useCallback } from "react";

// ── Configuração das Tags e Portões ──────────────────────────────────────────
const GATES = [
  {
    id: 1,
    label: "PORTÃO A",
    tag: "TAG-001",
    color: "cyan",
    colorClass: {
      border: "border-cyan-400",
      glow: "glow-cyan",
      text: "text-cyan-400",
      bg: "bg-cyan-400",
      bgLight: "bg-cyan-400/10",
      ring: "ring-cyan-400/40",
    },
  },
  {
    id: 2,
    label: "PORTÃO B",
    tag: "TAG-002",
    color: "violet",
    colorClass: {
      border: "border-violet-400",
      glow: "",
      text: "text-violet-400",
      bg: "bg-violet-400",
      bgLight: "bg-violet-400/10",
      ring: "ring-violet-400/40",
    },
  },
  {
    id: 3,
    label: "PORTÃO C",
    tag: "TAG-003",
    color: "amber",
    colorClass: {
      border: "border-amber-400",
      glow: "glow-amber",
      text: "text-amber-400",
      bg: "bg-amber-400",
      bgLight: "bg-amber-400/10",
      ring: "ring-amber-400/40",
    },
  },
];

type GateStatus = "closed" | "opening" | "open" | "closing" | "error";

interface GateState {
  status: GateStatus;
  passCount: number;
  lastTag: string | null;
  flashClass: string;
}

interface LogEntry {
  id: number;
  time: string;
  message: string;
  type: "success" | "error" | "info";
  gate?: string;
}

// ── Componente de Barreira SVG ────────────────────────────────────────────────
function Barrier({ isOpen, color }: { isOpen: boolean; color: string }) {
  const colorMap: Record<string, string> = {
    cyan: "#22d3ee",
    violet: "#a78bfa",
    amber: "#fbbf24",
  };
  const c = colorMap[color] ?? "#22d3ee";

  return (
    <div className="relative flex items-end justify-start" style={{ height: 80, width: "100%" }}>
      {/* Poste */}
      <div
        className="absolute left-4 bottom-0 rounded-sm"
        style={{
          width: 10,
          height: 60,
          background: `linear-gradient(180deg, ${c}cc 0%, ${c}44 100%)`,
          boxShadow: `0 0 8px ${c}66`,
        }}
      />
      {/* Braço da barreira */}
      <div
        className="absolute"
        style={{
          left: 14,
          bottom: 58,
          width: "calc(100% - 24px)",
          height: 8,
          transformOrigin: "left center",
          transform: isOpen ? "rotate(-90deg)" : "rotate(0deg)",
          transition: isOpen
            ? "transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)"
            : "transform 0.5s ease-in-out",
          background: `repeating-linear-gradient(90deg, ${c} 0px, ${c} 16px, ${c}33 16px, ${c}33 24px)`,
          borderRadius: 4,
          boxShadow: `0 0 10px ${c}88`,
        }}
      />
      {/* Piso */}
      <div
        className="absolute bottom-0 left-0 right-0"
        style={{
          height: 4,
          background: `linear-gradient(90deg, transparent, ${c}44, transparent)`,
          borderRadius: 2,
        }}
      />
    </div>
  );
}

// ── Componente de LED de Status ───────────────────────────────────────────────
function StatusLED({ status, color }: { status: GateStatus; color: string }) {
  const colorMap: Record<string, { on: string; off: string }> = {
    cyan: { on: "#22d3ee", off: "#0e4a55" },
    violet: { on: "#a78bfa", off: "#2d1f5e" },
    amber: { on: "#fbbf24", off: "#4a3200" },
  };
  const c = colorMap[color] ?? colorMap.cyan;

  const isActive = status === "open" || status === "opening";
  const isError = status === "error";
  const ledColor = isError ? "#f87171" : isActive ? c.on : c.off;
  const shouldPulse = isActive || isError;

  return (
    <div className="flex items-center gap-2">
      <div
        className={shouldPulse ? "led-pulse" : ""}
        style={{
          width: 10,
          height: 10,
          borderRadius: "50%",
          background: ledColor,
          boxShadow: shouldPulse ? `0 0 8px ${ledColor}, 0 0 16px ${ledColor}66` : "none",
          transition: "background 0.3s, box-shadow 0.3s",
        }}
      />
      <span
        className="font-mono text-xs uppercase tracking-widest"
        style={{ color: ledColor, fontFamily: "'JetBrains Mono', monospace", fontSize: 10 }}
      >
        {status === "closed" && "FECHADO"}
        {status === "opening" && "ABRINDO"}
        {status === "open" && "ABERTO"}
        {status === "closing" && "FECHANDO"}
        {status === "error" && "INVÁLIDO"}
      </span>
    </div>
  );
}

// ── Componente do Carro ───────────────────────────────────────────────────────
function CarIcon({ passing }: { passing: boolean }) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
      style={{ zIndex: 10 }}
    >
      {passing && (
        <div className="car-passing">
          <img
            src="https://d2xsxph8kpxj0f.cloudfront.net/310519663559519692/emzY2bKLtKDkgKtF4btkXT/pedagio-car-AbHdvqFjwXL9ojF3RZo2t3.webp"
            alt="Carro passando"
            style={{ width: 48, height: 48, objectFit: "contain", filter: "drop-shadow(0 0 8px #22d3ee88)" }}
          />
        </div>
      )}
    </div>
  );
}

// ── Componente do Portão ──────────────────────────────────────────────────────
function GateCard({
  gate,
  state,
}: {
  gate: (typeof GATES)[0];
  state: GateState;
}) {
  const isOpen = state.status === "open" || state.status === "opening";
  const isError = state.status === "error";
  const { colorClass } = gate;

  return (
    <div
      className={`relative rounded-xl border-2 overflow-hidden transition-all duration-300 ${colorClass.border} ${isOpen ? colorClass.glow : ""} ${isError ? "shake" : ""} ${state.flashClass}`}
      style={{
        background: "oklch(0.13 0.025 240)",
        minHeight: 280,
      }}
    >
      {/* Scanlines overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "repeating-linear-gradient(0deg, transparent, transparent 2px, oklch(0 0 0 / 0.04) 2px, oklch(0 0 0 / 0.04) 4px)",
          zIndex: 2,
        }}
      />

      {/* Car passing overlay */}
      <CarIcon passing={state.status === "open"} />

      {/* Header do portão */}
      <div className={`flex items-center justify-between px-4 pt-4 pb-2 border-b ${colorClass.border} border-opacity-30`} style={{ borderBottomColor: "oklch(0.25 0.04 240)" }}>
        <div>
          <h2
            className={`font-bold uppercase tracking-widest ${colorClass.text}`}
            style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: 18, letterSpacing: "0.15em" }}
          >
            {gate.label}
          </h2>
          <p
            className="text-xs mt-0.5"
            style={{ color: "oklch(0.55 0.03 220)", fontFamily: "'JetBrains Mono', monospace" }}
          >
            TAG: {gate.tag}
          </p>
        </div>
        <StatusLED status={state.status} color={gate.color} />
      </div>

      {/* Visualização da barreira */}
      <div
        className={`relative mx-4 my-4 rounded-lg p-3 ${colorClass.bgLight}`}
        style={{ minHeight: 120 }}
      >
        {/* Fundo de pista */}
        <div
          className="absolute inset-0 rounded-lg overflow-hidden"
          style={{
            background: "oklch(0.09 0.02 240)",
          }}
        >
          {/* Faixas de pista */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              style={{
                width: "100%",
                height: 2,
                background: "repeating-linear-gradient(90deg, oklch(0.4 0.04 60) 0px, oklch(0.4 0.04 60) 12px, transparent 12px, transparent 20px)",
              }}
            />
          </div>
        </div>

        {/* Barreira */}
        <div className="relative z-10">
          <Barrier isOpen={isOpen} color={gate.color} />
        </div>
      </div>

      {/* Contador de passagens */}
      <div className="px-4 pb-4">
        <div
          className={`flex items-center justify-between rounded-lg px-3 py-2 ${colorClass.bgLight}`}
          style={{ border: `1px solid oklch(0.25 0.04 240)` }}
        >
          <span className="text-xs" style={{ color: "oklch(0.55 0.03 220)", fontFamily: "'DM Sans', sans-serif" }}>
            Passagens
          </span>
          <span
            className={`font-bold ${colorClass.text}`}
            style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 20 }}
          >
            {String(state.passCount).padStart(4, "0")}
          </span>
        </div>
        {state.lastTag && (
          <p
            className="text-xs mt-2 text-center"
            style={{ color: "oklch(0.55 0.03 220)", fontFamily: "'JetBrains Mono', monospace" }}
          >
            Última: {state.lastTag}
          </p>
        )}
      </div>
    </div>
  );
}

// ── Página Principal ──────────────────────────────────────────────────────────
export default function Home() {
  const [tagInput, setTagInput] = useState("");
  const [gateStates, setGateStates] = useState<Record<number, GateState>>({
    1: { status: "closed", passCount: 0, lastTag: null, flashClass: "" },
    2: { status: "closed", passCount: 0, lastTag: null, flashClass: "" },
    3: { status: "closed", passCount: 0, lastTag: null, flashClass: "" },
  });
  const [log, setLog] = useState<LogEntry[]>([
    {
      id: 0,
      time: new Date().toLocaleTimeString("pt-BR"),
      message: "Sistema de pedágio iniciado. Aguardando leitura de tags.",
      type: "info",
    },
  ]);
  const [logCounter, setLogCounter] = useState(1);
  const [inputShake, setInputShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const timerRefs = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  const addLog = useCallback(
    (message: string, type: LogEntry["type"], gate?: string) => {
      setLogCounter((c) => {
        const newId = c;
        setLog((prev) => [
          {
            id: newId,
            time: new Date().toLocaleTimeString("pt-BR"),
            message,
            type,
            gate,
          },
          ...prev.slice(0, 49),
        ]);
        return c + 1;
      });
    },
    []
  );

  const handleTagSubmit = useCallback(() => {
    const tag = tagInput.trim().toUpperCase();
    if (!tag) return;

    setTagInput("");

    const matchedGate = GATES.find((g) => g.tag === tag);

    if (matchedGate) {
      const gateId = matchedGate.id;

      // Cancela timer anterior se existir
      if (timerRefs.current[gateId]) {
        clearTimeout(timerRefs.current[gateId]);
      }

      // Abre o portão
      setGateStates((prev) => ({
        ...prev,
        [gateId]: {
          ...prev[gateId],
          status: "open",
          passCount: prev[gateId].passCount + 1,
          lastTag: tag,
          flashClass: "flash-success",
        },
      }));

      addLog(`Tag ${tag} reconhecida — ${matchedGate.label} aberto.`, "success", matchedGate.label);

      // Remove flash após animação
      setTimeout(() => {
        setGateStates((prev) => ({
          ...prev,
          [gateId]: { ...prev[gateId], flashClass: "" },
        }));
      }, 800);

      // Fecha após 3 segundos
      timerRefs.current[gateId] = setTimeout(() => {
        setGateStates((prev) => ({
          ...prev,
          [gateId]: { ...prev[gateId], status: "closing" },
        }));
        setTimeout(() => {
          setGateStates((prev) => ({
            ...prev,
            [gateId]: { ...prev[gateId], status: "closed" },
          }));
          addLog(`${matchedGate.label} fechado automaticamente.`, "info", matchedGate.label);
        }, 600);
      }, 3000);
    } else {
      // Tag inválida
      setInputShake(true);
      setTimeout(() => setInputShake(false), 500);

      addLog(`Tag "${tag}" não reconhecida — acesso negado.`, "error");

      // Flash de erro em todos os portões que estão fechados
      setGateStates((prev) => {
        const next = { ...prev };
        GATES.forEach((g) => {
          if (next[g.id].status === "closed") {
            next[g.id] = { ...next[g.id], status: "error", flashClass: "flash-error" };
          }
        });
        return next;
      });

      setTimeout(() => {
        setGateStates((prev) => {
          const next = { ...prev };
          GATES.forEach((g) => {
            if (next[g.id].status === "error") {
              next[g.id] = { ...next[g.id], status: "closed", flashClass: "" };
            }
          });
          return next;
        });
      }, 700);
    }
  }, [tagInput, addLog]);

  // Auto-scroll do log
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = 0;
    }
  }, [log]);

  // Foca no input ao carregar
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const totalPasses = Object.values(gateStates).reduce((sum, g) => sum + g.passCount, 0);
  const openGates = Object.values(gateStates).filter((g) => g.status === "open" || g.status === "opening").length;

  return (
    <div
      className="min-h-screen relative overflow-hidden"
      style={{
        background: "oklch(0.10 0.025 240)",
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      {/* Background image */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `url(https://d2xsxph8kpxj0f.cloudfront.net/310519663559519692/emzY2bKLtKDkgKtF4btkXT/pedagio-bg-T4WxZ9XmKcdYkXkJXbDb3V.webp)`,
          backgroundSize: "cover",
          backgroundPosition: "center bottom",
          opacity: 0.12,
        }}
      />

      {/* Grid overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(oklch(0.72 0.18 195 / 0.04) 1px, transparent 1px),
            linear-gradient(90deg, oklch(0.72 0.18 195 / 0.04) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative z-10 container py-6">
        {/* ── Header / Status Bar ─────────────────────────────────────────── */}
        <header className="mb-8">
          <div
            className="flex items-center justify-between rounded-xl px-5 py-3 border"
            style={{
              background: "oklch(0.13 0.025 240 / 0.9)",
              borderColor: "oklch(0.25 0.04 240)",
              backdropFilter: "blur(8px)",
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex items-center justify-center rounded-lg"
                style={{
                  width: 40,
                  height: 40,
                  background: "oklch(0.72 0.18 195 / 0.15)",
                  border: "1px solid oklch(0.72 0.18 195 / 0.4)",
                }}
              >
                {/* Ícone de pedágio */}
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="11" width="18" height="2" rx="1" fill="#22d3ee" />
                  <rect x="7" y="5" width="2" height="8" rx="1" fill="#22d3ee" />
                  <rect x="15" y="5" width="2" height="8" rx="1" fill="#22d3ee" />
                  <rect x="4" y="16" width="16" height="3" rx="1" fill="#22d3ee" opacity="0.5" />
                </svg>
              </div>
              <div>
                <h1
                  className="font-bold uppercase tracking-widest text-white"
                  style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: 20, letterSpacing: "0.2em" }}
                >
                  Sistema de Pedágio
                </h1>
                <p className="text-xs" style={{ color: "oklch(0.55 0.03 220)", fontFamily: "'JetBrains Mono', monospace" }}>
                  CONTROLE DE PORTÕES — v2.4.1
                </p>
              </div>
            </div>

            {/* Métricas rápidas */}
            <div className="hidden sm:flex items-center gap-6">
              <div className="text-center">
                <p className="text-xs" style={{ color: "oklch(0.55 0.03 220)" }}>Total Passagens</p>
                <p
                  className="font-bold text-cyan-400"
                  style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 18 }}
                >
                  {String(totalPasses).padStart(6, "0")}
                </p>
              </div>
              <div
                className="w-px h-8"
                style={{ background: "oklch(0.25 0.04 240)" }}
              />
              <div className="text-center">
                <p className="text-xs" style={{ color: "oklch(0.55 0.03 220)" }}>Portões Abertos</p>
                <p
                  className={`font-bold ${openGates > 0 ? "text-green-400" : "text-slate-400"}`}
                  style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 18 }}
                >
                  {openGates} / 3
                </p>
              </div>
              <div
                className="w-px h-8"
                style={{ background: "oklch(0.25 0.04 240)" }}
              />
              {/* Status online */}
              <div className="flex items-center gap-2">
                <div
                  className="led-pulse"
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "#4ade80",
                    boxShadow: "0 0 6px #4ade80, 0 0 12px #4ade8066",
                  }}
                />
                <span className="text-xs text-green-400" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                  ONLINE
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* ── Tags de Referência ──────────────────────────────────────────── */}
        <div
          className="mb-6 rounded-xl px-5 py-3 border flex flex-wrap gap-4 items-center"
          style={{
            background: "oklch(0.13 0.025 240 / 0.8)",
            borderColor: "oklch(0.25 0.04 240)",
          }}
        >
          <span className="text-xs uppercase tracking-widest" style={{ color: "oklch(0.55 0.03 220)", fontFamily: "'Rajdhani', sans-serif", letterSpacing: "0.15em" }}>
            Tags Cadastradas:
          </span>
          {GATES.map((g) => (
            <button
              key={g.id}
              onClick={() => setTagInput(g.tag)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all hover:scale-105 active:scale-95 ${g.colorClass.bgLight} ${g.colorClass.text} ${g.colorClass.border} border`}
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
              title={`Clique para preencher a tag do ${g.label}`}
            >
              {g.tag} → {g.label}
            </button>
          ))}
          <span className="text-xs ml-auto" style={{ color: "oklch(0.45 0.03 220)", fontFamily: "'DM Sans', sans-serif" }}>
            Clique para preencher automaticamente
          </span>
        </div>

        {/* ── Grid de Portões ─────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
          {GATES.map((gate) => (
            <GateCard key={gate.id} gate={gate} state={gateStates[gate.id]} />
          ))}
        </div>

        {/* ── Painel de Input de Tag ──────────────────────────────────────── */}
        <div
          className="rounded-xl border p-5 mb-6"
          style={{
            background: "oklch(0.13 0.025 240 / 0.9)",
            borderColor: "oklch(0.25 0.04 240)",
            backdropFilter: "blur(8px)",
          }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#22d3ee",
                boxShadow: "0 0 6px #22d3ee",
              }}
              className="led-pulse"
            />
            <span
              className="text-xs uppercase tracking-widest text-cyan-400"
              style={{ fontFamily: "'Rajdhani', sans-serif", letterSpacing: "0.2em" }}
            >
              Leitor de Tag RFID
            </span>
          </div>

          <div className={`flex gap-3 ${inputShake ? "shake" : ""}`}>
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && handleTagSubmit()}
                placeholder="Aproxime a tag ou digite o código..."
                className="w-full rounded-lg px-4 py-3 text-sm outline-none transition-all"
                style={{
                  background: "oklch(0.09 0.02 240)",
                  border: "1px solid oklch(0.30 0.06 195)",
                  color: "#22d3ee",
                  fontFamily: "'JetBrains Mono', monospace",
                  letterSpacing: "0.05em",
                  caretColor: "#22d3ee",
                  boxShadow: "0 0 0 0 transparent",
                }}
                onFocus={(e) => {
                  e.target.style.boxShadow = "0 0 0 2px oklch(0.72 0.18 195 / 0.4), 0 0 12px oklch(0.72 0.18 195 / 0.2)";
                  e.target.style.borderColor = "#22d3ee";
                }}
                onBlur={(e) => {
                  e.target.style.boxShadow = "0 0 0 0 transparent";
                  e.target.style.borderColor = "oklch(0.30 0.06 195)";
                }}
              />
              {/* Ícone de RFID */}
              <div
                className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "oklch(0.45 0.06 195)" }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M6 12a6 6 0 0 0 12 0" />
                  <path d="M3 12a9 9 0 0 0 18 0" />
                  <circle cx="12" cy="12" r="1" fill="currentColor" />
                </svg>
              </div>
            </div>
            <button
              onClick={handleTagSubmit}
              className="px-6 py-3 rounded-lg font-semibold text-sm uppercase tracking-widest transition-all hover:scale-105 active:scale-95"
              style={{
                background: "oklch(0.72 0.18 195 / 0.15)",
                border: "1px solid oklch(0.72 0.18 195 / 0.5)",
                color: "#22d3ee",
                fontFamily: "'Rajdhani', sans-serif",
                letterSpacing: "0.15em",
                boxShadow: "0 0 12px oklch(0.72 0.18 195 / 0.2)",
              }}
              onMouseEnter={(e) => {
                (e.target as HTMLButtonElement).style.background = "oklch(0.72 0.18 195 / 0.25)";
                (e.target as HTMLButtonElement).style.boxShadow = "0 0 16px oklch(0.72 0.18 195 / 0.4)";
              }}
              onMouseLeave={(e) => {
                (e.target as HTMLButtonElement).style.background = "oklch(0.72 0.18 195 / 0.15)";
                (e.target as HTMLButtonElement).style.boxShadow = "0 0 12px oklch(0.72 0.18 195 / 0.2)";
              }}
            >
              Verificar
            </button>
          </div>

          <p className="text-xs mt-2" style={{ color: "oklch(0.45 0.03 220)", fontFamily: "'DM Sans', sans-serif" }}>
            Pressione <kbd className="px-1.5 py-0.5 rounded text-xs" style={{ background: "oklch(0.17 0.025 240)", border: "1px solid oklch(0.25 0.04 240)", color: "oklch(0.7 0.03 220)", fontFamily: "'JetBrains Mono', monospace" }}>Enter</kbd> para confirmar a leitura
          </p>
        </div>

        {/* ── Log de Eventos ──────────────────────────────────────────────── */}
        <div
          className="rounded-xl border overflow-hidden"
          style={{
            background: "oklch(0.13 0.025 240 / 0.9)",
            borderColor: "oklch(0.25 0.04 240)",
          }}
        >
          <div
            className="flex items-center justify-between px-5 py-3 border-b"
            style={{ borderColor: "oklch(0.25 0.04 240)" }}
          >
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              <span
                className="text-xs uppercase tracking-widest text-cyan-400"
                style={{ fontFamily: "'Rajdhani', sans-serif", letterSpacing: "0.2em" }}
              >
                Log de Eventos
              </span>
            </div>
            <span
              className="text-xs"
              style={{ color: "oklch(0.45 0.03 220)", fontFamily: "'JetBrains Mono', monospace" }}
            >
              {log.length} registros
            </span>
          </div>

          <div
            ref={logRef}
            className="overflow-y-auto"
            style={{ maxHeight: 200 }}
          >
            {log.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start gap-3 px-5 py-2 border-b slide-up"
                style={{
                  borderColor: "oklch(0.18 0.025 240)",
                  background:
                    entry.type === "success"
                      ? "oklch(0.65 0.22 145 / 0.05)"
                      : entry.type === "error"
                      ? "oklch(0.65 0.22 25 / 0.05)"
                      : "transparent",
                }}
              >
                <span
                  className="shrink-0 text-xs mt-0.5"
                  style={{
                    color: "oklch(0.45 0.03 220)",
                    fontFamily: "'JetBrains Mono', monospace",
                    minWidth: 70,
                  }}
                >
                  {entry.time}
                </span>
                <span
                  className="shrink-0 w-1.5 h-1.5 rounded-full mt-1.5"
                  style={{
                    background:
                      entry.type === "success"
                        ? "#4ade80"
                        : entry.type === "error"
                        ? "#f87171"
                        : "#22d3ee",
                    boxShadow:
                      entry.type === "success"
                        ? "0 0 4px #4ade80"
                        : entry.type === "error"
                        ? "0 0 4px #f87171"
                        : "0 0 4px #22d3ee",
                  }}
                />
                <span
                  className="text-xs"
                  style={{
                    color:
                      entry.type === "success"
                        ? "#4ade80"
                        : entry.type === "error"
                        ? "#f87171"
                        : "oklch(0.7 0.03 220)",
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  {entry.gate && (
                    <span
                      className="font-semibold mr-1"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      [{entry.gate}]
                    </span>
                  )}
                  {entry.message}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 text-center">
          <p className="text-xs" style={{ color: "oklch(0.35 0.03 220)", fontFamily: "'JetBrains Mono', monospace" }}>
            SISTEMA DE CONTROLE DE PEDÁGIO © 2026 — RFID GATE CONTROLLER v2.4.1
          </p>
        </div>
      </div>
    </div>
  );
}

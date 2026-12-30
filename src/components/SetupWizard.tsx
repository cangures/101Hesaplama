import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RotateCcw,
  Users,
  User,
  Table2,
  ClipboardCheck,
  Download,
} from 'lucide-react';
import {
  GameConfig,
  GameMode,
  GameType,
  LEDGER_MODE_LABELS,
  LedgerMode,
  RoundsPerSet,
  SCORING_SYSTEM_LABELS,
  SET_SYSTEM_LABELS,
  ScoringSystem,
  SetSystem,
} from '../types/game';
import { getDefaultParticipants } from '../utils/scoring';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SetupWizardProps {
  initialConfig: GameConfig;
  canResume: boolean;
  onResume: () => void;
  onStartGame: (config: GameConfig) => void;
}

const STEPS = [
  { id: 0, label: 'Mod & Defter' },
  { id: 1, label: 'Kurallar' },
  { id: 2, label: 'Set & El' },
  { id: 3, label: 'Oyuncular' },
] as const;

const ROUND_OPTIONS: { value: RoundsPerSet; label: string }[] = [
  { value: 3, label: '3 El' },
  { value: 5, label: '5 El' },
  { value: 7, label: '7 El' },
  { value: 9, label: '9 El' },
  { value: 11, label: '11 El' },
  { value: null, label: 'Serbest' },
];

const SET_SYSTEM_OPTIONS: { value: SetSystem; label: string; desc: string }[] = [
  { value: 'single', label: 'Tek Set', desc: 'Tek set sonunda maç biter.' },
  { value: 'bo3', label: 'Best of 3', desc: '3 setten 2 seti alan kazanır.' },
  { value: 'bo5', label: 'Best of 5', desc: '5 setten 3 seti alan kazanır.' },
  { value: 'bo7', label: 'Best of 7', desc: '7 setten 4 seti alan kazanır.' },
];

export const SetupWizard: React.FC<SetupWizardProps> = ({
  initialConfig,
  canResume,
  onResume,
  onStartGame,
}) => {
  const [step, setStep] = useState(0);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [config, setConfig] = useState<GameConfig>(() => ({
    ...initialConfig,
    ledgerMode: initialConfig.ledgerMode ?? 'guided',
    scoringSystem: initialConfig.scoringSystem ?? 'klasik',
    rules: { ...initialConfig.rules },
    participants: initialConfig.participants.map((p, idx) => ({
      ...p,
      members:
        initialConfig.mode === 'pairs'
          ? [
              p.members?.[0] ?? `Oyuncu ${idx * 2 + 1}`,
              p.members?.[1] ?? `Oyuncu ${idx * 2 + 2}`,
            ]
          : undefined,
    })),
  }));

  const setMode = (mode: GameMode) => {
    if (mode === config.mode) return;
    setConfig((prev) => ({
      ...prev,
      mode,
      participants: getDefaultParticipants(mode),
    }));
  };

  const setLedgerMode = (ledgerMode: LedgerMode) => {
    setConfig((prev) => ({ ...prev, ledgerMode }));
  };

  const setScoringSystem = (scoringSystem: ScoringSystem) => {
    setConfig((prev) => ({ ...prev, scoringSystem }));
  };

  const setGameType = (gameType: GameType) => {
    setConfig((prev) => ({ ...prev, gameType }));
  };

  const toggleRule = (key: keyof GameConfig['rules']) => {
    setConfig((prev) => ({
      ...prev,
      rules: { ...prev.rules, [key]: !prev.rules[key] },
    }));
  };

  const setRoundsPerSet = (roundsPerSet: RoundsPerSet) => {
    setConfig((prev) => ({
      ...prev,
      roundsPerSet,
      setSystem: roundsPerSet === null ? 'single' : prev.setSystem,
    }));
  };

  const setSetSystem = (setSystem: SetSystem) => {
    setConfig((prev) => ({ ...prev, setSystem }));
  };

  const updatePlayerName = (index: number, value: string) => {
    setConfig((prev) => {
      const next = [...prev.participants];
      next[index] = { ...next[index], name: value };
      return { ...prev, participants: next };
    });
  };

  const updateMemberName = (pairIndex: number, memberIndex: 0 | 1, value: string) => {
    setConfig((prev) => {
      const next = [...prev.participants];
      const currentMembers: [string, string] = next[pairIndex].members
        ? ([...next[pairIndex].members] as [string, string])
        : ['', ''];
      currentMembers[memberIndex] = value;
      const m1 = currentMembers[0].trim() || `Oyuncu ${pairIndex * 2 + 1}`;
      const m2 = currentMembers[1].trim() || `Oyuncu ${pairIndex * 2 + 2}`;
      next[pairIndex] = {
        ...next[pairIndex],
        members: currentMembers,
        name: `${m1} / ${m2}`,
      };
      return { ...prev, participants: next };
    });
  };

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      onStartGame(config);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const activeRuleSummary = [
    config.rules.okeyFinishDouble
      ? config.scoringSystem === 'bizim'
        ? 'Okeyle bitiş 0 / diğerleri x2'
        : 'Okeyle bitiş -101 / x2'
      : null,
    config.rules.eldenFinishDouble
      ? config.scoringSystem === 'bizim'
        ? 'Elden bitiş 0 / diğerleri x2'
        : 'Elden bitiş -202 / x2'
      : null,
    config.rules.doubleOpenPenalty ? 'Çift açma x2' : null,
  ].filter(Boolean) as string[];

  return (
    <div className="min-h-dvh bg-[#FAF9F6] text-[#18181B] flex flex-col">
      {/* Compact top header */}
      <header className="w-full border-b border-[#E4E0D8] bg-[#FAF9F6]/95 backdrop-blur-sm sticky top-0 z-20 pt-safe">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="101 Yazboz"
              className="w-8 h-8 rounded-lg object-cover shrink-0"
            />
            <h1
              className="text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              101 Yazboz
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5953] hover:text-[#18181B] border border-[#E4E0D8] bg-white px-2.5 min-h-[36px] rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Yükle</span>
              </button>
            )}

            {canResume && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#156B47] hover:text-[#0F5336] px-2.5 min-h-[40px] rounded-lg hover:bg-[#ECF6F0] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Oyuna Dön</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-28 lg:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left column: Stepper & Active Step */}
          <div className="lg:col-span-7">
            <div className="mb-6">
              <p className="text-xs font-medium text-[#8A867E] mb-1">
                Adım {step + 1} / {STEPS.length}
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B]"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                {step === 0 && 'Oyun modu ve defter tipi'}
                {step === 1 && 'Katlama ve ceza kuralları'}
                {step === 2 && 'Set ve el ayarı'}
                {step === 3 && 'Oyuncu isimleri'}
              </h2>
            </div>

            {/* Interactive horizontal stepper */}
            <nav
              aria-label="Kurulum adımları"
              className="grid grid-cols-4 gap-1 p-1 bg-[#F3F1EC] rounded-xl mb-6"
            >
              {STEPS.map((s) => {
                const isActive = step === s.id;
                const isPast = s.id < step;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStep(s.id)}
                    className={`min-h-[42px] px-1.5 rounded-lg text-[11px] sm:text-sm font-medium transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                      isActive
                        ? 'bg-white text-[#18181B] shadow-xs'
                        : isPast
                          ? 'text-[#156B47] hover:bg-white/60'
                          : 'text-[#5C5953] hover:text-[#18181B]'
                    }`}
                  >
                    {isPast && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{s.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Step card */}
            <section className="bg-white border border-[#E4E0D8] rounded-2xl p-5 sm:p-6">
              {step === 0 && (
                <div className="space-y-6">
                  {/* Defter Tipi: Rehberli vs Serbest Defter (Excel) */}
                  <div>
                    <p className="text-sm font-medium text-[#5C5953] mb-2.5">Defter Tipi</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setLedgerMode('guided')}
                        className={`text-left p-4 rounded-xl border transition-colors min-h-[78px] flex items-start gap-3 ${
                          config.ledgerMode === 'guided'
                            ? 'border-[#156B47] bg-[#ECF6F0]/60'
                            : 'border-[#E4E0D8] hover:border-[#D1CBC0] bg-white'
                        }`}
                      >
                        <ClipboardCheck
                          className={`w-5 h-5 mt-0.5 shrink-0 ${
                            config.ledgerMode === 'guided'
                              ? 'text-[#156B47]'
                              : 'text-[#5C5953]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-sm sm:text-base font-semibold text-[#18181B]">
                            Rehberli Mod
                          </div>
                          <p className="text-xs text-[#5C5953] mt-0.5">
                            Ceza/bitiş yardımcılarıyla otomatik hesaplar.
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setLedgerMode('manual')}
                        className={`text-left p-4 rounded-xl border transition-colors min-h-[78px] flex items-start gap-3 ${
                          config.ledgerMode === 'manual'
                            ? 'border-[#156B47] bg-[#ECF6F0]/60'
                            : 'border-[#E4E0D8] hover:border-[#D1CBC0] bg-white'
                        }`}
                      >
                        <Table2
                          className={`w-5 h-5 mt-0.5 shrink-0 ${
                            config.ledgerMode === 'manual'
                              ? 'text-[#156B47]'
                              : 'text-[#5C5953]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-sm sm:text-base font-semibold text-[#18181B]">
                            Serbest Defter (Excel)
                          </div>
                          <p className="text-xs text-[#5C5953] mt-0.5">
                            Soru sormaz; hücrelere ve cezalara direkt yazarsın.
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Oyun Modu */}
                  <div className="border-t border-[#E4E0D8] pt-5">
                    <p className="text-sm font-medium text-[#5C5953] mb-2.5">Oyun Modu</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setMode('pairs')}
                        className={`text-left p-3.5 rounded-xl border transition-colors min-h-[68px] flex items-center gap-3 ${
                          config.mode === 'pairs'
                            ? 'border-[#156B47] bg-[#ECF6F0]/60'
                            : 'border-[#E4E0D8] hover:border-[#D1CBC0] bg-white'
                        }`}
                      >
                        <Users
                          className={`w-5 h-5 shrink-0 ${
                            config.mode === 'pairs' ? 'text-[#156B47]' : 'text-[#5C5953]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-base font-semibold text-[#18181B]">Eşli</div>
                          <div className="text-[11px] text-[#5C5953]">2 çift · 4 kişi</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMode('singles')}
                        className={`text-left p-3.5 rounded-xl border transition-colors min-h-[68px] flex items-center gap-3 ${
                          config.mode === 'singles'
                            ? 'border-[#156B47] bg-[#ECF6F0]/60'
                            : 'border-[#E4E0D8] hover:border-[#D1CBC0] bg-white'
                        }`}
                      >
                        <User
                          className={`w-5 h-5 shrink-0 ${
                            config.mode === 'singles' ? 'text-[#156B47]' : 'text-[#5C5953]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-base font-semibold text-[#18181B]">Tekli</div>
                          <div className="text-[11px] text-[#5C5953]">4 kişi tek</div>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Puanlama Sistemi */}
                  <div className="border-t border-[#E4E0D8] pt-5">
                    <p className="text-sm font-medium text-[#5C5953] mb-2.5">Puanlama Sistemi</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(
                        [
                          {
                            value: 'klasik',
                            title: 'Klasik Sistem',
                            desc: 'Bitiş -101 / -202',
                          },
                          {
                            value: 'bizim',
                            title: 'Bizim Sistem',
                            desc: 'Biten 0 puan alır',
                          },
                        ] as const
                      ).map((opt) => {
                        const active = config.scoringSystem === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setScoringSystem(opt.value)}
                            className={`text-left p-3.5 rounded-xl border transition-colors min-h-[64px] ${
                              active
                                ? 'border-[#156B47] bg-[#ECF6F0]/60'
                                : 'border-[#E4E0D8] hover:border-[#D1CBC0] bg-white'
                            }`}
                          >
                            <div className="text-sm sm:text-base font-semibold text-[#18181B]">
                              {opt.title}
                            </div>
                            <p className="text-[11px] text-[#5C5953] mt-0.5">{opt.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  {config.ledgerMode === 'manual' && (
                    <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E4E0D8] text-xs text-[#5C5953]">
                      Serbest Defter modunda tüm sayıları hücrelere kendiniz girersiniz. Bu ayarlar yalnızca özet bilgisi içindir.
                    </div>
                  )}

                  {/* Katlama */}
                  <div>
                    <p className="text-sm font-medium text-[#5C5953] mb-2.5">Katlama</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(
                        [
                          { value: 'katlamasiz', title: 'Katlamasız', desc: 'Sabit 101 açılış' },
                          { value: 'katlamali', title: 'Katlamalı', desc: 'Açmayan +202 / +404' },
                        ] as const
                      ).map((opt) => {
                        const active = config.gameType === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setGameType(opt.value)}
                            className={`text-left p-3.5 rounded-xl border transition-colors min-h-[68px] ${
                              active
                                ? 'border-[#156B47] bg-[#ECF6F0]/60'
                                : 'border-[#E4E0D8] hover:border-[#D1CBC0]'
                            }`}
                          >
                            <div className="text-base font-semibold text-[#18181B]">{opt.title}</div>
                            <div className="text-xs text-[#5C5953] mt-0.5">{opt.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Rule toggles */}
                  <div className="border-t border-[#E4E0D8] pt-5">
                    <div className="mb-3">
                      <p className="text-sm font-medium text-[#5C5953]">Ceza çarpanı ve bitiş kuralları</p>
                      <p className="text-xs text-[#8A867E] mt-0.5">
                        İşlek: +101 · Yandan normal: N×10 · Yandan çift: N×20
                      </p>
                    </div>

                    <div className="divide-y divide-[#E4E0D8]">
                      {(
                        [
                          {
                            key: 'okeyFinishDouble',
                            title:
                              config.scoringSystem === 'bizim'
                                ? 'Okeyle biten 0 / diğerleri x2'
                                : 'Okeyle biten -101 / diğerleri x2',
                            desc: 'El sonunda varsayılan seçili gelir, istenirse değiştirilir.',
                          },
                          {
                            key: 'eldenFinishDouble',
                            title:
                              config.scoringSystem === 'bizim'
                                ? 'Elden biten (kafa) 0 / diğerleri x2'
                                : 'Elden biten (kafa) -202 / diğerleri x2',
                            desc: 'Kafadan bitişte rakiplerin sayısı ikiyle çarpılır.',
                          },
                          {
                            key: 'doubleOpenPenalty',
                            title: 'Çift açma cezası x2',
                            desc: 'Çift açıp kalanların el sayısı 2 ile çarpılır.',
                          },
                        ] as const
                      ).map((rule) => {
                        const enabled = config.rules[rule.key];
                        return (
                          <button
                            key={rule.key}
                            type="button"
                            onClick={() => toggleRule(rule.key)}
                            className="w-full py-3.5 flex items-center justify-between gap-4 text-left min-h-[56px]"
                            role="switch"
                            aria-checked={enabled}
                          >
                            <div className="min-w-0">
                              <div className="text-sm sm:text-base font-medium text-[#18181B]">
                                {rule.title}
                              </div>
                              <div className="text-xs text-[#5C5953] mt-0.5">{rule.desc}</div>
                            </div>
                            <span
                              className={`w-12 h-7 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
                                enabled ? 'bg-[#156B47] justify-end' : 'bg-[#D1CBC0] justify-start'
                              }`}
                            >
                              <span className="w-6 h-6 rounded-full bg-white shadow-xs transition-transform" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <p className="text-sm font-medium text-[#5C5953] mb-2.5">
                      {config.ledgerMode === 'manual'
                        ? 'Başlangıçta açılacak satır sayısı'
                        : config.setSystem === 'single'
                          ? 'Oyun el sayısı'
                          : 'Set başına el sayısı'}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {ROUND_OPTIONS.map((opt) => {
                        const active = config.roundsPerSet === opt.value;
                        return (
                          <button
                            key={String(opt.value)}
                            type="button"
                            onClick={() => setRoundsPerSet(opt.value)}
                            className={`min-h-[48px] px-3 rounded-xl border text-sm sm:text-base font-medium transition-colors tabular-nums ${
                              active
                                ? 'border-[#156B47] bg-[#156B47] text-white'
                                : 'border-[#E4E0D8] text-[#18181B] hover:border-[#D1CBC0] bg-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-[#E4E0D8] pt-5">
                    <p className="text-sm font-medium text-[#5C5953] mb-1">Toplam set / maç formatı</p>
                    <p className="text-xs text-[#8A867E] mb-3">
                      {config.roundsPerSet === null
                        ? 'Serbest modda üst bardan dilediğiniz zaman + Yeni Set açabilirsiniz.'
                        : `${config.roundsPerSet} el tamamlandığında 1 set biter.`}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {SET_SYSTEM_OPTIONS.map((opt) => {
                        const active = config.setSystem === opt.value;
                        const disabled = config.roundsPerSet === null && opt.value !== 'single';
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={disabled}
                            onClick={() => setSetSystem(opt.value)}
                            className={`w-full text-left p-3.5 rounded-xl border transition-colors min-h-[60px] flex items-center justify-between gap-2 ${
                              active
                                ? 'border-[#156B47] bg-[#ECF6F0]/60'
                                : disabled
                                  ? 'border-[#E4E0D8] bg-[#F3F1EC]/60 opacity-50 cursor-not-allowed'
                                  : 'border-[#E4E0D8] hover:border-[#D1CBC0]'
                            }`}
                          >
                            <div>
                              <div className="text-sm sm:text-base font-semibold text-[#18181B]">
                                {opt.label}
                              </div>
                              <div className="text-xs text-[#5C5953]">{opt.desc}</div>
                            </div>
                            {active && <Check className="w-4 h-4 text-[#156B47] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  {config.mode === 'pairs' ? (
                    <>
                      <p className="text-xs text-[#5C5953]">
                        Eşli modda takım adı kullanılmaz; 4 oyuncunun adını girmeniz yeterli. İsimler defterde alt alta gösterilir.
                      </p>
                      {config.participants.map((pair, pairIdx) => (
                        <div
                          key={pair.id}
                          className={pairIdx > 0 ? 'pt-5 border-t border-[#E4E0D8]' : ''}
                        >
                          <p className="text-sm font-semibold text-[#18181B] mb-2.5">
                            {pairIdx + 1}. Çift
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label
                                htmlFor={`pair-${pairIdx}-p0`}
                                className="block text-xs font-medium text-[#5C5953] mb-1"
                              >
                                {pairIdx * 2 + 1}. Oyuncu
                              </label>
                              <input
                                id={`pair-${pairIdx}-p0`}
                                type="text"
                                value={pair.members?.[0] ?? ''}
                                onChange={(e) => updateMemberName(pairIdx, 0, e.target.value)}
                                placeholder={`Oyuncu ${pairIdx * 2 + 1}`}
                                maxLength={20}
                                className="w-full h-12 px-3.5 rounded-xl border border-[#D1CBC0] bg-[#FAF9F6] focus:bg-white focus:border-[#156B47] focus:outline-none text-base font-medium text-[#18181B]"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`pair-${pairIdx}-p1`}
                                className="block text-xs font-medium text-[#5C5953] mb-1"
                              >
                                {pairIdx * 2 + 2}. Oyuncu
                              </label>
                              <input
                                id={`pair-${pairIdx}-p1`}
                                type="text"
                                value={pair.members?.[1] ?? ''}
                                onChange={(e) => updateMemberName(pairIdx, 1, e.target.value)}
                                placeholder={`Oyuncu ${pairIdx * 2 + 2}`}
                                maxLength={20}
                                className="w-full h-12 px-3.5 rounded-xl border border-[#D1CBC0] bg-[#FAF9F6] focus:bg-white focus:border-[#156B47] focus:outline-none text-base font-medium text-[#18181B]"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {config.participants.map((player, idx) => (
                        <div key={player.id}>
                          <label
                            htmlFor={`player-name-${player.id}`}
                            className="block text-sm font-medium text-[#5C5953] mb-1.5"
                          >
                            {idx + 1}. Oyuncu
                          </label>
                          <input
                            id={`player-name-${player.id}`}
                            type="text"
                            value={player.name}
                            onChange={(e) => updatePlayerName(idx, e.target.value)}
                            placeholder={`Oyuncu ${idx + 1}`}
                            maxLength={20}
                            className="w-full h-12 px-3.5 rounded-xl border border-[#D1CBC0] bg-[#FAF9F6] focus:bg-white focus:border-[#156B47] focus:outline-none text-base font-medium text-[#18181B]"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Desktop inline actions */}
            <div className="hidden lg:flex items-center justify-between gap-3 mt-5">
              <button
                type="button"
                onClick={handleBack}
                disabled={step === 0}
                className={`min-h-[48px] px-5 rounded-xl border border-[#E4E0D8] text-sm font-medium flex items-center gap-2 transition-colors ${
                  step === 0
                    ? 'opacity-40 cursor-not-allowed text-[#8A867E]'
                    : 'bg-white text-[#18181B] hover:border-[#D1CBC0]'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Geri</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="min-h-[48px] px-7 rounded-xl bg-[#156B47] hover:bg-[#0F5336] text-white text-sm sm:text-base font-semibold flex items-center gap-2 transition-colors"
              >
                <span>
                  {step === STEPS.length - 1
                    ? config.ledgerMode === 'manual'
                      ? 'Defteri Aç ve Başla'
                      : 'Masayı Kur ve Başla'
                    : 'Devam Et'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right column: Live summary ledger preview */}
          <aside className="lg:col-span-5 lg:mt-[84px]">
            <div className="bg-white border border-[#E4E0D8] rounded-2xl p-5 sm:p-6">
              <h3
                className="text-base font-semibold text-[#18181B] pb-3 border-b border-[#E4E0D8]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Masa Özeti
              </h3>

              <dl className="divide-y divide-[#E4E0D8] text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C5953]">Defter Tipi</dt>
                  <dd className="font-medium text-[#156B47]">
                    {LEDGER_MODE_LABELS[config.ledgerMode]}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C5953]">Mod</dt>
                  <dd className="font-medium text-[#18181B]">
                    {config.mode === 'pairs' ? 'Eşli (2 Çift)' : 'Tekli (4 Oyuncu)'}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C5953]">Puanlama</dt>
                  <dd className="font-medium text-[#18181B]">
                    {SCORING_SYSTEM_LABELS[config.scoringSystem]}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C5953]">Katlama</dt>
                  <dd className="font-medium text-[#18181B]">
                    {config.gameType === 'katlamali' ? 'Katlamalı' : 'Katlamasız'}
                  </dd>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#5C5953]">Set / El</dt>
                  <dd className="font-medium text-[#18181B] tabular-nums">
                    {config.roundsPerSet === null
                      ? 'Serbest'
                      : `${config.roundsPerSet} El · ${SET_SYSTEM_LABELS[config.setSystem]}`}
                  </dd>
                </div>
                {config.ledgerMode === 'guided' && (
                  <div className="py-3">
                    <dt className="text-[#5C5953] mb-1.5">Aktif Kurallar</dt>
                    <dd className="text-[#18181B] leading-relaxed text-xs sm:text-sm">
                      {activeRuleSummary.length > 0
                        ? activeRuleSummary.join(' · ')
                        : 'Özel çarpan kapalı'}
                    </dd>
                  </div>
                )}
                <div className="py-3">
                  <dt className="text-[#5C5953] mb-2">
                    {config.mode === 'pairs' ? 'Çiftler' : 'Oyuncular'}
                  </dt>
                  <dd className="space-y-2">
                    {config.participants.map((p, i) => {
                      if (config.mode === 'pairs') {
                        const m1 = p.members?.[0]?.trim() || `Oyuncu ${i * 2 + 1}`;
                        const m2 = p.members?.[1]?.trim() || `Oyuncu ${i * 2 + 2}`;
                        return (
                          <div key={p.id} className="flex items-start justify-between gap-2">
                            <span className="text-xs text-[#8A867E] pt-0.5">{i + 1}. Çift</span>
                            <div className="text-right font-medium text-[#18181B] leading-tight">
                              <div>{m1}</div>
                              <div>{m2}</div>
                            </div>
                          </div>
                        );
                      }
                      return (
                        <div key={p.id} className="font-medium text-[#18181B] truncate">
                          {p.name.trim() || `Oyuncu ${i + 1}`}
                        </div>
                      );
                    })}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile sticky bottom action bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-md border-t border-[#E4E0D8] px-4 pt-3 pb-safe">
        <div className="flex items-center gap-2.5 max-w-5xl mx-auto">
          {step > 0 && (
            <button
              type="button"
              onClick={handleBack}
              className="min-h-[50px] px-4 rounded-xl border border-[#E4E0D8] bg-white text-[#18181B] text-sm font-medium flex items-center justify-center shrink-0 active:scale-[0.98] transition-transform"
              aria-label="Önceki adım"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleNext}
            className="flex-1 min-h-[50px] px-5 rounded-xl bg-[#156B47] hover:bg-[#0F5336] text-white text-base font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <span>
              {step === STEPS.length - 1
                ? config.ledgerMode === 'manual'
                  ? 'Defteri Aç ve Başla'
                  : 'Masayı Kur ve Başla'
                : 'Devam Et'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* iOS Safari install instruction modal */}
      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl p-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <img
                src="/apple-touch-icon.png"
                alt="101 Yazboz"
                className="w-12 h-12 rounded-xl"
              />
              <div>
                <h3 className="text-base font-bold text-[#18181B]">Ana Ekrana Ekle</h3>
                <p className="text-xs text-[#8A867E]">iPhone / iPad Safari</p>
              </div>
            </div>
            <p className="text-sm text-[#5C5953] leading-relaxed">
              1. Safari alt menüsünden <strong>Paylaş</strong> simgesine dokunun.<br />
              2. Aşağı kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğini seçin.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[46px] rounded-xl bg-[#18181B] text-white text-sm font-semibold"
            >
              Tamam
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

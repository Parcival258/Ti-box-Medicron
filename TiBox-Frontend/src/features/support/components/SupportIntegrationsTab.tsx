import { ErrorNotice, SuccessNotice } from '@/shared/ui'
import { useEffect, useState, type FormEvent } from 'react'
import {
  generateTelegramLinkCode,
  getSupportIntegrationsConfig,
  getSupportIntegrationsStatus,
  getTelegramLinkStatus,
  testSupportIntegrationConnection,
  unlinkTelegramAccount,
  updateSupportIntegrationsConfig,
} from '../services/supportService'
import type { AiServicePublicConfig, AiServiceStatus, TelegramLinkStatus } from '../types'

type SupportIntegrationsTabProps = {
  canManageIntegrations: boolean
}

export function SupportIntegrationsTab({ canManageIntegrations }: SupportIntegrationsTabProps) {
  const [tgLink, setTgLink] = useState<TelegramLinkStatus | null>(null)
  const [aiStatus, setAiStatus] = useState<AiServiceStatus | null>(null)
  const [config, setConfig] = useState<AiServicePublicConfig | null>(null)

  const [aiMode, setAiMode] = useState<'gemini' | 'local' | 'auto'>('gemini')
  const [primaryProvider, setPrimaryProvider] = useState<'gemini' | 'local'>('gemini')
  const [geminiApiKey, setGeminiApiKey] = useState('')
  const [geminiModel, setGeminiModel] = useState('gemini-3.5-flash-lite')
  const [whisperUrl, setWhisperUrl] = useState('http://127.0.0.1:8000')
  const [whisperModel, setWhisperModel] = useState('small')
  const [ollamaUrl, setOllamaUrl] = useState('http://127.0.0.1:11434')
  const [ollamaModel, setOllamaModel] = useState('qwen2.5:7b')
  const [tgEnabled, setTgEnabled] = useState(false)
  const [tgMode, setTgMode] = useState<'polling' | 'webhook'>('polling')
  const [tgBotToken, setTgBotToken] = useState('')
  const [tgWebhookUrl, setTgWebhookUrl] = useState('')
  const [tgWebhookSecret, setTgWebhookSecret] = useState('')

  const [testResults, setTestResults] = useState<Record<string, { ok?: boolean; details?: string }>>({})
  const [saving, setSaving] = useState(false)
  const [testingTarget, setTestingTarget] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let active = true

    Promise.all([
      getTelegramLinkStatus().catch(() => null),
      getSupportIntegrationsStatus().catch(() => null),
    ]).then(async ([linkRes, statusRes]) => {
      if (!active) return
      setTgLink(linkRes)
      setAiStatus(statusRes)

      if (canManageIntegrations && statusRes?.reachable) {
        try {
          const cfg = await getSupportIntegrationsConfig()
          if (!active) return
          setConfig(cfg)
          setError(null)
          setAiMode(cfg.aiMode)
          setPrimaryProvider(cfg.primaryProvider)
          setGeminiModel(cfg.gemini.model)
          setWhisperUrl(cfg.local.whisperUrl)
          setWhisperModel(cfg.local.whisperModel)
          setOllamaUrl(cfg.local.ollamaUrl)
          setOllamaModel(cfg.local.ollamaModel)
          setTgEnabled(cfg.telegram.enabled)
          setTgMode(cfg.telegram.mode)
          setTgWebhookUrl(cfg.telegram.webhookUrl ?? '')
        } catch (err) {
          if (active) {
            setConfig(null)
            setError(err instanceof Error ? err.message : 'No se pudo cargar configuración de IA')
          }
        }
      } else {
        setConfig(null)
      }
    })

    return () => {
      active = false
    }
  }, [canManageIntegrations, reloadTick])

  async function handleGenerateCode() {
    setError(null)
    const updated = await generateTelegramLinkCode()
    setTgLink(updated)
  }

  async function handleUnlink() {
    setError(null)
    await unlinkTelegramAccount()
    setTgLink(await getTelegramLinkStatus())
  }

  async function handleSaveConfig(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const payload: Record<string, unknown> = {
        aiMode,
        primaryProvider,
        gemini: {
          model: geminiModel.trim(),
          ...(geminiApiKey.trim() ? { apiKey: geminiApiKey.trim() } : {}),
        },
        local: {
          whisperUrl: whisperUrl.trim(),
          whisperModel: whisperModel.trim(),
          ollamaUrl: ollamaUrl.trim(),
          ollamaModel: ollamaModel.trim(),
        },
        telegram: {
          enabled: tgEnabled,
          mode: tgMode,
          ...(tgBotToken.trim() ? { botToken: tgBotToken.trim() } : {}),
          webhookUrl: tgWebhookUrl.trim() || null,
          ...(tgWebhookSecret.trim() ? { webhookSecret: tgWebhookSecret.trim() } : {}),
        },
      }
      const updated = await updateSupportIntegrationsConfig(payload)
      setConfig(updated)
      setGeminiApiKey('')
      setTgBotToken('')
      setTgWebhookSecret('')
      setNotice('Configuración guardada y aplicada en caliente en TiBox-ai-service.')
      setAiStatus(await getSupportIntegrationsStatus())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la configuración')
    } finally {
      setSaving(false)
    }
  }

  async function handleTest(target: 'gemini' | 'whisper' | 'ollama' | 'telegram' | 'all') {
    setTestingTarget(target)
    setError(null)
    try {
      const res = await testSupportIntegrationConnection(target)
      setTestResults((curr) => ({
        ...curr,
        ...(res.results as Record<string, { ok?: boolean; details?: string }>),
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error probando conexión')
    } finally {
      setTestingTarget(null)
    }
  }

  return (
    <div className="space-y-5">
      {error && <ErrorNotice message={error} onClose={() => setError(null)} />}
      {notice && <SuccessNotice message={notice} onClose={() => setNotice(null)} />}

      <section className="rounded-lg border border-slate-800 bg-slate-900 p-5">
        <h3 className="text-base font-semibold text-white">Tu cuenta de Telegram</h3>
        <p className="mt-1 text-xs text-slate-400">
          Vincula tu usuario de TiBox para enviar notas de voz directo al bot de Telegram desde campo.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-950/60 p-4">
          {tgLink?.linked ? (
            <>
              <div className="text-xs">
                <p className="font-semibold text-emerald-300">✅ Cuenta vinculada</p>
                <p className="mt-1 text-slate-300">
                  Usuario Telegram: {tgLink.telegramUsername ? `@${tgLink.telegramUsername}` : tgLink.telegramFirstName}{' '}
                  (Chat ID: {tgLink.telegramChatId})
                </p>
              </div>
              <button
                className="rounded-md border border-rose-800 px-3 py-1.5 text-xs font-medium text-rose-300 hover:border-rose-500"
                type="button"
                onClick={() => void handleUnlink()}
              >
                Desvincular Telegram
              </button>
            </>
          ) : (
            <>
              <div className="space-y-1 text-xs">
                <p className="font-medium text-slate-200">No vinculado aún</p>
                {tgLink?.linkCode ? (
                  <p className="text-cyan-200">
                    Envía al bot de Telegram:{' '}
                    <code className="rounded bg-slate-900 px-2 py-0.5 font-mono text-sm font-bold text-cyan-300">
                      /vincular {tgLink.linkCode}
                    </code>
                    <span className="ml-2 text-slate-400">(válido 15 min)</span>
                  </p>
                ) : (
                  <p className="text-slate-400">
                    Genera un código temporal de 6 dígitos y envíalo al bot con el comando /vincular.
                  </p>
                )}
              </div>
              <button
                className="rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                type="button"
                onClick={() => void handleGenerateCode()}
              >
                {tgLink?.linkCode ? 'Generar nuevo código' : 'Generar código /vincular'}
              </button>
            </>
          )}
        </div>
      </section>

      {canManageIntegrations && (
        <section className="rounded-lg border border-slate-800 bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-semibold text-white">
                Microservicio de IA y Telegram (TiBox-ai-service)
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Alterna entre Gemini API, modelo Local (Whisper + Ollama) o modo Automático con respaldo.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="rounded-md border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs">
                {aiStatus?.reachable ? (
                  <span className="text-emerald-300">● Microservicio conectado</span>
                ) : (
                  <span className="text-rose-300">
                    ● Desconectado ({aiStatus?.message || 'Inicia TiBox-ai-service'})
                  </span>
                )}
              </div>
              <button
                className="rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 hover:border-cyan-500"
                type="button"
                onClick={() => setReloadTick((tick) => tick + 1)}
              >
                Reintentar
              </button>
            </div>
          </div>

          {aiStatus?.reachable && !config && error && (
            <div className="mt-4 rounded-lg border border-rose-800 bg-rose-950/30 p-4 text-xs text-rose-200">
              No se pudo autenticar contra el microservicio ({error}). Revisa que{' '}
              <code>AI_SERVICE_URL</code> y <code>AI_SERVICE_SECRET</code> coincidan entre{' '}
              <code>TiBox-backend/.env</code> y <code>TiBox-ai-service/.env</code>.
            </div>
          )}

          {aiStatus?.reachable && config && (
            <form className="mt-4 space-y-5" onSubmit={handleSaveConfig}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Modo de procesamiento IA
                  </label>
                  <select
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    value={aiMode}
                    onChange={(e) => setAiMode(e.target.value as typeof aiMode)}
                  >
                    <option value="gemini">Solo Gemini API (Nube)</option>
                    <option value="local">Solo Local (Whisper + Ollama)</option>
                    <option value="auto">Automático (Principal + Respaldo)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Proveedor principal (en modo Automático)
                  </label>
                  <select
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    disabled={aiMode !== 'auto'}
                    value={primaryProvider}
                    onChange={(e) => setPrimaryProvider(e.target.value as typeof primaryProvider)}
                  >
                    <option value="gemini">Gemini API primero</option>
                    <option value="local">Local (Whisper + Ollama) primero</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-cyan-300">Gemini API</h4>
                    <button
                      className="rounded border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-500"
                      disabled={testingTarget !== null}
                      type="button"
                      onClick={() => void handleTest('gemini')}
                    >
                      {testingTarget === 'gemini' ? 'Probando...' : 'Probar Gemini'}
                    </button>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">
                      API Key {config?.gemini.hasApiKey ? `(actual: ${config.gemini.apiKeyPreview})` : '(sin clave)'}
                    </label>
                    <input
                      className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                      placeholder="Dejar vacío para conservar la clave actual"
                      type="password"
                      value={geminiApiKey}
                      onChange={(e) => setGeminiApiKey(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Modelo Gemini</label>
                    <input
                      className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                      value={geminiModel}
                      onChange={(e) => setGeminiModel(e.target.value)}
                    />
                  </div>
                  {testResults.gemini && <TestBadge result={testResults.gemini} />}
                </div>

                <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-emerald-300">Local (Whisper + Ollama)</h4>
                    <div className="flex gap-1.5">
                      <button
                        className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:border-cyan-500"
                        disabled={testingTarget !== null}
                        type="button"
                        onClick={() => void handleTest('whisper')}
                      >
                        Probar Whisper
                      </button>
                      <button
                        className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:border-cyan-500"
                        disabled={testingTarget !== null}
                        type="button"
                        onClick={() => void handleTest('ollama')}
                      >
                        Probar Ollama
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">URL Whisper</label>
                      <input
                        className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        value={whisperUrl}
                        onChange={(e) => setWhisperUrl(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">Modelo Whisper</label>
                      <input
                        className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        value={whisperModel}
                        onChange={(e) => setWhisperModel(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">URL Ollama</label>
                      <input
                        className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        value={ollamaUrl}
                        onChange={(e) => setOllamaUrl(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">Modelo Ollama</label>
                      <input
                        className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                        value={ollamaModel}
                        onChange={(e) => setOllamaModel(e.target.value)}
                      />
                    </div>
                  </div>
                  {testResults.whisper && <TestBadge result={testResults.whisper} />}
                  {testResults.ollama && <TestBadge result={testResults.ollama} />}
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <h4 className="text-sm font-semibold text-white">Bot de Telegram</h4>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                      <input
                        checked={tgEnabled}
                        type="checkbox"
                        onChange={(e) => setTgEnabled(e.target.checked)}
                      />
                      Habilitado
                    </label>
                  </div>
                  <button
                    className="rounded border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-500"
                    disabled={testingTarget !== null}
                    type="button"
                    onClick={() => void handleTest('telegram')}
                  >
                    {testingTarget === 'telegram' ? 'Probando...' : 'Probar Telegram'}
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Modo de recepción</label>
                    <select
                      className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      value={tgMode}
                      onChange={(e) => setTgMode(e.target.value as 'polling' | 'webhook')}
                    >
                      <option value="polling">Polling (ideal intranet / local)</option>
                      <option value="webhook">Webhook (HTTPS público)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">
                      Bot Token{' '}
                      {config?.telegram.hasBotToken ? `(${config.telegram.botTokenPreview})` : ''}
                    </label>
                    <input
                      className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      placeholder="Dejar vacío para conservar"
                      type="password"
                      value={tgBotToken}
                      onChange={(e) => setTgBotToken(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">
                      Webhook URL (solo modo webhook)
                    </label>
                    <input
                      className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      disabled={tgMode !== 'webhook'}
                      placeholder="https://tu-dominio/telegram/webhook"
                      value={tgWebhookUrl}
                      onChange={(e) => setTgWebhookUrl(e.target.value)}
                    />
                  </div>
                </div>
                {tgMode === 'webhook' && (
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">
                      Webhook Secret Token{' '}
                      {config?.telegram.hasWebhookSecret ? '(configurado)' : '(opcional)'}
                    </label>
                    <input
                      className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white sm:max-w-xs"
                      placeholder="Dejar vacío para conservar"
                      type="password"
                      value={tgWebhookSecret}
                      onChange={(e) => setTgWebhookSecret(e.target.value)}
                    />
                  </div>
                )}
                {testResults.telegram && <TestBadge result={testResults.telegram} />}
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  className="rounded-md border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500"
                  disabled={testingTarget !== null}
                  type="button"
                  onClick={() => void handleTest('all')}
                >
                  {testingTarget === 'all' ? 'Probando todo...' : 'Probar todas las conexiones'}
                </button>
                <button
                  className="rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? 'Guardando...' : 'Guardar configuración IA y Telegram'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  )
}

function TestBadge({ result }: { result: { ok?: boolean; details?: string } }) {
  return (
    <p
      className={`rounded border px-2.5 py-1.5 text-xs ${
        result.ok
          ? 'border-emerald-800 bg-emerald-950/40 text-emerald-200'
          : 'border-rose-800 bg-rose-950/40 text-rose-200'
      }`}
    >
      {result.ok ? '✅' : '❌'} {result.details}
    </p>
  )
}

import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)

const STRATEGY_PRESETS = [
  ['retail', 'Bán lẻ & F&B'],
  ['industrial', 'Sản xuất & KCN'],
  ['service', 'Dịch vụ & YT/GD'],
]

const CHAT_STARTERS = [
  'Phường Phố Hiến có gì nổi bật?',
  'Đâu có nhiều trường ĐH/CĐ nhất?',
  'So sánh Phố Hiến và Trần Lãm',
]

export default function AiPanel({
  apiBase,
  expanded,
  onToggleExpanded,
  opportunityPreset,
  sectorOptions,
  compareWardCodes,
  selectedFeature,
  radiusAnalysis,
  onSelectWard,
  onExecuteAiAction,
}) {
  const [aiSubTab, setAiSubTab] = useState('strategy')
  const [preset, setPreset] = useState(opportunityPreset || 'retail')
  const [targetSector, setTargetSector] = useState('')
  const [talentFocus, setTalentFocus] = useState(true)
  const [stratLoading, setStratLoading] = useState(false)
  const [stratError, setStratError] = useState('')
  const [strategyData, setStrategyData] = useState(null)

  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Chào bạn! Hỏi đáp trực tiếp về 104 xã/phường, 1.901 DN đa ngành, PoI và trường học tại Hưng Yên.',
      inDomain: true,
    },
  ])
  const [input, setInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatEndRef = useRef(null)
  const didAutoRun = useRef(false)

  const selectedWardCode =
    selectedFeature?.feature?.properties?.ward_code
      ? String(selectedFeature.feature.properties.ward_code)
      : null

  const buildContext = () => ({
    preset,
    compareWardCodes,
    selectedWardCode,
    radius: radiusAnalysis
      ? { lng: radiusAnalysis.center[0], lat: radiusAnalysis.center[1], radiusKm: radiusAnalysis.radiusKm }
      : null,
  })

  async function runStrategy(overridePreset = preset) {
    setStratLoading(true)
    setStratError('')
    try {
      const res = await fetch(`${apiBase}/api/ai/strategy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preset: overridePreset,
          targetSector: targetSector || null,
          talentFocus,
          context: buildContext(),
        }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setStrategyData(await res.json())
    } catch {
      setStratError('Không gọi được /api/ai/strategy. Kiểm tra backend đang chạy.')
    } finally {
      setStratLoading(false)
    }
  }

  useEffect(() => {
    if (!didAutoRun.current) {
      didAutoRun.current = true
      runStrategy(preset)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, chatLoading])

  async function sendChat(textOverride) {
    const msg = (textOverride ?? input).trim()
    if (!msg || chatLoading) return
    setInput('')
    const nextHistory = [...messages, { role: 'user', text: msg }]
    setMessages(nextHistory)
    setChatLoading(true)
    try {
      const res = await fetch(`${apiBase}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          context: buildContext(),
        }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: data.reply,
          inDomain: data.inDomain,
          model: data.model,
          recommendations: data.recommendations || [],
          actions: data.actions || [],
          suggestions: data.suggestions || [],
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: 'Lỗi kết nối /api/ai/chat. Kiểm tra backend đang chạy.', inDomain: true },
      ])
    } finally {
      setChatLoading(false)
    }
  }

  const strategyCard = (
    <section className="ai-pane strategy-pane" aria-label="AI Chiến lược">
      <div className="ai-pane-head">
        <div className="ai-pane-title">
          <span className="ai-ico strategy"><Icon name="strategy" /></span>
          <div>
            <h3>AI Chiến lược</h3>
            <small>{strategyData?.model || 'Rule-based Market Engine'}</small>
          </div>
        </div>
        {strategyData?.meta && (
          <span className="count-pill">{fmt(strategyData.meta.sampleCompanies)} DN</span>
        )}
      </div>

      <div className="pill-row cols-3" role="group" aria-label="Kịch bản chiến lược">
        {STRATEGY_PRESETS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`pill sm ${preset === id ? 'active' : ''}`}
            onClick={() => {
              setPreset(id)
              runStrategy(id)
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="strategy-controls">
        <select
          id="ai-strategy-sector"
          name="ai-strategy-sector"
          aria-label="Ngành mục tiêu"
          value={targetSector}
          onChange={(e) => setTargetSector(e.target.value)}
        >
          <option value="">Tất cả ngành</option>
          {(sectorOptions || []).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <button
          type="button"
          className={`talent-toggle ${talentFocus ? 'active' : ''}`}
          aria-pressed={talentFocus}
          onClick={() => setTalentFocus((v) => !v)}
        >
          {talentFocus ? '✓ ' : ''}Ưu tiên ĐH/CĐ
        </button>

        <button
          type="button"
          className="btn-primary-sm"
          disabled={stratLoading}
          onClick={() => runStrategy(preset)}
        >
          <Icon name="sparkle" />
          {stratLoading ? 'Đang tạo…' : 'Tạo'}
        </button>
      </div>

      {stratError && <p className="status-msg" role="alert">{stratError}</p>}

      {strategyData && (
        <div className="strategy-body">
          <div className="strategy-headline">{strategyData.headline}</div>

          <div className="pillar-grid">
            {(strategyData.pillars ?? []).map((p, idx) => (
              <div className="pillar-card" key={idx}>
                <strong>{p.title}</strong>
                <p>{p.detail}</p>
              </div>
            ))}
          </div>

          <div className="ai-recs">
            {(strategyData.recommendations ?? []).map((r, i) => (
              <button
                key={r.ward_code}
                type="button"
                className="ai-rec"
                onClick={() => onSelectWard(r.ward_code)}
              >
                <div className="rank-top">
                  <strong>#{i + 1} {r.name}</strong>
                  <span className="score-pill">{r.score}</span>
                </div>
                <small>{r.reason}</small>
              </button>
            ))}
          </div>

          {strategyData.actions?.length > 0 && (
            <div className="ai-actions">
              {strategyData.actions.map((act) => (
                <button
                  key={act.type + act.label}
                  type="button"
                  className="pill xs active-soft"
                  onClick={() => onExecuteAiAction?.(act)}
                >
                  {act.label}
                </button>
              ))}
            </div>
          )}

          {strategyData.risks?.length > 0 && (
            <details className="table-toggle">
              <summary>Lưu ý & rủi ro</summary>
              <ul className="doc-list note">
                {strategyData.risks.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </details>
          )}
        </div>
      )}
    </section>
  )

  const chatCard = (
    <section className="ai-pane chat-pane" aria-label="Hỏi đáp AI Hưng Yên">
      <div className="ai-pane-head">
        <div className="ai-pane-title">
          <span className="ai-ico chat"><Icon name="chat" /></span>
          <div>
            <h3>Hỏi đáp AI</h3>
            <small>Chỉ trả lời dữ liệu Hưng Yên</small>
          </div>
        </div>
        <button
          type="button"
          className="pill xs"
          onClick={() =>
            setMessages([
              {
                role: 'bot',
                text: 'Đã làm mới hội thoại. Bạn muốn hỏi về xã/phường, ngành DN hay nguồn nhân lực nào tại Hưng Yên?',
                inDomain: true,
              },
            ])
          }
        >
          Mới
        </button>
      </div>

      <div className="pill-row starter-row">
        {CHAT_STARTERS.map((q) => (
          <button key={q} type="button" className="pill xs" onClick={() => sendChat(q)}>
            {q}
          </button>
        ))}
      </div>

      <div className="chat-thread" role="log" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.role} ${m.inDomain === false ? 'off-domain' : ''}`}>
            <p>{m.text}</p>
            {m.recommendations?.length > 0 && (
              <div className="chat-recs">
                {m.recommendations.map((r) => (
                  <button
                    key={r.ward_code}
                    type="button"
                    className="pill xs active-soft"
                    onClick={() => onSelectWard(r.ward_code)}
                  >
                    {r.name} ({r.score})
                  </button>
                ))}
              </div>
            )}
            {m.actions?.length > 0 && (
              <div className="chat-recs">
                {m.actions.map((act) => (
                  <button
                    key={act.type + act.label}
                    type="button"
                    className="pill xs"
                    onClick={() => onExecuteAiAction?.(act)}
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            )}
            {m.suggestions?.length > 0 && (
              <div className="chat-recs">
                {m.suggestions.map((s) => (
                  <button key={s} type="button" className="pill xs" onClick={() => sendChat(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {chatLoading && (
          <div className="chat-bubble bot typing"><p>Đang phân tích dữ liệu Hưng Yên…</p></div>
        )}
        <div ref={chatEndRef} />
      </div>

      <form
        className="ai-form"
        onSubmit={(e) => {
          e.preventDefault()
          sendChat(input)
        }}
      >
        <input
          id="ai-chat-input"
          name="ai-chat"
          type="text"
          placeholder="Hỏi về xã, DN, trường học, so sánh…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" aria-label="Gửi câu hỏi" disabled={chatLoading || !input.trim()}>
          <Icon name="send" />
        </button>
      </form>
    </section>
  )

  if (expanded) {
    return <div className="ai-split">{strategyCard}{chatCard}</div>
  }

  return (
    <div className="ai-compact">
      <div className="ai-compact-bar">
        <div className="sub-tabs cols-2" role="tablist" aria-label="Chế độ AI">
          <button
            type="button"
            role="tab"
            aria-selected={aiSubTab === 'strategy'}
            className={aiSubTab === 'strategy' ? 'active' : ''}
            onClick={() => setAiSubTab('strategy')}
          >
            <Icon name="strategy" />Chiến lược
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aiSubTab === 'chat'}
            className={aiSubTab === 'chat' ? 'active' : ''}
            onClick={() => setAiSubTab('chat')}
          >
            <Icon name="chat" />Hỏi đáp
          </button>
        </div>
        {onToggleExpanded && (
          <button
            type="button"
            className="expand-hint-btn"
            onClick={onToggleExpanded}
            title="Phóng to thành 2 cột Chiến lược & Hỏi đáp"
          >
            <Icon name="expand" />2 cột
          </button>
        )}
      </div>
      {aiSubTab === 'strategy' ? strategyCard : chatCard}
    </div>
  )
}

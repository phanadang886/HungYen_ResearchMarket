import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'

const fmt = (n) => new Intl.NumberFormat('vi-VN').format(n)

const STRATEGY_PRESETS = [
  ['retail', 'Bán lẻ'],
  ['industrial', 'Sản xuất'],
  ['service', 'Dịch vụ'],
]

const CHAT_STARTERS = [
  'Phường Phố Hiến có gì nổi bật?',
  'Đâu có nhiều trường ĐH/CĐ nhất?',
  'So sánh Phố Hiến và Trần Lãm',
]

function shortModelLabel(data) {
  if (!data) return 'Đang kiểm tra…'
  if (data.mode === 'gemini_grounded') {
    const m = String(data.model || '').match(/\(([^)]+)\)/)
    return m ? `Gemini · ${m[1]}` : 'Gemini'
  }
  return 'Local'
}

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
      text: 'Hỏi về 104 xã/phường, 1.901 doanh nghiệp, tiện ích PoI hoặc trường học tại Hưng Yên.',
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
      setStratError('Không kết nối được backend AI.')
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
    const cleanHistory = []
    for (let i = 0; i < nextHistory.length - 1; i++) {
      const m = nextHistory[i]
      if (m.inDomain === false) {
        if (cleanHistory.length && cleanHistory[cleanHistory.length - 1].role === 'user') {
          cleanHistory.pop()
        }
        continue
      }
      cleanHistory.push({ role: m.role, text: m.text })
    }
    try {
      const res = await fetch(`${apiBase}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          history: cleanHistory.slice(-6),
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
          recommendations: data.recommendations || [],
          suggestions: data.suggestions || [],
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: 'Không kết nối được /api/ai/chat.', inDomain: true },
      ])
    } finally {
      setChatLoading(false)
    }
  }

  const strategyCard = (
    <section className="ai-pane" aria-label="AI Chiến lược">
      <div className="ai-pane-head">
        <h3>Chiến lược</h3>
        <span className={`model-badge ${strategyData?.mode === 'gemini_grounded' ? 'gemini' : ''}`}>
          {shortModelLabel(strategyData)}
        </span>
      </div>

      <div className="seg-3" role="group" aria-label="Kịch bản chiến lược">
        {STRATEGY_PRESETS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={preset === id ? 'active' : ''}
            onClick={() => {
              setPreset(id)
              runStrategy(id)
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="strategy-row">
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

        <label className="inline-check">
          <input
            id="ai-talent-check"
            name="ai-talent-check"
            type="checkbox"
            checked={talentFocus}
            onChange={(e) => setTalentFocus(e.target.checked)}
          />
          <span>Ưu tiên ĐH/CĐ</span>
        </label>

        <button
          type="button"
          className="btn-primary-calm"
          disabled={stratLoading}
          onClick={() => runStrategy(preset)}
        >
          {stratLoading ? 'Đang tạo…' : 'Phân tích'}
        </button>
      </div>

      {stratError && <p className="status-msg" role="alert">{stratError}</p>}

      {strategyData && (
        <div className="strategy-clean">
          <div className="clean-section">
            <span className="section-label">Top 3 địa bàn đề xuất</span>
            <div className="rank-clean-list">
              {(strategyData.recommendations ?? []).map((r, i) => (
                <button
                  key={r.ward_code}
                  type="button"
                  className="rank-row-clean"
                  onClick={() => onSelectWard(r.ward_code)}
                >
                  <span className="rank-idx">{i + 1}</span>
                  <div className="rank-row-body">
                    <strong>{r.name}</strong>
                    <small>{r.reason}</small>
                  </div>
                  <span className="score-calm">{r.score}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="clean-section">
            <span className="section-label">Định hướng ngắn</span>
            <ul className="strategy-list">
              {(strategyData.pillars ?? []).map((p, idx) => (
                <li key={idx}>
                  <strong>{p.title.replace(/^\d+\.\s*/, '')}:</strong> {p.detail}
                </li>
              ))}
            </ul>
          </div>

          <div className="clean-actions">
            <button
              type="button"
              className="btn-soft"
              onClick={() => onExecuteAiAction?.({ type: 'color_opportunity', preset })}
            >
              Tô bản đồ
            </button>
            {(strategyData.recommendations?.length ?? 0) >= 2 && (
              <button
                type="button"
                className="btn-soft"
                onClick={() =>
                  onExecuteAiAction?.({
                    type: 'compare_wards',
                    ward_codes: strategyData.recommendations.map((r) => r.ward_code),
                  })
                }
              >
                So sánh Top {strategyData.recommendations.length}
              </button>
            )}
            {strategyData.targetSector && (
              <button
                type="button"
                className="btn-soft"
                onClick={() =>
                  onExecuteAiAction?.({ type: 'filter_sector', sector: strategyData.targetSector })
                }
              >
                Lọc {strategyData.targetSector}
              </button>
            )}
          </div>

          <p className="macro-footnote">
            Mẫu {fmt(strategyData.meta?.sampleCompanies ?? 0)} / {fmt(strategyData.meta?.macroTotalEnterprises ?? 17650)} DN toàn tỉnh (TĐTKT 2026) · Tọa độ mở rộng ở mức nội vùng xã.
          </p>
        </div>
      )}
    </section>
  )

  const chatCard = (
    <section className="ai-pane chat-pane" aria-label="Hỏi đáp AI Hưng Yên">
      <div className="ai-pane-head">
        <div>
          <h3>Hỏi đáp</h3>
          <small>Phạm vi: dữ liệu tỉnh Hưng Yên</small>
        </div>
        <button
          type="button"
          className="link-btn"
          onClick={() =>
            setMessages([
              {
                role: 'bot',
                text: 'Đã làm mới. Bạn muốn hỏi về xã/phường, ngành DN hay nguồn nhân lực nào?',
                inDomain: true,
              },
            ])
          }
        >
          Làm mới
        </button>
      </div>

      {messages.length <= 1 && (
        <div className="starter-links">
          {CHAT_STARTERS.map((q) => (
            <button key={q} type="button" className="starter-btn" onClick={() => sendChat(q)}>
              {q}
            </button>
          ))}
        </div>
      )}

      <div className="chat-thread" role="log" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.role} ${m.inDomain === false ? 'off-domain' : ''}`}>
            <p>{m.text}</p>
            {m.recommendations?.length > 0 && (
              <div className="chat-ward-links">
                {m.recommendations.map((r) => (
                  <button
                    key={r.ward_code}
                    type="button"
                    className="inline-ward-link"
                    onClick={() => onSelectWard(r.ward_code)}
                  >
                    ↗ {r.name}
                  </button>
                ))}
              </div>
            )}
            {m.suggestions?.length > 0 && (
              <div className="chat-ward-links">
                {m.suggestions.map((s) => (
                  <button key={s} type="button" className="inline-ward-link" onClick={() => sendChat(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {chatLoading && (
          <div className="chat-bubble bot typing"><p>Đang trả lời…</p></div>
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
          placeholder="Hỏi về xã, ngành, nhân lực Hưng Yên…"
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
            Chiến lược
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aiSubTab === 'chat'}
            className={aiSubTab === 'chat' ? 'active' : ''}
            onClick={() => setAiSubTab('chat')}
          >
            Hỏi đáp
          </button>
        </div>
        {onToggleExpanded && (
          <button
            type="button"
            className="expand-hint-btn"
            onClick={onToggleExpanded}
            title="Phóng to thành 2 cột"
          >
            <Icon name="expand" />
          </button>
        )}
      </div>
      {aiSubTab === 'strategy' ? strategyCard : chatCard}
    </div>
  )
}

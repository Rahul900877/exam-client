import { Fragment, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdmin } from '../../context/AdminContext'
import { api } from '../../services/api'
import QuestionForm from './QuestionForm'
import './AdminDashboard.css'

function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function ResultsTab() {
  const { adminToken } = useAdmin()
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expandedId, setExpandedId] = useState(null)

  useEffect(() => {
    api.admin
      .getResults(adminToken)
      .then((data) => setResults(data.results))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [adminToken])

  if (loading) return <p className="loading-text">Loading results…</p>
  if (error) return <p className="form-error">{error}</p>
  if (!results.length) return <p className="empty-state">No candidates have submitted an assessment yet.</p>

  const avgPct = Math.round(
    (results.reduce((sum, r) => sum + (r.total ? r.score / r.total : 0), 0) / results.length) * 100
  )
  const domainCounts = results.reduce((acc, r) => {
    acc[r.domain] = (acc[r.domain] || 0) + 1
    return acc
  }, {})
  const topDomain = Object.entries(domainCounts).sort((a, b) => b[1] - a[1])[0]?.[0]

  return (
    <div>
      <div className="stats-strip">
        <div className="stat-card">
          <span className="stat-value">{results.length}</span>
          <span className="stat-label">Candidates assessed</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{avgPct}%</span>
          <span className="stat-label">Average score</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{results.filter((r) => r.autoSubmitted).length}</span>
          <span className="stat-label">Auto-submitted (timed out)</span>
        </div>
        <div className="stat-card">
          <span className="stat-value domain-cell">{topDomain || '—'}</span>
          <span className="stat-label">Most attempted domain</span>
        </div>
      </div>

      <div className="results-table-wrap">
      <table className="results-table">
        <thead>
          <tr>
            <th>Candidate</th>
            <th>Domain</th>
            <th>Score</th>
            <th>Submitted</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {results.map((r) => (
            <Fragment key={r.id}>
              <tr className={expandedId === r.id ? 'row-expanded' : ''}>
                <td>
                  <div className="candidate-name">{r.candidate?.name || 'Unknown'}</div>
                  <div className="candidate-contact">{r.candidate?.email}</div>
                  <div className="candidate-contact">{r.candidate?.phone}</div>
                </td>
                <td className="domain-cell">{r.domain}</td>
                <td>
                  <span className="score-pill">
                    {r.score}/{r.total}
                  </span>
                  {r.autoSubmitted && <span className="auto-tag">auto</span>}
                </td>
                <td className="muted-cell">{formatDate(r.submittedAt)}</td>
                <td>
                  <button
                    type="button"
                    className="btn-ghost btn-small"
                    onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
                  >
                    {expandedId === r.id ? 'Hide' : 'View answers'}
                  </button>
                </td>
              </tr>
              {expandedId === r.id && (
                <tr className="breakdown-row">
                  <td colSpan={5}>
                    <div className="breakdown-list">
                      {r.breakdown.map((b, i) => (
                        <div className="breakdown-item" key={b.id || i}>
                          <div className="breakdown-item-top">
                            <span className="breakdown-index">Q{i + 1}</span>
                            <span className="breakdown-question">{b.question}</span>
                            {b.correct === true && <span className="tag tag--correct">Correct</span>}
                            {b.correct === false && <span className="tag tag--incorrect">Incorrect</span>}
                            {b.correct === null && <span className="tag tag--manual">Needs review</span>}
                          </div>
                          {b.type === 'scenario' ? (
                            <pre className="breakdown-code">{b.submittedText || '(no answer submitted)'}</pre>
                          ) : b.type === 'live-coding' ? (
                            <>
                              <pre className="breakdown-code">{b.submittedText || '(no code submitted)'}</pre>
                              {b.testResults && b.testResults.length > 0 && (
                                <ul className="test-results">
                                  {b.testResults.map((tr, ti) => (
                                    <li key={ti} className={tr.pass ? 'test-pass' : 'test-fail'}>
                                      <span className="test-icon" aria-hidden="true">
                                        {tr.pass ? '✓' : '✕'}
                                      </span>
                                      <span>{tr.label}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </>
                          ) : (
                            <p className="breakdown-answer">
                              Selected: {b.options && b.selected !== null ? b.options[b.selected] : '(no answer)'}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  )
}

function QuestionsTab() {
  const { adminToken } = useAdmin()
  const [domains, setDomains] = useState([])
  const [activeDomain, setActiveDomain] = useState(null)
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingQuestion, setEditingQuestion] = useState(undefined) // undefined = closed, null = new
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.admin
      .getDomains(adminToken)
      .then((data) => {
        setDomains(data.domains)
        setActiveDomain((prev) => prev || data.domains[0]?.id)
      })
      .catch((err) => setError(err.message))
  }, [adminToken])

  useEffect(() => {
    if (!activeDomain) return
    setLoading(true)
    api.admin
      .getQuestions(activeDomain, adminToken)
      .then((data) => setQuestions(data.questions))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [activeDomain, adminToken])

  async function refreshQuestions() {
    const data = await api.admin.getQuestions(activeDomain, adminToken)
    setQuestions(data.questions)
  }

  async function handleSave(payload) {
    setSaving(true)
    try {
      await api.admin.saveQuestion(activeDomain, payload, adminToken)
      await refreshQuestions()
      setEditingQuestion(undefined)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(question) {
    if (!window.confirm(`Delete this question?\n\n"${question.question}"`)) return
    try {
      await api.admin.deleteQuestion(activeDomain, question.id, adminToken)
      await refreshQuestions()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <div className="domain-tabs">
        {domains.map((d) => (
          <button
            key={d.id}
            type="button"
            className={`domain-tab ${activeDomain === d.id ? 'domain-tab--active' : ''}`}
            onClick={() => setActiveDomain(d.id)}
          >
            {d.name}
          </button>
        ))}
      </div>

      <div className="questions-toolbar">
        <span className="muted-cell">
          {questions.length} question{questions.length === 1 ? '' : 's'}
        </span>
        <button type="button" className="btn-primary btn-small" onClick={() => setEditingQuestion(null)}>
          + Add question
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}
      {loading ? (
        <p className="loading-text">Loading questions…</p>
      ) : (
        <div className="question-list">
          {questions.map((q, i) => (
            <div className="question-row" key={q.id}>
              <div className="question-row-main">
                <div className="question-row-top">
                  <span className="breakdown-index">Q{i + 1}</span>
                  <span className={`difficulty-pill difficulty-pill--${q.difficulty.toLowerCase()}`}>{q.difficulty}</span>
                  <span className="type-tag">{q.type}</span>
                </div>
                <p className="question-row-text">{q.question}</p>
              </div>
              <div className="question-row-actions">
                <button type="button" className="btn-ghost btn-small" onClick={() => setEditingQuestion(q)}>
                  Edit
                </button>
                <button type="button" className="btn-ghost btn-small btn-danger" onClick={() => handleDelete(q)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
          {!questions.length && <p className="empty-state">No questions in this domain yet.</p>}
        </div>
      )}

      {editingQuestion !== undefined && (
        <QuestionForm
          domain={activeDomain}
          question={editingQuestion}
          saving={saving}
          onCancel={() => setEditingQuestion(undefined)}
          onSave={handleSave}
        />
      )}
    </div>
  )
}

export default function AdminDashboard() {
  const { logout } = useAdmin()
  const navigate = useNavigate()
  const [tab, setTab] = useState('results')

  function handleLogout() {
    logout()
    navigate('/admin/login')
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-dashboard-header">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Assessment dashboard</h1>
        </div>
        <button type="button" className="btn-ghost" onClick={handleLogout}>
          Log out
        </button>
      </div>

      <div className="admin-tabs">
        <button type="button" className={`admin-tab ${tab === 'results' ? 'admin-tab--active' : ''}`} onClick={() => setTab('results')}>
          Candidate results
        </button>
        <button type="button" className={`admin-tab ${tab === 'questions' ? 'admin-tab--active' : ''}`} onClick={() => setTab('questions')}>
          Questions
        </button>
      </div>

      <div className="admin-panel">{tab === 'results' ? <ResultsTab /> : <QuestionsTab />}</div>
    </div>
  )
}

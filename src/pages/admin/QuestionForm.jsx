import { useState } from 'react'
import { getBoilerplate } from '../../services/boilerplates'

const TYPES = [
  { value: 'mcq', label: 'Multiple choice' },
  { value: 'coding', label: 'Coding (code shown, pick the fix)' },
  { value: 'output', label: 'Guess the output' },
  { value: 'scenario', label: 'Write code (free text, manual/keyword review)' },
  { value: 'live-coding', label: 'Live coding challenge (candidate writes + runs real code)' },
]

const DIFFICULTIES = ['Fresher', 'Junior', 'Intermediate', 'Advanced']

const emptyForm = {
  id: null,
  question: '',
  type: 'mcq',
  difficulty: 'Fresher',
  code: '',
  language: '',
  options: ['', '', '', ''],
  correct: 0,
  placeholder: '',
  referenceSolution: '',
  keyTerms: '',
  starterCode: '',
  testCases: [{ label: '', check: '' }],
  mode: 'plain',
}

function toFormState(question) {
  if (!question) return { ...emptyForm, options: [...emptyForm.options], testCases: [{ label: '', check: '' }] }
  return {
    id: question.id,
    question: question.question || '',
    type: question.type || 'mcq',
    difficulty: question.difficulty || 'Fresher',
    code: question.code || '',
    language: question.language || '',
    options: question.options && question.options.length ? [...question.options] : ['', '', '', ''],
    correct: question.correct ?? 0,
    placeholder: question.placeholder || '',
    referenceSolution: question.referenceSolution || '',
    keyTerms: (question.keyTerms || []).join(', '),
    starterCode: question.starterCode || '',
    testCases: question.testCases && question.testCases.length ? question.testCases.map((t) => ({ ...t })) : [{ label: '', check: '' }],
    mode: question.mode || 'plain',
  }
}

export default function QuestionForm({ domain, question, onCancel, onSave, saving }) {
  const [form, setForm] = useState(() => toFormState(question))
  const [error, setError] = useState('')

  const needsOptions = form.type === 'mcq' || form.type === 'coding' || form.type === 'output'
  const isFreeText = form.type === 'scenario'
  const isLiveCoding = form.type === 'live-coding'
  const hasCode = form.type === 'coding' || form.type === 'scenario' || form.type === 'output'

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function updateOption(i, value) {
    const options = [...form.options]
    options[i] = value
    setForm((prev) => ({ ...prev, options }))
  }

  function updateTestCase(i, field, value) {
    const testCases = form.testCases.map((t, idx) => (idx === i ? { ...t, [field]: value } : t))
    setForm((prev) => ({ ...prev, testCases }))
  }

  function addTestCase() {
    setForm((prev) => ({ ...prev, testCases: [...prev.testCases, { label: '', check: '' }] }))
  }

  function removeTestCase(i) {
    setForm((prev) => ({ ...prev, testCases: prev.testCases.filter((_, idx) => idx !== i) }))
  }

  function insertBoilerplate() {
    update('code', getBoilerplate(domain))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.question.trim()) {
      setError('Question text is required.')
      return
    }
    if (needsOptions && form.options.some((o) => !o.trim())) {
      setError('All four options must be filled in.')
      return
    }
    if (isLiveCoding) {
      if (!form.starterCode.trim()) {
        setError('Starter code is required for a live coding challenge.')
        return
      }
      const cleanTests = form.testCases.filter((t) => t.label.trim() && t.check.trim())
      if (!cleanTests.length) {
        setError('At least one test case (label + check) is required.')
        return
      }
    }

    const payload = {
      id: form.id,
      question: form.question.trim(),
      type: form.type,
      difficulty: form.difficulty,
      code: hasCode ? form.code : '',
      language: form.language,
    }

    if (needsOptions) {
      payload.options = form.options.map((o) => o.trim())
      payload.correct = Number(form.correct)
    }
    if (isFreeText) {
      payload.placeholder = form.placeholder
      if (form.referenceSolution.trim()) payload.referenceSolution = form.referenceSolution
      if (form.keyTerms.trim()) {
        payload.keyTerms = form.keyTerms.split(',').map((t) => t.trim()).filter(Boolean)
      }
    }
    if (isLiveCoding) {
      payload.starterCode = form.starterCode
      payload.mode = form.mode
      payload.testCases = form.testCases
        .filter((t) => t.label.trim() && t.check.trim())
        .map((t) => ({ label: t.label.trim(), check: t.check.trim() }))
    }

    setError('')
    onSave(payload)
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{form.id ? 'Edit question' : 'Add question'}</h2>
          <button type="button" className="modal-close" onClick={onCancel} aria-label="Close">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="question-form">
          <div className="form-row">
            <div className="field">
              <label htmlFor="qtype">Question type</label>
              <select id="qtype" value={form.type} onChange={(e) => update('type', e.target.value)}>
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="qdifficulty">Difficulty</label>
              <select id="qdifficulty" value={form.difficulty} onChange={(e) => update('difficulty', e.target.value)}>
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="qtext">Question</label>
            <textarea
              id="qtext"
              rows={2}
              value={form.question}
              onChange={(e) => update('question', e.target.value)}
              placeholder="e.g. What will this component render?"
            />
          </div>

          {hasCode && (
            <div className="field">
              <div className="field-label-row">
                <label htmlFor="qcode">Code block (shown to the candidate)</label>
                <button type="button" className="btn-ghost btn-small" onClick={insertBoilerplate}>
                  Insert {domain} boilerplate
                </button>
              </div>
              <textarea
                id="qcode"
                rows={8}
                className="code-textarea"
                spellCheck={false}
                value={form.code}
                onChange={(e) => update('code', e.target.value)}
                placeholder="Paste or write the code snippet here"
              />
            </div>
          )}

          {needsOptions && (
            <div className="field">
              <label>Options — select the correct one</label>
              {form.options.map((opt, i) => (
                <div className="option-row" key={i}>
                  <input
                    type="radio"
                    name="correctOption"
                    checked={Number(form.correct) === i}
                    onChange={() => update('correct', i)}
                  />
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => updateOption(i, e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  />
                </div>
              ))}
            </div>
          )}

          {isFreeText && (
            <>
              <div className="field">
                <label htmlFor="qplaceholder">Editor placeholder text</label>
                <input
                  id="qplaceholder"
                  value={form.placeholder}
                  onChange={(e) => update('placeholder', e.target.value)}
                  placeholder="Write your code here"
                />
              </div>
              <div className="field">
                <label htmlFor="qkeyterms">
                  Auto-grade: required keywords <span className="field-hint">(comma-separated, optional)</span>
                </label>
                <input
                  id="qkeyterms"
                  value={form.keyTerms}
                  onChange={(e) => update('keyTerms', e.target.value)}
                  placeholder="e.g. useState, useEffect"
                />
              </div>
              <div className="field">
                <label htmlFor="qref">
                  Auto-grade: reference solution <span className="field-hint">(optional, used if no keywords set)</span>
                </label>
                <textarea
                  id="qref"
                  rows={4}
                  className="code-textarea"
                  spellCheck={false}
                  value={form.referenceSolution}
                  onChange={(e) => update('referenceSolution', e.target.value)}
                  placeholder="Leave blank to grade this one manually instead"
                />
              </div>
            </>
          )}

          {isLiveCoding && (
            <>
              <div className="field">
                <label htmlFor="qmode">Rendering mode</label>
                <select id="qmode" value={form.mode} onChange={(e) => update('mode', e.target.value)}>
                  <option value="plain">Plain JS function (fast, no rendering)</option>
                  <option value="react">React component (loads React from CDN, renders + can simulate clicks)</option>
                </select>
              </div>

              <div className="field">
                <div className="field-label-row">
                  <label htmlFor="qstarter">Starter code (shown to the candidate in the editor)</label>
                  <button type="button" className="btn-ghost btn-small" onClick={insertBoilerplate}>
                    Insert {domain} boilerplate
                  </button>
                </div>
                <textarea
                  id="qstarter"
                  rows={8}
                  className="code-textarea"
                  spellCheck={false}
                  value={form.starterCode}
                  onChange={(e) => update('starterCode', e.target.value)}
                  placeholder={
                    form.mode === 'react'
                      ? 'const MyComponent = (props) => {\n  // TODO\n  return <div />;\n};'
                      : 'function solve() {\n  // TODO\n}'
                  }
                />
              </div>

              <div className="field">
                <label>
                  Test cases —{' '}
                  <span className="field-hint">
                    each "check" runs after the candidate's code, in the same scope, and should return (or resolve
                    to) true/false.
                    {form.mode === 'react' &&
                      ' React and ReactDOM are available globally — e.g. ReactDOM.createRoot(document.getElementById("root")).render(...), then dispatch DOM events and assert on the result.'}
                  </span>
                </label>
                {form.testCases.map((t, i) => (
                  <div className="testcase-row" key={i}>
                    <div className="testcase-row-top">
                      <input
                        type="text"
                        value={t.label}
                        onChange={(e) => updateTestCase(i, 'label', e.target.value)}
                        placeholder="Label shown to the candidate, e.g. add(1,2) returns 3"
                      />
                      {form.testCases.length > 1 && (
                        <button type="button" className="btn-ghost btn-small btn-danger" onClick={() => removeTestCase(i)}>
                          Remove
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={form.mode === 'react' ? 4 : 2}
                      className="code-textarea"
                      spellCheck={false}
                      value={t.check}
                      onChange={(e) => updateTestCase(i, 'check', e.target.value)}
                      placeholder="return add(1, 2) === 3"
                    />
                  </div>
                ))}
                <button type="button" className="btn-ghost btn-small" onClick={addTestCase}>
                  + Add test case
                </button>
              </div>
            </>
          )}

          {error && <p className="form-error">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

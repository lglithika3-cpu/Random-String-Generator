import { useEffect, useState } from 'react'
import './App.css'

const characterSets = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?',
}

const defaultOptions = { uppercase: true, lowercase: true, numbers: true, symbols: true }
const presets = [
  { id: 'strong', name: 'Strong', length: 20, count: 5, options: defaultOptions, similar: true, custom: '' },
  { id: 'pin', name: 'PIN', length: 6, count: 1, options: { uppercase: false, lowercase: false, numbers: true, symbols: false }, similar: false, custom: '' },
  { id: 'alpha', name: 'Alphanumeric', length: 16, count: 5, options: { uppercase: true, lowercase: true, numbers: true, symbols: false }, similar: true, custom: '' },
]

function readStored(key, fallback) {
  try {
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) : fallback
  } catch {
    return fallback
  }
}

function secureIndex(max) {
  if (!Number.isInteger(max) || max < 1) throw new Error('Character pool is empty.')
  const webCrypto = globalThis.crypto
  if (!webCrypto || typeof webCrypto.getRandomValues !== 'function') {
    throw new Error('Secure randomness is unavailable. Use a modern browser over HTTPS.')
  }

  const limit = 2 ** 32 - (2 ** 32 % max)
  const value = new Uint32Array(1)
  do {
    try {
      webCrypto.getRandomValues(value)
    } catch {
      throw new Error('Secure random generation failed. No new password was generated.')
    }
  } while (value[0] >= limit)
  return value[0] % max
}

function buildPool(options, excludeSimilar, custom) {
  let pool = Object.entries(options).filter(([, enabled]) => enabled).map(([type]) => characterSets[type]).join('')
  if (custom.trim()) pool += custom
  const characters = [...new Set(pool)]
  return excludeSimilar ? characters.filter((character) => !/[O0l1]/.test(character)) : characters
}

function createPassword(length, options, excludeSimilar, custom) {
  const pool = buildPool(options, excludeSimilar, custom)
  if (!pool.length) throw new Error('Select at least one character type or add custom characters.')

  const requiredSets = Object.entries(options)
    .filter(([, enabled]) => enabled)
    .map(([type]) => [...characterSets[type]].filter((character) => !excludeSimilar || !/[O0l1]/.test(character)))
    .filter((set) => set.length > 0)
  if (length < requiredSets.length) {
    throw new Error(`Length must be at least ${requiredSets.length} for the selected character types.`)
  }

  const chars = requiredSets.map((set) => set[secureIndex(set.length)])
  while (chars.length < length) chars.push(pool[secureIndex(pool.length)])
  for (let index = chars.length - 1; index > 0; index -= 1) {
    const other = secureIndex(index + 1)
    ;[chars[index], chars[other]] = [chars[other], chars[index]]
  }
  return chars.join('')
}

function getStrength(password, poolSize) {
  if (!password) return { label: 'Empty', score: 0, entropy: 0 }
  const entropy = Math.round([...password].length * Math.log2(poolSize || 1))
  if (entropy < 40) return { label: 'Weak', score: 1, entropy }
  if (entropy < 60) return { label: 'Fair', score: 2, entropy }
  if (entropy < 80) return { label: 'Strong', score: 3, entropy }
  return { label: 'Excellent', score: 4, entropy }
}

function displayPassword(password, visible) {
  return visible ? password : '•'.repeat([...password].length)
}

function Icon({ name }) {
  const paths = {
    moon: <path d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2Z" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" /></>,
    github: <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.87c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.58 9.58 0 0 1 12 6.82a9.4 9.4 0 0 1 2.5.34c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.86V21c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />,
    copy: <><rect x="8" y="8" width="11" height="11" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
    eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="3" /></>,
    eyeOff: <><path d="M3 3l18 18M10.6 6.2A10.8 10.8 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-2.1 2.8M6.2 6.2C3.8 7.8 2.5 12 2.5 12s3.5 6 9.5 6a9.8 9.8 0 0 0 3-.4M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
    star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />,
    download: <><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></>,
    refresh: <path d="M20 11a8 8 0 1 0-2.34 5.66M20 4v7h-7" />,
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>
}

function App() {
  const [length, setLength] = useState(16)
  const [count, setCount] = useState(5)
  const [options, setOptions] = useState(defaultOptions)
  const [excludeSimilar, setExcludeSimilar] = useState(true)
  const [custom, setCustom] = useState('')
  const [passwords, setPasswords] = useState(() => {
    try { return [createPassword(16, defaultOptions, true, '')] } catch { return [] }
  })
  const [visible, setVisible] = useState(false)
  const [copied, setCopied] = useState('')
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [theme, setTheme] = useState(() => readStored('theme', 'light'))
  const [history, setHistory] = useState([])
  const [favorites, setFavorites] = useState([])
  const [customPresets, setCustomPresets] = useState(() => readStored('password-presets', []))
  const [activeList, setActiveList] = useState('results')
  const reportStorageError = (message) => {
    window.setTimeout(() => setError(message), 0)
  }
  const reportStorageNotice = (message) => {
    window.setTimeout(() => setToast(message), 0)
  }

  useEffect(() => {
    try {
      const hadStoredPasswords = localStorage.getItem('password-history') !== null
        || localStorage.getItem('password-favorites') !== null
      localStorage.removeItem('password-history')
      localStorage.removeItem('password-favorites')
      if (hadStoredPasswords) reportStorageNotice('Older saved passwords were cleared from browser storage for privacy.')
    } catch {
      reportStorageError('Could not clear password data saved by an older version. Clear this site’s browser storage manually.')
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('theme', JSON.stringify(theme))
    } catch {
      reportStorageError('Theme preference could not be saved in browser storage.')
    }
  }, [theme])
  useEffect(() => {
    try {
      localStorage.setItem('password-presets', JSON.stringify(customPresets))
    } catch {
      reportStorageError('Custom presets could not be saved in browser storage.')
    }
  }, [customPresets])
  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const generatePasswords = () => {
    try {
      const next = Array.from({ length: count }, () => createPassword(length, options, excludeSimilar, custom))
      setPasswords(next)
      setError('')
      setHistory((current) => [...next.map((password, index) => ({
        id: `${Date.now()}-${index}`,
        password,
        createdAt: new Date().toISOString(),
      })), ...current].slice(0, 50))
      setToast(`${count} password${count === 1 ? '' : 's'} generated`)
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Unable to generate passwords.')
    }
  }

  const copyPassword = async (password) => {
    if (!password) return
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(password)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = password
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        try {
          document.body.appendChild(textarea)
          textarea.select()
          if (!document.execCommand('copy')) throw new Error('Clipboard copy was rejected.')
        } finally {
          textarea.remove()
        }
      }
      setCopied(password)
      setToast('Copied to clipboard')
      window.setTimeout(() => setCopied(''), 1800)
    } catch {
      setError('Could not access the clipboard. Please copy the password manually.')
    }
  }

  const downloadPasswords = () => {
    if (!passwords.length) {
      setError('Generate passwords before downloading.')
      return
    }
    try {
      const url = URL.createObjectURL(new Blob([passwords.join('\n')], { type: 'text/plain;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'generated-passwords.txt'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setToast('TXT download ready')
    } catch {
      setError('Could not prepare the TXT download.')
    }
  }

  const toggleFavorite = (password) => setFavorites((current) =>
    current.includes(password) ? current.filter((entry) => entry !== password) : [password, ...current].slice(0, 50))

  const applyPreset = (preset) => {
    setLength(preset.length)
    setCount(preset.count)
    setOptions(preset.options)
    setExcludeSimilar(preset.similar)
    setCustom(preset.custom || '')
    setError('')
  }

  const savePreset = () => {
    const name = window.prompt('Preset name')
    if (!name?.trim()) return
    setCustomPresets((current) => [{
      id: `custom-${Date.now()}`, name: name.trim(), length, count, options: { ...options },
      similar: excludeSimilar, custom,
    }, ...current].slice(0, 12))
    setToast('Custom preset saved')
  }

  useEffect(() => {
    const handleShortcut = (event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const key = event.key.toLowerCase()
      if (key === 'g') generatePasswords()
      if (key === 'c') copyPassword(passwords[0] || '')
      if (key === 'd') downloadPasswords()
      if (key === 'v') setVisible((current) => !current)
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  })

  const strength = getStrength(passwords[0] || '', buildPool(options, excludeSimilar, custom).length)
  const hasOption = Object.values(options).some(Boolean) || custom.trim().length > 0

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Random String Generator home">
          <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 7h13M13 3l4 4-4 4M20 17H7M11 13l-4 4 4 4" /></svg></span>
          <span>Random String</span>
        </a>
        <div className="header-actions">
          <button className="icon-button" type="button" onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>
            <Icon name={theme === 'light' ? 'moon' : 'sun'} />
          </button>
          <a className="icon-button" href="https://github.com/" target="_blank" rel="noreferrer" aria-label="Open GitHub"><Icon name="github" /></a>
        </div>
      </header>

      <section className="generator-card" aria-labelledby="page-title">
        <div className="title-block">
          <span className="eyebrow">Secure generator</span>
          <h1 id="page-title">Random String Generator</h1>
          <p>Generate strong passwords with cryptographically secure randomness.</p>
        </div>

        <div className="preset-row" aria-label="Password presets">
          {[...presets, ...customPresets].map((preset) => <button className="preset-button" type="button" key={preset.id} onClick={() => applyPreset(preset)}>{preset.name}</button>)}
          <button className="preset-button preset-add" type="button" onClick={savePreset}>+ Save preset</button>
        </div>

        <div className="result-panel">
          <div className="result-main">
            <output aria-live="polite" aria-label={visible ? 'Generated password' : 'Generated password hidden'}>{passwords[0] ? displayPassword(passwords[0], visible) : 'Generate a password'}</output>
            <div className="strength-row" aria-label={`Password strength: ${strength.label}`}>
              <div className="strength-bars">{[1, 2, 3, 4].map((score) => <span key={score} className={score <= strength.score ? `active level-${strength.score}` : ''} />)}</div>
              <strong>{strength.label}</strong>
              {strength.entropy > 0 && <small>{strength.entropy} bits estimated</small>}
            </div>
          </div>
          <div className="result-actions">
            <button className="icon-action" type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? 'Hide passwords' : 'Show passwords'} title="Toggle visibility (V)"><Icon name={visible ? 'eyeOff' : 'eye'} /></button>
            <button className="copy-button" type="button" onClick={() => copyPassword(passwords[0] || '')} disabled={!passwords[0]} aria-label="Copy generated password" title="Copy (C)">
              <Icon name="copy" /><span>{copied === passwords[0] ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {passwords.length > 1 && <div className="password-list" aria-label="Generated passwords">
          {passwords.map((password, index) => <div className="password-row" key={`${password}-${index}`}>
            <span aria-label={visible ? password : 'Password hidden'}>{displayPassword(password, visible)}</span>
            <div className="row-actions">
              <button type="button" className={favorites.includes(password) ? 'favorite active' : 'favorite'} onClick={() => toggleFavorite(password)} aria-label={favorites.includes(password) ? 'Remove from favorites' : 'Add to favorites'}><Icon name="star" /></button>
              <button type="button" onClick={() => copyPassword(password)} aria-label="Copy password"><Icon name="copy" /></button>
            </div>
          </div>)}
        </div>}

        {error && <div className="error-message" role="alert">{error}</div>}

        <div className="controls">
          <div className="length-control">
            <div className="control-heading"><label htmlFor="length">Length</label><span className="length-value">{length}</span></div>
            <input id="length" type="range" min="4" max="128" value={length} onChange={(event) => setLength(Number(event.target.value))} style={{ '--range-progress': `${((length - 4) / 124) * 100}%` }} />
            <div className="range-labels"><span>4</span><span>128</span></div>
          </div>
          <div className="count-control">
            <label htmlFor="count">Quantity</label>
            <input id="count" type="number" min="1" max="20" value={count} onChange={(event) => setCount(Math.min(20, Math.max(1, Number(event.target.value) || 1)))} />
          </div>
          <fieldset>
            <legend>Characters</legend>
            <div className="option-grid">{[
              ['uppercase', 'A-Z', 'Uppercase'], ['lowercase', 'a-z', 'Lowercase'],
              ['numbers', '0-9', 'Numbers'], ['symbols', '!@#', 'Symbols'],
            ].map(([type, example, label]) => <label className="option" key={type}>
              <input type="checkbox" checked={options[type]} onChange={() => setOptions((current) => ({ ...current, [type]: !current[type] }))} />
              <span className="checkmark" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m3.5 8 3 3 6-6" /></svg></span>
              <span className="option-text"><strong>{label}</strong><small>{example}</small></span>
            </label>)}</div>
          </fieldset>
          <fieldset className="extra-options">
            <legend>Options</legend>
            <label className="toggle-option">
              <input type="checkbox" checked={excludeSimilar} onChange={(event) => setExcludeSimilar(event.target.checked)} />
              <span>Exclude similar characters</span><small>O, 0, l, 1</small>
            </label>
            <label className="custom-label" htmlFor="custom">Additional characters</label>
            <input id="custom" className="custom-input" type="text" value={custom} onChange={(event) => setCustom(event.target.value)} placeholder="e.g. €₿~" maxLength="80" />
          </fieldset>
        </div>

        <div className="generator-actions">
          <button className="generate-button" type="button" onClick={generatePasswords} disabled={!hasOption}>
            <Icon name="refresh" />Generate{count > 1 ? ` ${count} passwords` : ' password'}<kbd>G</kbd>
          </button>
          <button className="download-button" type="button" onClick={downloadPasswords} disabled={!passwords.length} title="Download TXT (D)"><Icon name="download" /><span>TXT</span></button>
        </div>

        <div className="saved-section">
          <div className="saved-tabs" role="tablist" aria-label="Saved passwords">
            <button type="button" role="tab" aria-selected={activeList === 'results'} className={activeList === 'results' ? 'active' : ''} onClick={() => setActiveList('results')}>Results</button>
            <button type="button" role="tab" aria-selected={activeList === 'history'} className={activeList === 'history' ? 'active' : ''} onClick={() => setActiveList('history')}>History <span>{history.length}</span></button>
            <button type="button" role="tab" aria-selected={activeList === 'favorites'} className={activeList === 'favorites' ? 'active' : ''} onClick={() => setActiveList('favorites')}>Favorites <span>{favorites.length}</span></button>
          </div>
          {activeList === 'history' && <div className="saved-list">
            {history.length ? history.slice(0, 12).map((item) => <div className="saved-row" key={item.id}>
              <span aria-label={visible ? item.password : 'Password hidden'}>{displayPassword(item.password, visible)}</span>
              <button type="button" onClick={() => copyPassword(item.password)} aria-label="Copy history password"><Icon name="copy" /></button>
              <button type="button" className={favorites.includes(item.password) ? 'favorite active' : 'favorite'} onClick={() => toggleFavorite(item.password)} aria-label="Toggle favorite"><Icon name="star" /></button>
            </div>) : <p className="empty-state">Generated passwords will appear here.</p>}
            {history.length > 0 && <button className="clear-button" type="button" onClick={() => setHistory([])}>Clear history</button>}
          </div>}
          {activeList === 'favorites' && <div className="saved-list">
            {favorites.length ? favorites.map((password) => <div className="saved-row" key={password}>
              <span aria-label={visible ? password : 'Password hidden'}>{displayPassword(password, visible)}</span>
              <button type="button" onClick={() => copyPassword(password)} aria-label="Copy favorite password"><Icon name="copy" /></button>
              <button type="button" className="favorite active" onClick={() => toggleFavorite(password)} aria-label="Remove from favorites"><Icon name="star" /></button>
            </div>) : <p className="empty-state">Star a password to save it here.</p>}
            {favorites.length > 0 && <button className="clear-button" type="button" onClick={() => setFavorites([])}>Clear favorites</button>}
          </div>}
        </div>
      </section>
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  )
}

export default App

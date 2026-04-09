# URA — Analisi Competitiva & Feature Roadmap

## Ricerca Interfacce AI Commerciali (Aprile 2026)

---

## 1. ChatGPT (OpenAI)

### Feature Principali
- **Canvas** — pannello laterale per editing codice/testo con revisioni inline
- **Code Interpreter** — esecuzione Python nel browser con output visuale
- **GPTs** — assistenti custom con istruzioni e capabilities
- **File Upload** — documenti, immagini, dati
- **Model Selector** — switch tra GPT-5.4, GPT-5.4 Mini, modelli specializzati
- **Sidebar** — ricerca conversazioni, cartelle, organizzazione
- **Voice Mode** — conversazione vocale bidirezionale
- **Memory** — ricorda preferenze tra sessioni

### Pricing
| Tier | Prezzo | Limiti |
|------|--------|--------|
| Free | $0 | GPT-5.2 limitato |
| Plus | $20/mo | 160 msg/3h poi downgrade |
| Pro | $200/mo | Illimitato, reasoning avanzato |

### Limitazioni Note
- Rate limit 160 messaggi/3 ore, poi switch silenzioso a modello mini
- Nessuna visibilità su quanto contesto rimane
- Canvas non esporta facilmente

---

## 2. Claude.ai (Anthropic)

### Feature Principali
- **Artifacts** — preview interattivo HTML/React/SVG nel pannello laterale
- **Projects** — workspace separati con istruzioni custom
- **MCP Integrations** — connessione a Gmail, Calendar, Slack, GitHub, Notion, ecc.
- **Styles** — stili di scrittura personalizzati
- **Extended Thinking** — ragionamento esplicito visibile
- **File Upload** — PDF, immagini, codice
- **Visual Generation** — grafici, diagrammi, SVG

### Pricing
| Tier | Prezzo | Caratteristiche |
|------|--------|-----------------|
| Free | $0 | Limiti giornalieri |
| Pro | $20/mo | Uso standard |
| Max 5x | $100/mo | 5x messaggi |
| Max 20x | $200/mo | 20x messaggi, priorità |

### Limitazioni Note
- Artifacts non persistono tra sessioni (risolto con MCP)
- No code execution nativo (solo preview)
- Limite contesto 200K ma degrado dopo 130K

---

## 3. Perplexity

### Feature Principali
- **Pro Search** — ricerca multi-step con sintesi automatica
- **Spaces** — workspace collaborativi con file + web
- **Citations** — fonti sempre visibili e verificabili
- **Model Council** — confronto output da più modelli simultanei
- **Collections** — organizzazione ricerche per progetto
- **Comet Browser** — browser AI-native

### Pricing
| Tier | Prezzo | Caratteristiche |
|------|--------|-----------------|
| Free | $0 | 5 Pro Search/giorno |
| Pro | $20/mo | Illimitato Pro Search |

### Differenziazione
- Focus su ricerca e citazioni, non generazione
- 780M+ query/mese, scaling massivo

---

## 4. v0.dev (Vercel)

### Feature Principali
- **UI Generation** — React/Shadcn/Tailwind da prompt
- **Git Integration** — branch, PR direttamente dalla chat
- **Database Connectivity** — Snowflake, AWS
- **One-Click Deploy** — URL live in secondi
- **Agentic Workflows** — pianificazione e debugging autonomo
- **VS Code Editor** — editing in-browser completo

### Pricing
| Tier | Prezzo | Token |
|------|--------|-------|
| Free | $0 | Limitato |
| Pro | $20/mo | Token-based |

### Limitazioni
- Solo frontend (backend limitato)
- Legato all'ecosistema Vercel
- No backend complesso

---

## 5. Bolt.new

### Feature Principali
- **Full-Stack Generation** — frontend + backend + DB
- **Multi-Model** — Claude, GPT-4o, Gemini selezionabili
- **Bolt Cloud** — database, auth, storage, hosting integrati
- **Terminal** — accesso shell completo
- **File Tree** — struttura progetto visibile
- **Hot Reload** — preview live durante sviluppo

### Pricing
| Tier | Prezzo | Billing |
|------|--------|---------|
| Free | $0 | Limitato |
| Pro | $25/mo | Per token |

### Target: Sviluppatori che vogliono controllo

---

## 6. Lovable

### Feature Principali
- **Chat-First** — conversazione naturale per costruire app
- **Supabase Deep Integration** — tabelle, RLS, auth automatici
- **Visual Builder** — no-code friendly
- **Deployment** — hosting integrato
- **Collaboration** — team features

### Pricing
| Tier | Prezzo | Billing |
|------|--------|---------|
| Free | $0 | Limitato |
| Pro | $25/mo | Per messaggio |

### Target: Non-sviluppatori che vogliono app reali

---

## Limitazioni Comuni Identificate

### 1. Context Window
- **Problema**: Gap tra capacità dichiarata e reale (200K → 130K effettivi)
- **Sintomo**: Dopo 20 turni, AI inizia a contraddirsi
- **URA Fix**: Mostrare indicatore contesto rimanente

### 2. Rate Limits
- **Problema**: Limiti nascosti, downgrade silenzioso
- **Sintomo**: Switch a modello inferiore senza avviso
- **URA Fix**: Mostrare limiti chiari, warning prima del raggiungimento

### 3. Persistenza
- **Problema**: Artifacts/output non persistono
- **Sintomo**: Lavoro perso al refresh
- **URA Fix**: LocalStorage + export automatico

### 4. Interoperabilità
- **Problema**: Lock-in a ecosistemi specifici
- **Sintomo**: Difficile esportare/migrare
- **URA Fix**: Export standard (HTML, JSON), no lock-in

### 5. Trasparenza Costi
- **Problema**: Pricing confuso, token vs messaggi
- **Sintomo**: Sorprese in fatturazione
- **URA Fix**: Contatore token real-time, stima costo

---

## Trend 2026

### 1. Agentic AI
- 40% app enterprise integreranno agent entro fine 2026
- Multi-agent collaboration
- Task autonomi con supervisione umana

### 2. Voice + Multimodal
- 50% consumatori preferisce interazione multimodale
- Voice con intelligenza emotiva
- Real-time translation

### 3. MCP (Model Context Protocol)
- Standard emergente per connessioni esterne
- 6000+ app via Zapier
- Gmail, Slack, GitHub, Notion native

### 4. Real-Time Collaboration
- Human + AI working insieme
- Handoff fluido tra agenti
- Contesto condiviso

---

## Feature Roadmap URA

### Fase 1: Core (FATTO)
- [x] Chat con streaming
- [x] Artifact preview inline
- [x] Toggle anteprima/codice
- [x] Copia/Scarica
- [x] Finestra flottante PiP
- [x] Minimizza/Ripristina
- [x] Multi-modello (Sonnet/Opus/Haiku)
- [x] API key diretta
- [x] Auto-retry rate limit
- [x] Dark/Light theme

### Fase 2: Parity (DA FARE)
- [ ] **Context Indicator** — barra che mostra % contesto usato
- [ ] **Token Counter** — mostra token in/out per messaggio
- [ ] **Cost Estimator** — stima costo per API key utente
- [ ] **Projects** — workspace separati con istruzioni custom
- [ ] **File Upload** — PDF, immagini, documenti
- [ ] **Code Execution** — run Python/JS nel browser (Pyodide/QuickJS)
- [ ] **Export History** — backup completo conversazioni
- [ ] **Search** — ricerca full-text nelle conversazioni

### Fase 3: Differenziazione
- [ ] **Multi-Artifact** — più preview simultanei
- [ ] **Version History** — timeline modifiche artifact
- [ ] **Collaboration** — share artifact con link
- [ ] **Templates** — starter per tipi comuni (landing, dashboard, game)
- [ ] **MCP Client** — connessione a servizi esterni
- [ ] **Voice Input** — speech-to-text nativo
- [ ] **Mobile Optimized** — touch gestures, responsive

### Fase 4: Agentic
- [ ] **Auto-Improve** — iterazione automatica su feedback
- [ ] **Multi-Step** — task complessi con planning
- [ ] **Tool Use** — API calls, web scraping
- [ ] **Memory** — ricorda preferenze utente
- [ ] **Scheduled Tasks** — esecuzione programmata

---

## Vantaggi Competitivi URA

1. **Zero Lock-in** — tutto locale, export standard
2. **API Diretta** — usa il tuo abbonamento, nessun intermediario
3. **Trasparenza** — vedi token, costi, contesto
4. **Offline-First** — funziona senza cloud (con API key)
5. **Open Architecture** — estendibile, no vendor lock-in

---

## Sources

- [OpenAI Canvas](https://openai.com/index/introducing-canvas/)
- [Claude Artifacts Guide](https://albato.com/blog/publications/how-to-use-claude-artifacts-guide)
- [Perplexity Features](https://www.index.dev/blog/perplexity-statistics)
- [v0.dev Guide](https://www.nxcode.io/resources/news/v0-by-vercel-complete-guide-2026)
- [Bolt vs Lovable](https://www.nxcode.io/resources/news/lovable-vs-bolt-new-2026-ai-app-builder-comparison)
- [AI Pricing 2026](https://www.nxcode.io/resources/news/claude-max-vs-chatgpt-pro-2026-premium-ai-comparison)
- [Context Limitations](https://atlan.com/know/llm-context-window-limitations/)
- [Voice AI Trends](https://www.parloa.com/blog/ai-trends-2026/)

# URA Features Plan — Roadmap Completa

Analisi basata su: Claude Code, Claude.ai, ChatGPT, Gemini, Perplexity, Cursor, Copilot, Windsurf, v0.dev, bolt.new, Lovable.

## PRIORITA 1: Funzioni Core (Essenziali)

### 1.1 Sistema Progetti Avanzato
**Stato attuale**: Base implementata (create, edit, delete, load)
**Da aggiungere**:
- [ ] Knowledge Base per progetto (upload file persistenti)
- [ ] Collegamento chat multiple al progetto
- [ ] System prompt per progetto (già presente, migliorare UI)
- [ ] Export/import progetti completi
- [ ] Duplicazione completa con chat collegate

### 1.2 Memory System
**Ispirato da**: ChatGPT Memory, Gemini Personalization, Claude.ai Memory
**Funzioni**:
- [ ] Memoria automatica cross-conversazione
- [ ] Preferenze utente persistenti
- [ ] Fatti appresi dalle conversazioni
- [ ] UI per visualizzare/modificare/eliminare memorie
- [ ] Toggle attiva/disattiva per conversazione

### 1.3 Custom Instructions Globali
**Stato attuale**: Solo system prompt per settings
**Da aggiungere**:
- [ ] Profile section con info utente (nome, ruolo, stile preferito)
- [ ] Istruzioni "Come rispondere" globali
- [ ] Istruzioni "Cosa sapere" globali
- [ ] Preview di come Claude userà le istruzioni

### 1.4 File Upload Avanzato
**Stato attuale**: Base per immagini
**Da aggiungere**:
- [ ] Upload PDF con parsing testo
- [ ] Upload documenti (DOCX, TXT, CSV)
- [ ] Upload code files con syntax highlighting
- [ ] Preview inline per tutti i tipi
- [ ] Drag & drop su chat
- [ ] Limiti visibili (30MB max, formati supportati)

---

## PRIORITA 2: Funzioni Produttività

### 2.1 Canvas/Workspace Mode
**Ispirato da**: ChatGPT Canvas, Cursor Composer
**Funzioni**:
- [ ] Editor side-by-side con chat
- [ ] Modifica inline del codice generato
- [ ] Versioning e diff tra iterazioni
- [ ] Export diretto a file
- [ ] Undo/redo su modifiche

### 2.2 Web Search
**Stato attuale**: Toggle presente ma non funzionante
**Da implementare**:
- [ ] Integrazione con API di ricerca
- [ ] Citazioni inline con fonte
- [ ] Modalità "ricerca prima di rispondere"
- [ ] Focus modes (web, academic, news)

### 2.3 Artifacts Evoluti
**Stato attuale**: Preview HTML funzionante
**Da aggiungere**:
- [ ] Condivisione pubblica con link
- [ ] Embedding in siti esterni
- [ ] Download diretto (HTML, JS, CSS separati)
- [ ] Versioning artifacts
- [ ] Galleria artifacts per progetto

### 2.4 Voice Input
**Ispirato da**: ChatGPT Voice, Windsurf Voice
**Funzioni**:
- [ ] Web Speech API per input vocale
- [ ] Trascrizione real-time
- [ ] Comandi vocali ("invia", "cancella", "nuova chat")
- [ ] Indicatore recording

---

## PRIORITA 3: Funzioni Avanzate

### 3.1 Agent Mode
**Ispirato da**: Cursor Agent, Lovable Agent, Windsurf Cascade
**Funzioni**:
- [ ] Esecuzione multi-step autonoma
- [ ] Piano visibile prima dell'esecuzione
- [ ] Checkpoint e rollback
- [ ] Debug autonomo (riprova se fallisce)
- [ ] Task queue con stato

### 3.2 Code Execution (Sandbox)
**Ispirato da**: ChatGPT Code Interpreter, bolt.new
**Funzioni**:
- [ ] Esecuzione JS in iframe sandboxed
- [ ] Output console visibile
- [ ] Data visualization (grafici)
- [ ] File generation (CSV, JSON export)

### 3.3 Collaboration
**Ispirato da**: Claude Projects sharing, Perplexity Spaces
**Funzioni**:
- [ ] Condivisione conversazione con link
- [ ] Export formattato (MD, PDF, JSON)
- [ ] Invita collaboratori (futuro)

### 3.4 Model Comparison
**Ispirato da**: Perplexity Model Council, Windsurf Arena
**Funzioni**:
- [ ] Side-by-side output di modelli diversi
- [ ] Voting su risposta migliore
- [ ] Statistiche personali preferenze

---

## PRIORITA 4: UI/UX Polish

### 4.1 Onboarding Migliorato
**Stato attuale**: Tutorial 5 step
**Da aggiungere**:
- [ ] Demo interattiva
- [ ] Esempi pre-costruiti cliccabili
- [ ] Tour guidato dell'interfaccia

### 4.2 Keyboard Shortcuts
**Ispirato da**: Claude Code keybindings
**Funzioni**:
- [ ] Cmd/Ctrl+K per nuova chat
- [ ] Cmd/Ctrl+/ per comandi rapidi
- [ ] Navigazione chat con frecce
- [ ] Vim mode (opzionale)
- [ ] Customizzazione shortcuts

### 4.3 Theme System
**Stato attuale**: Light/Dark base
**Da aggiungere**:
- [ ] Temi custom con color picker
- [ ] Tema auto (segue sistema)
- [ ] Accent color personalizzabile
- [ ] Font size/family settings

### 4.4 Mobile Experience
**Da aggiungere**:
- [ ] PWA con service worker
- [ ] Offline mode (chat salvate)
- [ ] Push notifications (per task lunghi)
- [ ] Gesture navigation

---

## IMPLEMENTAZIONE TECNICA

### Stack Attuale
- React + Vite
- localStorage per persistenza
- CSS custom con variabili
- Streaming via fetch

### Tecnologie da Aggiungere
| Funzione | Tecnologia |
|----------|------------|
| Memory | IndexedDB + sync localStorage |
| File Upload | FileReader API + parsing libs |
| Voice | Web Speech API |
| Code Execution | iframe sandbox |
| Web Search | Proxy API o MCP |
| PWA | Service Worker + manifest |
| Export PDF | html2pdf.js |
| Markdown | marked.js (già presente?) |

### Compatibilità Claude Code
URA usa Claude Code come backend, non API diretta. Le funzioni disponibili:
- **Streaming** via streamChat()
- **Thinking** (extended thinking) - già implementato
- **Vision** (image upload) - già implementato
- **System prompt** - già implementato
- **Models** - già implementato

Funzioni NON disponibili direttamente:
- Web Search (richiede tool/MCP)
- Code Execution (richiede sandbox)
- Memory (deve essere gestito client-side)

---

## ORDINE DI IMPLEMENTAZIONE SUGGERITO

### Fase 1: Consolidamento (1-2 giorni)
1. Fix progetti (se problemi)
2. Memory system base
3. Custom instructions UI migliorata
4. File upload esteso (PDF, DOCX)

### Fase 2: Produttività (3-5 giorni)
5. Canvas mode base
6. Artifacts versioning
7. Keyboard shortcuts
8. Voice input

### Fase 3: Avanzate (1-2 settimane)
9. Agent mode (multi-step)
10. Code execution sandbox
11. Share/export avanzato
12. PWA completa

### Fase 4: Polish (ongoing)
13. Temi custom
14. Mobile optimization
15. Performance tuning
16. Documentation

---

## RIFERIMENTI

### Funzioni da Claude Code CLI
- 91+ slash commands
- Task system
- Agent spawning
- Thinking modes
- Memory extraction
- Hooks system
- MCP integration

### Funzioni da Claude.ai
- Projects con Knowledge Base
- Artifacts condivisibili
- Memory automatica
- Custom instructions
- Web search

### Funzioni da Competitor
- **ChatGPT**: Operator/Agent, Canvas, Voice, Projects, GPTs
- **Gemini**: Deep Research, Gems, Visual Layout
- **Perplexity**: Focus Modes, Spaces, Collections
- **Cursor**: Composer, Agent Mode, Visual Editor
- **Windsurf**: Cascade, Flow Awareness, Memory
- **v0/bolt**: Full-stack generation, Deploy integrato
- **Lovable**: Agent Mode, Visual Edits

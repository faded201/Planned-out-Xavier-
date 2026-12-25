/**
 * <voice-picker>: lets people choose the voice an app talks in, hear it, and see who to thank for it.
 * One file, no packages. Works in plain pages, React, Next.js and anything else that shows HTML.
 *
 *   <script type="module" src="/voices/voice-picker.js"></script>
 *   <voice-picker src="/voices/voices.json" storage-key="my-app-voice"></voice-picker>
 *
 * Attributes
 *   src           the voice list. Clips are read from the same folder.
 *   storage-key   where this app remembers the choice (localStorage). Default: "app-voice".
 *   own-label     adds a first choice for the voice the app already has, for example "Xavier's own voice".
 *                 Its id is "", so the app sends no voice name.
 *   sample-url    optional address on YOUR site that answers with a sample made by the voice server, with {id}
 *                 where the voice goes, for example "/api/voice-sample?voice={id}". Without it, or if it fails,
 *                 the button plays the original recording. Never put the voice server's own address or key here:
 *                 anyone could read them.
 *   heading       the title. Default: "Voice".
 *
 * Event: "voicechange", with event.detail.id. In code: savedVoice("my-app-voice") gives the chosen id.
 */

export async function loadVoices(src) {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`voice list: ${response.status}`);
  return response.json();
}

export function savedVoice(storageKey = 'app-voice') {
  try { return localStorage.getItem(storageKey); } catch { return null; }
}

export function saveVoice(storageKey, id) {
  try { localStorage.setItem(storageKey, id); } catch { /* private mode: the choice lasts until the page closes */ }
}

/** The saved choice if the list still has it, then the app's own voice if it has one, then the list's default. */
export function pickVoice(data, saved, hasOwn) {
  const ids = data.voices.map((voice) => voice.id);
  if (saved === '' && hasOwn) return '';
  if (ids.includes(saved)) return saved;
  if (hasOwn) return '';
  return ids.includes(data.default) ? data.default : ids[0];
}

const STYLE = `
:host{display:block;font:inherit;color:inherit}
fieldset{border:0;margin:0;padding:0;min-width:0}
legend,h3{font-size:1em;font-weight:600;margin:0 0 .5em;padding:0}
.row{display:flex;align-items:center;gap:.75em;padding:.6em .75em;margin:0 0 .5em;border:1px solid var(--voice-border,rgba(128,128,128,.45));border-radius:.6em}
.row:has(input:checked){border-color:var(--voice-accent,currentColor);box-shadow:inset 0 0 0 1px var(--voice-accent,currentColor)}
label{flex:1;display:flex;align-items:center;gap:.6em;cursor:pointer;min-width:0;min-height:2.75em}
input{accent-color:var(--voice-accent,auto);width:1.15em;height:1.15em;margin:0;flex:none}
b{display:block}small{opacity:.8}
button{font:inherit;font-size:.9em;color:inherit;background:none;border:1px solid var(--voice-border,rgba(128,128,128,.6));border-radius:.5em;min-height:2.75em;padding:0 .8em;cursor:pointer;white-space:nowrap}
button:focus-visible,input:focus-visible,a:focus-visible{outline:2px solid var(--voice-accent,currentColor);outline-offset:2px}
.status{min-height:1.4em;margin:.25em 0 .75em;font-size:.9em}
.credits{font-size:.85em;line-height:1.5}.credits p{margin:0 0 .5em;overflow-wrap:anywhere}
a{color:inherit}`;

function el(tag, text, attributes = {}) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

// Pages rendered on a server have no HTMLElement; the picker only starts in the browser.
const Base = globalThis.HTMLElement ?? class {};

export class VoicePicker extends Base {
  #data = null;
  #value = '';
  #audio = null;
  #play = 0;
  #button = null;

  get value() { return this.#value; }
  get storageKey() { return this.getAttribute('storage-key') || 'app-voice'; }

  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    if (!this.#data) void this.#load();
  }

  disconnectedCallback() { this.stop(); }

  async #load() {
    const src = new URL(this.getAttribute('src') || 'voices.json', document.baseURI);
    try {
      const data = await loadVoices(src);
      this.#data = data;
      this.src = src;
      this.#value = pickVoice(data, savedVoice(this.storageKey), this.hasAttribute('own-label'));
      this.#render();
    } catch {
      this.shadowRoot.replaceChildren(el('style', STYLE), el('p', "The voices couldn't load. Reload the page to try again.", { role: 'alert' }));
    }
  }

  #render() {
    const field = el('fieldset');
    field.append(el('legend', this.getAttribute('heading') || 'Voice'));
    const own = this.getAttribute('own-label');
    const choices = own === null ? [] : [{ id: '', name: own, about: 'The voice this app has now' }];
    for (const voice of [...choices, ...this.#data.voices]) field.append(this.#row(voice));
    this.status = el('p', '', { class: 'status', role: 'status' });
    this.shadowRoot.replaceChildren(el('style', STYLE), field, this.status, this.#credits());
  }

  #row(voice) {
    const row = el('div', '', { class: 'row' });
    const label = el('label');
    const input = el('input', '', { type: 'radio', name: 'voice', value: voice.id });
    input.checked = voice.id === this.#value;
    input.addEventListener('change', () => this.#choose(voice));
    const words = el('span');
    words.append(el('b', voice.name), el('small', voice.about));
    label.append(input, words);
    row.append(label);
    if (voice.clip) {
      const button = el('button', 'Play sample', { type: 'button', 'aria-label': `Play sample of ${voice.name}` });
      button.addEventListener('click', () => (this.#button === button ? this.stop() : void this.#sample(voice, button)));
      row.append(button);
    }
    return row;
  }

  #choose(voice) {
    this.#value = voice.id;
    saveVoice(this.storageKey, voice.id);
    this.status.textContent = `${voice.name} is now the voice.`;
    this.dispatchEvent(new CustomEvent('voicechange', { bubbles: true, composed: true, detail: { id: voice.id } }));
  }

  async #sample(voice, button) {
    this.stop();
    const turn = this.#play;
    this.#button = button;
    button.textContent = 'Stop';
    const original = [new URL(voice.clip, this.src).href, `Playing the original recording of ${voice.name}.`];
    const template = this.getAttribute('sample-url');
    const tries = template ? [[template.replaceAll('{id}', encodeURIComponent(voice.id)), `Playing ${voice.name} as the app sounds.`], original] : [original];
    for (const [url, message] of tries) {
      const audio = new Audio(url);
      this.#audio = audio;
      try {
        await audio.play();
        if (turn !== this.#play) return;
        this.status.textContent = message;
        audio.onended = () => { if (turn === this.#play) this.stop(); };
        return;
      } catch {
        if (turn !== this.#play) return;
      }
    }
    this.stop();
    this.status.textContent = `The sample of ${voice.name} couldn't play.`;
  }

  /** Stops the sample. */
  stop() {
    this.#play += 1;
    this.#audio?.pause();
    this.#audio = null;
    if (this.#button) this.#button.textContent = 'Play sample';
    this.#button = null;
    if (this.status) this.status.textContent = '';
  }

  #credits() {
    const section = el('section', '', { class: 'credits', 'aria-label': 'Voice credits' });
    section.append(el('h3', 'Voice credits'));
    const used = new Set(this.#data.voices.map((voice) => voice.credit));
    for (const [id, credit] of Object.entries(this.#data.credits)) {
      if (!used.has(id)) continue;
      const p = el('p', `${credit.text} `);
      const link = (text, url) => (/^https:\/\//.test(url || '') ? el('a', text, { href: url, target: '_blank', rel: 'noopener' }) : el('span', text));
      p.append(link(credit.title, credit.source), ` by ${credit.by}. `, link(credit.license, credit.licenseUrl), `. ${credit.changes}`);
      section.append(p);
    }
    return section;
  }
}

if (globalThis.customElements && !customElements.get('voice-picker')) customElements.define('voice-picker', VoicePicker);

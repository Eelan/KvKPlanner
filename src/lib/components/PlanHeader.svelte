<script lang="ts">
  import { Shield, Image, Upload, Download } from '@lucide/svelte';
  import { download, exportImage } from '$lib/browser/map';
  import { parsePlan, type Plan } from '$lib/domain/plan';
  import type { Labels } from '$lib/i18n';
  import {
    languages,
    isLanguage,
    type Preference,
    type Language,
  } from '$lib/languages';
  let {
    plan,
    t,
    commit,
    language,
    preferred,
    changeLanguage,
  }: {
    plan: Plan;
    t: Labels;
    commit: (plan: Plan) => void;
    language: Language;
    preferred: Preference;
    changeLanguage: (language: Preference) => void;
  } = $props();
  let file: HTMLInputElement;
  async function loadFile() {
    const json = file.files?.[0];
    file.value = '';
    if (!json) return;
    try {
      if (json.size > 2e6) throw Error();
      const next = parsePlan(await json.text());
      if (confirm(t.replace)) commit(next);
    } catch {
      alert(t.invalid);
    }
  }
</script>

<header>
  <div class="brand">
    <Shield size={40} color="#edc47d" aria-hidden="true" />
    <div>
      <small>LAST ASYLUM · PLAGUE</small>
      <h1>{t.brand}</h1>
    </div>
  </div>
  <select
    aria-label={t.language}
    value={preferred}
    onchange={(e) => {
      const code = e.currentTarget.value;
      changeLanguage(isLanguage(code) ? code : 'auto');
    }}
  >
    <option value="auto">{t.autoLanguage} · {language.toUpperCase()}</option>
    {#each languages as code}<option value={code}>
        {code.toUpperCase()}
      </option>{/each}
  </select>
  <input
    type="file"
    hidden
    bind:this={file}
    accept=".json"
    onchange={loadFile}
  />
  <button
    title={t.importPlan}
    aria-label={t.importPlan}
    onclick={() => file.click()}
  >
    <Upload size={19} />
  </button>
  <button
    title={t.save}
    aria-label={t.save}
    onclick={() =>
      download(
        new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }),
        'kvk.json',
      )}
  >
    <Download size={19} />
  </button>
  <button
    title={t.image}
    aria-label={t.image}
    class="gold"
    onclick={() => exportImage(plan, t)}
  >
    <Image size={19} />
  </button>
</header>

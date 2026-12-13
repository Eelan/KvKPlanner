<script lang="ts">
  import { Shield, Image, Upload, Download } from '@lucide/svelte';
  import { download, exportImage } from '$lib/browser/map';
  import { parsePlan, type Plan } from '$lib/domain/plan';
  import type { Labels, Language } from '$lib/i18n';
  let {
    plan,
    t,
    commit,
    language,
    changeLanguage,
  }: {
    plan: Plan;
    t: Labels;
    commit: (plan: Plan) => void;
    language: Language;
    changeLanguage: (language: Language) => void;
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
    value={language}
    onchange={(e) =>
      changeLanguage(e.currentTarget.value === 'en' ? 'en' : 'fr')}
  >
    <option value="fr">FR</option><option value="en">EN</option>
  </select>
  <input
    type="file"
    hidden
    bind:this={file}
    accept=".json"
    onchange={loadFile}
  />
  <button onclick={() => file.click()}>
    <Upload size={16} />{t.importPlan}
  </button>
  <button
    onclick={() =>
      download(
        new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }),
        'kvk.json',
      )}
  >
    <Download size={16} />{t.save}
  </button>
  <button class="gold" onclick={() => exportImage(plan, t)}>
    <Image size={16} />{t.image}
  </button>
</header>

<script lang="ts">
  import { base } from '$app/paths';
  import { BookOpen } from '@lucide/svelte';
  import Account from './Account.svelte';
  import { Shield, Image, Upload, Download } from '@lucide/svelte';
  import { download, exportImage } from '$lib/browser/map';
  import { parsePlan, type Plan } from '$lib/domain/plan';
  import type { Labels } from '$lib/i18n';
  import { languages, isLanguage, type Language } from '$lib/languages';
  let {
    plan,
    t,
    commit,
    language,
    territory,
    readonly,
    managing,
    sessionChanged,
    canLeave,
    changeLanguage,
  }: {
    plan: Plan;
    t: Labels;
    commit: (plan: Plan) => void;
    language: Language;
    territory: boolean;
    readonly: boolean;
    managing: boolean;
    sessionChanged: (
      session: import('@supabase/auth-js').Session | null,
    ) => void;
    canLeave: () => boolean;
    changeLanguage: (language: Language) => void;
  } = $props();
  const imageLabel = $derived(
    territory
      ? t.territoryImage
      : plan.agreement.enabled
        ? t.fullImage
        : t.image,
  );
  let file = $state<HTMLInputElement>();
  async function loadFile() {
    if (!file) return;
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
  <div class="language">
    <svg viewBox="0 0 60 40" width="24" height="16" aria-hidden="true">
      {#if language === 'fr'}
        <path fill="#fff" d="M0 0h60v40H0z" />
        <path fill="#002395" d="M0 0h20v40H0z" />
        <path fill="#ed2939" d="M40 0h20v40H40z" />
      {:else if language === 'de'}
        <path fill="#000" d="M0 0h60v40H0z" />
        <path fill="#dd0000" d="M0 13.33h60v26.67H0z" />
        <path fill="#ffce00" d="M0 26.67h60V40H0z" />
      {:else if language === 'ru'}
        <path fill="#fff" d="M0 0h60v40H0z" />
        <path fill="#0039a6" d="M0 13.33h60v26.67H0z" />
        <path fill="#d52b1e" d="M0 26.67h60V40H0z" />
      {:else}
        <path fill="#012169" d="M0 0h60v40H0z" />
        <path stroke="white" stroke-width="8" d="M0 0l60 40M0 40L60 0" />
        <path stroke="#c8102e" stroke-width="3" d="M0 0l60 40M0 40L60 0" />
        <path stroke="white" stroke-width="13" d="M30 0v40M0 20h60" />
        <path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60" />
      {/if}
    </svg>
    <select
      aria-label={t.language}
      value={language}
      onchange={(e) => {
        const code = e.currentTarget.value;
        if (isLanguage(code)) changeLanguage(code);
      }}
    >
      {#each languages as code}<option value={code}>
          {code.toUpperCase()}
        </option>{/each}
    </select>
  </div>
  {#if !managing}<input
      type="file"
      hidden
      bind:this={file}
      accept=".json"
      onchange={loadFile}
    />
    <button
      disabled={readonly}
      title={t.importPlan}
      aria-label={t.importPlan}
      onclick={() => file?.click()}
    >
      <Upload size={19} />
    </button>
    <button
      title={t.save}
      aria-label={t.save}
      onclick={() =>
        download(
          new Blob([JSON.stringify(plan, null, 2)], {
            type: 'application/json',
          }),
          'kvk.json',
        )}
    >
      <Download size={19} />
    </button>
    <button
      title={imageLabel}
      aria-label={imageLabel}
      class="gold"
      onclick={() => exportImage(plan, t, territory)}
    >
      <Image size={19} />
    </button>
  {/if}<a
    class="guide"
    href={base + '/guide/?lang=' + language}
    target="_blank"
    rel="noopener"
    title={t.guideTab}
  >
    <BookOpen size={18} />{t.guide}
  </a>
  <Account {sessionChanged} {canLeave} {t} />
</header>

<style>
  .guide {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 44px;
    padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: 7px;
    color: var(--gold);
  }
  .guide:hover {
    border-color: var(--gold);
  }
  .language {
    position: relative;
  }
  .language svg {
    position: absolute;
    left: 11px;
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
    border-radius: 2px;
    overflow: hidden;
  }
  .language select {
    padding-left: 42px;
  }
</style>

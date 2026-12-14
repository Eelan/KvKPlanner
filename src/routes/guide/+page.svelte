<script lang="ts">
  import { base } from '$app/paths';
  import { onMount } from 'svelte';
  import { labels } from '$lib/i18n';
  import { detectLanguage, isLanguage, type Language } from '$lib/languages';
  import { loadLanguage } from '$lib/browser/storage';
  import {
    ArrowLeft,
    Brush,
    Move,
    Eraser,
    RectangleHorizontal,
    Image,
    Download,
  } from '@lucide/svelte';
  let language = $state<Language>('en');
  let t = $derived(labels(language));
  onMount(() => {
    const param = new URLSearchParams(location.search).get('lang');
    language = isLanguage(param) ? param : detectLanguage(navigator.languages);
    if (!param)
      try {
        const saved = loadLanguage();
        if (isLanguage(saved)) language = saved;
      } catch {
        /* Browser storage is optional. */
      }
    document.documentElement.lang = language;
  });
  const tools = $derived([
    { icon: RectangleHorizontal, name: t.rect, description: t.guideRect },
    { icon: Brush, name: t.brush, description: t.guideBrush },
    { icon: Eraser, name: t.erase, description: t.guideErase },
    { icon: Move, name: t.pan, description: t.guideMove },
  ]);
</script>

<svelte:head><title>{t.guide} · KvK Planner</title></svelte:head>
<div class="manual">
  <header>
    <div class="brand"><small>KvK Planner · 284</small></div>
    <a href={base + '/'}><ArrowLeft size={16} />{t.guideBack}</a>
  </header>
  <h1>{t.guideTitle}</h1>
  <p>{t.guideIntro}</p>
  <nav>
    {#each [t.guideTeams, t.guideBorder, t.guidePlace, t.guideShare, t.guideAccount] as item, i}<a
        href={'#step' + i}
      >
        {item}
      </a>{/each}
  </nav>
  <section id="step0">
    <h2>01 · {t.guideTeams}</h2>
    <p>{t.guideTeamsBody}</p>
  </section>
  <section id="step1">
    <h2>02 · {t.guideBorder}</h2>
    <p>{t.guideBorderBody}</p>
  </section>
  <section id="step2">
    <h2>03 · {t.guidePlace}</h2>
    <p>{t.guidePlaceBody}</p>
    {#each tools as tool}{@const Icon = tool.icon}
      <div class="line">
        <strong><Icon size={18} />{tool.name}</strong>{tool.description}
      </div>{/each}
  </section>
  <section id="step3">
    <h2>04 · {t.guideShare}</h2>
    <div class="line">
      <strong><Image size={18} />{t.image}</strong>{t.guideImage}
    </div>
    <div class="line">
      <strong><Download size={18} />{t.save}</strong>{t.guideFile}
    </div>
  </section>
  <section id="step4">
    <h2>05 · {t.guideAccount}</h2>
    <p>{t.guideRead}</p>
    <p>{t.guideEdit}</p>
  </section>
</div>

<style>
  .manual {
    max-width: 820px;
    margin: auto;
    padding-bottom: 30px;
  }
  a,
  strong {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--gold);
  }
  a:hover {
    text-decoration: underline;
  }
  h1 {
    font-size: clamp(24px, 5vw, 36px);
  }
  p,
  .line {
    font-size: 16px;
    line-height: 1.6;
    color: #cbd5e1;
  }
  nav {
    margin: 22px 0;
    gap: 8px 18px;
  }
  section {
    scroll-margin: 16px;
    padding: 22px;
  }
  .line {
    display: grid;
    grid-template-columns: 210px 1fr;
    border-top: 1px solid var(--line);
    margin-top: 14px;
    padding-top: 12px;
    gap: 8px;
  }
  strong {
    color: inherit;
    align-self: start;
  }
  @media (max-width: 620px) {
    .line {
      grid-template-columns: 1fr;
    }
  }
</style>

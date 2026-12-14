<script lang="ts">
  import { base } from '$app/paths';
  import { loginEnabled } from '$lib/features';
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
  let dialog: HTMLDialogElement;
  let enlarged = $state('');
  let caption = $state('');
  const chapters = $derived([
    t.guideTeams,
    t.guideBorder,
    t.guidePlace,
    t.guideShare,
    t.guideAccount,
  ]);
</script>

<svelte:head><title>{t.guide} · KvK Planner</title></svelte:head>
{#snippet picture(file: string, label: string)}
  {@const url = base + '/guide/' + language + '/' + file + '.png'}
  <button
    class="shot"
    aria-label={t.guideEnlarge + ' · ' + label}
    onclick={() => {
      enlarged = url;
      caption = label;
      dialog.showModal();
    }}
  >
    <img src={url} alt={label} loading="lazy" />
  </button>
{/snippet}
<div class="manual" id="contents">
  <header>
    <div class="brand"><small>KvK Planner · 284</small></div>
    <a href={base + '/'}><ArrowLeft size={16} />{t.guideBack}</a>
  </header>
  <small>{t.guideExample}</small>
  <h1>{t.guideTitle}</h1>
  <p>{t.guideIntro}</p>
  <nav aria-label={t.guideTop}>
    {#each chapters as item, i}<a href={'#step' + i}>
        0{i + 1} · {item}
      </a>{/each}
  </nav>
  <section id="step0">
    <div class="split">
      <div>
        <h2>01 · {t.guideTeams}</h2>
        <p>{t.guideTeamsBody}</p>
        <p>{t.guideRoster}</p>
        <p>{t.guideTarget}</p>
        <aside>{t.guideOffline}</aside>
      </div>
      {@render picture('alliances', t.alliances)}
    </div>
  </section>
  <section id="step1">
    <div class="split">
      <div>
        <h2>02 · {t.guideBorder}</h2>
        <p>{t.guideBorderBody}</p>
        <p>{t.guideRatio}</p>
        <p>{t.drawHelp}</p>
      </div>
      {@render picture('agreement', t.agreement)}
    </div>
    {@render picture('presets', t.presets)}
    <aside>{t.guideConflict}</aside>
  </section>
  <section id="step2">
    <h2>03 · {t.guidePlace}</h2>
    <p>{t.guidePlaceBody}</p>
    <p>{t.guideTry}</p>
    {@render picture('map', t.guideKeys)}
    <p>{t.guideHover}</p>
    {#each tools as tool}{@const Icon = tool.icon}
      <div class="line">
        <strong><Icon size={18} />{tool.name}</strong>{tool.description}
      </div>{/each}
    <p>{t.guideUndo}</p>
    <aside>{t.guideBlocked}</aside>
  </section>
  <section id="step3">
    <h2>04 · {t.guideShare}</h2>
    {@render picture('exports', t.guideShare)}
    <div class="line">
      <strong><Image size={18} />{t.image}</strong>{t.guideImage}
    </div>
    <div class="line">
      <strong><Download size={18} />{t.save}</strong>{t.guideFile}
    </div>
    <aside>{t.guidePrivate}</aside>
  </section>
  <section id="step4">
    <div class="split">
      <div>
        <h2>05 · {t.guideAccount}</h2>
        {#if !loginEnabled}<aside>{t.loginPaused}</aside>{/if}
        <h3>{t.viewer}</h3>
        <p>{t.guideRead}</p>
        <h3>{t.editor}</h3>
        <p>{t.guideEdit}</p>
      </div>
      {@render picture('account', t.signIn)}
    </div>
    <aside>{t.guideLost}</aside>
  </section>
  <a href="#contents">↑ {t.guideTop}</a>
</div>
<dialog bind:this={dialog} aria-label={caption}>
  <div class="row">
    <strong>{caption}</strong><button onclick={() => dialog.close()}>
      {t.dismiss}
    </button>
  </div>
  {#if enlarged}<img src={enlarged} alt={caption} />{/if}
</dialog>

<style>
  .manual {
    max-width: 950px;
    margin: auto;
    padding-bottom: 32px;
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
    font-size: clamp(28px, 5vw, 40px);
  }
  h2 {
    font-size: 18px;
    text-transform: none;
    letter-spacing: 0;
  }
  h3 {
    margin-top: 16px;
    font-weight: 650;
  }
  p,
  .line,
  aside {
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
    padding: clamp(16px, 3vw, 30px);
    margin-bottom: 20px;
  }
  .split {
    display: grid;
    grid-template-columns: 1fr minmax(230px, 33%);
    align-items: start;
    gap: 24px;
  }
  aside {
    display: block;
    margin-top: 20px;
    padding: 12px 16px;
    border-left: 3px solid var(--gold);
    background: #edc47d0c;
  }
  .shot {
    display: block;
    max-width: 100%;
    margin: 20px auto 0;
    padding: 0;
    cursor: zoom-in;
    overflow: hidden;
  }
  .split .shot {
    margin-top: 0;
  }
  .shot img {
    display: block;
    max-width: 100%;
    height: auto;
  }
  dialog {
    max-width: 96vw;
    max-height: 92dvh;
    overflow: auto;
  }
  dialog img {
    max-width: none;
    margin-top: 12px;
  }
  dialog .row {
    position: sticky;
    left: 0;
    top: 0;
    background: var(--panel);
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
  @media (max-width: 700px) {
    .line,
    .split {
      grid-template-columns: minmax(0, 1fr);
    }
    nav {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>

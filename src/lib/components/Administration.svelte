<script lang="ts">
  import { onMount } from 'svelte';
  import { ArrowLeft, RefreshCw, ShieldCheck } from '@lucide/svelte';
  import type { Session } from '@supabase/auth-js';
  import type { Labels } from '$lib/i18n';
  import type { Member, Role } from '$lib/browser/shared';
  let { session, t }: { session: Session; t: Labels } = $props();
  let accounts = $state.raw<Member[]>([]);
  let search = $state('');
  let filter = $state('all');
  let busy = $state(true);
  let failed = $state(false);
  let saved = $state(false);
  let target = $state.raw<Member | null>(null);
  let next = $state<Role>('viewer');
  let dialog: HTMLDialogElement;
  const choices = ['viewer', 'editor', 'admin'] as const;
  const matches = $derived(
    accounts.filter(
      (a) =>
        a.email.toLowerCase().includes(search.trim().toLowerCase()) &&
        (filter === 'all' || filter === (a.confirmed ? a.role : 'pending')),
    ),
  );
  async function load() {
    busy = true;
    failed = false;
    saved = false;
    try {
      const api = await import('$lib/browser/shared');
      accounts = await api.listAccounts(session.access_token);
    } catch {
      accounts = [];
      failed = true;
    } finally {
      busy = false;
    }
  }
  onMount(() => {
    void load();
  });
  function edit(member: Member) {
    target = member;
    next = member.role;
    dialog.showModal();
  }
  async function save() {
    if (!target || busy || next === target.role) return;
    const member = target;
    const role = next;
    busy = true;
    saved = false;
    failed = false;
    dialog.close();
    try {
      const api = await import('$lib/browser/shared');
      await api.changeRole(session.access_token, member, role);
      await load();
      saved = !failed;
    } catch {
      accounts = [];
      failed = true;
    } finally {
      busy = false;
    }
  }
</script>

<div class="admin-page">
  <a href="#planner"><ArrowLeft size={16} />{t.guideBack}</a>
  <div class="heading">
    <h1><ShieldCheck size={25} />{t.administration}</h1>
    <button disabled={busy} onclick={load}>
      <RefreshCw size={16} />{t.refresh}
    </button>
  </div>
  <p>{t.catalog} · {t.adminScope}</p>
  <div class="permissions">
    {#each choices as role}
      <section>
        <h2>{t[role]}</h2>
        {role === 'admin'
          ? t.adminRights
          : role === 'editor'
            ? t.editorRights
            : t.viewerRights}
      </section>
    {/each}
  </div>
  <section>
    <div class="filters">
      <input
        type="search"
        aria-label={t.searchAccount}
        placeholder={t.searchAccount}
        bind:value={search}
      />
      <select aria-label={t.roleLabel} bind:value={filter}>
        <option value="all">{t.allRoles}</option>
        {#each choices as role}<option value={role}>{t[role]}</option>{/each}
        <option value="pending">{t.pending}</option>
      </select>
    </div>
    {#if busy}<p role="status">{t.loadingPlan}</p>
    {:else if failed}<p class="danger" role="alert">{t.adminFailure}</p>
    {:else}
      {#if saved}<p role="status">{t.roleSaved}</p>{/if}
      {#each matches as member (member.user_id)}
        <div class="member">
          <span>
            {member.email}{#if member.user_id === session.user.id}
              <b>({t.you})</b>{/if}
          </span>
          <span
            class="role"
            class:approved={member.confirmed && member.role !== 'viewer'}
          >
            {member.confirmed ? t[member.role] : t.pending}
          </span>
          {#if member.confirmed && member.user_id !== session.user.id}
            <button onclick={() => edit(member)}>{t.changeRole}</button>
          {/if}
        </div>
      {:else}<p>{t.noAccounts}</p>{/each}
    {/if}
  </section>
</div>
<dialog bind:this={dialog} aria-labelledby="role-title">
  <h2 id="role-title">{t.changeRole}</h2>
  {#if target}
    <span>{target.email}</span>
    <label>
      {t.roleLabel}<select bind:value={next}>
        {#each choices as role}<option value={role}>{t[role]}</option>{/each}
      </select>
    </label>
    <p>
      {next === 'admin'
        ? t.adminRights
        : next === 'editor'
          ? t.editorRights
          : t.viewerRights}
    </p>
    <nav>
      <button onclick={() => dialog.close()}>{t.cancel}</button>
      <button
        class="gold"
        disabled={busy || target.role === next}
        onclick={save}
      >
        {t.submit}
      </button>
    </nav>
  {/if}
</dialog>

<style>
  .admin-page {
    max-width: 980px;
    margin: auto;
  }
  a,
  h1,
  .heading,
  .filters,
  .member {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  a {
    width: fit-content;
    color: var(--gold);
  }
  .heading {
    justify-content: space-between;
    margin-top: 18px;
  }
  .permissions {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
    gap: 10px;
    margin-top: 20px;
  }
  .permissions section {
    color: #cbd5e1;
  }
  h2 {
    margin-bottom: 8px;
  }
  .filters {
    margin-bottom: 16px;
  }
  input {
    flex: 1 1 200px;
  }
  .member {
    padding: 14px 0;
    border-top: 1px solid var(--line);
  }
  span {
    overflow-wrap: anywhere;
  }
  .member span:first-child {
    flex: 1 1 200px;
  }
  .role {
    font-size: 13px;
    border-radius: 20px;
    background: #243042;
    padding: 5px 12px;
  }
  .approved {
    color: var(--gold);
    background: #40382c;
  }
  dialog {
    width: min(380px, 94vw);
  }
  label {
    justify-content: space-between;
    flex-wrap: wrap;
  }
  b {
    color: var(--gold);
  }
</style>

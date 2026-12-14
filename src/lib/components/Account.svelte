<script lang="ts">
  import type { Session } from '@supabase/auth-js';
  import { onDestroy, onMount } from 'svelte';
  import { LogIn, LogOut } from '@lucide/svelte';
  import { loginEnabled } from '$lib/features';
  import type { Labels } from '$lib/i18n';
  let {
    t,
    sessionChanged,
    canLeave,
  }: {
    t: Labels;
    sessionChanged: (session: Session | null) => void;
    canLeave: () => boolean;
  } = $props();
  let mode = $state<
    'signIn' | 'register' | 'sendLink' | 'newPassword' | 'resendConfirmation'
  >('signIn');
  let issue = $state<keyof Labels>('loginError');
  let mailed = $state(false);
  let confirmed = $state(false);
  let emailAddress = $state('');
  function choose(next: typeof mode) {
    mode = next;
    mailed = false;
    failed = false;
    confirmed = false;
  }
  onMount(() => {
    const url = new URL(location.href);
    const hash = new URLSearchParams(url.hash.slice(1));
    const value = (key: string) => hash.get(key) ?? url.searchParams.get(key);
    const error =
      value('error_code') || value('error') || value('error_description');
    const token = value('access_token');
    const refresh = value('refresh_token');
    const type = value('type');
    if (!error && !token) return;
    for (const key of [
      'error',
      'error_code',
      'error_description',
      'access_token',
      'refresh_token',
      'type',
      'expires_in',
      'expires_at',
      'token_type',
    ])
      url.searchParams.delete(key);
    history.replaceState(history.state, '', url.pathname + url.search);
    const recovery = type === 'recovery';
    function showFailure() {
      choose(recovery ? 'sendLink' : 'resendConfirmation');
      failed = true;
      issue = 'invalidLink';
    }
    dialog.showModal();
    if (error || !token || (recovery && !refresh)) {
      showFailure();
      return;
    }
    busy = true;
    void import('$lib/browser/auth')
      .then(async ({ auth }) => {
        if (recovery && refresh) {
          const result = await auth.setSession({
            access_token: token,
            refresh_token: refresh,
          });
          if (result.error || !result.data.session) showFailure();
          else choose('newPassword');
          return;
        }
        const { data, error } = await auth.getUser(token);
        if (error || !data.user?.email_confirmed_at) {
          showFailure();
          return;
        }
        choose('signIn');
        emailAddress = data.user.email ?? '';
        confirmed = true;
      })
      .catch(showFailure)
      .finally(() => (busy = false));
  });
  let dialog: HTMLDialogElement;
  let account = $state('');
  let busy = $state(false);
  let failed = $state(false);
  let unsubscribe: (() => void) | undefined;
  onDestroy(() => unsubscribe?.());

  async function login(
    event: SubmitEvent & { currentTarget: HTMLFormElement },
  ) {
    event.preventDefault();
    if (
      busy ||
      mailed ||
      (!loginEnabled && (mode === 'signIn' || mode === 'register'))
    )
      return;
    issue =
      mode === 'register'
        ? 'signupError'
        : mode === 'sendLink' || mode === 'resendConfirmation'
          ? 'mailFailed'
          : 'loginError';
    const form = event.currentTarget;
    const data = new FormData(form);
    busy = true;
    failed = false;
    try {
      const { auth } = await import('$lib/browser/auth');
      const email = String(data.get('email')).trim();
      const password = String(data.get('password'));
      const redirectTo = location.origin + location.pathname;
      if (mode === 'newPassword') {
        const { error } = await auth.updateUser({ password });
        if (error) failed = true;
        else {
          await auth.signOut({ scope: 'local' });
          choose('signIn');
        }
        return;
      }
      if (mode !== 'signIn') {
        const { error } =
          mode === 'register'
            ? await auth.signUp({
                email,
                password,
                options: {
                  emailRedirectTo: redirectTo,
                  data: { language: document.documentElement.lang },
                },
              })
            : mode === 'resendConfirmation'
              ? await auth.resend({
                  type: 'signup',
                  email,
                  options: { emailRedirectTo: redirectTo },
                })
              : await auth.resetPasswordForEmail(email, { redirectTo });
        failed = !!error;
        if (error?.status === 429) issue = 'tooMany';
        else if (
          error?.code === 'email_address_not_authorized' ||
          error?.code === 'email_address_invalid'
        )
          issue = 'mailBlocked';
        else if (error?.code === 'weak_password') issue = 'weakPassword';
        else if (error && error.status && error.status >= 500)
          issue = 'mailFailed';
        mailed = !error;
        return;
      }
      if (!unsubscribe) {
        const {
          data: { subscription },
        } = auth.onAuthStateChange((_, session) => {
          account = session?.user.email ?? '';
          sessionChanged(session);
        });
        unsubscribe = () => subscription.unsubscribe();
      }
      const { error, data: result } = await auth.signInWithPassword({
        email,
        password,
      });
      if (error?.code === 'email_not_confirmed') {
        choose('resendConfirmation');
        issue = 'checkMail';
      }
      if (error || !result.session) failed = true;
      else dialog.close();
    } catch {
      failed = true;
    } finally {
      busy = false;
      const input = form.querySelector<HTMLInputElement>(
        'input[type=password]',
      );
      if (input) input.value = '';
    }
  }
  async function toggle() {
    if (busy) return;
    failed = false;
    if (!account) {
      if (!loginEnabled) return;
      choose('signIn');
      dialog.showModal();
      return;
    }
    if (!canLeave()) return;
    busy = true;
    try {
      const { auth } = await import('$lib/browser/auth');
      const { error } = await auth.signOut({ scope: 'local' });
      failed = !!error;
    } catch {
      failed = true;
    } finally {
      busy = false;
    }
  }
</script>

<div
  class="account"
  title={!loginEnabled && !account ? t.loginPaused : undefined}
>
  <button
    disabled={busy || (!loginEnabled && !account)}
    onclick={toggle}
    title={account || (loginEnabled ? t.signIn : t.loginPaused)}
  >
    {#if account}<LogOut size={17} />{t.signOut}{:else}<LogIn
        size={17}
      />{t.signIn}{/if}
  </button>
  {#if failed && account}<p role="alert">{t.logoutError}</p>{/if}
</div>
<dialog
  bind:this={dialog}
  aria-labelledby="account-title"
  oncancel={(e) => {
    if (busy) e.preventDefault();
  }}
  onclose={() => {
    dialog.querySelector('form')?.reset();
    emailAddress = '';
    if (mode === 'newPassword')
      void import('$lib/browser/auth').then(({ auth }) =>
        auth.signOut({ scope: 'local' }),
      );
  }}
>
  <form onsubmit={login}>
    <h2 id="account-title">{mode === 'register' ? t.signupTab : t[mode]}</h2>
    {#if !loginEnabled && mode === 'signIn'}
      {#if confirmed}<p class="success" role="status">{t.confirmedOnly}</p>{/if}
      <p>{t.loginPaused}</p>
      <nav>
        <button type="button" onclick={() => dialog.close()}>
          {t.dismiss}
        </button>
      </nav>
    {:else}
      {#if confirmed}<p class="success" role="status">
          {t.emailConfirmed}
        </p>{/if}
      {#if failed}<p role="alert">{t[issue]}</p>{/if}
      {#if mailed}<p role="status">
          {mode === 'sendLink'
            ? t.recoveryHint
            : mode === 'resendConfirmation'
              ? t.resendHint
              : t.checkMail}
        </p>{:else}
        {#if mode !== 'newPassword'}
          <label>
            {t.email}<input
              type="email"
              name="email"
              bind:value={emailAddress}
              autocomplete="username"
              required
            />
          </label>
        {/if}{#if mode !== 'sendLink' && mode !== 'resendConfirmation'}<label>
            {t.password}<input
              type="password"
              minlength={mode === 'signIn' ? undefined : 6}
              name="password"
              autocomplete={mode === 'signIn'
                ? 'current-password'
                : 'new-password'}
              required
            />
          </label>
        {/if}{/if}
      <nav>
        <button
          type="button"
          class:gold={mailed}
          disabled={busy}
          onclick={() => dialog.close()}
        >
          {mailed ? t.dismiss : t.cancel}
        </button>
        {#if !mailed}<button class="gold" disabled={busy}>
            {mode === 'newPassword'
              ? t.savePassword
              : mode === 'resendConfirmation'
                ? t.sendLink
                : t[mode]}{busy ? '…' : ''}
          </button>{/if}
      </nav>
      {#if mode === 'signIn' || (mailed && mode === 'register')}
        <button
          class="link"
          disabled={busy}
          type="button"
          onclick={() => choose('resendConfirmation')}
        >
          {t.resendConfirmation}
        </button>
      {/if}
      {#if mode === 'signIn' || (mode === 'resendConfirmation' && !mailed)}
        <button
          class="link"
          disabled={busy}
          type="button"
          onclick={() => choose('sendLink')}
        >
          {t.forgot}
        </button>
        {#if mode === 'signIn'}<button
            class="link"
            disabled={busy}
            type="button"
            onclick={() => choose('register')}
          >
            {t.signupTab}
          </button>{/if}
      {/if}
      {#if loginEnabled && !mailed && mode !== 'newPassword' && mode !== 'signIn'}<button
          class="link"
          type="button"
          disabled={busy}
          onclick={() => choose('signIn')}
        >
          {t.signIn}
        </button>{/if}
    {/if}
  </form>
</dialog>

<style>
  .success {
    color: #56d8b2;
  }
  .link {
    background: none;
    border: none;
    color: var(--gold);
    font-size: 13px;
    padding: 4px;
    margin-top: 12px;
    text-decoration: underline;
  }
  .account {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .account button,
  dialog button {
    width: auto;
  }
  dialog {
    width: min(360px, 92vw);
  }
  label {
    margin-top: 16px;
    flex-direction: column;
    align-items: stretch;
  }
  [role='alert'] {
    color: #ffaaa0;
  }
</style>

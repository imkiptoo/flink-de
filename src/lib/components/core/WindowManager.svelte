<script lang="ts">
  import { windowsStore } from '$lib/stores';
  import Window from './Window.svelte';

  // App components
  import Introduction from '$lib/apps/Introduction/Introduction.svelte';
  import FileManager from '$lib/apps/FileManager/FileManager.svelte';
  import Calculator from '$lib/apps/Calculator/Calculator.svelte';
  import TextEditor from '$lib/apps/TextEditor/TextEditor.svelte';
  import Terminal from '$lib/apps/Terminal/Terminal.svelte';
  import ImageViewer from '$lib/apps/ImageViewer/ImageViewer.svelte';
  import Browser from '$lib/apps/Browser/Browser.svelte';
  import Paint from '$lib/apps/Paint/Paint.svelte';
  import Playground from '$lib/apps/Playground/Playground.svelte';
  import Games from '$lib/apps/Games/Games.svelte';
  import VSCode from '$lib/apps/VSCode/VSCode.svelte';
  import Run from '$lib/apps/Run/Run.svelte';
  import Settings from '$lib/apps/Settings/Settings.svelte';
  import ExternalApp from '$lib/apps/External/ExternalApp.svelte';

  const appComponents: Record<string, typeof Introduction> = {
    intro: Introduction,
    files: FileManager,
    calc: Calculator,
    ed: TextEditor,
    term: Terminal,
    image: ImageViewer,
    web: Browser,
    paint: Paint,
    playground: Playground,
    emu: Games,
    vscode: VSCode,
    run: Run,
    settings: Settings
  };

  function getAppComponent(appId: string) {
    return appComponents[appId];
  }
</script>

{#each windowsStore.windows as win (win.id)}
  <Window window={win}>
    {#if win.isExternal}
      <ExternalApp url={win.externalUrl ?? ''} />
    {:else}
      {@const Component = getAppComponent(win.appId)}
      {#if Component}
        <Component windowId={win.appId} />
      {:else}
        <div class="padded-lg">
          <p>App "{win.appId}" not found</p>
        </div>
      {/if}
    {/if}
  </Window>
{/each}

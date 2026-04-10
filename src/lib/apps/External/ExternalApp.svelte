<script lang="ts">
  interface Props {
    url: string;
  }

  let { url }: Props = $props();
</script>

<iframe
  src={url}
  class="wh-100"
  title="External App"
  allow="autoplay; fullscreen; accelerometer; gyroscope; geolocation; microphone; camera; midi; encrypted-media; clipboard-read; clipboard-write"
  sandbox="allow-forms allow-downloads allow-modals allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts allow-top-navigation-by-user-activation"
  frameborder="0"
></iframe>

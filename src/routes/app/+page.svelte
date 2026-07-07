<script>
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	const youtubeStatus = $derived(page.url.searchParams.get('youtube'));
	let currentCount = $state(3);

	function goBack() {
		if (window.opener) {
			window.close();
		}
	}

	onMount(() => {
		if (youtubeStatus === 'connected' && window.opener) {
			try {
				window.opener.postMessage(
					{ type: 'youtube-auth-complete', success: true },
					'https://backend.umc.jasonsika.com'
				);
			} catch {}

			const interval = setInterval(() => {
				currentCount -= 1;
				if (currentCount <= 0) {
					clearInterval(interval);
					goBack();
				}
			}, 1000);

			return () => clearInterval(interval);
		}
	});
</script>

<div class="website">
	<h1 class="bgtext">Untitled Music Client</h1>
	{#if youtubeStatus === 'connected'}
		<div class="login rim">
			<p>YouTube Link</p>
			<p class="response success">You've successfully connected your account ✓</p>
			{#if currentCount > 0}
				<p class="response">Closing in {currentCount}...</p>
			{:else}
				<button type="button" onclick={goBack}>Close this window</button>
			{/if}
		</div>
	{/if}
</div>

<style>
	.website {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		height: 100dvh !important;
		width: 100dvw !important;
	}

	.success {
		color: #1b7a3d;
		font-weight: 500;
	}
</style>

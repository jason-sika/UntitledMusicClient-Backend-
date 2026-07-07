<script>
	let { data } = $props();
</script>

{#if data.user}
	<p>Logged in as {data.user.email}</p>
	<form method="POST" action="/logout">
		<button type="submit">Log out</button>
	</form>
{:else}
	<p><a href="/login">Log in</a> or <a href="/signup">Sign up</a></p>
{/if}

<script>
	let { form } = $props();
</script>

<h1>Log in</h1>
<form method="POST">
	<input name="email" type="email" placeholder="Email" required />
	<input name="password" type="password" placeholder="Password" required />
	<button type="submit">Log in</button>
</form>

{#if form?.error}<p style="color:red">{form.error}</p>{/if}

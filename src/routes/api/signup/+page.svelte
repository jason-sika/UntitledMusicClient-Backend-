<script>
	let { form } = $props();
</script>

<h1>Sign up</h1>
<form method="POST">
	<input name="email" type="email" placeholder="Email" required />
	<input name="password" type="password" placeholder="Password" required />
	<button type="submit">Sign up</button>
</form>

{#if form?.error}<p style="color:red">{form.error}</p>{/if}

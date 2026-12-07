import { Logo } from "@/components/Logo";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="login">
      <form method="post" action="/api/login">
        <div className="brand">
          <Logo />
          <div>
            <h1>Cover Desk</h1>
            <p>Imaging department</p>
          </div>
        </div>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
        />
        {error && <p role="alert">Wrong password. Try again.</p>}
        <button type="submit" className="btn btn-primary btn-wide">
          Sign in
        </button>
      </form>
    </main>
  );
}

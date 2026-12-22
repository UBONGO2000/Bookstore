export default function HomePage() {
  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: 720,
        margin: '3rem auto',
        padding: '0 1rem',
      }}
    >
      <h1>Bookstore API</h1>
      <p>Next.js backend for the Bookstore Angular application.</p>
      <ul>
        <li>
          <code>GET /api/health</code>
        </li>
        <li>
          <code>GET|POST /api/books</code>
        </li>
        <li>
          <code>GET|PATCH|DELETE /api/books/:id</code>
        </li>
        <li>
          <code>POST /api/auth/signup</code>, <code>POST /api/auth/signin</code>,{' '}
          <code>POST /api/auth/signout</code>, <code>GET /api/auth/me</code>
        </li>
      </ul>
    </main>
  );
}

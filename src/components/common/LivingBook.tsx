const icon = `${import.meta.env.BASE_URL}icons/fold-leaf-v1.svg`;

export function LivingBook({ size = 32 }: { size?: number }) {
  return <img src={icon} width={size} height={size} alt="" className="living-book" />;
}

export function WelcomeHeading({ children }: { children: React.ReactNode }) {
  return (
    <header className="welcome-heading">
      <LivingBook size={64} />
      <h1>Learning is Fun</h1>
      <p>{children}</p>
    </header>
  );
}

export function OpeningBook() {
  return (
    <div className="book-opening" role="status">
      <LivingBook size={64} />
      <span className="sr-only">Opening Learning is Fun…</span>
    </div>
  );
}

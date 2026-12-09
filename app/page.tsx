export default function Home() {
  return (
    <main className="av-main">
      <section className="av-hero">
        <h1 className="flicker">Arcade Vault</h1>
        <p className="sub">
          INSERT COIN <span className="blink">_</span>
        </p>
        <div style={{ marginTop: 32 }}>
          <button className="btn lg pulse">Jugar</button>
        </div>
      </section>
    </main>
  );
}

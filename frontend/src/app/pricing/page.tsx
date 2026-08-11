export default function PricingPage() {
  return (
    <main className="min-h-screen bg-[#fff9f4] px-6 pb-16 pt-32 text-[#201816]">
      <section className="mx-auto max-w-5xl">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#8d3f21]">Planes</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">Acceso gratuito, premium y por obra</h1>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {["Gratis", "Premium", "Pedido personalizado"].map((plan) => (
            <article key={plan} className="rounded-2xl border border-[#ead8ca] bg-white/80 p-6 shadow-sm">
              <h2 className="font-serif text-2xl font-bold">{plan}</h2>
              <p className="mt-3 text-sm text-[#5f514c]">Definicion comercial pendiente.</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

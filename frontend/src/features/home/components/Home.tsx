import Image from "next/image";
import Link from "next/link";
import { Playfair_Display } from "next/font/google";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import ArrowDownwardRounded from "@mui/icons-material/ArrowDownwardRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import styles from "./home.module.css";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-display" });

const instruments = ["Cuerdas", "Piano", "Vientos", "Guitarra", "Cámara"];

const works = [
  {
    slug: "contemporaneo-demo",
    name: "Estudio Contemporáneo",
    info: "Guitarra clásica · Intermedio",
    bpm: 86,
    access: "Vista previa",
    image: "/estudio-guitarra.webp",
    position: "center",
  },
  {
    slug: "aurora-de-cristal",
    name: "Aurora de Cristal",
    info: "Ensamble de cámara · Avanzado",
    bpm: 78,
    access: "Acceso libre",
    image: "/violin_contemporaneo.webp",
    position: "80% center",
  },
];

export default function Home() {
  return (
    <main className={`${styles.page} ${display.variable}`} data-home>
      <section className={styles.hero}>
        <picture className={styles.heroImage}>
          <source
            media="(min-width: 1024px)"
            srcSet="/hero-pc-21x9-1920.webp 1920w, /hero-pc-21x9-2560.webp 2560w"
            sizes="100vw"
            type="image/webp"
          />
          <source
            media="(min-width: 640px)"
            srcSet="/hero-tablet-960.webp 960w, /hero-tablet-1280.webp 1280w"
            sizes="100vw"
          />
          <img
            src="/hero-movil-600.webp"
            srcSet="/hero-movil-600.webp 600w, /hero-movil-900.webp 900w"
            sizes="100vw"
            alt=""
            fetchPriority="high"
          />
        </picture>

        <div className={styles.copy}>
          <p className={styles.kicker}>Música clásica y contemporánea</p>
          <h1 className={styles.title}>
            Aprende a tocar
            <br />
            <em>a tu ritmo.</em>
          </h1>
          <p className={styles.lead}>
            Escucha cada obra, sigue la partitura viva y descubre dónde poner los dedos.
          </p>
          <div className={styles.actions}>
            <Link href="/workspace/aurora-de-cristal" className={styles.primary}>
              Probar el estudio <ArrowForwardRounded fontSize="small" />
            </Link>
            <Link href="/biblioteca" className={styles.textLink}>
              Explorar biblioteca
            </Link>
          </div>
          <Link className={styles.creator} href="/pricing#creador">
            Publicar una obra <ArrowForwardRounded fontSize="inherit" />
          </Link>
        </div>

        <a href="#explorar" className={styles.scroll}>
          Desplazar <ArrowDownwardRounded fontSize="inherit" />
        </a>
        <Link href="/workspace/aurora-de-cristal" className={styles.preview}>
          <span className={styles.bars} aria-hidden="true"><i /><i /><i /><i /></span>
          <span>
            <small>Vista previa · violín</small>
            <strong>La3 · cuerda Sol, 1.ª posición</strong>
          </span>
          <ArrowOutwardRounded fontSize="small" />
        </Link>
      </section>

      <div className={styles.explore} id="explorar">
        <form action="/biblioteca" className={styles.search} role="search">
          <SearchRounded />
          <input name="q" type="search" placeholder="Buscar obra o compositor…" aria-label="Buscar obra o compositor" />
          <button type="submit">Explorar</button>
        </form>
        <nav className={styles.chips} aria-label="Instrumentos">
          {instruments.map((name) => (
            <Link key={name} href={{ pathname: "/biblioteca", query: { instrumento: name } }}>
              {name}
            </Link>
          ))}
        </nav>
      </div>

      <section className={styles.collection} aria-labelledby="obras">
        <header className={styles.sectionTitle}>
          <p className={styles.sectionKicker}>Repertorio seleccionado</p>
          <h2 id="obras">Obras destacadas</h2>
          <p>Ediciones listas para escuchar, aislar pistas y ensayar.</p>
          <Link href="/biblioteca" className={styles.textLink}>
            Ver biblioteca
          </Link>
        </header>
        <div className={styles.worksGrid}>
          {works.map((w) => (
            <article className={styles.work} key={w.slug}>
              <Image
                src={w.image}
                fill
                alt=""
                sizes="(max-width: 800px) 75vw, 420px"
                style={{ objectPosition: w.position }}
              />
              <span className={styles.access}>{w.access}</span>
              <div className={styles.workBody}>
                <p>{w.info} · {w.bpm} BPM</p>
                <h3>
                  <Link href={"/obra/" + w.slug} className={styles.cardLink}>{w.name}</Link>
                </h3>
                <Link href={"/workspace/" + w.slug} className={styles.open} aria-label={"Abrir en el estudio · " + w.name}>
                  Abrir estudio <ArrowOutwardRounded fontSize="inherit" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.encounter}>
        <article className={styles.concertCard}>
          <Image src="/hero-cello.webp" alt="Detalle de un violonchelo iluminado en una sala de conciertos" fill sizes="(max-width: 800px) 100vw, 60vw" />
          <div className={styles.concertCopy}>
            <p className={styles.kicker}>En directo</p>
            <h2>Conciertos y encuentros</h2>
            <p>Recitales, lecturas de ensamble y clases magistrales alrededor de la música.</p>
            <Link className={styles.lightButton} href="/conciertos">
              Explorar conciertos <ArrowForwardRounded fontSize="small" />
            </Link>
          </div>
        </article>
        <article className={styles.communityCard}>
          <p className={styles.sectionKicker}>Comunidad de intérpretes</p>
          <h2>Tu música también tiene un lugar aquí.</h2>
          <p>Publica arreglos, comparte tu trabajo y encuentra a otros músicos con quienes crecer.</p>
          <Link className={styles.primary} href="/comunidad">
            Conocer la comunidad <ArrowForwardRounded fontSize="small" />
          </Link>
          <Link className={styles.creator} href="/pricing#creador">
            ¿Eres creador? Publica tu obra <ArrowForwardRounded fontSize="inherit" />
          </Link>
        </article>
      </section>

      <footer className={styles.footer}>
        <strong>Contemporáneo</strong>
        <p>Música clásica. Experiencia contemporánea.</p>
        <nav aria-label="Enlaces del pie">
          <Link href="/pricing">Planes</Link>
          <Link href="/comunidad">Comunidad</Link>
          <Link href="/mi-cuenta">Mi cuenta</Link>
        </nav>
        <small>© 2026 Contemporáneo · Creación de Miguel Nicolás</small>
      </footer>
    </main>
  );
}

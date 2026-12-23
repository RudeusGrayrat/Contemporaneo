import Image from "next/image";
import Link from "next/link";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import ArrowOutwardRounded from "@mui/icons-material/ArrowOutwardRounded";
import GuitarSample from "./GuitarSample";
import styles from "./home.module.css";

const works = [
  {
    slug: "contemporaneo-demo",
    name: "Estudio Contemporaneo",
    info: "Guitarra clásica · Intermedio",
    bpm: 86,
    access: "Vista previa",
    image: "/estudio-guitarra.webp",
  },
  {
    slug: "aurora-de-cristal",
    name: "Aurora de Cristal",
    info: "Ensamble de cámara · Avanzado",
    bpm: 78,
    access: "Acceso libre",
    image: "/violin_contemporaneo.png",
  },
];
export default function Home() {
  return (
    <main className={styles.page} data-home>
      <section className={styles.intro}>
        <div className={styles.copy}>
          <p className={styles.kicker}>Música clásica y contemporánea</p>
          <h1>
            Aprende a tocar
            <br />
            <em>a tu ritmo.</em>
          </h1>
          <p className={styles.lead}>Escucha la obra, sigue cada nota y descubre dónde poner los dedos.</p>
          <div className={styles.actions}>
            <Link href="/workspace/aurora-de-cristal" className={styles.primary} aria-label="Probar el estudio con Aurora de Cristal">
              Probar el estudio <ArrowForwardRounded fontSize="small" />
            </Link>
            <Link href="/biblioteca" className={styles.more}>
              Explorar biblioteca <ArrowForwardRounded fontSize="small" />
            </Link>
          </div>
        </div>
        <div className={styles.cover}>
          <div className={styles.photo}>
            <Image
              src="/estudio-guitarra.webp"
              alt="Manos de un intérprete tocando una guitarra clásica de cedro"
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 510px) calc(100vw - 40px), (max-width: 800px) min(610px, 100vw - 48px), (max-width: 1280px) 46vw, 576px"
            />
          </div>
          <GuitarSample />
        </div>
        <Link className={styles.creator} href="/pricing#creador">
          Quiero publicar una obra <ArrowOutwardRounded fontSize="small" />
        </Link>
      </section>
      <section className={styles.collection} aria-labelledby="obras">
        <div className={styles.sectionTitle}>
          <h2 id="obras">Explora las obras</h2>
          <Link href="/biblioteca" className={styles.more}>
            Ver todas <ArrowForwardRounded fontSize="small" />
          </Link>
        </div>
        {works.map((w) => (
          <article className={styles.work} key={w.slug}>
            <div className={styles.thumbnail}>
              <Image
                src={w.image}
                fill
                alt=""
                sizes="(max-width: 510px) 58px, (max-width: 800px) 76px, (max-width: 1050px) 84px, 100px"
                style={{ objectPosition: w.bpm === 78 ? "80% center" : "center" }}
              />
            </div>
            <div>
              <h3>
                <Link href={"/obra/" + w.slug}>{w.name}</Link>
              </h3>
              <p>{w.info}</p>
            </div>
            <span className={styles.bpm}>{w.bpm} BPM</span>
            <span className={styles.access} data-open={w.access === "Acceso libre"}>
              {w.access}
            </span>
            <Link
              href={"/workspace/" + w.slug}
              className={styles.open}
              aria-label={"Abrir en el estudio · " + w.name}
            >
              <span>Abrir en el estudio</span>
              <ArrowOutwardRounded fontSize="small" />
            </Link>
          </article>
        ))}
      </section>
      <section className={styles.encounter}>
        <div>
          <p className={styles.kicker}>Comunidad</p>
          <h2>Comparte tu música</h2>
          <p>Publica arreglos, conoce a otros intérpretes y comparte tu forma de tocar.</p>
          <Link className={styles.more} href="/comunidad">
            Conocer a los músicos <ArrowForwardRounded fontSize="small" />
          </Link>
        </div>
        <div className={styles.recital}>
          <Image
            src="/tocando_piano.jpeg"
            alt="Interpretación al piano"
            fill
            sizes="(max-width: 800px) min(610px, 100vw - 40px), (max-width: 1280px) 48vw, 600px"
          />
          <Link href="/conciertos">
            Ver conciertos <ArrowForwardRounded fontSize="small" />
          </Link>
        </div>
      </section>
      <footer className={styles.footer}>
        <span>© 2026 Contemporáneo · Creación de Miguel Nicolás</span>
        <nav aria-label="Enlaces del pie">
          <Link href="/pricing">Planes</Link>
          <Link href="/comunidad">Comunidad</Link>
          <Link href="/mi-cuenta">Mi cuenta</Link>
        </nav>
      </footer>
    </main>
  );
}

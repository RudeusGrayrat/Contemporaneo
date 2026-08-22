import Link from "next/link";

type BotonLinkProps = {
  nombre: string;
  ruta: string;
  estilos?: string;
};

export default function BotonLink({ nombre, ruta, estilos = "" }: BotonLinkProps) {
  return (
    <Link
      href={ruta}
      className={estilos + " inline-flex py-2 transition duration-200 hover:scale-110 hover:text-white"}
    >
      {nombre}
    </Link>
  );
}

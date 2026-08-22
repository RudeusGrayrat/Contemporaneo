"use client";

import { useState } from "react";
import BotonLink from "../Ui/botonLink";

type NavButtonDProps = {
  estilos?: string;
};

export default function NavButtonD({ estilos = "" }: NavButtonDProps) {
  const [despliegue, setDespliegue] = useState(false);
  const colorbackg = despliegue ? "bg-transparent" : "";

  return (
    <div
      className="w-44 rounded-t-lg text-center hover:bg-slate-400"
      onMouseEnter={() => setDespliegue(true)}
      onMouseLeave={() => setDespliegue(false)}
    >
      <BotonLink
        nombre="Partituras"
        estilos={estilos + " " + colorbackg}
        ruta="/partituras"
      />
      {despliegue ? (
        <div className="absolute flex w-44 flex-col items-center rounded-b-lg bg-slate-400 pt-2">
          <BotonLink nombre="Cifrado solo" estilos="my-2" ruta="/partituras/cifrado-solo" />
          <BotonLink nombre="Lead con cifrado" estilos="my-2" ruta="/partituras/lead-cifrado" />
          <BotonLink nombre="Arreglos" estilos="my-2" ruta="/partituras/arreglos" />
          <BotonLink nombre="Transcripciones" estilos="my-2" ruta="/partituras/transcripciones" />
        </div>
      ) : null}
    </div>
  );
}

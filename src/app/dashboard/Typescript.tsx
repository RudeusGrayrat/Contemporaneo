interface Alumno {
  nombre: string;
  edad?: number; // opcional
}

type IDAlumno = string | number;

enum Curso { Matematicas, Lengua }
console.log(Curso.Matematicas); // 0
console.log(Curso.Lengua); // 1

function obtenerAlumno<T>(id: IDAlumno, curso: Curso): Promise<T> {
  // Simula que busca en la BD
  return new Promise((resolve) => {
    setTimeout(() => resolve({} as T), 1000);
  });
}
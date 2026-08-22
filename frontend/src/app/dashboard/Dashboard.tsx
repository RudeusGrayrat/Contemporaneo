const nombre: string = "Dashboard";
const apellido: string = "Perez";
//------------------
// Así se usa type, se define una estructura con un nombre y luego se puede usar para crear objetos de ese tipo.
type Persona = {
    nombre: string;
    apellido: string;
};
// tambien está el modo individual de definir un objeto, sin usar type, pero no es tan reutilizable.
type Ciudad = string;

const persona: Persona = {
    nombre: "Juan",
    apellido: "Perez",
};
const ciudad: Ciudad = "Madrid";
//------------------

//sigamos con Interfaces, que son similares a los types, pero se pueden extender y son más flexibles.

interface Libro {
    titulo: string;
    autor: string;
    paginas: number;
}

const miLibro: Libro = {
    titulo: "El Quijote",
    autor: "Miguel de Cervantes",
    paginas: 863,
};
//pero así como los types, no se pueden usar para definir tipos primitivos, como string o number, solo para objetos.
//además hay otras formas y variaciones de usarse :

interface Persona2 {
    nombre: string;
    apellido: string;
    edad?: number; //el signo de interrogación indica que es opcional
}

const persona2: Persona2 = {
    nombre: "Maria",
    apellido: "Gonzalez",
};

const persona3: Persona2 = {
    nombre: "Pedro",
    apellido: "Martinez",
    edad: 30,
};
//además, las interfaces se pueden extender, es decir, crear una nueva interfaz que herede de otra, agregando nuevas propiedades.
interface Empleado extends Persona2 {
    salario: number;
}
//extender es como heredar, pero en este caso se está creando una nueva interfaz que tiene todas las propiedades de Persona2 y además tiene la propiedad salario.
const empleado: Empleado = {
    nombre: "Luis",
    apellido: "Ramirez",
    salario: 2000,
};

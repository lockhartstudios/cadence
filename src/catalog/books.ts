/** The classics that come with Cadence. All are in the public domain; see scripts/make-catalog.ts. */
export type Genre = 'fantasy' | 'scifi' | 'adventure' | 'horror' | 'romance' | 'mystery' | 'novel'

export interface CatalogBook {
  /** Also the name of its file and of its cover drawing. */
  id: string
  title: string
  author: string
  year: number
  language: 'en' | 'es'
  genre: Genre
  /** Counted by the test, so the reading time is right before downloading. */
  words: number
  about: { en: string; es: string }
}

export const CATALOG: CatalogBook[] = [
  {
    id: 'alice',
    title: 'Alice in Wonderland',
    author: 'Lewis Carroll',
    year: 1865,
    language: 'en',
    genre: 'fantasy',
    words: 26_625,
    about: {
      en: 'Alice follows a White Rabbit down a hole and lands in a world where nothing obeys the rules, least of all the Queen.',
      es: 'Alicia sigue a un conejo blanco por una madriguera y cae en un mundo donde nadie respeta las reglas, y menos la Reina.',
    },
  },
  {
    id: 'time',
    title: 'The Time Machine',
    author: 'H. G. Wells',
    year: 1895,
    language: 'en',
    genre: 'scifi',
    words: 32_547,
    about: {
      en: 'A Victorian inventor travels to the far future and finds two peoples sharing one Earth.',
      es: 'Un inventor victoriano viaja al futuro lejano y encuentra a dos pueblos que comparten la Tierra.',
    },
  },
  {
    id: 'jekyll',
    title: 'Dr. Jekyll and Mr. Hyde',
    author: 'R. L. Stevenson',
    year: 1886,
    language: 'en',
    genre: 'horror',
    words: 25_640,
    about: {
      en: 'A London lawyer looks into the hold that the cruel Mr. Hyde has over his old friend, a respected doctor.',
      es: 'Un abogado de Londres investiga qué poder tiene el cruel señor Hyde sobre su viejo amigo, un médico respetado.',
    },
  },
  {
    id: 'island',
    title: 'Treasure Island',
    author: 'R. L. Stevenson',
    year: 1883,
    language: 'en',
    genre: 'adventure',
    words: 68_245,
    about: {
      en: 'Young Jim Hawkins finds a pirate’s map and sails for buried gold with Long John Silver on board.',
      es: 'El joven Jim Hawkins encuentra el mapa de un pirata y zarpa en busca del tesoro con Long John Silver a bordo.',
    },
  },
  {
    id: 'frank',
    title: 'Frankenstein',
    author: 'Mary Shelley',
    year: 1818,
    language: 'en',
    genre: 'horror',
    words: 75_080,
    about: {
      en: 'A student gives life to a creature, abandons it, and learns what it is to be hunted by his own work.',
      es: 'Un estudiante da vida a una criatura, la abandona y descubre lo que es ser perseguido por su propia obra.',
    },
  },
  {
    id: 'drac',
    title: 'Dracula',
    author: 'Bram Stoker',
    year: 1897,
    language: 'en',
    genre: 'horror',
    words: 161_145,
    about: {
      en: 'Letters and diaries follow a count from Transylvania to England, and the small group that sets out to stop him.',
      es: 'Cartas y diarios siguen a un conde desde Transilvania hasta Inglaterra, y al pequeño grupo que intenta detenerlo.',
    },
  },
  {
    id: 'sher',
    title: 'Sherlock Holmes',
    author: 'A. Conan Doyle',
    year: 1892,
    language: 'en',
    genre: 'mystery',
    words: 104_593,
    about: {
      en: 'The twelve cases of The Adventures of Sherlock Holmes, told by his friend Dr. Watson.',
      es: 'Los doce casos de Las aventuras de Sherlock Holmes, contados por su amigo el doctor Watson.',
    },
  },
  {
    id: 'pride',
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    year: 1813,
    language: 'en',
    genre: 'romance',
    words: 122_017,
    about: {
      en: 'Elizabeth Bennet is sure she has understood the proud Mr. Darcy. Both have a good deal to learn.',
      es: 'Elizabeth Bennet está segura de haber entendido al orgulloso señor Darcy. Los dos tienen mucho que aprender.',
    },
  },
  {
    id: 'jane',
    title: 'Jane Eyre',
    author: 'Charlotte Brontë',
    year: 1847,
    language: 'en',
    genre: 'romance',
    words: 187_043,
    about: {
      en: 'An orphan becomes a governess at Thornfield Hall, where the master of the house is hiding something.',
      es: 'Una huérfana llega como institutriz a Thornfield Hall, donde el dueño de la casa esconde algo.',
    },
  },
  {
    id: 'moby',
    title: 'Moby-Dick',
    author: 'Herman Melville',
    year: 1851,
    language: 'en',
    genre: 'adventure',
    words: 213_657,
    about: {
      en: 'Ishmael joins a whaling ship whose captain cares about a single whale.',
      es: 'Ismael se embarca en un ballenero cuyo capitán solo piensa en una ballena.',
    },
  },
  {
    id: 'quij',
    title: 'Don Quijote',
    author: 'Miguel de Cervantes',
    year: 1605,
    language: 'es',
    genre: 'novel',
    words: 383_371,
    about: {
      en: 'A gentleman who has read too many tales of chivalry rides out to live one, with Sancho Panza at his side. In Spanish.',
      es: 'Un hidalgo que leyó demasiados libros de caballerías sale a vivir el suyo, con Sancho Panza a su lado.',
    },
  },
  {
    id: 'nela',
    title: 'Marianela',
    author: 'Benito Pérez Galdós',
    year: 1878,
    language: 'es',
    genre: 'novel',
    words: 50_970,
    about: {
      en: 'In a mining town, Nela is the eyes of Pablo, who was born blind. Then a doctor arrives. In Spanish.',
      es: 'En un pueblo minero, la Nela es los ojos de Pablo, ciego de nacimiento. Hasta que llega un médico.',
    },
  },
]

export const catalogBook = (id: string | undefined): CatalogBook | undefined =>
  CATALOG.find((book) => book.id === id)

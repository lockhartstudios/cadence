/**
 * Generates the sample books used in development and tests.
 * All text is original or made up, so the files are safe to publish.
 * Run with `npm run fixtures`. The output is deterministic.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { crc32, deflateSync } from 'node:zlib'
import JSZip from 'jszip'

const OUT_DIR = join(import.meta.dirname, '../tests/fixtures')
const DATE = new Date('2026-01-01T00:00:00Z')

type Files = Record<string, string | Uint8Array>

export async function zip(files: Files): Promise<Uint8Array> {
  const archive = new JSZip()
  const options = { date: DATE, createFolders: false }
  // The EPUB spec requires this entry first and uncompressed.
  archive.file('mimetype', 'application/epub+zip', { ...options, compression: 'STORE' })
  for (const [path, data] of Object.entries(files)) archive.file(path, data, options)
  return archive.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}

/** A plain two-colour PNG. Stored without compression so every Node version gives the same bytes. */
function coverPng(width = 240, height = 360): Uint8Array {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc32(body), body.length + 4)
    return out
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 3, 0, 0, 0], 8) // 8-bit palette
  const rows = Buffer.alloc((width + 1) * height)
  for (let y = 0; y < height; y++) {
    if (y > 90 && y < 130) rows.fill(1, y * (width + 1) + 41, y * (width + 1) + 201)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('PLTE', Buffer.from([0x5b, 0x2a, 0x4a, 0xd9, 0xd0, 0xd0])),
    chunk('IDAT', deflateSync(rows, { level: 0 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const container = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`

const page = (title: string, body: string, lang = 'en') => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}">
<head><title>${title}</title><style>p { margin: 0 }</style></head>
<body>${body}</body>
</html>`

interface Chapter {
  title: string
  body: string
}

/** A small EPUB 3 with one file per chapter and a `nav` table of contents. */
export function epub3(title: string, author: string, lang: string, chapters: Chapter[]): Files {
  const names = chapters.map((_, n) => `chapter-${n + 1}.xhtml`)
  const files: Files = {
    'META-INF/container.xml': container,
    'OEBPS/content.opf': `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="id">cadence-sample-${lang}-${chapters.length}</dc:identifier>
    <dc:title>${title}</dc:title><dc:creator>${author}</dc:creator><dc:language>${lang}</dc:language>
    <meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    ${names.map((n, i) => `<item id="c${i + 1}" href="${n}" media-type="application/xhtml+xml"/>`).join('\n    ')}
  </manifest>
  <spine>${names.map((_, i) => `<itemref idref="c${i + 1}"/>`).join('')}</spine>
</package>`,
    'OEBPS/nav.xhtml': page(
      'Contents',
      `<nav epub:type="toc"><ol>${chapters
        .map((c, i) => `<li><a href="${names[i]}">${c.title}</a></li>`)
        .join('')}</ol></nav>`,
      lang,
    ),
  }
  chapters.forEach((c, i) => {
    files[`OEBPS/${names[i]}`] = page(c.title, `<h2>${c.title}</h2>${c.body}`, lang)
  })
  return files
}

/** EPUB 3 with the awkward details: cover, notes, emphasis, two chapters in one file, encoded names. */
function richEpub(): Files {
  return {
    'META-INF/container.xml': container,
    'OEBPS/content.opf': `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="id">cadence-sample-rich</dc:identifier>
    <dc:title>The Lighthouse Clock</dc:title><dc:creator>Cadence Samples</dc:creator><dc:language>en</dc:language>
    <meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="cover" href="images/cover.png" media-type="image/png" properties="cover-image"/>
    <item id="one" href="text/part%20one.xhtml" media-type="application/xhtml+xml"/>
    <item id="two" href="text/part-two.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine><itemref idref="one"/><itemref idref="two"/></spine>
</package>`,
    'OEBPS/images/cover.png': coverPng(),
    'OEBPS/nav.xhtml': page(
      'Contents',
      `<nav epub:type="landmarks"><ol><li><a href="text/part-two.xhtml">Start</a></li></ol></nav>
<nav epub:type="toc"><ol>
<li><a href="text/part%20one.xhtml#arrival">1. The Arrival</a></li>
<li><a href="text/part%20one.xhtml#storm">2. The Storm</a></li>
<li><a href="text/part-two.xhtml">3. The Morning</a></li>
</ol></nav>`,
    ),
    'OEBPS/text/part one.xhtml': page(
      'Part one',
      `<section id="arrival"><h2>1. The Arrival</h2>
<p>Mr. Hale reached the lighthouse at dusk, <em>long after</em> the last boat had gone.<a epub:type="noteref" href="#n1">1</a> The door was open; the lamp was not lit.</p>
<p>“Is anyone here?” he called. Nobody answered . . . but upstairs, very faintly, a clock was ticking<sup>2</sup>—slowly, then faster.</p>
<p>He had read about the clock in an old survey [12], and in two letters [3, 4]. Neither had said it was <strong>alive</strong>.</p></section>
<section id="storm"><h2>2. The Storm</h2>
<p>By nine the wind had found every crack in the walls. Hale made a list:</p>
<ul><li>light the lamp</li><li>wind the clock</li><li>do <b><i>not</i></b> open the cellar</li></ul>
<blockquote><p>Keep the time,<br/>and the time keeps you.</p></blockquote>
<p>It was an extraordinarily uncharacteristic instruction for a counterrevolutionary clockmaker to leave behind.</p></section>
<aside epub:type="footnote" id="n1"><p>This footnote text must not be read aloud.</p></aside>
<script>var ignored = "script text";</script>`,
    ),
    'OEBPS/text/part-two.xhtml': page(
      'Part two',
      `<h2>3. The Morning</h2>
<p>The storm passed before six. Hale climbed the stairs, counted them twice, and got a different number each time.</p>
<p>The clock had stopped… or perhaps it was only waiting. He sat down beside it and began to read.</p>`,
    ),
  }
}

/** EPUB 2: NCX table of contents, `cover` meta and no `nav`. */
function epub2(): Files {
  const chapters: Chapter[] = [
    { title: 'Seeds', body: '<p>The garden began as a mistake. Someone dropped a packet of seeds, and nobody picked it up.</p>' },
    { title: 'Roots', body: '<p>By spring the path had vanished. Visitors walked around it, then through it, then stopped to look.</p>' },
    { title: 'Leaves', body: '<p>In the end they built a fence, not to keep people out, but to give the roses something to climb.</p>' },
  ]
  const files: Files = {
    'META-INF/container.xml': container,
    'OEBPS/content.opf': `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="id">cadence-sample-epub2</dc:identifier>
    <dc:title>An Accidental Garden</dc:title><dc:creator>Cadence Samples</dc:creator><dc:language>en</dc:language>
    <meta name="cover" content="cover-image"/>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="cover-image" href="cover.png" media-type="image/png"/>
    ${chapters.map((_, i) => `<item id="c${i + 1}" href="c${i + 1}.html" media-type="application/xhtml+xml"/>`).join('\n    ')}
  </manifest>
  <spine toc="ncx">${chapters.map((_, i) => `<itemref idref="c${i + 1}"/>`).join('')}</spine>
</package>`,
    'OEBPS/cover.png': coverPng(),
    'OEBPS/toc.ncx': `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head/>
<docTitle><text>An Accidental Garden</text></docTitle>
<navMap>${chapters
      .map(
        (c, i) =>
          `<navPoint id="n${i + 1}" playOrder="${i + 1}"><navLabel><text>${c.title}</text></navLabel><content src="c${i + 1}.html"/></navPoint>`,
      )
      .join('')}</navMap></ncx>`,
  }
  chapters.forEach((c, i) => {
    files[`OEBPS/c${i + 1}.html`] = page(c.title, `<h1>${c.title}</h1>${c.body}`)
  })
  return files
}

const spanish = () =>
  epub3('El tren de las seis', 'Muestras de Cadence', 'es', [
    {
      title: 'Capítulo 1: La estación',
      body: `<p>El Sr. Núñez llegó a la estación con una hora de adelanto. La Sra. Peña, que vendía los boletos, ni siquiera levantó la vista.</p>
<p>—¿Sale a tiempo el tren? —preguntó él.</p><p>—Nunca —respondió ella—, pero siempre llega.</p>`,
    },
    {
      title: 'Capítulo 2: El viaje',
      body: `<p>¡Qué paisaje! Montañas, viñedos y, al fondo, el océano. «Mañana será distinto», pensó, y se quedó dormido…</p>`,
    },
  ])

/** About 120,000 made-up words in 40 chapters, to test speed and storage. */
function longEpub(): Files {
  let seed = 42
  const random = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 2 ** 32) * n)
  }
  const vocabulary =
    'the a river stone walked quietly under morning light and old houses remembered every winter while children carried lanterns through narrow streets nobody answered because music drifted across water beyond distant mountains where travellers rested before continuing slowly toward another uncertain extraordinary beginning'.split(
      ' ',
    )
  const sentence = () => {
    const words = Array.from({ length: 6 + random(13) }, () => vocabulary[random(vocabulary.length)]!)
    if (words.length > 10) words[5] += ','
    const text = words.join(' ')
    return { text: `${text[0]!.toUpperCase()}${text.slice(1)}.`, count: words.length }
  }
  const chapters = Array.from({ length: 40 }, (_, n): Chapter => {
    let body = ''
    for (let total = 0; total < 3000; ) {
      const paragraph = Array.from({ length: 5 }, sentence)
      total += paragraph.reduce((sum, s) => sum + s.count, 0)
      body += `<p>${paragraph.map((s) => s.text).join(' ')}</p>\n`
    }
    return { title: `Chapter ${n + 1}`, body }
  })
  return epub3('The Very Long Walk', 'Cadence Samples', 'en', chapters)
}

const locked = (): Files => ({
  ...epub3('A Locked Book', 'Cadence Samples', 'en', [{ title: 'Locked', body: '<p>Nobody should see this.</p>' }]),
  'META-INF/rights.xml': '<?xml version="1.0"?><rights xmlns="http://ns.adobe.com/adept"/>',
  'META-INF/encryption.xml':
    '<?xml version="1.0"?><encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container"/>',
})

/** A three-page PDF with an outline, a hyphenated line break and a superscript note number. */
function pdf(): Uint8Array {
  const pages = [
    { title: 'Tides', lines: ['Tides', 'The sea keeps two appointments every day. It is never', 'early, and it has never apolo-', 'gised for being late.'], note: true },
    { title: 'Charts', lines: ['Charts', 'A chart is a promise made by someone who was there', 'before you. Read it slowly.'], note: false },
    { title: 'Harbours', lines: ['Harbours', 'Every harbour looks the same at night: a few lights,', 'a little noise, and the smell of rope.'], note: false },
  ]
  // Objects: 1 catalog, 2 page tree, 3 font, 4 outline, then page, content and outline item per page.
  const id = (n: number, part: 0 | 1 | 2) => 5 + n * 3 + part
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Outlines 4 0 R >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, n) => `${id(n, 0)} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Type /Outlines /Count ${pages.length} /First ${id(0, 2)} 0 R /Last ${id(pages.length - 1, 2)} 0 R >>`,
  ]
  pages.forEach((p, n) => {
    const text = p.lines
      .map((line, k) => `BT /F1 ${k ? 12 : 20} Tf 60 ${720 - k * 24} Td (${line}) Tj ET`)
      .concat(p.note ? ['BT /F1 6 Tf 180 654 Td (7) Tj ET'] : [])
      .join('\n')
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 780] /Resources << /Font << /F1 3 0 R >> >> /Contents ${id(n, 1)} 0 R >>`,
      `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
      `<< /Title (${p.title}) /Parent 4 0 R /Dest [${id(n, 0)} 0 R /Fit]${n ? ` /Prev ${id(n - 1, 2)} 0 R` : ''}${n < pages.length - 1 ? ` /Next ${id(n + 1, 2)} 0 R` : ''} >>`,
    )
  })
  let out = '%PDF-1.4\n'
  const offsets = objects.map((body, n) => {
    const at = out.length
    out += `${n + 1} 0 obj\n${body}\nendobj\n`
    return at
  })
  const xref = out.length
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  out += offsets.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}

const txt = () =>
  Buffer.from(
    `A Short Note on Reading Fast

Reading quickly is not the same as reading in a hurry. One is a skill; the other is a mood.

Start slow. Raise the speed a little at a time, and stop when the words begin to blur.
`,
    'utf8',
  )

export async function buildFixtures(): Promise<Record<string, Uint8Array>> {
  const gardens = await zip(epub2())
  return {
    'epub3-rich.epub': await zip(richEpub()),
    'epub2-ncx.epub': gardens,
    'spanish.epub': await zip(spanish()),
    'long.epub': await zip(longEpub()),
    'drm.epub': await zip(locked()),
    'damaged.epub': gardens.slice(0, Math.floor(gardens.length / 2)),
    'outline.pdf': pdf(),
    'plain.txt': txt(),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mkdir(OUT_DIR, { recursive: true })
  for (const [name, data] of Object.entries(await buildFixtures())) {
    await writeFile(join(OUT_DIR, name), data)
    console.log(`${name}  ${(data.length / 1024).toFixed(1)} KB`)
  }
}

// Run with Node.js. The first argument is the exact UTF-8 input.
import {createHash} from 'node:crypto'
const name = process.argv[2] ?? 'elligator'
const hash = createHash('sha256').update(name).digest('hex')
const [angle, offset, size] = [...hash.slice(0,3)].map(d => parseInt(d,16))
const c = 4 + offset / 8
const r = 1.5 + size / 16
const hole = `M${c+r} ${c}a${r} ${r} 0 1 1-${2*r} 0 ${r} ${r} 0 1 1 ${2*r} 0Z`
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
<style>@media(prefers-color-scheme:dark){path{fill:#fff}}</style>
<path fill-rule="evenodd" transform="rotate(-${angle} 8 8)" d="M1.5 1.5H14.5V14.5H1.5Z${hole}"/>
</svg>`)

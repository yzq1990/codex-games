import { readFile } from 'node:fs/promises'
import { heroes } from '../examples/trial/src/heroes/catalog.mjs'
import { checkCatalog } from '../games/cubetrail/contracts/check-catalog.mjs'
checkCatalog(heroes,await readFile('games/cubetrail/docs/GDD.md','utf8'))

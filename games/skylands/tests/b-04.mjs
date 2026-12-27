import test from 'node:test'
import { validate } from './blender-assets.mjs'
test('主角、村民及任务物件', () =>
  validate(
    'travellers',
    'hero boot elder villager jade herb ore chest tablet seal altar',
  ))

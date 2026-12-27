import test from 'node:test'
import { validate } from './blender-assets.mjs'
test('曲面瓦顶、格窗、柱灯与桥柱', () =>
  validate(
    'architecture',
    'roof roofLong pillar lantern lamp window cloudWindow finial post',
  ))
